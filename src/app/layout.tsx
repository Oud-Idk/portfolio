import type { Metadata } from "next";
import Script from "next/script";
import { Geist_Mono, Inter } from "next/font/google";
import { cn } from "cn";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeProvider";
import { PrideEasterEgg } from "@/components/PrideEasterEgg";
import { ReactNode } from "react";
import { TopGrad } from "@/components/TopGrad";
import { Header } from "@/components/Header";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
    preload: false,
});

export const metadata: Metadata = {
    // Used to resolve relative OG/image URLs into absolute ones, which social
    // scrapers require. Set to the public origin the Worker is served from.
    metadataBase: new URL(
        process.env.NEXT_PUBLIC_SITE_URL ?? "https://oud-idk.dev",
    ),
    title: {
        default: "Dayton Glenn Japaryo - Full-Stack Software Engineer",
        template: "%s - Oud",
    },
    description:
        "Full-stack engineer building fast, accessible web applications. React, Next.js, TypeScript, Node.js, Rust, and PostgreSQL.",
    authors: [{ name: "Dayton Glenn Japaryo", url: "https://oud-idk.dev" }],
    creator: "Dayton Glenn Japaryo",
    openGraph: {
        type: "website",
        locale: "en_US",
        url: "/",
        siteName: "Dayton Japaryo",
        title: "Dayton Glenn Japaryo - Full-Stack Software Engineer",
        description:
            "Full-stack engineer building fast, accessible web applications. React, Next.js, TypeScript, Node.js, Rust, and PostgreSQL.",
    },
    twitter: {
        card: "summary_large_image",
        title: "Dayton Glenn Japaryo - Full-Stack Software Engineer",
        description:
            "Full-stack engineer building fast, accessible web applications. React, Next.js, TypeScript, Node.js, Rust, and PostgreSQL.",
    },
    robots: { index: true, follow: true },
    alternates: {
        types: { "application/atom+xml": "/atom.xml" },
    },
};

interface RootLayoutProps {
    children: ReactNode;
}

const cfAnalyticsToken = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

/** Runs before first paint; keep storage key and fallback in sync with ThemeProvider. */
const themeInitScript = `(function(){try{var stored=localStorage.getItem("theme");var dark=stored==="dark"||(stored!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var root=document.documentElement;root.classList.remove("light","dark");root.classList.add(dark?"dark":"light");root.style.colorScheme=dark?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }: RootLayoutProps) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={cn(
                "h-full overflow-x-clip",
                "antialiased",
                geistMono.variable,
                "font-sans",
                inter.variable,
            )}
        >
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
            </head>
            <body className="flex flex-col min-h-dvh">
                <header className="sticky top-0 z-50 border-b border-border/40">
                    <Header />
                </header>

                <main className="relative flex-1 px-12 py-12 selection:bg-brand/50 selection:text-foreground mx-auto w-full">
                    <TopGrad />
                    <ThemeProvider>
                        <div className="w-full min-w-0 max-w-7xl mx-auto">
                            {children}
                        </div>
                        <PrideEasterEgg />
                    </ThemeProvider>
                </main>

                {/*
                 * Cloudflare Web Analytics. If the zone has automatic injection
                 * enabled, leave NEXT_PUBLIC_CF_ANALYTICS_TOKEN unset so page views
                 * aren't counted twice.
                 */}
                {cfAnalyticsToken && (
                    <Script
                        id="cf-web-analytics"
                        src="https://static.cloudflareinsights.com/beacon.min.js"
                        data-cf-beacon={JSON.stringify({
                            token: cfAnalyticsToken,
                        })}
                        strategy="afterInteractive"
                    />
                )}
            </body>
        </html>
    );
}
