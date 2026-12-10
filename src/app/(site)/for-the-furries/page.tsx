import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
    ArrowUpRight,
    Mail,
    PawPrint,
} from "lucide-react";
import {
    SiBluesky,
    SiGithub,
    SiInstagram,
    SiTelegram,
    SiX,
    SiYoutube,
} from "@icons-pack/react-simple-icons";

import { BackLink } from "@/components/BackLink";
import { BoopButton } from "@/components/BoopButton";
import { ProjectCard } from "@/components/ProjectCard";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { getPosts, getProjects, withFeaturedFirst } from "@/sanity/lib/queries";

export const metadata: Metadata = {
    title: "For the Furries >:3",
    description:
        "Oud, but floofy. Boop responsibly.",
    openGraph: {
        type: "website",
        locale: "en_US",
        url: "/for-the-furries",
        siteName: "Oud",
        title: "For the Furries >:3",
        description:
            "The unserious version of this portfolio. Same human, same code, way more fluff.",
        images: [{ url: "/BoopFrame1.png", width: 1024, height: 1024, alt: ">:3" }],
    },
    twitter: {
        card: "summary",
        title: "For the Furries >:3",
        description:
            "The unserious version of this portfolio. Same human, same code, way more fluff.",
        images: ["/BoopFrame1.png"],
    },
};

const RAINBOW =
    "bg-[linear-gradient(90deg,var(--color-danger),var(--color-warning),var(--color-success),var(--color-info),var(--primary))]";

const TRANSLATIONS = [
    {
        professional: "\"Full-stack Developer\"",
        furry: "make server and website, like this one uwu",
    },
    {
        professional: "\"React, Next.js, TypeScript\"",
        furry: "speaks English, furry, AND scary code. knows what a dependency array is.",
    },
    {
        professional: "\"PostgreSQL, Rust, Node.js\"",
        furry: "BLAZINGLY FAST server with database nonsense",
    },
    {
        professional: "\"Gamer\"",
        furry: "Casualties: Unknown... :3",
    },
    {
        professional: "\"Arts & Digital Drawing\"",
        furry: "me use krita to draw my 'sona. and make them kiss other boys. wait who said what? wasn't me.",
    },
    {
        professional: "\"Photography\"",
        furry: "take pictures of people on the street. and occasionaly uppies.",

    }
] as const;

const MARQUEE_ITEMS = [
    "certified good boy uwu",
    "will paws at you.",
    "fluff is mandatory.",
    "belly rubs are heaven",
    "give me head pats or i will perish.",
    "boop the snoot!",
    "WIF WIF WIF WIF WIF WIF",
    "the author isn't gay... or is he?"
];

const SOCIALS = [
    { label: "GitHub", href: "https://github.com/Oud-Idk", Icon: SiGithub },
    { label: "Instagram", href: "https://instagram.com/oud_idk", Icon: SiInstagram },
    { label: "YouTube", href: "https://www.youtube.com/@oud-idk", Icon: SiYoutube },
    { label: "X", href: "https://x.com/oud_idk", Icon: SiX },
    { label: "Bluesky", href: "https://bsky.app/profile/ouded-idk.bsky.social", Icon: SiBluesky },
    { label: "Telegram", href: "https://t.me/ouded_idk", Icon: SiTelegram },
] as const;

const PAW_TRAIL = [
    "left-2 top-24 rotate-12",
    "right-8 top-64 -rotate-12",
    "left-6 top-[36rem] rotate-45",
    "right-4 top-[52rem] rotate-12",
    "left-10 bottom-40 -rotate-45",
    "right-12 bottom-16 rotate-12",
] as const;

