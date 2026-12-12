"use client";

import Image from "next/image";
import Link from "next/link";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { MasonryGrid } from "@egjs/react-grid";
import { Camera, Star } from "lucide-react";

import type { GalleryPhoto } from "@/lib/photography";
import type {
    PhotoOrientation,
    PhotoSort,
    PhotoTagMode,
} from "@/lib/photo-filters";
import type { PhotoFacets } from "@/sanity/lib/queries";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Separator } from "./ui/separator";

const ALL_ROLLS = "All rolls";
const DEFAULT_PAGE_SIZE = 9;
const SEARCH_DEBOUNCE_MS = 350;

const ORIENTATION_LABELS: Record<PhotoOrientation, string> = {
    portrait: "Portrait",
    landscape: "Landscape",
    square: "Square",
};

interface PhotosResponse {
    photos: GalleryPhoto[];
    hasMore: boolean;
}

interface PhotoFilters {
    query: string;
    tags: string[];
    tagMode: PhotoTagMode;
    orientation: PhotoOrientation | "";
    featuredOnly: boolean;
    year: number | "";
    sort: PhotoSort;
}

const DEFAULT_FILTERS: PhotoFilters = {
    query: "",
    tags: [],
    tagMode: "any",
    orientation: "",
    featuredOnly: false,
    year: "",
    sort: "curated",
};

/** Stable identity for a filter combination, used to skip duplicate loads. */
function buildRequestKey(filters: PhotoFilters): string {
    return JSON.stringify([
        filters.query,
        [...filters.tags].sort(),
        filters.tagMode,
        filters.orientation,
        filters.featuredOnly,
        filters.year,
        filters.sort,
    ]);
}

type LoadError = "reset" | "more" | null;

function isAbortError(error: unknown): boolean {
    return error instanceof DOMException && error.name === "AbortError";
}

async function fetchPhotos({
    query,
    tags,
    tagMode,
    orientation,
    featuredOnly,
    year,
    sort,
    offset,
    limit,
    signal,
}: PhotoFilters & {
    offset: number;
    limit: number;
    signal?: AbortSignal;
}): Promise<PhotosResponse> {
    const params = new URLSearchParams({
        offset: String(offset),
        limit: String(limit),
    });
    if (query) params.set("q", query);
    if (orientation) params.set("orientation", orientation);
    if (featuredOnly) params.set("featured", "1");
    if (year !== "") params.set("year", String(year));
    if (sort !== "curated") params.set("sort", sort);
    if (tags.length > 0) {
        for (const tag of tags) params.append("tag", tag);
        if (tagMode === "all") params.set("match", "all");
    }

    const response = await fetch(`/api/photos?${params.toString()}`, {
        signal,
    });
    if (!response.ok)
        throw new Error(`Photos request failed with ${response.status}`);

    const data = (await response.json()) as Partial<PhotosResponse>;
    if (!Array.isArray(data.photos))
        throw new Error("Photos response was malformed");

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
            for (const query of queries)
                query.removeEventListener("change", update);
        };
    }, []);

    return columns;
}

