"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BlogCard } from "@/components/BlogCard";

import type { Post } from "@/sanity/lib/queries";

const DEFAULT_PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 350;

interface PostsResponse {
    posts: Post[];
    hasMore: boolean;
}

type LoadError = "reset" | "more" | null;

function isAbortError(error: unknown): boolean {
    return error instanceof DOMException && error.name === "AbortError";
}

async function fetchPosts(
    query: string,
    offset: number,
    limit: number,
    signal?: AbortSignal,
): Promise<PostsResponse> {
    const params = new URLSearchParams({
        offset: String(offset),
        limit: String(limit),
    });
    if (query) params.set("q", query);

    const response = await fetch(`/api/posts?${params.toString()}`, { signal });
    if (!response.ok)
        throw new Error(`Posts request failed with ${response.status}`);

    const data = (await response.json()) as Partial<PostsResponse>;
    if (!Array.isArray(data.posts))
        throw new Error("Posts response was malformed");

    return { posts: data.posts, hasMore: data.hasMore === true };
}

export function BlogExplorer({
    initialPosts,
    initialHasMore,
    pageSize = DEFAULT_PAGE_SIZE,
}: {
    initialPosts: Post[];
    initialHasMore: boolean;
    pageSize?: number;
}) {
    const [query, setQuery] = useState("");
    const [activeQuery, setActiveQuery] = useState("");
    const [posts, setPosts] = useState(initialPosts);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<LoadError>(null);
    const [retryToken, setRetryToken] = useState(0);

    const sentinelRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<AbortController | null>(null);
    const generationRef = useRef(0);
    const loadingRef = useRef(false);
    // `null` means nothing usable is loaded for the active query (e.g. after a
    // failed request), so the next effect run must fetch instead of skipping.
    const loadedQueryRef = useRef<string | null>("");

    // Debounce the input; an empty query resets immediately.
    useEffect(() => {
        const next = query.trim();
        const timer = window.setTimeout(
            () => setActiveQuery(next),
            next ? SEARCH_DEBOUNCE_MS : 0,
        );
        return () => window.clearTimeout(timer);
    }, [query]);

    // Load the first page whenever the committed query changes.
    useEffect(() => {
        if (loadedQueryRef.current === activeQuery) return;

        const generation = ++generationRef.current;
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;

        loadingRef.current = true;
        setLoading(true);
        setError(null);

        fetchPosts(activeQuery, 0, pageSize, controller.signal)
            .then((page) => {
                if (generation !== generationRef.current) return;
                loadedQueryRef.current = activeQuery;
                setPosts(page.posts);
                setHasMore(page.hasMore);
            })
            .catch((requestError) => {
                if (
                    generation !== generationRef.current ||
                    isAbortError(requestError)
                )
                    return;
                loadedQueryRef.current = null;
                setPosts([]);
                setHasMore(false);
                setError("reset");
            })
            .finally(() => {
                if (generation !== generationRef.current) return;
                setLoading(false);
                loadingRef.current = false;
            });

        return () => controller.abort();
    }, [activeQuery, pageSize, retryToken]);

    // Append the next page. Guarded by `loadingRef` so the sentinel, the
    // button, and an in-flight request can never overlap.
    const loadMore = useCallback(async () => {
        if (
            loadingRef.current ||
            !hasMore ||
            loadedQueryRef.current !== activeQuery
        )
            return;

        const generation = generationRef.current;
        const controller = new AbortController();
        controllerRef.current = controller;

        loadingRef.current = true;
        setLoading(true);
        setError(null);

        try {
            const page = await fetchPosts(
                activeQuery,
                posts.length,
                pageSize,
                controller.signal,
            );
            if (generation !== generationRef.current) return;
            setPosts((current) => {
                const seen = new Set(current.map((post) => post._id));
                return [
                    ...current,
                    ...page.posts.filter((post) => !seen.has(post._id)),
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
    }, [activeQuery, hasMore, pageSize, posts.length]);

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
            { rootMargin: "600px 0px" },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [error, hasMore, loadMore]);

    useEffect(() => () => controllerRef.current?.abort(), []);

    const firstLoad = loading && posts.length === 0;

    return (
        <div className="flex flex-col gap-6">
            <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search posts…"
                aria-label="Search blog posts"
                className="max-w-md"
            />

            {error === "reset" && posts.length === 0 ? (
                <div className="flex flex-col items-start gap-2">
                    <p className="text-sm text-muted-foreground">
                        Couldn&apos;t load posts.
                    </p>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRetryToken((token) => token + 1)}
                    >
                        Try again
                    </Button>
                </div>
            ) : firstLoad ? (
                <p className="text-sm text-muted-foreground">
                    {activeQuery ? "Searching…" : "Loading posts…"}
                </p>
            ) : posts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {activeQuery
                        ? `No results for “${activeQuery}”.`
                        : "No posts yet. Check back soon."}
                </p>
            ) : (
                <>
                    <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
                        {posts.map((post, index) => (
                            <BlogCard
                                key={post._id}
                                post={post}
                                index={index}
                            />
                        ))}
                    </div>

                    {hasMore ? (
                        <div className="flex flex-col items-center gap-2 py-4">
                            {error === "more" && (
                                <p className="text-sm text-muted-foreground">
                                    Couldn&apos;t load more posts.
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
                {loading
                    ? activeQuery
                        ? "Searching posts…"
                        : "Loading posts…"
                    : ""}
            </p>
        </div>
    );
}
