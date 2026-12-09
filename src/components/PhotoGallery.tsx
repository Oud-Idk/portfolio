"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { MasonryGrid } from "@egjs/react-grid";
import { Camera, Star } from "lucide-react";

import type { GalleryPhoto } from "@/lib/photography";
import type { PhotoTagFacet } from "@/sanity/lib/queries";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Separator } from "./ui/separator";

const ALL_ROLLS = "All rolls";
const DEFAULT_PAGE_SIZE = 9;
const SEARCH_DEBOUNCE_MS = 350;

interface PhotosResponse {
    photos: GalleryPhoto[];
    hasMore: boolean;
}

type LoadError = "reset" | "more" | null;

function isAbortError(error: unknown): boolean {
    return error instanceof DOMException && error.name === "AbortError";
}

async function fetchPhotos({
    query,
    tag,
    offset,
    limit,
    signal,
}: {
    query: string;
    tag: string;
    offset: number;
    limit: number;
    signal?: AbortSignal;
}): Promise<PhotosResponse> {
    const params = new URLSearchParams({
        offset: String(offset),
        limit: String(limit),
    });
    if (query) params.set("q", query);
    if (tag) params.set("tag", tag);

    const response = await fetch(`/api/photos?${params.toString()}`, { signal });
    if (!response.ok) throw new Error(`Photos request failed with ${response.status}`);

    const data = (await response.json()) as Partial<PhotosResponse>;
    if (!Array.isArray(data.photos)) throw new Error("Photos response was malformed");

    return { photos: data.photos, hasMore: data.hasMore === true };
}

/** Roughly matches the gallery's single/dual/triple-column breakpoints. */
function getColumnCount() {
    if (typeof window === "undefined") return 1;
    if (window.matchMedia("(min-width: 1024px)").matches) return 3;
    if (window.matchMedia("(min-width: 640px)").matches) return 2;
    return 1;
}

function useMasonryColumns() {
    const [columns, setColumns] = useState(getColumnCount);

    useEffect(() => {
        const queries = [
            window.matchMedia("(min-width: 640px)"),
            window.matchMedia("(min-width: 1024px)"),
        ];
        const update = () => setColumns(getColumnCount());

        update();
        for (const query of queries) query.addEventListener("change", update);

        return () => {
            for (const query of queries) query.removeEventListener("change", update);
        };
    }, []);

    return columns;
}

