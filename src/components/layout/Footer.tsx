export function Footer() {
    return (
        <footer className="w-full border-t py-6 bg-background">
            <div className="container mx-auto px-4 flex flex-col items-center justify-between gap-4 md:h-24 md:flex-row md:py-0">
                <p className="text-sm text-muted-foreground">
                    Built with Next.js 15 & Finnhub API. Real-time market data.
                </p>
                <p className="text-sm text-muted-foreground">
                    © {new Date().getFullYear()} StockDash Inc.
                </p>
            </div>
        </footer>
    );
}
