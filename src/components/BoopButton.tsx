"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";

const STORAGE_KEY = "furry-boops";
const CHANGED_EVENT = "furry-boops-changed";

function boopMessage(count: number): string {
    if (count === 621) return "ahem... 👀";
    if (count >= 1000) return "congratulations, you legally own this wolf now";
    if (count >= 500) return "if you go longer, the wolf will lick you.";
    if (count >= 250) return "the snoot has lost 3mm of length.";
    if (count >= 100) return "achievement unlocked: professional snoot booper";
    if (count >= 50)
        return "you have booped so hard the snoot filed a bug report";
    if (count >= 25) return "maximum boopification reached";
    if (count >= 10) return "the nose has been booped 10 times. it likes you.";
    if (count >= 5) return "that's a boop streak. keep going~~";
    if (count >= 1) return "boop! >:3";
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
    useEffect(() => {
        console.log(
            "%c >:3 ",
            "background: #3b82f6; color: white; font-size: 20px; border-radius: 6px;",
        );
        console.log(
            "snooping in DevTools? throw a treat first: dayton@oud-idk.dev",
        );
    }, []);
    const count = useSyncExternalStore(
        subscribeToBoops,
        getStoredBoops,
        getServerBoops,
    );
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
                    if (event.key === " " || event.key === "Enter")
                        setBooped(true);
                }}
                onKeyUp={() => setBooped(false)}
                onBlur={() => setBooped(false)}
                onContextMenu={(event) => event.preventDefault()}
                aria-label={`Boop the nose (${count} boop${count === 1 ? "" : "s"} so far)`}
                className={cn(
                    "group relative inline-flex size-48 cursor-pointer touch-none items-center justify-center rounded-[2rem] select-none",
                    "drop-shadow-xl sm:size-72 transition-none",
                    "hover:scale-105 active:translate-y-0.75 motion-reduce:transition-none motion-reduce:hover:scale-100",
                    "focus-ring",
                    booped && (count % 2 === 0 ? "-rotate-1" : "rotate-1"),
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
            <p
                aria-live="polite"
                className="text-center text-sm text-purple-500"
            >
                <span
                    className={cn(
                        "font-semibold text-foreground",
                        count === 621 ? "text-[#fcb328]" : "",
                    )}
                >
                    {count} boop{count === 1 ? "" : "s"}
                </span>
                .{" "}
                <span className={count === 621 ? "text-[#014995]" : ""}>
                    {boopMessage(count)}
                </span>
            </p>
        </div>
    );
}
