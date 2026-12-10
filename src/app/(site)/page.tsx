import Link from "next/link";
import { getProjects, getPosts, withFeaturedFirst } from "@/sanity/lib/queries";

import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import { ProjectCard } from "@/components/ProjectCard";
import { MarkdownRenderer } from "@oud-idk/markdown";
import { TypingQuote } from "@/components/TypingQuote";
import { ArrowUpRight } from "lucide-react";
import { SiBluesky, SiGithub, SiInstagram, SiTelegram, SiX, SiYoutube } from "@icons-pack/react-simple-icons";
import { cn } from "@/lib/utils";

const mainContent = `
## Full-Stack Developer

I make high-performance web applications with emphasis on reliability, durability, accessibility, speed.

Most web applications are filled with needless complexity and distracting elements, leading to slow loading times, reduced performance, and accessibility issues, which doesn't retain users, and therefore, leads to lost revenue. My approach is **pragmatic**: simple enough to be universal while elegant enough to keep users hooked.
`;

const otherContent = `
### Values
- **Speed & Performance**. A fast website retains more users.
- **Universal Accessibility**. A great product should be usable by everyone.
- **Clean, Maintainable Architecture**. I prioritize clear and dependable code over fragile, 'smart' shortcuts.
- **Reliable**: Graceful failure handling.

## Technical Competencies

- **Frontend Development:** React, Next.js, TypeScript, Tailwind CSS, Component Systems
- **Backend & Data Architecture:** Node.js, Rust, PostgreSQL, MongoDB, RESTful & GraphQL APIs
- **Content Management & Workflow:** Sanity CMS, Git, Linux Environments

## The Approach

> *"Simplicity is prerequisite for reliability."* - Edsger W. Dijkstra

The best software doesn’t show off. The best one simply works. Whether that means a dashboard, a company profile, or a portfolio, my goal is to deliver intuitive tools that respect your users' time.
`

export default async function Home() {
    const projects = await getProjects();
    const recentPosts = withFeaturedFirst(await getPosts()).slice(0, 10);

    return (
        <div className="min-h-screen text-foreground antialiased">
            <div className="pointer-events-none absolute top-0 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 w-full blur-[90px] h-10 bg-primary/40" />

            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-70
                bg-[radial-gradient(var(--color-border)_1px,transparent_1px)]
                bg-size-[16px_16px]
                mask-[radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)]"
            />
            <main className="mx-auto flex flex-col gap-8">
                <section className="flex flex-col items-start gap-2">
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        Hi, I&apos;m Dayton Glenn Japaryo.
                    </h1>

                    <TypingQuote />

                    <div className="flex flex-col items-center sm:flex-row sm:items-center sm:w-fit w-full gap-2">
                        <div className="shrink-0 w-full sm:w-fit flex flex-col gap-2 xs:flex-row sm:flex-row">
                            <a
                                href="mailto:dayton@oud-idk.dev"
                                className={buttonVariants()}
                            >
                                Get in touch
                            </a>

                            <Link
                                href="/about"
                                prefetch={false}
                                className={buttonVariants({ variant: "ghost" })}
                            >
                                About me
                            </Link>

                            <Link
                                href="/photography"
                                prefetch={false}
                                className={buttonVariants({ variant: "ghost" })}
                            >
                                Photography
                            </Link>
                        </div>

                        {(await MarkdownRenderer({ content: "Or email `dayton@oud-idk.dev`", className: "-my-4 sm:text-left text-center" }))}
                    </div>
                    <div className="grid grid-cols-3 sm:flex items-center gap-1 *:flex-1 w-full sm:w-fit">
                        <a
                            href="https://github.com/Oud-Idk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ variant: "outline" })}
                        >
                            <SiGithub/> <ArrowUpRight/>
                        </a>

                        <a
                            href="https://instagram.com/oud_idk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ variant: "outline" })}
                        >
                            <SiInstagram /> <ArrowUpRight/>
                        </a>

                        <a
                            href="https://www.youtube.com/@oud-idk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ variant: "outline" })}
                        >
                            <SiYoutube /> <ArrowUpRight/>
                        </a>

                        <a
                            href="https://x.com/oud_idk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ variant: "outline" })}
                        >
                            <SiX /> <ArrowUpRight/>
                        </a>

                        <a
                            href="https://bsky.app/profile/ouded-idk.bsky.social"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ variant: "outline" })}
                        >
                            <SiBluesky /> <ArrowUpRight/>
                        </a>


                        <a
                            href="https://t.me/ouded_idk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ variant: "outline" })}
                        >
                            <SiTelegram /> <ArrowUpRight/>
                        </a>
                    </div>
                </section>

                {(await MarkdownRenderer({ content: mainContent }))}

                <Separator />

                <section className="flex flex-col gap-6 defer-section">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">Some Projects</h2>
                        </div>

                        <Link
                            href="/admin/uploads"
                            prefetch={false}
                            className={buttonVariants({ variant: "ghost", size: "sm" })}
                        >
                            Uploads <ArrowUpRight/>
                        </Link>
                    </div>

                    {projects.length === 0 ? (
                        <Card className="border-dashed p-10 text-center bg-transparent">
                            <p className="text-sm text-muted-foreground">
                               No projects... sadly
                            </p>
                        </Card>
                    ) : (
                        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
                            {projects.map((project, index) => (
                                <ProjectCard key={project._id} project={project} index={index} />
                            ))}
                        </div>
                    )}
                </section>

                <Separator />

                {(await MarkdownRenderer({ content: otherContent, className: "defer-section" }))}

                <Separator />

                <section className="flex flex-col gap-6 defer-section">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold tracking-tight">Recent Blogs</h2>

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
                                <li key={post._id} className="flex items-baseline justify-between gap-4 py-3">
                                    <div className="flex min-w-0 flex-wrap items-center gap-2">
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
                            ))}
                        </ul>
                    )}
                </section>

                <footer className="flex items-center justify-between border-t border-border pt-8 text-xs text-muted-foreground">
                    <p>© {new Date().getFullYear()} Oud • Built with Next.js & Sanity</p>
                    <div className="flex gap-4">
                        <Link href="/for-the-furries" prefetch={false} className="hover:text-foreground">
                            For the furries &gt;:3
                        </Link>
                        <a href="https://github.com/Oud-Idk" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                            GitHub
                        </a>
                        <a href="mailto:dayton@oud-idk.dev" className="hover:text-foreground">
                            Email
                        </a>
                    </div>
                </footer>

            </main>
        </div>
    );
}
