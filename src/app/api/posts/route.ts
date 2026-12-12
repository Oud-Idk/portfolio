import { NextRequest, NextResponse } from "next/server";

import { getPostsPage } from "@/sanity/lib/queries";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

function parseInteger(
    value: string | null,
    fallback: number,
    min: number,
    max: number,
): number {
    const parsed = Number.parseInt(value ?? "", 10);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(Math.max(parsed, min), max);
}

/**
 * Paginated blog listing and search. Runs against Sanity on the server so
 * hidden posts and their content stay out of the browser and each request only
 * ships the page the reader actually needs.
 */
export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl;
    const query = (searchParams.get("q") ?? "").trim().slice(0, 200);
    const limit = parseInteger(
        searchParams.get("limit"),
        DEFAULT_LIMIT,
        1,
        MAX_LIMIT,
    );
    const offset = parseInteger(searchParams.get("offset"), 0, 0, 100_000);

    try {
        const page = await getPostsPage({ query, limit, offset });
        return NextResponse.json(page);
    } catch (error) {
        console.error("Could not load posts:", error);
        return NextResponse.json(
            { error: "Posts are unavailable right now." },
            { status: 502 },
        );
    }
}
