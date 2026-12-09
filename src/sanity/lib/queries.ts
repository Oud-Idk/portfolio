import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";

import { client } from "./client";

export interface Project {
    _id: string;
    title: string;
    slug?: string;
    summary?: string;
    tags?: string[];
    liveUrl?: string;
    githubUrl?: string;
    thumbnail?: SanityImageSource;
}

export interface ProjectDetail extends Project {
    content?: string;
}

export interface Post {
    _id: string;
    title: string;
    slug?: string;
    excerpt?: string;
    tags?: string[];
    author?: string;
    publishedAt?: string;
    featured?: boolean;
    hidden?: boolean;
    coverImage?: SanityImageSource;
}

export interface PostDetail extends Post {
    content?: string;
}

export interface Photo {
    _id: string;
    slug?: string;
    title: string;
    image?: SanityImageSource;
    alt: string;
    caption?: string;
    description?: string;
    takenAt?: string;
    tags?: string[];
    featured?: boolean;
    aspectRatio?: number;
}

export const POSTS_QUERY = `*[_type == "post" && coalesce(hidden, false) == false] | order(publishedAt desc, _id asc) {
  _id,
  title,
  "slug": slug.current,
  excerpt,
  tags,
  author,
  publishedAt,
  featured,
  coverImage
}`;

export const POST_QUERY = `*[_type == "post" && slug.current == $slug][0] {
  _id,
  title,
  "slug": slug.current,
  excerpt,
  tags,
  author,
  publishedAt,
  featured,
  coverImage,
  content
}`;

const POST_CARD_FIELDS = `_id,
  title,
  "slug": slug.current,
  excerpt,
  tags,
  author,
  publishedAt,
  featured`;

const MAX_PAGE_SIZE = 50;
const MAX_SEARCH_TERMS = 8;
const MAX_SEARCH_TERM_LENGTH = 64;

export interface PostsPage {
    posts: Post[];
    hasMore: boolean;
}

interface PostsPageOptions {
    limit?: number;
    offset?: number;
    query?: string;
}

/**
 * Builds a GROQ clause for the blog search endpoint. Every whitespace-separated
 * term must match at least one field. The filter mirrors the old client-side
 * search; the score ranks title hits above excerpt/author/content hits while
 * keeping hidden posts out of the result set.
 *
 * Tags contribute to matching but aren't scored: `score()` only accepts simple
 * match expressions, and GROQ's array-attribute `match` doesn't work reliably.
 */
function buildSearchQuery(query: string): {
    clause: string;
    scoring: string;
    params: Record<string, string>;
} {
    const terms = query
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, MAX_SEARCH_TERMS)
        .map((term) => `${term.slice(0, MAX_SEARCH_TERM_LENGTH)}*`);

    if (terms.length === 0) return { clause: "", scoring: "", params: {} };

    const params: Record<string, string> = {};
    const filters: string[] = [];
    const scores: string[] = [];

    terms.forEach((term, index) => {
        const key = `term${index}`;
        params[key] = term;

        filters.push(`(
            title match $${key} ||
            excerpt match $${key} ||
            author match $${key} ||
            content match $${key} ||
            count(tags[@ match $${key}]) > 0
        )`);

        scores.push(
            `boost(title match $${key}, 6)`,
            `boost(excerpt match $${key}, 2)`,
            `boost(author match $${key}, 1)`,
            `boost(content match $${key}, 0.5)`,
        );
    });

    return {
        clause: ` && (${filters.join(" && ")})`,
        scoring: ` | score(${scores.join(", ")})`,
        params,
    };
}

export const PROJECTS_QUERY = `*[_type == "project"] | order(_createdAt desc) {
  _id,
  title,
  "slug": slug.current,
  summary,
  tags,
  liveUrl,
  githubUrl,
  thumbnail
}`;

export const PROJECT_QUERY = `*[_type == "project" && slug.current == $slug][0] {
  _id,
  title,
  "slug": slug.current,
  summary,
  tags,
  liveUrl,
  githubUrl,
  thumbnail,
  content
}`;

