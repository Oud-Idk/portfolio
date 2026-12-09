import { cn } from "@/lib/utils";

export function PhotographyFooter({ className }: { className?: string }) {
    return (
        <footer
            className={cn(
                "flex flex-col gap-4 border-t border-border pt-8 text-xs text-muted-foreground sm:flex-row sm:items-start sm:justify-between",
                className,
            )}
        >
            <p className="max-w-3/4 leading-relaxed">
                © {new Date().getFullYear()} Oud • Built with Next.js &amp;
                Sanity. All rights reserved.
                <br />
                Subjects are welcome to use their photos for personal profiles
                &amp; socials as outlined on their shoot card.
            </p>
            <div className="flex shrink-0 flex-wrap gap-4 font-mono">
                <a
                    href="https://instagram.com/oud_idk"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xs transition-colors hover:text-foreground focus-ring"
                >
                    Instagram
                </a>
                <a
                    href="https://github.com/Oud-Idk"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xs transition-colors hover:text-foreground focus-ring"
                >
                    GitHub
                </a>
                <a
                    href="mailto:dayton@oud-idk.dev"
                    className="rounded-xs transition-colors hover:text-foreground focus-ring"
                >
                    Email
                </a>
            </div>
        </footer>
    );
}
