import Link from "next/link";
import { buttonVariants } from "./ui/button";
import { Card } from "./ui/card";
import { getPosts, withFeaturedFirst } from "@/sanity/lib/queries";

export const BlogPosts = async () => {
    const recentPosts = withFeaturedFirst(await getPosts()).slice(0, 10);

    return (
        <section className="flex flex-col defer-section">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold tracking-tight">
                    Recent Blogs
                </h2>

                <Link
                    href="/blog"
                    prefetch={false}
                    className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                    All posts -&gt;
                </Link>
            </div>

            {recentPosts.length === 0 ? (
                <Card className="border-dashed p-10 text-center bg-transparent">
                    <p className="text-sm text-muted-foreground">
                        No posts yet. Check back soon.
                    </p>
                </Card>
            ) : (
                <ul className="flex flex-col divide-y divide-border">
                    {recentPosts.map((post) => (
                        <li
                            key={post._id}
                            className="flex items-baseline justify-between gap-4 py-3"
                        >
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                                <Link
                                    href={
                                        post.slug
                                            ? `/blog/${post.slug}`
                                            : "/blog"
                                    }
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
                            {post.publishedAt && (
                                <time
                                    dateTime={post.publishedAt}
                                    className="shrink-0 text-xs text-muted-foreground"
                                >
                                    {new Date(
                                        post.publishedAt,
                                    ).toLocaleDateString("en-US", {
                                        year: "numeric",
                                        month: "short",
                                        day: "numeric",
                                    })}
                                </time>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};
