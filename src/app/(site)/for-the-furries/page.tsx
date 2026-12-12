import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import {
    BikeIcon,
    BrushIcon,
    CameraIcon,
    Gamepad2Icon,
    KeyboardIcon,
    TerminalIcon,
} from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { BoopButton } from "@/components/BoopButton";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Projects } from "@/components/Projects";
import { BlogPosts } from "@/components/BlogPosts";
import { Socials } from "@/components/Socials";

export const metadata: Metadata = {
    title: "For the Furries >:3",
    description: "Oud, but floofy. Boop responsibly.",
    openGraph: {
        type: "website",
        locale: "en_US",
        url: "/for-the-furries",
        siteName: "Oud",
        title: "For the Furries >:3",
        description:
            "The unserious version of this portfolio. Same human, same code, way more fluff.",
        images: [
            { url: "/chonky-boi.png", width: 1024, height: 1024, alt: ">:3" },
        ],
    },
    twitter: {
        card: "summary",
        title: "For the Furries >:3",
        description:
            "The unserious version of this portfolio. Same human, same code, way more fluff.",
        images: ["/chonky-boi.png"],
    },
};

const CARDS = [
    {
        icon: CameraIcon,
        title: "Photography",
        description:
            "I like taking pics. Including people, mountains n stuff, and idk. Occasionally two furry boys kissi-wait what nobody said anything.",
    },
    {
        icon: TerminalIcon,
        title: "Coding",
        description:
            "I like building with Rust, Next.js, Tialwind, all that buzzwords nonsense. The point is, I like tippy tappy my paws on laptops to make websites that work.",
    },
    {
        icon: BrushIcon,
        title: "Drawing",
        description:
            "Yeah I like drawing. My 'sona and stuff and him kissing with a b-; I am decently good at it? Who knows; I don't want to be that much of a humblebrag.",
    },
    {
        icon: Gamepad2Icon,
        title: "Gamer",
        description:
            "I play games until 3 Am, completely blowing away the lights off time lmao, using my hotspot because dorm turn off wifi at midnight. Rocket League at most, other days.... casualties unknown. Thaz a furry game.",
    },
    {
        icon: KeyboardIcon,
        title: "Mechanical Keyboard Collection",
        description:
            "I collect mechanical keyboards. Right now, it's an unfortunate one, but it's a Keychron V6 Max with them banana switches. The pressure profile is MMMMMM and the sound is satisfying.",
    },
    {
        icon: BikeIcon,
        title: "Biking",
        description:
            "I don't have a bike, but I do have a helment, a dream, and an Anywheel Pass. It won't bring me off-road, but it WILL bring me to One Farrer Road this June.",
    },
];

export default async function ForTheFurriesPage() {
    return (
        <div className="min-h-screen text-foreground antialiased">
            <main className="mx-auto flex flex-col gap-4">
                <BackLink href="/" className="max-w-fit">
                    TOO MUCH FLUFF!!!
                </BackLink>
                <div className="flex flex-col-reverse sm:flex-row gap-16 items-center">
                    <div>
                        <h1 className="text-4xl font-extrabold mb-4 text-blue-500">
                            Oh, hello there!
                        </h1>
                        <p className="bg-[linear-gradient(90deg,rgba(255,0,0,1)_0%,rgba(255,154,0,1)_10%,rgba(208,222,33,1)_20%,rgba(79,220,74,1)_30%,rgba(63,218,216,1)_40%,rgba(47,201,226,1)_50%,rgba(28,127,238,1)_60%,rgba(95,80,242,1)_70%,rgba(186,80,248,1)_80%,rgba(251,7,217,1)_90%,rgba(255,0,0,1)_100%)] bg-clip-text text-transparent">
                            Wasn&apos;t expecing u here. Anyhow, you discovered
                            the *furry* page! Here, you escape from the
                            minimalism and shits. You know, the{" "}
                            <Link
                                href="/"
                                className="text-blue-500 hover:underline"
                            >
                                previous page
                            </Link>{" "}
                            was way too fucking corporate and for the HR, so I
                            made this page for THE FURRIES!!!
                        </p>
                        <p className="mt-4 text-red-500">
                            Do not accuse me of vibe coding. I will leave out
                            typos and dubious grammar mistakes that an LLM
                            won&quot;t make.
                        </p>
                    </div>
                    <Image
                        src="/chonky-boi.png"
                        alt="The colon three chonky boi"
                        width={192}
                        height={192}
                    />
                </div>
                <Socials />
                <Separator />
                <BoopButton />
                <div>
                    <h2 className="text-4xl font-extrabold text-green-500">
                        Who am I?
                    </h2>
                    <p>
                        I am <span className="text-2xl font-bold">Oud</span>; ur
                        local fuwwy uwu. Who also so happens to write
                        memory-safe, blazingly fast shenanigans{" "}
                        <span className="text-lime-500 italic">utilizing </span>
                        <span className="text-muted-foreground text-sm">
                            (better word is <span className="italic">use</span>)
                        </span>{" "}
                        zero-cost abstractions.
                    </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {CARDS.map((c) => {
                        const Icon = c.icon;
                        return (
                            <Card
                                key={c.title}
                                className="p-4 px-5 gap-2 rounded-non border-6 border-indigo-500"
                            >
                                <div className="flex flex-col sm:flex-row gap-2 items-center">
                                    <Icon className="text-amber-500" />
                                    <h1 className="font-bold text-2xl text-amber-500">
                                        {c.title}
                                    </h1>
                                </div>
                                <p>{c.description}</p>
                            </Card>
                        );
                    })}
                </div>
                <Separator />
                <div>
                    <h1 className="text-5xl font-bold text-red-500 mb-2">
                        Projects
                    </h1>
                    <p className="mb-4">
                        Literally just copy pasted from my main page
                    </p>
                    <Projects />
                </div>
                <div>
                    <h1 className="text-5xl font-bold text-amber-500 mb-2">
                        Blog Posts
                    </h1>
                    <p className="mb-4">
                        Also Literally just copy pasted from my main page
                    </p>
                    <BlogPosts />
                </div>

                <footer className="flex items-center justify-between border-t border-border pt-8 text-xs text-muted-foreground">
                    <p>
                        © {new Date().getFullYear()} Oud • Built with Next.js
                        &amp; Sanity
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