export const PHOTOS_QUERY = `*[_type == "photo" && defined(image.asset)] | order(coalesce(featured, false) desc, takenAt desc, _createdAt desc, _id asc) {
  _id,
  "slug": slug.current,
  title,
  image,
  alt,
  caption,
  takenAt,
  tags,
  featured,
  "aspectRatio": image.asset->metadata.dimensions.aspectRatio
}`;

export const PHOTO_QUERY = `*[_type == "photo" && (slug.current == $slug || _id == $slug)][0] {
  _id,
  "slug": slug.current,
  title,
  image,
  alt,
  caption,
  description,
  takenAt,
  tags,
  featured,
  "aspectRatio": image.asset->metadata.dimensions.aspectRatio
}`;

const PHOTO_CARD_FIELDS = `_id,
  "slug": slug.current,
  title,
  image,
  alt,
  caption,
  takenAt,
  tags,
  featured,
  "aspectRatio": image.asset->metadata.dimensions.aspectRatio`;

export interface PhotoTagFacet {
    tag: string;
    count: number;
}

export interface PhotoTagFacets {
    tags: PhotoTagFacet[];
    total: number;
}

export interface PhotosPage {
    photos: Photo[];
    hasMore: boolean;
}

interface PhotosPageOptions {
    limit?: number;
    offset?: number;
    query?: string;
    tag?: string;
}

/**
 * Photo counterpart to `buildSearchQuery`. Matches each term against the
 * photo's text fields and tags, and scores title/alt/caption/description hits.
 * Tags are filter-only because `score()` can't reliably match array attributes.
 */
function buildPhotoSearchQuery(query: string): {
    clause: string;
    scoring: string;
    params: Record<string, string>;
} {
    const terms = query
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, MAX_SEARCH_TERMS)
        .map((term) => `${term.slice(0, MAX_SEARCH_TERM_LENGTH)}*`);

    if (terms.length === 0) return { clause: "", scoring: "", params: {} };

    const params: Record<string, string> = {};
    const filters: string[] = [];
    const scores: string[] = [];

    terms.forEach((term, index) => {
        const key = `term${index}`;
        params[key] = term;

        filters.push(`(
            title match $${key} ||
            alt match $${key} ||
            caption match $${key} ||
            description match $${key} ||
            count(tags[@ match $${key}]) > 0
        )`);

        scores.push(
            `boost(title match $${key}, 6)`,
            `boost(alt match $${key}, 4)`,
            `boost(caption match $${key}, 3)`,
            `boost(description match $${key}, 2)`,
        );
    });

    return {
        clause: ` && (${filters.join(" && ")})`,
        scoring: ` | score(${scores.join(", ")})`,
        params,
    };
}

const builder = createImageUrlBuilder(client);

export function imageUrl(source: SanityImageSource, width = 1400): string {
    return builder.image(source).width(width).fit("max").auto("format").url();
}

export async function getProjects(): Promise<Project[]> {
    try {
        return await client.fetch(PROJECTS_QUERY, {}, { next: { revalidate: 60, tags: ["projects"] } });
    } catch (error) {
        console.warn("Could not fetch projects from Sanity:", error);
        return [];
    }
}

export function withFeaturedFirst(posts: Post[]): Post[] {
    return [...posts].sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false));
}

export async function getPosts(): Promise<Post[]> {
    try {
        return await client.fetch(POSTS_QUERY, {}, { next: { revalidate: 60, tags: ["posts"] } });
    } catch (error) {
        console.warn("Could not fetch posts from Sanity:", error);
        return [];
    }
}

/**
 * Fetches one page of visible posts, optionally filtered by a search query.
 * One extra document is requested so callers can detect whether another page
 * exists without a separate count query.
 */
export async function getPostsPage({
    limit = 12,
    offset = 0,
    query = "",
}: PostsPageOptions = {}): Promise<PostsPage> {
    const safeLimit = Math.min(Math.max(Math.trunc(limit) || 12, 1), MAX_PAGE_SIZE);
    const safeOffset = Math.max(Math.trunc(offset) || 0, 0);
    const { clause, scoring, params } = buildSearchQuery(query);
    const end = safeOffset + safeLimit + 1;

    const order = scoring
        ? "_score desc, coalesce(featured, false) desc, publishedAt desc, _id asc"
        : "coalesce(featured, false) desc, publishedAt desc, _id asc";

    const groq = `*[_type == "post" && coalesce(hidden, false) == false${clause}]${scoring} | order(${order}) [$start...$end] {
  ${POST_CARD_FIELDS}
}`;

    const posts = await client.fetch<Post[]>(
        groq,
        { ...params, start: safeOffset, end },
        { next: { revalidate: 60, tags: ["posts"] } },
    );

    return { posts: posts.slice(0, safeLimit), hasMore: posts.length > safeLimit };
}

