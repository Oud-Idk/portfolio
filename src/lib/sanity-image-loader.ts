import type { ImageLoaderProps } from "next/image";

/**
 * next/image loader backed by Sanity's CDN.
 *
 * `imageUrl()` in `src/sanity/lib/queries.ts` already produces a cdn.sanity.io
 * URL. Rewriting its width/quality here keeps Next's `sizes` and responsive
 * `srcset` intact without paying for a second image-optimization service.
 *
 * Anything that isn't a Sanity CDN URL — e.g. a local asset from `public/`
 * like `/chonky-boi.png` — passes through untouched: it has no width/quality
 * params to rewrite, and `new URL(src)` would throw on a relative path.
 */
export default function sanityImageLoader({
    src,
    width,
    quality,
}: ImageLoaderProps): string {
    let url: URL;
    try {
        url = new URL(src);
    } catch {
        return src;
    }
    if (url.hostname !== "cdn.sanity.io") return src;
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", String(quality ?? 75));
    url.searchParams.set("auto", "format");
    url.searchParams.set("fit", "max");
    return url.toString();
}
