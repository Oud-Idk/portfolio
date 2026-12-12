/**
 * Shared photo filter vocabulary. This module stays free of Sanity imports so
 * both the server queries and the client gallery can use it.
 */

export const FALLBACK_ASPECT_RATIO = 4 / 3;

/** Anything within ±5% of 1:1 counts as square; photos metadata is rarely exact. */
export const SQUARE_MIN_RATIO = 0.95;
export const SQUARE_MAX_RATIO = 1.05;

export const PHOTO_ORIENTATIONS = ["portrait", "landscape", "square"] as const;
export type PhotoOrientation = (typeof PHOTO_ORIENTATIONS)[number];

export function isPhotoOrientation(value: unknown): value is PhotoOrientation {
    return (
        typeof value === "string" &&
        (PHOTO_ORIENTATIONS as readonly string[]).includes(value)
    );
}

export function photoOrientation(
    aspectRatio?: number | null,
): PhotoOrientation {
    const ratio =
        aspectRatio && aspectRatio > 0 ? aspectRatio : FALLBACK_ASPECT_RATIO;

    if (ratio < SQUARE_MIN_RATIO) return "portrait";
    if (ratio > SQUARE_MAX_RATIO) return "landscape";
    return "square";
}

export const PHOTO_SORTS = ["curated", "newest", "oldest", "title"] as const;
export type PhotoSort = (typeof PHOTO_SORTS)[number];

export function isPhotoSort(value: unknown): value is PhotoSort {
    return (
        typeof value === "string" &&
        (PHOTO_SORTS as readonly string[]).includes(value)
    );
}

export const PHOTO_TAG_MODES = ["any", "all"] as const;
export type PhotoTagMode = (typeof PHOTO_TAG_MODES)[number];

export function isPhotoTagMode(value: unknown): value is PhotoTagMode {
    return (
        typeof value === "string" &&
        (PHOTO_TAG_MODES as readonly string[]).includes(value)
    );
}
