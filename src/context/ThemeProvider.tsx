"use client";

import { useLayoutEffect, type ReactNode } from "react";

const systemDark = "(prefers-color-scheme: dark)";

function applyTheme() {
    let stored: string | null = null;
    try {
        stored = localStorage.getItem("theme");
    } catch {}

    const dark =
        stored === "dark" ||
        (stored !== "light" && window.matchMedia(systemDark).matches);
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(dark ? "dark" : "light");
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    useLayoutEffect(() => {
        // React's development Strict Mode remount can reset attributes on <html>.
        applyTheme();

        const media = window.matchMedia(systemDark);
        const onStorage = (event: StorageEvent) => {
            if (event.key === "theme" || event.key === null) applyTheme();
        };

        media.addEventListener("change", applyTheme);
        window.addEventListener("storage", onStorage);
        return () => {
            media.removeEventListener("change", applyTheme);
            window.removeEventListener("storage", onStorage);
        };
    }, []);

    return children;
}
