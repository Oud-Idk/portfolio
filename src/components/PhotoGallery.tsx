"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Camera, Star } from "lucide-react";

import { cn } from "@/lib/utils";

export interface GalleryPhoto {
    id: string;
    src: string;
    alt: string;
    title: string;
    caption?: string;
    year?: number;
    tags: string[];
    featured: boolean;
    width: number;
    height: number;
}

const ALL_ROLLS = "All rolls";

/** Deterministic tilts keep the wall playful without a random re-render. */
const TILTS = [
    "-rotate-1",
    "rotate-1",
    "rotate-0",
    "-rotate-2",
    "rotate-2",
    "rotate-0",
] as const;

export function PhotoGallery({ photos }: { photos: GalleryPhoto[] }) {
    const rolls = useMemo(() => {
        const counts = new Map<string, number>();

        for (const photo of photos) {
            for (const tag of photo.tags) {
                counts.set(tag, (counts.get(tag) ?? 0) + 1);
            }
        }

        return [...counts.entries()].sort(
            (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
        );
    }, [photos]);

    const [activeRoll, setActiveRoll] = useState(ALL_ROLLS);

    const visible =
        activeRoll === ALL_ROLLS
            ? photos
            : photos.filter((photo) => photo.tags.includes(activeRoll));

    return (
        <section aria-label="Photo gallery" className="flex flex-col gap-6">
            {rolls.length > 0 && (
                <div
                    role="group"
                    aria-label="Filter photos by tag"
                    className="flex flex-wrap items-center gap-2"
                >
                    <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                        Rolls
                    </span>

                    <FilterChip
                        label={ALL_ROLLS}
                        count={photos.length}
                        active={activeRoll === ALL_ROLLS}
                        onClick={() => setActiveRoll(ALL_ROLLS)}
                    />

                    {rolls.map(([tag, count]) => (
                        <FilterChip
                            key={tag}
                            label={`#${tag}`}
                            count={count}
                            active={activeRoll === tag}
                            onClick={() => setActiveRoll(tag)}
                        />
                    ))}
                </div>
            )}

            {visible.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-10 text-center">
                    <Camera
                        aria-hidden="true"
                        className="mx-auto mb-3 size-6 text-muted-foreground"
                    />
                    <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
                        Nothing on this roll yet. Try another tag — or check
                        back after the next walk.
                    </p>
                </div>
            ) : (
                <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
                    {visible.map((photo, index) => (
                        <figure
                            key={photo.id}
                            className={cn(
                                "relative mb-7 break-inside-avoid p-1",
                                TILTS[index % TILTS.length],
                            )}
                        >
                            {photo.featured && (
                                <span
                                    aria-hidden="true"
                                    className="absolute -top-2.5 left-1/2 z-10 h-5 w-16 -translate-x-1/2 -rotate-2 rounded-[1px] bg-[#e8d9a8]/90 shadow-sm ring-1 ring-[#c9b77e]/60"
                                />
                            )}

                            <div className="group rounded-2xl bg-surface p-2.5 pb-3 border-3 border-border transition duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 hover:border-foreground motion-reduce:hover:border-border hover:shadow-foreground hover:shadow-[0px_0px_34px_-15px_rgba(0,0,0,0.1)] motion-reduce:hover:shadow-md motion-reduce:hover:shadow-background shadow-md shadow-background">
                                <div className="relative overflow-hidden rounded-xl">
                                    <Image
                                        src={photo.src}
                                        alt={photo.alt}
                                        width={photo.width}
                                        height={photo.height}
                                        priority={index === 0}
                                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                        className="h-auto w-full transition-transform duration-500 ease-out motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                                    />

                                    {photo.featured && (
                                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#201c17] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em]">
                                            <Star
                                                aria-hidden="true"
                                                className="size-3 fill-current"
                                            />
                                            featured
                                        </span>
                                    )}
                                </div>

                                <figcaption className="px-0.5 pt-2.5">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span className="truncate font-semibold">
                                            {photo.title}
                                        </span>
                                        {photo.year && (
                                            <span className="shrink-0 font-mono">
                                                {photo.year}
                                            </span>
                                        )}
                                    </div>

                                    {photo.caption && (
                                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                            {photo.caption}
                                        </p>
                                    )}

                                    {photo.tags.length > 0 && (
                                        <ul className="mt-2 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[10px]">
                                            {photo.tags.map((tag) => (
                                                <li key={tag}>#{tag}</li>
                                            ))}
                                        </ul>
                                    )}
                                </figcaption>
                            </div>
                        </figure>
                    ))}
                </div>
            )}
        </section>
    );
}

interface FilterChipProps {
    label: string;
    count: number;
    active: boolean;
    onClick: () => void;
}

function FilterChip({ label, count, active, onClick }: FilterChipProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                "focus-ring rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150 hover:-rotate-2",
                active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-muted-foreground hover:bg-surface-elevated hover:text-foreground",
            )}
        >
            {label}
            <span
                className={cn(
                    "ml-1.5 font-mono text-[10px]",
                    active ? "opacity-70" : "opacity-60",
                )}
            >
                {count}
            </span>
        </button>
    );
}
