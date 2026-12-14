import Link from "next/link";
import { buttonVariants } from "./ui/button";
import { MobileNav, type NavLink } from "./MobileNav";

const NAV_LINKS: NavLink[] = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About me" },
    { href: "/blog", label: "Blog" },
    { href: "/photography", label: "Photography" },
];

export const Header = () => {
    return (
        <div className="relative backdrop-blur-lg bg-background/85 p-4 sm:px-12 border-b flex flex-row items-center justify-between">
            <MobileNav links={NAV_LINKS} />

            <nav
                aria-label="Primary"
                className="flex w-full justify-end sm:justify-between lg:justify-start gap-4"
            >
                <div className="hidden sm:flex flex-row gap-4 items-center">
                    {NAV_LINKS.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            prefetch={false}
                            className={buttonVariants({ variant: "ghost" })}
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>

                <a
                    href="mailto:dayton@oud-idk.dev"
                    className={buttonVariants()}
                >
                    Get in touch
                </a>
            </nav>
            <p className="font-bold text-2xl hidden lg:block shrink-0">
                Oud / Dayton Glenn Japaryo
            </p>
        </div>
    );
};
