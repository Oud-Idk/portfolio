import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BackLinkProps {
    href: string;
    children: ReactNode;
    prefetch?: boolean;
    className?: string;
}

export function BackLink({
    href,
    children,
    prefetch = false,
    className,
}: BackLinkProps) {
    return (
        <Link
            href={href}
            prefetch={prefetch}
            className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "max-w-fit",
                className,
            )}
        >
            <ArrowLeft aria-hidden="true" />
            {children}
        </Link>
    );
}
