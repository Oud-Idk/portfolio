import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getPhotos, imageUrl, type Photo } from "@/sanity/lib/queries";
import { ArrowUpRight } from "lucide-react";
import { SiInstagram } from "@icons-pack/react-simple-icons";

export const metadata: Metadata = {
    title: "Photography",
    description:
        "A running collection of photographs by Oud of people, places, and details that caught my eye.",
};

export const revalidate = 60;

const FALLBACK_ASPECT_RATIO = 4 / 3;

function photoDimensions(photo: Photo) {
    const aspectRatio =
        photo.aspectRatio && photo.aspectRatio > 0
            ? photo.aspectRatio
            : FALLBACK_ASPECT_RATIO;

    return { width: 1200, height: Math.round(1200 / aspectRatio) };
}

export default async function PhotographyPage() {
    const photos = await getPhotos();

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

            <main className="mx-auto flex max-w-7xl flex-col gap-8">
                <Link
                    href="/"
                    prefetch={false}
                    className={`${buttonVariants({ variant: "ghost", size: "sm" })} max-w-fit`}
                >
                    &lt;- Home
                </Link>

                <header className="flex flex-col gap-3">
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        Photography
                    </h1>
                    <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
                        The other half of what I do. People, places, fursuits,
                        and details that caught my eye. I like photogaphy too,
                        and I photograph between coding projects
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                        <a
                            href="https://instagram.com/oud_idk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                            })}
                        >
                            <SiInstagram /> <span>More on Instagram</span>{" "}
                            <ArrowUpRight />
                        </a>
                    </div>
                </header>

                <Separator />

                {photos.length === 0 ? (
                    <Card className="border-dashed p-10 text-center bg-transparent">
                        <p className="text-sm text-muted-foreground">
                            No photos yet. The camera is charging.
                        </p>
                    </Card>
                ) : (
                    <section
                        aria-label="Photo gallery"
                        className="columns-1 gap-6 sm:columns-2 lg:columns-3"
                    >
                        {photos.map((photo, index) => {
                            const { width, height } = photoDimensions(photo);

                            return (
                                <figure
                                    key={photo._id}
                                    className="mb-6 break-inside-avoid"
                                >
                                    {photo.image && (
                                        <Image
                                            src={imageUrl(photo.image, 1200)}
                                            alt={photo.alt}
                                            width={width}
                                            height={height}
                                            priority={index === 0}
                                            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                            className="w-full h-auto rounded-xl border border-border bg-muted"
                                        />
                                    )}

                                    <figcaption className="mt-2 flex items-baseline justify-between gap-4">
                                        <span className="flex min-w-0 flex-col">
                                            <span className="truncate text-sm font-medium">
                                                {photo.title}
                                            </span>
                                            {photo.caption && (
                                                <span className="text-xs leading-relaxed text-muted-foreground">
                                                    {photo.caption}
                                                </span>
                                            )}
                                        </span>

                                        {photo.takenAt && (
                                            <time
                                                dateTime={photo.takenAt}
                                                className="shrink-0 text-xs text-muted-foreground"
                                            >
                                                {new Date(
                                                    photo.takenAt,
                                                ).getFullYear()}
                                            </time>
                                        )}
                                    </figcaption>
                                </figure>
                            );
                        })}
                    </section>
                )}

                <footer className="flex items-center justify-between border-t border-border pt-8 text-xs text-muted-foreground">
                    <p className="max-w-3/4">
                        © {new Date().getFullYear()} Oud • Built with Next.js &
                        Sanity. <br />
                        All rights reserved. Subjects are welcome to use their photos for personal profiles & socials as outlined on their shoot card.
                    </p>
                    <div className="flex gap-4">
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
