import { FALLBACK_ASPECT_RATIO } from "@/lib/photo-filters";
import { imageUrl, type Photo } from "@/sanity/lib/queries";

export interface GalleryPhoto {
    id: string;
    href: string;
    src: string;
    alt: string;
    title: string;
    caption?: string;
    year?: number;
    tags: string[];
    featured: boolean;
    width: number;
    height: number;
}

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

/** Converts a Sanity photo into the serialisable shape the client grid uses. */
export function toGalleryPhoto(photo: Photo): GalleryPhoto | null {
    if (!photo.image) return null;

    const { width, height } = photoDimensions(photo);

    return {
        id: photo._id,
        href: photoHref(photo),
        src: imageUrl(photo.image, 1200),
        alt: photo.alt,
        title: photo.title,
        caption: photo.caption,
        year: photo.takenAt
            ? new Date(photo.takenAt).getFullYear()
            : undefined,
        tags: photo.tags ?? [],
        featured: Boolean(photo.featured),
        width,
        height,
    };
}