export function PhotoGallery({
    initialPhotos,
    initialHasMore,
    facets,
    pageSize = DEFAULT_PAGE_SIZE,
}: {
    initialPhotos: GalleryPhoto[];
    initialHasMore: boolean;
    facets: PhotoFacets;
    pageSize?: number;
}) {
    const [query, setQuery] = useState("");
    const [activeQuery, setActiveQuery] = useState("");
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [tagMode, setTagMode] = useState<PhotoTagMode>("any");
    const [orientation, setOrientation] = useState<PhotoOrientation | "">("");
    const [featuredOnly, setFeaturedOnly] = useState(false);
    const [year, setYear] = useState<number | "">("");
    const [sort, setSort] = useState<PhotoSort>("curated");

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

    const filters = useMemo<PhotoFilters>(
        () => ({
            query: activeQuery,
            tags: selectedTags,
            tagMode,
            orientation,
            featuredOnly,
            year,
            sort,
        }),
        [
            activeQuery,
            selectedTags,
            tagMode,
            orientation,
            featuredOnly,
            year,
            sort,
        ],
    );
    const requestKey = buildRequestKey(filters);
    // `null` means nothing usable is loaded for the active filters (e.g. after
    // a failed request), so the next effect run must fetch instead of skipping.
    const loadedKeyRef = useRef<string | null>(
        buildRequestKey(DEFAULT_FILTERS),
    );

    const hasActiveFilters =
        selectedTags.length > 0 ||
        Boolean(orientation) ||
        featuredOnly ||
        year !== "";

    // Debounce the search input; an empty query resets immediately.
    useEffect(() => {
        const next = query.trim();
        const timer = window.setTimeout(
            () => setActiveQuery(next),
            next ? SEARCH_DEBOUNCE_MS : 0,
        );
        return () => window.clearTimeout(timer);
    }, [query]);

    // Load the first page whenever any committed filter changes.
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
            ...filters,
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
                if (
                    generation !== generationRef.current ||
                    isAbortError(requestError)
                )
                    return;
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
    }, [filters, pageSize, requestKey, retryToken]);

    // Append the next page. Guarded by `loadingRef` so the sentinel, the button,
    // and an in-flight request can never overlap.
    const loadMore = useCallback(async () => {
        if (
            loadingRef.current ||
            !hasMore ||
            loadedKeyRef.current !== requestKey
        )
            return;

        const generation = generationRef.current;
        const controller = new AbortController();
        controllerRef.current = controller;

        loadingRef.current = true;
        setLoading(true);
        setError(null);

        try {
            const page = await fetchPhotos({
                ...filters,
                offset: photos.length,
                limit: pageSize,
                signal: controller.signal,
            });
            if (generation !== generationRef.current) return;
            setPhotos((current) => {
                const seen = new Set(current.map((photo) => photo.id));
                return [
                    ...current,
                    ...page.photos.filter((photo) => !seen.has(photo.id)),
                ];
            });
            setHasMore(page.hasMore);
        } catch (requestError) {
            if (
                generation === generationRef.current &&
                !isAbortError(requestError)
            ) {
                setError("more");
            }
        } finally {
            if (generation === generationRef.current) {
                setLoading(false);
                loadingRef.current = false;
            }
        }
    }, [requestKey, filters, hasMore, pageSize, photos.length]);

    // Trigger the next page when the sentinel approaches the viewport. Pause
    // automatic retries after a failure; the button stays available.
    useEffect(() => {
        const node = sentinelRef.current;
        if (!node || !hasMore || error === "more") return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting))
                    void loadMore();
            },
            { rootMargin: "800px 0px" },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [error, hasMore, loadMore]);

    useEffect(() => () => controllerRef.current?.abort(), []);

    function toggleTag(tag: string) {
        setSelectedTags((current) =>
            current.includes(tag)
                ? current.filter((selected) => selected !== tag)
                : [...current, tag],
        );
    }

    function clearAll() {
        setQuery("");
        setActiveQuery("");
        setSelectedTags([]);
        setTagMode("any");
        setOrientation("");
        setFeaturedOnly(false);
        setYear("");
        setSort("curated");
    }

    const columnCount = Math.min(columns, Math.max(photos.length, 1));
    const firstLoad = loading && photos.length === 0;
    const loadingLabel = activeQuery ? "Searching photos…" : "Loading photos…";

    return (
        <section
            aria-label="Photo gallery"
            className="flex flex-col gap-6 overflow-visible"
        >
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search photos…"
                        aria-label="Search photos"
                        className="max-w-md"
                    />

                    <div className="flex items-center gap-2 sm:ml-auto">
                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearAll}
                            >
                                Clear filters
                            </Button>
                        )}
                        <label
                            htmlFor="photo-sort"
                            className="font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground"
                        >
                            Sort
                        </label>
                        <select
                            id="photo-sort"
                            value={sort}
                            onChange={(event) =>
                                setSort(event.target.value as PhotoSort)
                            }
                            className="focus-ring h-8 rounded-md border border-border bg-surface px-2.5 text-sm text-foreground transition-colors hover:bg-surface-elevated"
                        >
                            <option value="curated">
                                {activeQuery ? "Best match" : "Curated"}
                            </option>
                            <option value="newest">Newest first</option>
                            <option value="oldest">Oldest first</option>
                            <option value="title">Title A–Z</option>
                        </select>
                    </div>
                </div>

                {facets.tags.length > 0 && (
                    <div
                        role="group"
                        aria-label="Filter photos by tag"
                        className="flex flex-wrap items-center gap-2"
                    >
                        <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
                            Tags
                        </span>

                        <FilterChip
                            label={ALL_ROLLS}
                            count={facets.total}
                            active={selectedTags.length === 0}
                            onClick={() => setSelectedTags([])}
                        />

                        {facets.tags.map(({ tag, count }) => (
                            <FilterChip
                                key={tag}
                                label={`#${tag}`}
                                count={count}
                                active={selectedTags.includes(tag)}
                                onClick={() => toggleTag(tag)}
                            />
                        ))}

                        {selectedTags.length > 1 && (
                            <div
                                role="group"
                                aria-label="Match photos with any or all selected tags"
                                className="flex items-center gap-0.5 rounded-full border border-border bg-surface p-0.5"
                            >
                                {(["any", "all"] as const).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        aria-pressed={tagMode === mode}
                                        onClick={() => setTagMode(mode)}
                                        className={cn(
                                            "focus-ring rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                                            tagMode === mode
                                                ? "bg-foreground text-background"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        {mode === "any"
                                            ? "Any tag"
                                            : "All tags"}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {facets.orientations.length > 0 && (
                    <div
                        role="group"
                        aria-label="Filter photos by orientation"
                        className="flex flex-wrap items-center gap-2"
                    >
                        <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
                            Orientation
                        </span>

                        <FilterChip
                            label="Any"
                            count={facets.total}
                            active={orientation === ""}
                            onClick={() => setOrientation("")}
                        />

                        {facets.orientations.map((facet) => (
                            <FilterChip
                                key={facet.orientation}
                                label={ORIENTATION_LABELS[facet.orientation]}
                                count={facet.count}
                                active={orientation === facet.orientation}
                                onClick={() =>
                                    setOrientation((current) =>
                                        current === facet.orientation
                                            ? ""
                                            : facet.orientation,
                                    )
                                }
                            />
                        ))}
                    </div>
                )}

                {(facets.featured > 0 || facets.years.length > 1) && (
                    <div className="flex flex-wrap items-center gap-2">
                        {facets.featured > 0 && (
                            <FilterChip
                                label="Featured only"
                                count={facets.featured}
                                active={featuredOnly}
                                onClick={() =>
                                    setFeaturedOnly((current) => !current)
                                }
                            />
                        )}

                        {facets.years.length > 1 && (
                            <label className="flex items-center gap-2">
                                <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
                                    Year
                                </span>
                                <select
                                    value={year}
                                    onChange={(event) =>
                                        setYear(
                                            event.target.value
                                                ? Number(event.target.value)
                                                : "",
                                        )
                                    }
                                    className="focus-ring h-8 rounded-full border border-border bg-surface px-3 text-xs text-foreground transition-colors hover:bg-surface-elevated"
                                >
                                    <option value="">All years</option>
                                    {facets.years.map((facet) => (
                                        <option
                                            key={facet.year}
                                            value={facet.year}
                                        >
                                            {facet.year} ({facet.count})
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}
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
                <p className="text-sm text-muted-foreground">{loadingLabel}</p>
            ) : photos.length === 0 ? (
                <EmptyCard>
                    <Camera
                        aria-hidden="true"
                        className="mx-auto mb-3 size-6 text-muted-foreground"
                    />
                    <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
                        {activeQuery
                            ? `No photos match “${activeQuery}”${
                                  hasActiveFilters ? " with these filters" : ""
                              }. Try another search.`
                            : hasActiveFilters
                              ? "No photos match these filters. Try clearing one."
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
                {loading ? loadingLabel : ""}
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
