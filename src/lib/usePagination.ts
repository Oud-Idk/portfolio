import { useCallback, useEffect, useRef, useState } from "react";

export type LoadError = "reset" | "more" | null;

export interface PageResult<T> {
    items: T[];
    hasMore: boolean;
}

type FetchPage<T> = (
    offset: number,
    limit: number,
    signal: AbortSignal,
) => Promise<PageResult<T>>;

interface UsePaginationOptions<T> {
    /**
     * Stable identity of the current query/filter set. Changing it loads the
     * first page again. The initial key must describe `initialItems` (usually
     * the server-rendered first page), so that first load is skipped.
     */
    key: string;
    initialItems: T[];
    initialHasMore: boolean;
    pageSize: number;
    getId: (item: T) => string;
    fetchPage: FetchPage<T>;
    sentinelRootMargin?: string;
}

function isAbortError(error: unknown): boolean {
    return error instanceof DOMException && error.name === "AbortError";
}

/**
 * Offset-paginated list with search/filter resets, infinite-scroll sentinel,
 * and separate retry handling for a failed first page versus a
 * failed append, which keeps the already-loaded items on screen.
 */
export function usePagination<T>({
    key,
    initialItems,
    initialHasMore,
    pageSize,
    getId,
    fetchPage,
    sentinelRootMargin = "600px 0px",
}: UsePaginationOptions<T>) {
    const [items, setItems] = useState(initialItems);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<LoadError>(null);
    const [retryToken, setRetryToken] = useState(0);

    const sentinelRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<AbortController | null>(null);
    const generationRef = useRef(0);
    const loadingRef = useRef(false);
    // `null` means nothing usable is loaded for the active key
    const loadedKeyRef = useRef<string | null>(key);

    // Fetch callbacks are recreated on most renders
    const fetchPageRef = useRef(fetchPage);
    const getIdRef = useRef(getId);
    useEffect(() => {
        fetchPageRef.current = fetchPage;
        getIdRef.current = getId;
    });

    // Load the first page whenever the committed key changes.
    useEffect(() => {
        if (loadedKeyRef.current === key) return;

        const generation = ++generationRef.current;
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;

        loadingRef.current = true;
        setLoading(true);
        setError(null);

        fetchPageRef
            .current(0, pageSize, controller.signal)
            .then((page) => {
                if (generation !== generationRef.current) return;
                loadedKeyRef.current = key;
                setItems(page.items);
                setHasMore(page.hasMore);
            })
            .catch((requestError) => {
                if (
                    generation !== generationRef.current ||
                    isAbortError(requestError)
                )
                    return;
                loadedKeyRef.current = null;
                setItems([]);
                setHasMore(false);
                setError("reset");
            })
            .finally(() => {
                if (generation !== generationRef.current) return;
                setLoading(false);
                loadingRef.current = false;
            });

        return () => controller.abort();
    }, [key, pageSize, retryToken]);

    // Append the next page. Guarded by `loadingRef` so the sentinel, the
    // button, and an in-flight request can never overlap.
    const loadMore = useCallback(async () => {
        if (loadingRef.current || !hasMore || loadedKeyRef.current !== key)
            return;

        const generation = generationRef.current;
        const controller = new AbortController();
        controllerRef.current = controller;

        loadingRef.current = true;
        setLoading(true);
        setError(null);

        try {
            const page = await fetchPageRef.current(
                items.length,
                pageSize,
                controller.signal,
            );
            if (generation !== generationRef.current) return;
            setItems((current) => {
                const seen = new Set(current.map(getIdRef.current));
                return [
                    ...current,
                    ...page.items.filter(
                        (item) => !seen.has(getIdRef.current(item)),
                    ),
                ];
            });
            setHasMore(page.hasMore);
        } catch (requestError) {
            if (
                generation === generationRef.current &&
                !isAbortError(requestError)
            ) {
                setError("more");
            }
        } finally {
            if (generation === generationRef.current) {
                setLoading(false);
                loadingRef.current = false;
            }
        }
    }, [key, hasMore, pageSize, items.length]);

    // Trigger the next page when the sentinel approaches the viewport. Pause
    // automatic retries after a failure.
    useEffect(() => {
        const node = sentinelRef.current;
        if (!node || !hasMore || error === "more") return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting))
                    void loadMore();
            },
            { rootMargin: sentinelRootMargin },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [error, hasMore, loadMore, sentinelRootMargin]);

    useEffect(() => () => controllerRef.current?.abort(), []);

    const retry = useCallback(() => {
        setRetryToken((token) => token + 1);
    }, []);

    return { items, hasMore, loading, error, retry, loadMore, sentinelRef };
}
