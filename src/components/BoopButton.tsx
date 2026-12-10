"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";

const STORAGE_KEY = "furry-boops";
const CHANGED_EVENT = "furry-boops-changed";

function boopMessage(count: number): string {
    if (count >= 100) return "achievement unlocked: professional nose booper";
    if (count >= 50) return "you have booped so hard the nose filed a bug report";
    if (count >= 25) return "maximum boopification reached";
    if (count >= 10) return "the nose has been booped 10 times. it forgives you.";
    if (count >= 5) return "okay, that's a proper boop streak";
    if (count >= 1) return "booped! >:3";
    return "go on. boop the nose.";
}

function subscribeToBoops(onChange: () => void) {
    window.addEventListener("storage", onChange);
    window.addEventListener(CHANGED_EVENT, onChange);
    return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener(CHANGED_EVENT, onChange);
    };
}

function getStoredBoops(): number {
    try {
        const stored = Number(localStorage.getItem(STORAGE_KEY));
        return Number.isFinite(stored) && stored > 0 ? Math.trunc(stored) : 0;
    } catch {
        return 0;
    }
}

function getServerBoops() {
    return 0;
}

export function BoopButton() {
    const count = useSyncExternalStore(subscribeToBoops, getStoredBoops, getServerBoops);
    const [booped, setBooped] = useState(false);

    function boop() {
        try {
            localStorage.setItem(STORAGE_KEY, String(count + 1));
        } catch {
            // storage unavailable (private mode etc.)
        }
        window.dispatchEvent(new Event(CHANGED_EVENT));
    }

    return (
        <div className="flex flex-col items-center gap-3">
            <button
                type="button"
                onClick={boop}
                onPointerDown={() => setBooped(true)}
                onPointerUp={() => setBooped(false)}
                onPointerLeave={() => setBooped(false)}
                onPointerCancel={() => setBooped(false)}
                onKeyDown={(event) => {
                    if (event.key === " " || event.key === "Enter") setBooped(true);
                }}
                onKeyUp={() => setBooped(false)}
                onBlur={() => setBooped(false)}
                onContextMenu={(event) => event.preventDefault()}
                aria-label={`Boop the nose (${count} boop${count === 1 ? "" : "s"} so far)`}
                className={cn(
                    "group relative inline-flex size-32 cursor-pointer touch-none items-center justify-center rounded-[2rem] select-none",
                    "drop-shadow-xl sm:size-72 transition-none",
                    "hover:scale-105 active:translate-y-0.75 motion-reduce:transition-none motion-reduce:hover:scale-100",
                    "focus-ring",
                )}
            >
                {/* Both frames render stacked so the booped face is preloaded — no flicker on first boop. */}
                <Image
                    src="/BoopFrame1.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    width={512}
                    height={512}
                    sizes="384px"
                    className={cn(
                        "absolute inset-0 size-full object-contain",
                        booped ? "opacity-0" : "opacity-100",
                    )}
                />
                <Image
                    src="/BoopFrame2.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    width={512}
                    height={512}
                    sizes="384px"
                    className={cn(
                        "absolute inset-0 size-full object-contain",
                        booped ? "opacity-100" : "opacity-0",
                    )}
                />
            </button>
            <p aria-live="polite" className="text-center text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">
                    {count} boop{count === 1 ? "" : "s"}
                </span>. {boopMessage(count)}
            </p>
        </div>
    );
}