export function PhotoGallery({
    initialPhotos,
    initialHasMore,
    tags,
    totalPhotos,
    pageSize = DEFAULT_PAGE_SIZE,
}: {
    initialPhotos: GalleryPhoto[];
    initialHasMore: boolean;
    tags: PhotoTagFacet[];
    totalPhotos: number;
    pageSize?: number;
}) {
    const [query, setQuery] = useState("");
    const [activeQuery, setActiveQuery] = useState("");
    const [activeTag, setActiveTag] = useState(ALL_ROLLS);
    const [photos, setPhotos] = useState(initialPhotos);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<LoadError>(null);
    const [retryToken, setRetryToken] = useState(0);
    const [ready, setReady] = useState(false);

    const columns = useMasonryColumns();
    const sentinelRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<AbortController | null>(null);
    const generationRef = useRef(0);
    const loadingRef = useRef(false);

    const requestKey = `${activeTag}\n${activeQuery}`;
    // `null` means nothing usable is loaded for the active filters (e.g. after
    // a failed request), so the next effect run must fetch instead of skipping.
    const loadedKeyRef = useRef<string | null>(`${ALL_ROLLS}\n`);

    // Debounce the search input; an empty query resets immediately.
    useEffect(() => {
        const next = query.trim();
        const timer = window.setTimeout(
            () => setActiveQuery(next),
            next ? SEARCH_DEBOUNCE_MS : 0,
        );
        return () => window.clearTimeout(timer);
    }, [query]);

    // Load the first page whenever the committed search or tag changes.
    useEffect(() => {
        if (loadedKeyRef.current === requestKey) return;

        const generation = ++generationRef.current;
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;

        loadingRef.current = true;
        setLoading(true);
        setError(null);

        fetchPhotos({
            query: activeQuery,
            tag: activeTag === ALL_ROLLS ? "" : activeTag,
            offset: 0,
            limit: pageSize,
            signal: controller.signal,
        })
            .then((page) => {
                if (generation !== generationRef.current) return;
                loadedKeyRef.current = requestKey;
                setPhotos(page.photos);
                setHasMore(page.hasMore);
            })
            .catch((requestError) => {
                if (generation !== generationRef.current || isAbortError(requestError)) return;
                loadedKeyRef.current = null;
                setPhotos([]);
                setHasMore(false);
                setError("reset");
            })
            .finally(() => {
                if (generation !== generationRef.current) return;
                setLoading(false);
                loadingRef.current = false;
            });

        return () => controller.abort();
    }, [activeQuery, activeTag, pageSize, requestKey, retryToken]);

    // Append the next page. Guarded by `loadingRef` so the sentinel, the button,
    // and an in-flight request can never overlap.
    const loadMore = useCallback(async () => {
        if (loadingRef.current || !hasMore || loadedKeyRef.current !== requestKey) return;

        const generation = generationRef.current;
        const controller = new AbortController();
        controllerRef.current = controller;

        loadingRef.current = true;
        setLoading(true);
        setError(null);

        try {
            const page = await fetchPhotos({
                query: activeQuery,
                tag: activeTag === ALL_ROLLS ? "" : activeTag,
                offset: photos.length,
                limit: pageSize,
                signal: controller.signal,
            });
            if (generation !== generationRef.current) return;
            setPhotos((current) => {
                const seen = new Set(current.map((photo) => photo.id));
                return [...current, ...page.photos.filter((photo) => !seen.has(photo.id))];
            });
            setHasMore(page.hasMore);
        } catch (requestError) {
            if (generation === generationRef.current && !isAbortError(requestError)) {
                setError("more");
            }
        } finally {
            if (generation === generationRef.current) {
                setLoading(false);
                loadingRef.current = false;
            }
        }
    }, [activeQuery, activeTag, hasMore, pageSize, photos.length, requestKey]);

    // Trigger the next page when the sentinel approaches the viewport. Pause
    // automatic retries after a failure; the button stays available.
    useEffect(() => {
        const node = sentinelRef.current;
        if (!node || !hasMore || error === "more") return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) void loadMore();
            },
            { rootMargin: "800px 0px" },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [error, hasMore, loadMore]);

    useEffect(() => () => controllerRef.current?.abort(), []);

    const columnCount = Math.min(columns, Math.max(photos.length, 1));
    const firstLoad = loading && photos.length === 0;

    return (
        <section aria-label="Photo gallery" className="flex flex-col gap-6 overflow-visible">
            <div className="flex flex-col gap-3">
                <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search photos…"
                    aria-label="Search photos"
                    className="max-w-md"
                />

                {tags.length > 0 && (
                    <div
                        role="group"
                        aria-label="Filter photos by tag"
                        className="flex flex-wrap items-center gap-2"
                    >
                        <span>Tags</span>

                        <FilterChip
                            label={ALL_ROLLS}
                            count={totalPhotos}
                            active={activeTag === ALL_ROLLS}
                            onClick={() => setActiveTag(ALL_ROLLS)}
                        />

                        {tags.map(({ tag, count }) => (
                            <FilterChip
                                key={tag}
                                label={`#${tag}`}
                                count={count}
                                active={activeTag === tag}
                                onClick={() => setActiveTag(tag)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {error === "reset" && photos.length === 0 ? (
                <EmptyCard>
                    <Camera
                        aria-hidden="true"
                        className="mx-auto mb-3 size-6 text-muted-foreground"
                    />
                    <p className="mx-auto mb-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                        Couldn&apos;t load photos.
                    </p>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRetryToken((token) => token + 1)}
                    >
                        Try again
                    </Button>
                </EmptyCard>
            ) : firstLoad ? (
                <p className="text-sm text-muted-foreground">
                    {activeQuery ? "Searching photos…" : "Loading photos…"}
                </p>
            ) : photos.length === 0 ? (
                <EmptyCard>
                    <Camera
                        aria-hidden="true"
                        className="mx-auto mb-3 size-6 text-muted-foreground"
                    />
                    <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
                        {activeQuery
                            ? `No photos match “${activeQuery}”. Try another search.`
                            : activeTag !== ALL_ROLLS
                              ? "Nothing on this roll yet. Try another tag, or check back after the next walk."
                              : "No photos yet. Mostly because Oud has social anxiety and can't ask people to pose."}
                    </p>
                </EmptyCard>
            ) : (
                <>
                    <MasonryGrid
                        gap={16}
                        column={columnCount}
                        align="stretch"
                        useResizeObserver
                        observeChildren
                        onRenderComplete={() => setReady(true)}
                        className={cn(
                            "grid w-full grid-cols-1 items-start gap-4 overflow-visible sm:grid-cols-2 lg:grid-cols-3",
                            ready ? "visible" : "invisible",
                        )}
                    >
                        {photos.map((photo, index) => (
                            <Link
                                href={photo.href}
                                prefetch={false}
                                style={{
                                    animationDelay: `${150 + Math.min(index, 8) * 75}ms`,
                                }}
                                className={cn(
                                    "group block focus-ring w-full rounded-2xl bg-surface p-2.5 pb-3 border-3 border-border transition duration-300 ease-out",
                                    "hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 hover:border-foreground",
                                    "motion-reduce:hover:border-border hover:shadow-foreground",
                                    "hover:shadow-[0px_0px_34px_-15px_rgba(0,0,0,0.1)] motion-reduce:hover:shadow-md motion-reduce:hover:shadow-background",
                                    "shadow-md shadow-background",
                                    photo.featured ? "border-brand/50" : "",
                                    ready &&
                                        "animate-in fade-in slide-in-from-bottom-4 fill-mode-backwards motion-reduce:animate-none",
                                )}
                                key={photo.id}
                            >
                                <div className="relative overflow-hidden rounded-xl">
                                    <Image
                                        src={photo.src}
                                        alt={photo.alt}
                                        width={photo.width}
                                        height={photo.height}
                                        priority={index === 0}
                                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                        className="h-auto w-full transition-transform duration-500 ease-out motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                                    />

                                    {photo.featured && (
                                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#201c17] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em]">
                                            <Star
                                                aria-hidden="true"
                                                className="size-3 fill-current"
                                            />
                                            featured
                                        </span>
                                    )}
                                </div>

                                <figcaption className="px-0.5 pt-2.5">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span className="truncate font-semibold">
                                            {photo.title}
                                        </span>
                                        {photo.year && (
                                            <span className="shrink-0 font-mono">
                                                {photo.year}
                                            </span>
                                        )}
                                    </div>

                                    {photo.caption && (
                                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                            {photo.caption}
                                        </p>
                                    )}
                                    <Separator className="mt-2" />
                                    {photo.tags.length > 0 && (
                                        <ul className="mt-2 flex flex-wrap gap-x-2 gap-y-1 font-mono text-xs text-muted-foreground">
                                            {photo.tags.map((tag) => (
                                                <li key={tag}>#{tag}</li>
                                            ))}
                                        </ul>
                                    )}
                                </figcaption>
                            </Link>
                        ))}
                    </MasonryGrid>

                    {hasMore ? (
                        <div className="flex flex-col items-center gap-2 py-4">
                            {error === "more" && (
                                <p className="text-sm text-muted-foreground">
                                    Couldn&apos;t load more photos.
                                </p>
                            )}
                            <div ref={sentinelRef}>
                                <Button
                                    variant="outline"
                                    onClick={() => void loadMore()}
                                    disabled={loading}
                                >
                                    {loading
                                        ? "Loading…"
                                        : error === "more"
                                          ? "Try again"
                                          : "Load more"}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <p className="py-4 text-center text-sm text-muted-foreground">
                            You&apos;ve reached the end.
                        </p>
                    )}
                </>
            )}

            <p role="status" aria-live="polite" className="sr-only">
                {loading ? (activeQuery ? "Searching photos…" : "Loading photos…") : ""}
            </p>
        </section>
    );
}

function EmptyCard({ children }: { children: ReactNode }) {
    return (
        <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-10 text-center">
            {children}
        </div>
    );
}

interface FilterChipProps {
    label: string;
    count: number;
    active: boolean;
    onClick: () => void;
}

function FilterChip({ label, count, active, onClick }: FilterChipProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                "focus-ring rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150",
                active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-muted-foreground hover:bg-surface-elevated hover:text-foreground",
            )}
        >
            {label}
            <span
                className={cn(
                    "ml-1.5 font-mono",
                    active ? "opacity-70" : "opacity-60",
                )}
            >
                {count}
            </span>
        </button>
    );
}
