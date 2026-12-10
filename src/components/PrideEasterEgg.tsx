"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { PawPrint, Rainbow, X } from "lucide-react";

import { useKeySequence } from "@/lib/useKeySequence";
import { cn } from "@/lib/utils";

// Module-level constant like the source project's sequences: a fresh array
// literal per render would re-subscribe the hook (and wipe its buffer) every render.
const GAY_SEQUENCE = ["g", "a", "y"] as const;

const DISMISS_AFTER_MS = 5000;
const MAX_PARTICLES = 60;
const PARTICLES_PER_TRIGGER = 12;

const VERTICAL_PRIDE =
    "linear-gradient(180deg,#e40303,#ff8c00,#ffed00,#008026,#24408e,#732982)";

const PARTICLE_COLORS = [
    "text-[#e40303]",
    "text-[#ff8c00]",
    "text-[#ffed00]",
    "text-[#008026]",
    "text-[#24408e]",
    "text-[#732982]",
] as const;

// The banner teleports to a new corner on every trigger. Full class strings
// so Tailwind's scanner picks them up.
const BANNER_POSITIONS = [
    "bottom-6 left-1/2 -translate-x-1/2",
    "bottom-6 right-6",
    "top-16 left-1/2 -translate-x-1/2",
    "bottom-6 left-6",
    "top-16 right-6",
] as const;

interface PrideParticle {
    id: number;
    kind: "paw" | "rainbow";
    colorClass: string;
    left: number;
    size: number;
    duration: number;
    delay: number;
    spin: number;
}

function prideMessage(level: number): string {
    if (level >= 7) return "MAXIMUM PRIDE. the furry page is mandatory now.";
    if (level >= 5) return "the website is gay now. congratulations.";
    if (level >= 4) return "the close button has filed for divorce.";
    if (level >= 3) return "rainbow saturation critical.";
    if (level >= 2) return "pride levels rising. this is your fault.";
    return "gay detected. deploying more pride.";
}

/**
 * Site-wide easter egg: typing "gay" anywhere (outside form fields) makes
 * things progressively worse. Level 1 is a rainbow bar + banner; retyping
 * grows the bar, rains paw prints, teleports the banner, swaps the page
 * title/favicon, and eventually makes the dismiss button physically flee.
 * Auto-dismisses 5s after the last trigger. Reduced-motion users get the
 * bar + banner only — no rain, shake, or fleeing buttons.
 */
