import { AwsClient } from "aws4fetch";

import type { PresignResult, UploadScope } from "./upload-types";

export type { PresignResult, UploadScope } from "./upload-types";

/**
 * Everything the app knows about object storage lives here, so callers deal in
 * keys and URLs rather than buckets and signatures.
 *
 * Works with any S3-compatible store; it is written for Cloudflare R2 (region
 * "auto", path-style addressing, an R2 API token as the credentials). Two
 * scopes map onto two buckets:
 *
 *   media  public, immutable, long-cached. Videos/images embedded in posts.
 *   files  private. Never given a public URL; read through /api/files/… and
 *          stored as opaque bytes, so nothing uploaded here can execute.
 *
 * `S3_PRIVATE_BUCKET` may be left unset, in which case both scopes share
 * `S3_BUCKET` — see `privateBucketIsShared()`.
 */

/** Long enough to push a big video, short enough that a leaked URL goes stale. */
const UPLOAD_TTL_SECONDS = 60 * 15;
/** A private read should finish inside this window. */
const DOWNLOAD_TTL_SECONDS = 60 * 5;

/** Keys carry a random id, so a key's bytes never change under it. */
const MEDIA_CACHE_CONTROL = "public, max-age=31536000, immutable";

const MAX_BYTES: Record<UploadScope, number> = {
    media: 200 * 1024 * 1024,
    files: 100 * 1024 * 1024,
};

/** What may be embedded in a post. Strict: these are served to every visitor. */
const MEDIA_TYPES = new Set([
    "image/avif",
    "image/gif",
    "image/jpeg",
    "image/png",
    "image/svg+xml",
    "image/webp",
    "video/mp4",
    "video/ogg",
    "video/quicktime",
    "video/webm",
]);

/**
 * How a private object is written — both are object metadata, so *every* read
 * carries them: a presigned GET, a public URL if the bucket is misconfigured,
 * any client at all. That is what makes an uploaded SVG or HTML inert.
 *
 * There is deliberately no list of forbidden types. Screening a client-declared
 * type is a blocklist that has to be complete to be safe, and it never was:
 * `image/svg+xml` and `text/xml` run script when opened directly, and neither
 * was refused. A private file is stored with no type instead, so there is
 * nothing to screen.
 *
 * This lives on the object rather than as a `response-content-disposition` on
 * the GET because R2 documents Content-Disposition as PutObject system metadata
 * and not as a GetObject response parameter.
 */
const PRIVATE_CONTENT_TYPE = "application/octet-stream";
const PRIVATE_CONTENT_DISPOSITION = "attachment";

function env(name: string): string {
    return process.env[name]?.trim() ?? "";
}

export function isS3Configured(): boolean {
    return Boolean(
        env("S3_ENDPOINT") &&
            env("S3_BUCKET") &&
            env("S3_ACCESS_KEY_ID") &&
            env("S3_SECRET_ACCESS_KEY"),
    );
}

/** True when private files land in the same bucket as public media. */
export function privateBucketIsShared(): boolean {
    return !env("S3_PRIVATE_BUCKET");
}

export function bucketFor(scope: UploadScope): string {
    if (scope === "files") {
        return env("S3_PRIVATE_BUCKET") || env("S3_BUCKET");
    }
    return env("S3_BUCKET");
}

let cachedClient: AwsClient | null = null;

/**
 * A single signer is enough: it only holds the credentials and a cache of
 * derived signing keys. `retries: 0` because this client signs requests, it
 * never sends them — the browser uploads and R2 serves the downloads.
 */
function signer(): AwsClient {
    if (!cachedClient) {
        cachedClient = new AwsClient({
            service: "s3",
            // R2 wants `auto` in the credential scope; other S3 stores can
            // override it with a real region.
            region: env("S3_REGION") || "auto",
            accessKeyId: env("S3_ACCESS_KEY_ID"),
            secretAccessKey: env("S3_SECRET_ACCESS_KEY"),
            retries: 0,
        });
    }
    return cachedClient;
}

/** `origin/bucket/key`, path-style, with each key segment encoded. */
function objectUrl(bucket: string, key: string): URL {
    // R2 serves path-style requests from the account endpoint's origin, and the
    // documented setups do too. Use the origin so a stale endpoint value that
    // still carries a bucket path cannot produce `…/bucket/bucket/key`.
    const base = new URL(env("S3_ENDPOINT")).origin;
    const encodedKey = key.split("/").map(encodeURIComponent).join("/");
    return new URL(`${base}/${encodeURIComponent(bucket)}/${encodedKey}`);
}

/**
 * SigV4 query-string presigning. `signQuery` keeps the credentials out of the
 * URL but puts the signature in it; `allHeaders` signs every header we pass in,
 * which is what turns our chosen `Content-Type`/`Cache-Control`/
 * `Content-Disposition`/`Content-Length` from a suggestion into a requirement.
 */
