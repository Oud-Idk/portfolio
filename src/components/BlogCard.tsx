import Link from "next/link";

import type { Post } from "@/sanity/lib/queries";

export function BlogCard({ post, index }: { post: Post; index: number }) {
    return (
        <li
            key={post._id}
            style={{ animationDelay: `${150 + Math.min(index, 8) * 75}ms` }}
            className="flex items-baseline justify-between gap-4 py-3 motion-reduce:animate-none animate-in fade-in slide-in-from-bottom-4
            fill-mode-backwards border-b"
        >
            <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <Link
                        href={post.slug ? `/blog/${post.slug}` : "/blog"}
                        prefetch={false}
                        className="text-link hover:text-link-hover underline underline-offset-4 decoration-link/40 hover:decoration-link-hover font-medium transition-colors wrap-break-word break-all focus-ring rounded-xs"
                    >
                        {post.title}
                    </Link>
                    {post.featured && (
                        <p className="text-sm font-semibold w-fit text-success ml-2">
                            Featured
                        </p>
                    )}
                </div>
                <p className="text-sm text-muted-foreground">{post.excerpt}</p>
            </div>
            {post.publishedAt && (
                <time
                    dateTime={post.publishedAt}
                    className="shrink-0 text-xs text-muted-foreground"
                >
                    {new Date(post.publishedAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                    })}
                </time>
            )}
        </li>
    );
}
