"use client";

import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { BlogCard } from "@/components/BlogCard";

import type { Post } from "@/sanity/lib/queries";

/**
 * Search runs over the posts already fetched for the page. For a personal blog
 * this is cheaper and simpler than keeping a separate search service in sync.
 * Every term must match at least one field; title hits rank above tags/excerpt.
 */
function searchPosts(posts: Post[], query: string): Post[] {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return posts;

    const scored: { post: Post; score: number }[] = [];

    for (const post of posts) {
        const title = (post.title ?? "").toLowerCase();
        const excerpt = (post.excerpt ?? "").toLowerCase();
        const tags = (post.tags ?? []).join(" ").toLowerCase();
        const author = (post.author ?? "").toLowerCase();

        let score = 0;
        let matched = true;

        for (const term of terms) {
            let termScore = 0;
            if (title.includes(term)) termScore += 5;
            if (title.startsWith(term)) termScore += 3;
            if (tags.includes(term)) termScore += 3;
            if (excerpt.includes(term)) termScore += 2;
            if (author.includes(term)) termScore += 1;

            if (termScore === 0) {
                matched = false;
                break;
            }
            score += termScore;
        }

        if (matched) scored.push({ post, score });
    }

    return scored.sort((a, b) => b.score - a.score).map((entry) => entry.post);
}

export function BlogExplorer({ posts }: { posts: Post[] }) {
    const [query, setQuery] = useState("");
    const searchedQuery = query.trim();
    const results = useMemo(() => searchPosts(posts, searchedQuery), [posts, searchedQuery]);

    return (
        <div className="flex flex-col gap-6">
            <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search posts…"
                aria-label="Search blog posts"
                className="max-w-md"
            />

            {posts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No posts yet. Check back soon.</p>
            ) : searchedQuery && results.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    No results for “{searchedQuery}”.
                </p>
            ) : (
                <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
                    {results.map((post, index) => (
                        <BlogCard key={post._id} post={post} index={index} />
                    ))}
                </div>
            )}
        </div>
    );
}