export default async function ForTheFurriesPage() {
    const projects = await getProjects();
    const recentPosts = withFeaturedFirst(await getPosts()).slice(0, 5);

    return (
        <div className="min-h-screen text-foreground antialiased">
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-70
                bg-[radial-gradient(var(--color-border)_1px,transparent_1px)]
                bg-size-[16px_16px]
                mask-[radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)]"
            />
            {PAW_TRAIL.map((position) => (
                <PawPrint
                    key={position}
                    aria-hidden="true"
                    className={cn("pointer-events-none fixed -z-10 size-10 text-primary/15", position)}
                />
            ))}

            <main className="mx-auto flex flex-col gap-10">
                <BackLink href="/" className="max-w-fit">
                    TOO MUCH FLUFF!!!
                </BackLink>

                {/* hero */}
                <section className="flex flex-col items-center gap-8 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 flex-col items-start gap-4">
                        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                            Oh, hey there &gt;:3
                        </h1>
                        <p className="max-w-prose leading-relaxed text-muted-foreground">
                            My main page at <Link className="font-mono text-link hover:underline" href="/">/</Link> is, umm... too professional
                            for u guys. Corporate speak about minimalism, accessibility, yada yada yada; none that matters for u whom got
                            sent this link. This... is the fun site.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <a href="mailto:dayton@oud-idk.dev" className={buttonVariants({ size: "lg" })}>
                                <Mail aria-hidden="true" /> throw a treat
                            </a>
                            <Link href="/blog" prefetch={false} className={buttonVariants({ variant: "ghost", size: "lg" })}>
                                read my barks
                            </Link>
                            <Link href="/photography" prefetch={false} className={buttonVariants({ variant: "ghost", size: "lg" })}>
                                sniff the photos
                            </Link>
                        </div>
                        <div className="grid grid-cols-3 gap-1 *:flex-1 sm:flex sm:w-fit">
                            {SOCIALS.map(({ label, href, Icon }) => (
                                <a
                                    key={label}
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`${label} (opens in a new tab)`}
                                    className={buttonVariants({ variant: "outline" })}
                                >
                                    <Icon aria-hidden="true" /> <ArrowUpRight aria-hidden="true" />
                                </a>
                            ))}
                        </div>
                    </div>

                    <figure className="flex shrink-0 flex-col items-center gap-3">
                        <Image
                            src="/BoopFrame1.png"
                            alt="Oud's sona — a grey, wolf-like floof with blue eyes and an extremely boopable nose"
                            width={512}
                            height={512}
                            priority
                            sizes="(max-width: 640px) 224px, 256px"
                            className="size-56 drop-shadow-xl transition-transform duration-300 hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100 sm:size-64"
                        />
                    </figure>
                </section>

                {/* marquee */}
                <div className="overflow-hidden rounded-full border border-border bg-surface py-2">
                    <div aria-hidden="true" className="furry-marquee-track flex w-max items-center gap-6 pr-6">
                        {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, index) => (
                            <span key={index} className="inline-flex items-center gap-6 text-sm font-medium whitespace-nowrap">
                                {item}
                                <PawPrint aria-hidden="true" className="size-4 text-primary" />
                            </span>
                        ))}
                    </div>
                </div>

                <Separator />

                {/* professional-to-furry translation table */}
                <section className="flex flex-col gap-6 defer-section" aria-labelledby="translation-heading">
                    <div>
                        <h2 id="translation-heading" className="text-xl font-bold tracking-tight sm:text-2xl">
                            what I like to do
                        </h2>
                    </div>
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 p-1">
                        {TRANSLATIONS.map(({ professional, furry }) => (
                            <li key={professional}>
                                <Card className="h-full gap-2 p-5 transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                                    <p className="text-sm font-semibold text-muted-foreground line-through decoration-danger/60">
                                        {professional}
                                    </p>
                                    <p className="leading-relaxed">{furry}</p>
                                </Card>
                            </li>
                        ))}
                    </ul>
                </section>

                <Separator />

                {/* booping station */}
                <section className="flex flex-col items-center gap-4 text-center defer-section" aria-labelledby="boop-heading">
                    <h2 id="boop-heading" className="text-xl font-bold tracking-tight sm:text-2xl">
                        mandatory booping station
                    </h2>
                    <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                        Every good boys have a nose that must be booped.
                    </p>
                    <BoopButton />
                </section>

                <Separator />

                {/* projects, with paws */}
                <section className="flex flex-col gap-6 defer-section" aria-labelledby="projects-heading">
                    <div className="flex items-center justify-between">
                        <h2 id="projects-heading" className="text-xl font-bold tracking-tight sm:text-2xl">
                            stuff i built with these paws
                        </h2>
                        <Link href="/" prefetch={false} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                            the boring showcase <ArrowUpRight aria-hidden="true" />
                        </Link>
                    </div>
                    {projects.length === 0 ? (
                        <Card className="border-dashed bg-transparent p-10 text-center">
                            <p className="text-sm text-muted-foreground">
                                no projects found… the dog ate the homework. check the{" "}
                                <Link href="/" prefetch={false} className="text-link underline underline-offset-4 hover:text-link-hover">
                                    professional site
                                </Link>{" "}
                                instead.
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

                {/* blog, in dog-park terms */}
                <section className="flex flex-col gap-6 defer-section" aria-labelledby="blog-heading">
                    <div className="flex items-center justify-between">
                        <h2 id="blog-heading" className="text-xl font-bold tracking-tight sm:text-2xl">
                            ramblings from the dog park
                        </h2>
                        <Link href="/blog" prefetch={false} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                            all posts -&gt;
                        </Link>
                    </div>
                    {recentPosts.length === 0 ? (
                        <Card className="border-dashed bg-transparent p-10 text-center">
                            <p className="text-sm text-muted-foreground">
                                nothing but tumbleweeds and one (1) tennis ball. more at{" "}
                                <Link href="/blog" prefetch={false} className="text-link underline underline-offset-4 hover:text-link-hover">
                                    /blog
                                </Link>
                                .
                            </p>
                        </Card>
                    ) : (
                        <ul className="flex flex-col divide-y divide-border">
                            {recentPosts.map((post) => (
                                <li key={post._id} className="flex items-baseline justify-between gap-4 py-3">
                                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                                        <PawPrint aria-hidden="true" className="size-4 shrink-0 text-primary" />
                                        <Link
                                            href={post.slug ? `/blog/${post.slug}` : "/blog"}
                                            prefetch={false}
                                            className="wrap-break-word font-medium text-link underline decoration-link/40 underline-offset-4 transition-colors hover:text-link-hover hover:decoration-link-hover focus-ring rounded-xs"
                                        >
                                            {post.title}
                                        </Link>
                                        {post.featured && (
                                            <span className="ml-2 w-fit text-sm font-semibold text-success">Featured</span>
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

                {/* escape hatch */}
                <section
                    aria-labelledby="escape-heading"
                    className="rounded-2xl border border-dashed border-border p-6 text-center defer-section"
                >
                    <h2 id="escape-heading" className="text-lg font-bold tracking-tight">
                        had enough of the fur?
                    </h2>
                    <p className="mx-auto mt-1 max-w-prose text-sm text-muted-foreground">
                        The professional site is exactly one click away. Warning: it contains no paw
                        prints, no booping stations, and a positively alarming amount of minimalism.
                        We&apos;re so sorry.
                    </p>
                    <Link href="/" prefetch={false} className={cn(buttonVariants({ size: "lg" }), "mt-4")}>
                        take me to the boring site <ArrowUpRight aria-hidden="true" />
                    </Link>
                </section>

                <footer className="flex items-center justify-between border-t border-border pt-8 text-xs text-muted-foreground">
                    <p>© {new Date().getFullYear()} Oud • no actual animals were consulted • still built with Next.js &amp; Sanity</p>
                    <div className="flex gap-4">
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
