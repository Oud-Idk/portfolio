import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { MarkdownRenderer } from "@oud-idk/markdown";
import { TypingQuote } from "@/components/TypingQuote";
import { ArrowUpRight } from "lucide-react";
import { Socials } from "@/components/Socials";
import { BlogPosts } from "@/components/BlogPosts";
import { Projects } from "@/components/Projects";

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
`;

export default async function Home() {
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

                        {await MarkdownRenderer({
                            content: "Or email `dayton@oud-idk.dev`",
                            className: "-my-4 sm:text-left text-center",
                        })}
                    </div>
                    <Socials />
                </section>

                {await MarkdownRenderer({ content: mainContent })}

                <Separator />

                <section className="flex flex-col gap-6 defer-section">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">
                                Some Projects
                            </h2>
                        </div>

                        <Link
                            href="/admin/uploads"
                            prefetch={false}
                            className={buttonVariants({
                                variant: "ghost",
                                size: "sm",
                            })}
                        >
                            Uploads <ArrowUpRight />
                        </Link>
                    </div>

                    <Projects />
                </section>

                <Separator />

                {await MarkdownRenderer({
                    content: otherContent,
                    className: "defer-section",
                })}

                <Separator />

                <BlogPosts />

                <footer className="flex items-center justify-between border-t border-border pt-8 text-xs text-muted-foreground">
                    <p>
                        © {new Date().getFullYear()} Oud • Built with Next.js &
                        Sanity
                    </p>
                    <div className="flex gap-4">
                        <Link
                            href="/for-the-furries"
                            prefetch={false}
                            className="hover:text-foreground"
                        >
                            For the furries &gt;:3
                        </Link>
                        <a
                            href="https://github.com/Oud-Idk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-foreground"
                        >
                            GitHub
                        </a>
                        <a
                            href="mailto:dayton@oud-idk.dev"
                            className="hover:text-foreground"
                        >
                            Email
                        </a>
                    </div>
                </footer>
            </main>
        </div>
    );
}
