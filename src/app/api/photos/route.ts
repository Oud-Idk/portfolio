import { NextRequest, NextResponse } from "next/server";

import { toGalleryPhoto } from "@/lib/photography";
import {
    isPhotoOrientation,
    isPhotoSort,
    isPhotoTagMode,
    type PhotoOrientation,
    type PhotoSort,
    type PhotoTagMode,
} from "@/lib/photo-filters";
import { getPhotosPage } from "@/sanity/lib/queries";

const DEFAULT_LIMIT = 9;
const MAX_LIMIT = 50;
const MAX_FILTER_TAGS = 12;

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

function parseFilters(searchParams: URLSearchParams) {
    const query = (searchParams.get("q") ?? "").trim().slice(0, 200);
    const tags = [
        ...new Set(
            searchParams
                .getAll("tag")
                .map((tag) => tag.trim().slice(0, 64))
                .filter(Boolean),
        ),
    ].slice(0, MAX_FILTER_TAGS);

    const tagModeParam = searchParams.get("match") ?? "";
    const tagMode: PhotoTagMode = isPhotoTagMode(tagModeParam)
        ? tagModeParam
        : "any";

    const orientationParam = searchParams.get("orientation") ?? "";
    const orientation: PhotoOrientation | "" = isPhotoOrientation(
        orientationParam,
    )
        ? orientationParam
        : "";

    const featuredParam = searchParams.get("featured") ?? "";
    const featuredOnly = featuredParam === "1" || featuredParam === "true";

    const yearParam = searchParams.get("year") ?? "";
    const parsedYear = Number.parseInt(yearParam, 10);
    const year =
        /^\d{4}$/.test(yearParam) && parsedYear >= 1900 && parsedYear <= 2200
            ? parsedYear
            : null;

    const sortParam = searchParams.get("sort") ?? "";
    const sort: PhotoSort = isPhotoSort(sortParam) ? sortParam : "curated";

    return { query, tags, tagMode, orientation, featuredOnly, year, sort };
}

/**
 * Paginated gallery listing and search. Runs against Sanity on the server so
 * the browser only receives the photos for the page it is currently showing.
 */
export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl;
    const filters = parseFilters(searchParams);
    const limit = parseInteger(
        searchParams.get("limit"),
        DEFAULT_LIMIT,
        1,
        MAX_LIMIT,
    );
    const offset = parseInteger(searchParams.get("offset"), 0, 0, 100_000);

    try {
        const page = await getPhotosPage({ ...filters, limit, offset });
        const photos = page.photos.flatMap((photo) => {
            const item = toGalleryPhoto(photo);
            return item ? [item] : [];
        });

        return NextResponse.json({ photos, hasMore: page.hasMore });
    } catch (error) {
        console.error("Could not load photos:", error);
        return NextResponse.json(
            { error: "Photos are unavailable right now." },
            { status: 502 },
        );
    }
}
