#!/usr/bin/env node
/**
 * Uploads the OpenNext incremental cache produced by `pnpm cf:build` to the R2
 * bucket bound as `NEXT_INC_CACHE_R2_BUCKET`.
 *
 * Why this exists: `opennextjs-cloudflare deploy` normally populates R2 itself
 * by running a temporary Worker through Wrangler's remote-bindings proxy. That
 * step is unreliable on some networks and fails with
 * "Failed to send request to R2 worker: The operation was aborted due to
 * timeout". This script writes the same keys through the regular Wrangler R2
 * API instead, so deploys can still ship a warm cache.
 *
 * Keys are derived exactly like `getCacheAssets`/`computeCacheKey` in
 * `@opennextjs/cloudflare`:
 *
 *   - cache file  `.open-next/cache/<buildId>/<key>.cache`
 *     -> `incremental-cache/<buildId>/sha256("/<key>").cache`
 *   - fetch file  `.open-next/cache/__fetch/<buildId>/<key>`
 *     -> `incremental-cache/<buildId>/sha256("/<key>").fetch`
 *
 * Usage:
 *   OPEN_NEXT_DEPLOY=true pnpm cf:build
 *   pnpm cf:populate-cache
 *   OPEN_NEXT_DEPLOY=true pnpm exec wrangler deploy
 */

import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import process from "node:process";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE_DIR = path.join(ROOT, ".open-next", "cache");
const BUILD_ID_FILE = path.join(
    ROOT,
    ".open-next",
    "server-functions",
    "default",
    ".next",
    "BUILD_ID",
);
const WRANGLER_CONFIG = path.join(ROOT, "wrangler.jsonc");
const DEFAULT_BUCKET = "portfolio-next-cache";
const CONCURRENCY = Math.max(4, Math.min(12, availableParallelism() * 2));
const RETRIES = 3;

function die(message) {
    console.error(`\n✖ ${message}\n`);
    process.exit(1);
}

function readJsonc(file) {
    const withoutComments = readFileSync(file, "utf8").replace(
        /("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
        (match, string) => string ?? "",
    );
    // JSONC allows trailing commas; JSON.parse does not.
    const source = withoutComments.replace(
        /("(?:[^"\\]|\\.)*")|,\s*(?=[}\]])/g,
        (match, string) => string ?? "",
    );
    return JSON.parse(source);
}

function resolveBucket() {
    const fromEnv = process.env.NEXT_INC_CACHE_R2_BUCKET;
    if (fromEnv) return fromEnv;

    if (existsSync(WRANGLER_CONFIG)) {
        const config = readJsonc(WRANGLER_CONFIG);
        const binding = (config.r2_buckets ?? []).find(
            (entry) => entry.binding === "NEXT_INC_CACHE_R2_BUCKET",
        );
        if (binding?.bucket_name) return binding.bucket_name;
    }

    return DEFAULT_BUCKET;
}

function collectAssets(buildId) {
    if (!existsSync(CACHE_DIR)) {
        die("No .open-next/cache directory found. Run `pnpm cf:build` first.");
    }

    const assets = [];

    const walk = (dir) => {
        for (const name of readdirSync(dir)) {
            const fullPath = path.join(dir, name);
            const stats = statSync(fullPath);
            if (stats.isDirectory()) {
                walk(fullPath);
                continue;
            }
            if (!stats.isFile()) continue;

            const relativePath = path
                .relative(CACHE_DIR, fullPath)
                .split(path.sep)
                .join("/");

            if (relativePath.startsWith("__fetch/")) {
                const [prefix, assetBuildId, ...keyParts] =
                    relativePath.split("/");
                if (
                    prefix !== "__fetch" ||
                    !assetBuildId ||
                    keyParts.length === 0
                ) {
                    die(`Invalid fetch cache asset path: ${relativePath}`);
                }
                assets.push({
                    fullPath,
                    buildId: assetBuildId,
                    key: `/${keyParts.join("/")}`,
                    cacheType: "fetch",
                });
                continue;
            }

            if (!relativePath.endsWith(".cache")) {
                die(
                    `Unexpected file in the incremental cache: ${relativePath}`,
                );
            }

            const [assetBuildId, ...keyParts] = relativePath
                .slice(0, -".cache".length)
                .split("/");
            if (!assetBuildId || keyParts.length === 0) {
                die(`Invalid cache asset path: ${relativePath}`);
            }
            assets.push({
                fullPath,
                buildId: assetBuildId,
                key: `/${keyParts.join("/")}`,
                cacheType: "cache",
            });
        }
    };

    walk(CACHE_DIR);

    const mismatched = assets.filter((asset) => asset.buildId !== buildId);
    if (mismatched.length > 0) {
        die(
            `Cache assets were built with a different build id (${mismatched[0].buildId}) than .next/BUILD_ID (${buildId}). Re-run \`pnpm cf:build\`.`,
        );
    }

    return assets;
}

function cacheKey(asset) {
    const prefix = process.env.NEXT_INC_CACHE_R2_PREFIX || "incremental-cache";
    const hash = createHash("sha256").update(asset.key).digest("hex");
    return `${prefix}/${asset.buildId}/${hash}.${asset.cacheType}`;
}

function resolveWrangler() {
    const local = path.join(ROOT, "node_modules", ".bin", "wrangler");
    return existsSync(local) ? local : "wrangler";
}

function run(command, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd: ROOT,
            stdio: ["ignore", "pipe", "pipe"],
        });
        let output = "";
        child.stdout.on("data", (chunk) => (output += chunk));
        child.stderr.on("data", (chunk) => (output += chunk));
        child.once("error", reject);
        child.once("close", (code) => {
            if (code === 0) resolve(output);
            else reject(new Error(output.trim() || `exited with code ${code}`));
        });
    });
}

async function upload({ bucket, wrangler, objectKey, fullPath }) {
    let lastError;
    for (let attempt = 1; attempt <= RETRIES; attempt++) {
        try {
            await run(wrangler, [
                "r2",
                "object",
                "put",
                `${bucket}/${objectKey}`,
                "--file",
                fullPath,
                "--remote",
            ]);
            return;
        } catch (error) {
            lastError = error;
            if (attempt < RETRIES) {
                await new Promise((resolve) =>
                    setTimeout(resolve, attempt * 500),
                );
            }
        }
    }
    throw new Error(`Failed to upload ${objectKey}: ${lastError.message}`);
}

async function main() {
    if (!existsSync(BUILD_ID_FILE)) {
        die("No .next/BUILD_ID found. Run `pnpm cf:build` first.");
    }

    const buildId = readFileSync(BUILD_ID_FILE, "utf8").trim();
    const assets = collectAssets(buildId);
    const bucket = resolveBucket();
    const wrangler = resolveWrangler();

    console.log(
        `Uploading ${assets.length} cache assets to R2 bucket "${bucket}" (build ${buildId})…`,
    );

    let uploaded = 0;
    let failed = 0;
    const queue = [...assets];

    const worker = async () => {
        for (;;) {
            const asset = queue.shift();
            if (!asset) return;
            const objectKey = cacheKey(asset);
            try {
                await upload({
                    bucket,
                    wrangler,
                    objectKey,
                    fullPath: asset.fullPath,
                });
                uploaded++;
            } catch (error) {
                failed++;
                console.error(`\n✖ ${error.message}`);
            }
        }
    };

    await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, assets.length) }, worker),
    );

    console.log(`Done: ${uploaded} uploaded, ${failed} failed.`);
    if (failed > 0) process.exit(1);
}

await main();
