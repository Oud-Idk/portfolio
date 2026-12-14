"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "cn";

import { buttonVariants } from "./ui/button";

export interface NavLink {
    href: string;
    label: string;
}

interface MobileNavProps {
    links: readonly NavLink[];
}

export function MobileNav({ links }: MobileNavProps) {
    const [open, setOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const pathname = usePathname();

    // Close the menu whenever navigation happens (e.g. via a page link).
    const [prevPathname, setPrevPathname] = useState(pathname);
    if (prevPathname !== pathname) {
        setPrevPathname(pathname);
        setOpen(false);
    }

    useEffect(() => {
        if (!open) return;

        const media = window.matchMedia("(min-width: 640px)");
        const onBreakpointChange = (event: MediaQueryListEvent) => {
            if (event.matches) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        };

        media.addEventListener("change", onBreakpointChange);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            media.removeEventListener("change", onBreakpointChange);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    const isActive = (href: string) =>
        href === "/"
            ? pathname === "/"
            : pathname === href || pathname?.startsWith(`${href}/`);

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                className={cn(
                    buttonVariants({ variant: "ghost", size: "icon" }),
                    "sm:hidden",
                )}
                aria-expanded={open}
                aria-controls="mobile-nav"
                aria-label={open ? "Close menu" : "Open menu"}
                onClick={() => setOpen((value) => !value)}
            >
                {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>

            {open && (
                <nav
                    id="mobile-nav"
                    aria-label="Primary"
                    className="absolute inset-x-0 top-full animate-in border-b bg-background/95 backdrop-blur-lg fade-in duration-200 slide-in-from-top-2 motion-reduce:animate-none sm:hidden"
                >
                    <ul className="flex flex-col gap-1 p-2">
                        {links.map((link) => {
                            const active = isActive(link.href);
                            return (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        prefetch={false}
                                        aria-current={
                                            active ? "page" : undefined
                                        }
                                        onClick={() => setOpen(false)}
                                        className={cn(
                                            buttonVariants({
                                                variant: "ghost",
                                            }),
                                            "h-11 w-full justify-start px-3 text-base",
                                            active &&
                                                "bg-muted text-foreground",
                                        )}
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            )}
        </>
    );
}
