import { cn } from "cn";

export const TopGrad = ({ className }: { className?: string }) => {
    return (
        <div
            className={cn(
                "pointer-events-none absolute top-0 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 w-2/1 blur-[90px] h-10 bg-primary/60",
                className,
            )}
        />
    );
};
