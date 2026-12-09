import type { Photo } from "@/sanity/lib/queries";

export const FALLBACK_ASPECT_RATIO = 4 / 3;

export function photoDimensions(photo: Photo, width = 1200) {
    const aspectRatio =
        photo.aspectRatio && photo.aspectRatio > 0
            ? photo.aspectRatio
            : FALLBACK_ASPECT_RATIO;

    return { width, height: Math.round(width / aspectRatio) };
}

/** Photos use their slug when set, and fall back to the Sanity document id. */
export function photoHref(photo: Photo): string {
    return `/photography/${photo.slug ?? photo._id}`;
}