export function PrideEasterEgg() {
    const [level, setLevel] = useState(0);
    const [particles, setParticles] = useState<PrideParticle[]>([]);
    const [dodgeOffset, setDodgeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const dismissTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const particleIdRef = useRef(0);
    const originalTitleRef = useRef<string | null>(null);

    const stopChaos = useCallback(() => {
        document.documentElement.classList.remove("pride-mode");
        if (originalTitleRef.current !== null) {
            document.title = originalTitleRef.current;
            originalTitleRef.current = null;
        }
        document.getElementById("pride-favicon")?.remove();
    }, []);

    const dismiss = useCallback(() => {
        setLevel(0);
        setParticles([]);
        setDodgeOffset({ x: 0, y: 0 });
        if (dismissTimeoutRef.current !== null) {
            clearTimeout(dismissTimeoutRef.current);
            dismissTimeoutRef.current = null;
        }
        stopChaos();
    }, [stopChaos]);

    const onMatch = useCallback(() => {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        setLevel((prev) => prev + 1);

        if (!reducedMotion) {
            const burst: PrideParticle[] = Array.from(
                { length: PARTICLES_PER_TRIGGER },
                (_, i) => ({
                    id: ++particleIdRef.current,
                    kind: (particleIdRef.current + i) % 3 === 0 ? "rainbow" : "paw",
                    colorClass:
                        PARTICLE_COLORS[(particleIdRef.current + i) % PARTICLE_COLORS.length],
                    left: Math.random() * 100,
                    size: 16 + Math.random() * 24,
                    duration: 2.5 + Math.random() * 2.5,
                    delay: Math.random() * 0.6,
                    spin: (Math.random() * 2 - 1) * 540,
                }),
            );
            setParticles((prev) => [...prev, ...burst].slice(-MAX_PARTICLES));
        }

        if (dismissTimeoutRef.current !== null) {
            clearTimeout(dismissTimeoutRef.current);
        }
        dismissTimeoutRef.current = setTimeout(dismiss, DISMISS_AFTER_MS);
    }, [dismiss]);

    useKeySequence(GAY_SEQUENCE, onMatch);

    // Title + favicon + selection/scrollbar chaos, escalating with level.
    useEffect(() => {
        if (level === 0) return;

        if (originalTitleRef.current === null) {
            originalTitleRef.current = document.title;
        }
        if (level >= 3) {
            document.title = `🌈 GAY x${level} 🌈`;
        }
        if (level >= 2) {
            document.documentElement.classList.add("pride-mode");
        }
        if (level >= 5 && !document.getElementById("pride-favicon")) {
            const link = document.createElement("link");
            link.id = "pride-favicon";
            link.rel = "icon";
            link.href =
                "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌈</text></svg>";
            document.head.appendChild(link);
        }
    }, [level]);

    // Cleanup on unmount (e.g. navigating via a hard reload of the tree).
    useEffect(() => stopChaos, [stopChaos]);

    if (level === 0) return null;

    // Bar starts at h-2 and grows 4px per extra trigger, capped at 32px.
    const barHeight = Math.min(8 + (level - 1) * 4, 32);
    const bannerPosition = BANNER_POSITIONS[(level - 1) % BANNER_POSITIONS.length];

    const dodge = () => {
        if (level < 4) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        setDodgeOffset({
            x: (Math.random() * 2 - 1) * 72,
            y: (Math.random() * 2 - 1) * 48,
        });
    };

    return (
        <>
            {/* rainbow frame: top always, bottom from level 3, sides from level 5 */}
            <div
                aria-hidden="true"
                className="pride-bar fixed inset-x-0 top-0 z-50"
                style={{ height: barHeight }}
            />
            {level >= 3 && (
                <div
                    aria-hidden="true"
                    className="pride-bar fixed inset-x-0 bottom-0 z-50"
                    style={{ height: barHeight }}
                />
            )}
            {level >= 5 && (
                <>
                    <div
                        aria-hidden="true"
                        className="fixed top-0 bottom-0 left-0 z-50"
                        style={{ width: barHeight, backgroundImage: VERTICAL_PRIDE }}
                    />
                    <div
                        aria-hidden="true"
                        className="fixed top-0 right-0 bottom-0 z-50"
                        style={{ width: barHeight, backgroundImage: VERTICAL_PRIDE }}
                    />
                </>
            )}

            {/* paw-print / rainbow rain */}
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
                {particles.map((particle) => {
                    const Icon = particle.kind === "rainbow" ? Rainbow : PawPrint;
                    const style: CSSProperties = {
                        left: `${particle.left}%`,
                        width: particle.size,
                        height: particle.size,
                        animationDuration: `${particle.duration}s`,
                        animationDelay: `${particle.delay}s`,
                        ["--pride-spin" as string]: `${particle.spin}deg`,
                    };
                    return (
                        <Icon
                            key={particle.id}
                            className={cn("pride-particle absolute -top-10", particle.colorClass)}
                            style={style}
                            onAnimationEnd={() =>
                                setParticles((prev) => prev.filter((p) => p.id !== particle.id))
                            }
                        />
                    );
                })}
            </div>

            <div
                role="status"
                className={cn(
                    "fixed z-50 flex w-max max-w-[calc(100vw-2rem)] items-center gap-3",
                    "rounded-full border border-border bg-card px-4 py-2 shadow-xl",
                    bannerPosition,
                    level >= 3 && "motion-safe:animate-[pride-shake_0.4s_ease-in-out_infinite]",
                )}
            >
                <Rainbow
                    aria-hidden="true"
                    className={cn(
                        "size-5 shrink-0 text-primary",
                        level >= 3 && "motion-safe:animate-spin",
                    )}
                />
                <p className="text-sm whitespace-nowrap text-muted-foreground">
                    <span className="font-semibold text-foreground">{prideMessage(level)}</span>{" "}
                    <Link href="/for-the-furries" className="text-link underline underline-offset-4 hover:text-link-hover">
                        embrace the furry page &gt;:3
                    </Link>
                </p>
                <button
                    type="button"
                    onClick={dismiss}
                    onMouseEnter={dodge}
                    onFocus={dodge}
                    aria-label="Dismiss pride (good luck)"
                    className={cn(
                        "focus-ring shrink-0 cursor-pointer rounded-full p-1 text-muted-foreground transition-transform duration-150 hover:text-foreground",
                        level >= 4 && "motion-reduce:transition-none",
                    )}
                    style={{ transform: `translate(${dodgeOffset.x}px, ${dodgeOffset.y}px)` }}
                >
                    <X aria-hidden="true" className="size-4" />
                </button>
            </div>
        </>
    );
}
