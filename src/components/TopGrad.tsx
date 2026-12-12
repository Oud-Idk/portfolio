import { cn } from "cn";

export const TopGrad = ({ className }: { className?: string }) => {
    return (
        // Clip prevention due to hierarchies
        <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 overflow-x-clip"
        >
            <div
                className={cn(
                    "pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2/1 blur-[90px] h-10 bg-primary/60",
                    className,
                )}
            />
        </div>
    );
};
