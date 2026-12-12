import { getPostsPage } from "@/sanity/lib/queries";

import { BackLink } from "@/components/BackLink";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BlogExplorer } from "@/components/BlogExplorer";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { ArrowUpRight, Rss } from "lucide-react";
import { MarkdownRenderer } from "@oud-idk/markdown";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Blog",
    description: "Writing on software, web development, and things I learn.",
};

const PAGE_SIZE = 12;

export default async function BlogPage() {
    const initialPage = await getPostsPage({ limit: PAGE_SIZE }).catch(
        (error) => {
            console.warn("Could not fetch posts from Sanity:", error);
            return { posts: [], hasMore: false };
        },
    );

    return (
        <div className="min-h-screen text-foreground antialiased">
            <main className="mx-auto flex flex-col gap-8">
                <BackLink href="/">Home</BackLink>

                <header className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        Blog
                    </h1>
                    <p className="text-lg leading-relaxed text-muted-foreground">
                        Writing on software, web development, and things I
                        learn.
                    </p>
                    <div className="flex flex-row items-center gap-4">
                        <a
                            href="https://oud-idk.dev/atom.xml"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ variant: "outline" })}
                        >
                            <Rss /> <ArrowUpRight />
                        </a>
                        {await MarkdownRenderer({
                            content: "Or go to `https://oud-idk.dev/atom.xml`",
                            className: "-my-4",
                        })}
                    </div>
                </header>

                <Separator />

                <BlogExplorer
                    initialPosts={initialPage.posts}
                    initialHasMore={initialPage.hasMore}
                    pageSize={PAGE_SIZE}
                />

                <Separator />

                <NewsletterSignup />
            </main>
        </div>
    );
}