export async function getPhotos(): Promise<Photo[]> {
    try {
        return await client.fetch(PHOTOS_QUERY, {}, { next: { revalidate: 60, tags: ["photos"] } });
    } catch (error) {
        console.warn("Could not fetch photos from Sanity:", error);
        return [];
    }
}

/**
 * Fetches one page of gallery photos, optionally filtered by a search query
 * and/or an exact tag. Requests one extra document to detect another page.
 */
export async function getPhotosPage({
    limit = 9,
    offset = 0,
    query = "",
    tag = "",
}: PhotosPageOptions = {}): Promise<PhotosPage> {
    const safeLimit = Math.min(Math.max(Math.trunc(limit) || 9, 1), MAX_PAGE_SIZE);
    const safeOffset = Math.max(Math.trunc(offset) || 0, 0);
    const search = buildPhotoSearchQuery(query);
    const end = safeOffset + safeLimit + 1;

    const params: Record<string, string | number> = {
        ...search.params,
        start: safeOffset,
        end,
    };

    let filter = `_type == "photo" && defined(image.asset)`;
    if (tag) {
        filter += ` && $tag in tags`;
        params.tag = tag;
    }
    filter += search.clause;

    const order = search.scoring
        ? "_score desc, coalesce(featured, false) desc, takenAt desc, _createdAt desc, _id asc"
        : "coalesce(featured, false) desc, takenAt desc, _createdAt desc, _id asc";

    const groq = `*[${filter}]${search.scoring} | order(${order}) [$start...$end] {
  ${PHOTO_CARD_FIELDS}
}`;

    const photos = await client.fetch<Photo[]>(
        groq,
        params,
        { next: { revalidate: 60, tags: ["photos"] } },
    );

    return { photos: photos.slice(0, safeLimit), hasMore: photos.length > safeLimit };
}

/**
 * Tag facet counts for the gallery filter chips. Counts deliberately ignore the
 * active search and tag so the chip counts stay stable while browsing.
 */
export async function getPhotoTagFacets(): Promise<PhotoTagFacets> {
    try {
        const rows = await client.fetch<{ tags?: string[] }[]>(
            `*[_type == "photo" && defined(image.asset)]{"tags": tags}`,
            {},
            { next: { revalidate: 60, tags: ["photos"] } },
        );

        const counts = new Map<string, number>();
        for (const row of rows) {
            for (const tag of row.tags ?? []) {
                counts.set(tag, (counts.get(tag) ?? 0) + 1);
            }
        }

        return {
            tags: [...counts.entries()]
                .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
                .map(([tag, count]) => ({ tag, count })),
            total: rows.length,
        };
    } catch (error) {
        console.warn("Could not fetch photo tags from Sanity:", error);
        return { tags: [], total: 0 };
    }
}

export async function getPhoto(slug: string): Promise<Photo | null> {
    try {
        return await client.fetch(PHOTO_QUERY, { slug }, { next: { revalidate: 60, tags: ["photos", `photo:${slug}`] } });
    } catch (error) {
        console.warn(`Could not fetch photo "${slug}" from Sanity:`, error);
        return null;
    }
}

export async function getPost(slug: string): Promise<PostDetail | null> {
    try {
        return await client.fetch(POST_QUERY, { slug }, { next: { revalidate: 60, tags: ["posts", `post:${slug}`] } });
    } catch (error) {
        console.warn(`Could not fetch post "${slug}" from Sanity:`, error);
        return null;
    }
}

export async function getProject(slug: string): Promise<ProjectDetail | null> {
    try {
        return await client.fetch(PROJECT_QUERY, { slug }, { next: { revalidate: 60, tags: ["projects", `project:${slug}`] } });
    } catch (error) {
        console.warn(`Could not fetch project "${slug}" from Sanity:`, error);
        return null;
    }
}