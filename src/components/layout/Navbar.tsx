"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { Sun, Moon, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import UserNav from "@/components/auth/UserNav";

export function Navbar() {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    return (
        <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-16 items-center justify-between mx-auto px-4">
                <div className="flex items-center gap-4">
                    <UserNav />
                    <div className="flex items-center gap-2">
                        <TrendingUp className="h-6 w-6 text-primary" />
                        <Link href="/" className="font-bold tracking-tight hidden sm:block">
                            StockDash
                        </Link>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                        className="p-2 rounded-full hover:bg-muted transition-colors"
                        aria-label="Toggle theme"
                    >
                        {mounted && (theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />)}
                    </button>
                </div>
            </div>
        </nav>
    );
}
