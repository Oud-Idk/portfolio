"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BlogCard } from "@/components/BlogCard";
import { usePagination } from "@/lib/usePagination";

import type { Post } from "@/sanity/lib/queries";

const DEFAULT_PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 350;

interface PostsResponse {
    posts: Post[];
    hasMore: boolean;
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
    // Debounce the input; an empty query resets immediately.
    useEffect(() => {
        const next = query.trim();
        const timer = window.setTimeout(
            () => setActiveQuery(next),
            next ? SEARCH_DEBOUNCE_MS : 0,
        );
        return () => window.clearTimeout(timer);
    }, [query]);

    const {
        items: posts,
        hasMore,
        loading,
        error,
        retry,
        loadMore,
        sentinelRef,
    } = usePagination<Post>({
        key: activeQuery,
        initialItems: initialPosts,
        initialHasMore,
        pageSize,
        getId: (post) => post._id,
        fetchPage: async (offset, limit, signal) => {
            const page = await fetchPosts(activeQuery, offset, limit, signal);
            return { items: page.posts, hasMore: page.hasMore };
        },
    });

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
                    <Button variant="outline" size="sm" onClick={retry}>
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
