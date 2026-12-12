import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import { verifySanityWebhook } from "@/lib/sanity-webhook";

/**
 * Sanity webhook receiver: revalidates the Next.js cache for post/project
 * changes. Configure the webhook URL as
 *   https://<site>/api/webhooks/sanity
 * with triggers on create, update and delete of types "post" and "project",
 * and set the webhook secret in the dashboard's "Secret" field.
 *
 * Search is handled server-side by `/api/posts` against Sanity, so there is no
 * external index to keep in sync; revalidating the "posts" tag also refreshes
 * paginated listings and search results.
 */
export async function POST(request: NextRequest) {
    const rawBody = await request.text();
    const valid = verifySanityWebhook(
        request.headers.get("sanity-webhook-signature"),
        request.nextUrl.searchParams.get("secret"),
        rawBody,
    );
    if (!valid) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: {
        _id?: string;
        id?: string;
        _type?: string;
        slug?: string | { current?: string };
    };
    try {
        body = JSON.parse(rawBody);
    } catch {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const slug = typeof body.slug === "string" ? body.slug : body.slug?.current;
    const id = body._id ?? body.id;
    if (!id) {
        return NextResponse.json({ ok: true, skipped: true });
    }

    if (body._type === "project") {
        revalidateTag("projects", "max");
        if (slug) revalidateTag(`project:${slug}`, "max");
        return NextResponse.json({ ok: true, revalidated: id });
    }

    if (body._type && body._type !== "post") {
        return NextResponse.json({ ok: true, skipped: true });
    }

    revalidateTag("posts", "max");
    if (slug) revalidateTag(`post:${slug}`, "max");

    return NextResponse.json({ ok: true, revalidated: id });
}