async function presign(input: {
    method: "GET" | "PUT";
    bucket: string;
    key: string;
    expiresIn: number;
    headers?: Record<string, string>;
}): Promise<string> {
    const url = objectUrl(input.bucket, input.key);
    url.searchParams.set("X-Amz-Expires", String(input.expiresIn));
    // S3 and R2 both accept this for presigned requests; being explicit keeps
    // the canonical query stable across signers.
    url.searchParams.set("X-Amz-Content-Sha256", "UNSIGNED-PAYLOAD");

    const signed = await signer().sign(url.toString(), {
        method: input.method,
        headers: input.headers,
        aws: {
            signQuery: true,
            allHeaders: Boolean(input.headers),
        },
    });

    return signed.url.toString();
}

/** Public URL for a `media` key, or "" when no public base is configured. */
export function mediaPublicUrl(key: string): string {
    const base = env("S3_PUBLIC_BASE_URL").replace(/\/+$/, "");
    return base ? `${base}/${key}` : "";
}

/** A URL-safe filename, extension preserved, capped so keys stay short. */
export function safeFilename(filename: string): string {
    const base = filename.split(/[\\/]/).pop() ?? "file";
    const cleaned = base
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-")
        .replace(/^[-.]+|[-.]+$/g, "");

    const dot = cleaned.lastIndexOf(".");
    const ext = dot > 0 ? cleaned.slice(dot, dot + 12) : "";
    const stem = (dot > 0 ? cleaned.slice(0, dot) : cleaned).slice(0, 60);
    return `${stem || "file"}${ext}`;
}

/** `scope/YYYY-MM/<random>-<name>` — dated for humans, unique for caching. */
export function buildKey(scope: UploadScope, filename: string): string {
    const now = new Date();
    const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    return `${scope}/${month}/${id}-${safeFilename(filename)}`;
}

export interface UploadValidation {
    ok: boolean;
    error?: string;
}

export function validateUpload(
    scope: UploadScope,
    contentType: string,
    size: number,
): UploadValidation {
    const type = contentType.split(";")[0].trim().toLowerCase();

    // Only `media` is type-checked: those objects keep their type and are served
    // inline to every visitor. A private file's declared type is discarded (see
    // PRIVATE_CONTENT_TYPE), so there is no active type left to refuse.
    if (scope === "media") {
        if (!type) return { ok: false, error: "A content type is required." };
        if (!MEDIA_TYPES.has(type)) {
            return { ok: false, error: `Unsupported media type: ${type}` };
        }
    }

    if (!Number.isFinite(size) || size <= 0) {
        return { ok: false, error: "A positive file size is required." };
    }
    const max = MAX_BYTES[scope];
    if (size > max) {
        return {
            ok: false,
            error: `File is too large (max ${Math.floor(max / 1024 / 1024)} MiB).`,
        };
    }

    return { ok: true };
}

export async function presignUpload(input: {
    scope: UploadScope;
    key: string;
    contentType: string;
    /** Byte length the client declared; signed in, so it becomes a hard cap. */
    size: number;
}): Promise<PresignResult> {
    const media = input.scope === "media";
    const contentType = media
        ? input.contentType.split(";")[0].trim().toLowerCase()
        : PRIVATE_CONTENT_TYPE;

    // `Content-Length` is signed but never returned: browsers refuse to let
    // script set it (it is a forbidden header), and they add the real body
    // length themselves. Signing our declared length is what enforces MAX_BYTES:
    // a body of any other size fails SignatureDoesNotMatch, so it is rejected
    // instead of stored.
    const signingHeaders: Record<string, string> = {
        "Content-Type": contentType,
        "Content-Length": String(input.size),
    };
    const headers: Record<string, string> = { "Content-Type": contentType };

    if (media) {
        signingHeaders["Cache-Control"] = MEDIA_CACHE_CONTROL;
        headers["Cache-Control"] = MEDIA_CACHE_CONTROL;
    } else {
        signingHeaders["Content-Disposition"] = PRIVATE_CONTENT_DISPOSITION;
        headers["Content-Disposition"] = PRIVATE_CONTENT_DISPOSITION;
    }

    const uploadUrl = await presign({
        method: "PUT",
        bucket: bucketFor(input.scope),
        key: input.key,
        expiresIn: UPLOAD_TTL_SECONDS,
        headers: signingHeaders,
    });

    return {
        key: input.key,
        uploadUrl,
        headers,
        publicUrl: media ? mediaPublicUrl(input.key) : "",
        expiresIn: UPLOAD_TTL_SECONDS,
    };
}

/**
 * Short-lived direct URL to a private object, for the signed read proxy.
 *
 * No `response-content-*` overrides here: whether the object downloads or
 * renders is decided when it is written (see PRIVATE_CONTENT_TYPE). That is the
 * one place R2 guarantees the header, and it also covers reads that never go
 * through this function.
 */
export async function presignDownload(key: string, scope: UploadScope = "files"): Promise<string> {
    return presign({
        method: "GET",
        bucket: bucketFor(scope),
        key,
        expiresIn: DOWNLOAD_TTL_SECONDS,
    });
}
