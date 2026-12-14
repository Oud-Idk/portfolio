import {
    SiBluesky,
    SiGithub,
    SiInstagram,
    SiTelegram,
    SiX,
    SiYoutube,
} from "@icons-pack/react-simple-icons";
import { ArrowUpRight } from "lucide-react";
import { buttonVariants } from "./ui/button";
import { cn } from "cn";

export const Socials = ({ className }: { className?: string }) => {
    return (
        <div
            className={cn(
                "grid grid-cols-3 sm:flex items-center gap-1 *:flex-1 w-full sm:w-fit",
                className,
            )}
        >
            <a
                href="https://github.com/Oud-Idk"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
            >
                <SiGithub /> <ArrowUpRight />
            </a>

            <a
                href="https://instagram.com/oud_idk"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
            >
                <SiInstagram /> <ArrowUpRight />
            </a>

            <a
                href="https://www.youtube.com/@oud-idk"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
            >
                <SiYoutube /> <ArrowUpRight />
            </a>

            <a
                href="https://x.com/oud_idk"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
            >
                <SiX /> <ArrowUpRight />
            </a>

            <a
                href="https://bsky.app/profile/ouded-idk.bsky.social"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
            >
                <SiBluesky /> <ArrowUpRight />
            </a>

            <a
                href="https://t.me/ouded_idk"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
            >
                <SiTelegram /> <ArrowUpRight />
            </a>
        </div>
    );
};
