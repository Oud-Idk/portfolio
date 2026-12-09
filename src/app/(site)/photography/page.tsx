import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Camera } from "lucide-react";
import { SiInstagram } from "@icons-pack/react-simple-icons";

import { BackLink } from "@/components/BackLink";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { PhotoGallery, type GalleryPhoto } from "@/components/PhotoGallery";
import { PhotographyFooter } from "@/components/PhotographyFooter";
import { getPhotos, imageUrl, type Photo } from "@/sanity/lib/queries";
import { photoDimensions, photoHref } from "@/lib/photography";

export const metadata: Metadata = {
    title: "Photography",
    description:
        "A hobby photo dump by Oud: people, fursuits, cityscapes, wildlife, and the occasional bit of chaos.",
};

export const revalidate = 60;

function toGalleryPhoto(photo: Photo): GalleryPhoto | null {
    if (!photo.image) return null;

    const { width, height } = photoDimensions(photo);

    return {
        id: photo._id,
        href: photoHref(photo),
        src: imageUrl(photo.image, 1200),
        alt: photo.alt,
        title: photo.title,
        caption: photo.caption,
        year: photo.takenAt
            ? new Date(photo.takenAt).getFullYear()
            : undefined,
        tags: photo.tags ?? [],
        featured: Boolean(photo.featured),
        width,
        height,
    };
}

export default async function PhotographyPage() {
    const photos = await getPhotos();
    const galleryPhotos = photos.flatMap((photo) => {
        const item = toGalleryPhoto(photo);
        return item ? [item] : [];
    });

    return (
        <div className="relative min-h-screen text-foreground antialiased overflow-visible">
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 -z-10
                    bg-[radial-gradient(circle_at_100%_0%,color-mix(in_srgb,var(--color-brand)_20%,transparent),transparent_44%)]"
            />

            <main className="mx-auto flex flex-col gap-4 overflow-visible">
                <BackLink href="/">Home</BackLink>

                <header className="flex flex-col gap-4">
                    <h1 className="max-w-4xl text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
                        Things I pointed a camera at.
                    </h1>

                    <p className="leading-relaxed">
                        Writing memory-safe code on weekdays, chasing colorful
                        creatures on weekends. Mostly chaos, people in fursuits,
                        and the occasional cityscape, wildlife, or bit of street
                        photography.
                    </p>
                    <p>
                        If you see yourself in one of the images here,
                        feel uncomfortable, and want to take it down, please email/DM/message me!
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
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
                        <Link
                            href="/photography/terms"
                            prefetch={false}
                            className={buttonVariants({ variant: "ghost" })}
                        >
                            Terms & Licence
                        </Link>

                        <span className="inline-flex items-center gap-1.5 font-bold px-3 py-1.5">
                            NOT FOR HIRE!!!
                        </span>
                    </div>
                </header>

                <div className="flex items-center gap-3">
                    <Separator className="flex-1" />
                    <Camera
                        aria-hidden="true"
                        className="size-4 text-muted-foreground"
                    />
                    <Separator className="flex-1" />
                </div>

                {galleryPhotos.length === 0 ? (
                    <Card className="border-dashed bg-transparent p-10 text-center">
                        <Camera
                            aria-hidden="true"
                            className="mx-auto mb-3 size-6 text-muted-foreground"
                        />
                        <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
                            No photos yet. Mostly because Oud has social anxiety
                            and can&apos;t ask people to pose.
                        </p>
                    </Card>
                ) : (
                    <PhotoGallery photos={galleryPhotos} />
                )}

                <PhotographyFooter />
            </main>
        </div>
    );
}
