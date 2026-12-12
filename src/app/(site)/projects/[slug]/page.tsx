import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { BackLink } from "@/components/BackLink";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { MarkdownWithToc } from "@oud-idk/markdown";
import { ReadingProgress } from "@/components/ReadingProgress";
import { getProject, getProjects, imageUrl } from "@/sanity/lib/queries";
import { readingTime } from "@oud-idk/markdown";
import { ArrowUpRight } from "lucide-react";
import { MarkdownRenderer } from "@oud-idk/markdown";

interface ProjectPageProps {
    params: Promise<{ slug: string }>;
}

export const revalidate = 60;

export async function generateStaticParams() {
    const projects = await getProjects();
    return projects
        .filter((project) => project.slug)
        .map((project) => ({ slug: project.slug as string }));
}

export async function generateMetadata({
    params,
}: ProjectPageProps): Promise<Metadata> {
    const { slug } = await params;
    const project = await getProject(slug);

    if (!project) {
        return { title: "Project not found" };
    }

    return {
        title: project.title,
        description: project.summary,
        openGraph: {
            type: "article",
            title: project.title,
            description: project.summary,
        },
    };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
    const { slug } = await params;
    const project = await getProject(slug);

    if (!project) {
        notFound();
    }

    const stats = project.content ? readingTime(project.content) : null;

    return (
        <div className="min-h-screen bg-background text-foreground antialiased">
            <ReadingProgress />
            <main className="mx-auto flex flex-col gap-4">
                <BackLink href="/">All projects</BackLink>

                <header className="flex flex-col gap-4">
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        {project.title}
                    </h1>

                    {project.summary && (
                        <MarkdownRenderer
                            content={project.summary}
                            className="-my-4 text-lg leading-relaxed text-muted-foreground"
                        />
                    )}

                    {project.tags && project.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {project.tags.map((tag) => (
                                <Badge
                                    key={tag}
                                    variant="secondary"
                                    className="font-normal"
                                >
                                    {tag}
                                </Badge>
                            ))}
                        </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                        {stats && (
                            <span className="text-xs text-muted-foreground">
                                {stats.minutes} min read
                            </span>
                        )}

                        {project.githubUrl && (
                            <a
                                href={project.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={buttonVariants({
                                    variant: "outline",
                                    size: "sm",
                                })}
                            >
                                Source <ArrowUpRight />
                            </a>
                        )}

                        {project.liveUrl && (
                            <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={buttonVariants({ size: "sm" })}
                            >
                                Live <ArrowUpRight />
                            </a>
                        )}
                    </div>
                </header>

                {project.thumbnail && (
                    <Image
                        src={imageUrl(project.thumbnail)}
                        alt={project.title}
                        width={1600}
                        height={988}
                        priority
                        className="w-full rounded-xl border border-border"
                    />
                )}

                <Separator />

                {project.content ? (
                    await MarkdownWithToc({ content: project.content })
                ) : (
                    <p className="text-sm text-muted-foreground">
                        This project doesn&apos;t have a write-up yet.
                    </p>
                )}
            </main>
        </div>
    );
}
