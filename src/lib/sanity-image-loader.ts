import type { ImageLoaderProps } from "next/image";

/**
 * next/image loader backed by Sanity's CDN.
 *
 * `imageUrl()` in `src/sanity/lib/queries.ts` already produces a cdn.sanity.io
 * URL. Rewriting its width/quality here keeps Next's `sizes` and responsive
 * `srcset` intact without paying for a second image-optimization service.
 */
export default function sanityImageLoader({
    src,
    width,
    quality,
}: ImageLoaderProps): string {
    const url = new URL(src);
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", String(quality ?? 75));
    url.searchParams.set("auto", "format");
    url.searchParams.set("fit", "max");
    return url.toString();
}
