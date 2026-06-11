"use client";

import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export interface User {
    id: string;
    email: string;
    name?: string;
}

export function useUser() {
    const { data, error, mutate, isValidating } = useSWR<{ user: User | null }>(
        "/api/auth/me",
        fetcher,
        {
            revalidateOnFocus: false,
            revalidateOnReconnect: false,
        }
    );

    return {
        user: data?.user || null,
        loading: !data && !error,
        isValidating,
        error,
        mutate,
    };
}
