import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BackLink } from "@/components/BackLink";
import { PhotographyFooter } from "@/components/PhotographyFooter";
import { getPhoto, getPhotos, imageUrl } from "@/sanity/lib/queries";
import { photoDimensions, photoHref } from "@/lib/photography";
import { cn } from "@/lib/utils";

interface PhotoPageProps {
    params: Promise<{ slug: string }>;
}

export const revalidate = 60;

export async function generateStaticParams() {
    const photos = await getPhotos();
    return photos
        .filter((photo) => photo.image)
        .map((photo) => ({ slug: photo.slug ?? photo._id }));
}

export async function generateMetadata({
    params,
}: PhotoPageProps): Promise<Metadata> {
    const { slug } = await params;
    const photo = await getPhoto(slug);

    if (!photo) {
        return { title: "Photo not found" };
    }

    const { width, height } = photoDimensions(photo, 1600);
    const description = photo.caption ?? photo.alt;

    return {
        title: photo.title,
        description,
        alternates: { canonical: photoHref(photo) },
        openGraph: {
            type: "article",
            title: photo.title,
            description,
            publishedTime: photo.takenAt,
            images: photo.image
                ? [
                      {
                          url: imageUrl(photo.image, 1600),
                          width,
                          height,
                          alt: photo.alt,
                      },
                  ]
                : undefined,
        },
        twitter: {
            card: "summary_large_image",
            title: photo.title,
            description,
        },
    };
}

export default async function PhotoPage({ params }: PhotoPageProps) {
    const { slug } = await params;
    const [photo, photos] = await Promise.all([getPhoto(slug), getPhotos()]);

    if (!photo?.image) {
        notFound();
    }

    const { width, height } = photoDimensions(photo, 2000);
    const key = photo.slug ?? photo._id;
    const index = photos.findIndex((item) => (item.slug ?? item._id) === key);
    const previous = index > 0 ? photos[index - 1] : undefined;
    const next =
        index >= 0 && index < photos.length - 1 ? photos[index + 1] : undefined;
    const takenAt = photo.takenAt ? new Date(photo.takenAt) : null;

    return (
        <div className="relative min-h-screen text-foreground antialiased">
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 -z-10
                    bg-[radial-gradient(circle_at_100%_0%,color-mix(in_srgb,var(--color-brand)_20%,transparent),transparent_44%)]"
            />

            <main className="mx-auto flex flex-col gap-6">
                <BackLink href="/photography">All photos</BackLink>

                <header className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <h1 className="text-3xl font-black leading-[1.05] tracking-tight sm:text-5xl">
                            {photo.title}
                        </h1>
                        {takenAt && (
                            <time
                                dateTime={photo.takenAt}
                                className="shrink-0 font-mono text-sm text-muted-foreground"
                            >
                                {takenAt.toLocaleDateString("en-US", {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                })}
                            </time>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {photo.featured && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#201c17] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-background">
                                <Star
                                    aria-hidden="true"
                                    className="size-3 fill-current"
                                />
                                featured
                            </span>
                        )}

                        {photo.tags && photo.tags.length > 0 && (
                            <ul className="flex flex-wrap gap-x-2 gap-y-1 font-mono text-xs text-muted-foreground">
                                {photo.tags.map((tag) => (
                                    <li key={tag}>#{tag}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                </header>

                <figure className="flex flex-col gap-3">
                    <Image
                        src={imageUrl(photo.image, 2000)}
                        alt={photo.alt}
                        width={width}
                        height={height}
                        priority
                        sizes="(min-width: 1024px) 90vw, 100vw"
                        className="mx-auto h-auto max-h-[70vh] w-auto max-w-full rounded-2xl border-3 border-border bg-surface object-contain shadow-md shadow-background"
                    />

                    {photo.caption && (
                        <figcaption className="px-0.5 text-sm leading-relaxed text-muted-foreground">
                            {photo.caption}
                        </figcaption>
                    )}
                </figure>

                {photo.description && (
                    <p className="max-w-3xl whitespace-pre-line text-base leading-relaxed text-foreground/90">
                        {photo.description}
                    </p>
                )}

                <Separator className="mt-2" />

                <nav
                    aria-label="Photo navigation"
                    className="flex flex-col justify-between gap-3 sm:flex-row"
                >
                    {previous ? (
                        <Link
                            href={photoHref(previous)}
                            prefetch={false}
                            className={cn(
                                buttonVariants({ variant: "ghost" }),
                                "h-auto max-w-full justify-start px-0 sm:max-w-[45%]",
                            )}
                        >
                            <ArrowLeft className="shrink-0" />
                            <span className="truncate">{previous.title}</span>
                        </Link>
                    ) : (
                        <span />
                    )}

                    {next && (
                        <Link
                            href={photoHref(next)}
                            prefetch={false}
                            className={cn(
                                buttonVariants({ variant: "ghost" }),
                                "h-auto max-w-full justify-end px-0 text-right sm:ml-auto sm:max-w-[45%]",
                            )}
                        >
                            <span className="truncate">{next.title}</span>
                            <ArrowRight className="shrink-0" />
                        </Link>
                    )}
                </nav>

                <PhotographyFooter />
            </main>
        </div>
    );
}
