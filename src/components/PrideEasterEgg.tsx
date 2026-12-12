"use client";

import { useCallback } from "react";
import { useKeySequence } from "@/lib/useKeySequence";

const GAY_SEQUENCE = ["g", "a", "y"] as const;

function gayify_sentence(s: string, c: number) {
    const tokens = s.split(" ");
    let final = "";
    for (let t = 0; t < tokens.length; t++) {
        const should_gay = Math.random() < c;
        const pp = Math.random() < 0.5; // pp stands for prepend/postpend
        if (pp && should_gay) {
            final += (final.endsWith(" ") ? "" : " ") + "gay ";
            final += tokens[t] + " ";
        } else if (should_gay) {
            final += tokens[t] + " ";
            final += "gay ";
        } else if (!should_gay) {
            final += (final.endsWith(" ") ? "" : " ") + tokens[t] + " ";
        }
    }
    return final.trim();
}

export function PrideEasterEgg() {
    const onMatch = useCallback(() => {
        const els = document.querySelectorAll("*");
        const texts = document.querySelectorAll(
            "p, h1, h2, h3, h4, h5, h6, span",
        );
        els.forEach((el) => {
            const should_gay = Math.random() < 0.5;
            if (should_gay) {
                el.classList.add(
                    "bg-[linear-gradient(90deg,rgba(255,0,0,1)_0%,rgba(255,154,0,1)_10%,rgba(208,222,33,1)_20%,rgba(79,220,74,1)_30%,rgba(63,218,216,1)_40%,rgba(47,201,226,1)_50%,rgba(28,127,238,1)_60%,rgba(95,80,242,1)_70%,rgba(186,80,248,1)_80%,rgba(251,7,217,1)_90%,rgba(255,0,0,1)_100%)]",
                );
            }
        });
        texts.forEach((el) => {
            el.textContent = gayify_sentence(el.textContent, 0.35);
        });
    }, []);

    useKeySequence(GAY_SEQUENCE, onMatch);

    return null;
}
