'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X,
    MessageSquare,
    Bot,
    ChevronRight,
    Sparkles,
    Plus,
    Star,
    Briefcase,
    Send,
    Minus,
    Maximize2,
    Minimize2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWatchlist } from '@/hooks/useWatchlist';
import { usePortfolio } from '@/hooks/usePortfolio';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
    actions?: {
        type: 'watchlist' | 'portfolio';
        symbol: string;
        label: string;
    }[];
}

interface DashboardChatbotProps {
    allSymbols: { symbol: string; description: string }[];
    allQuotes: Record<string, any>;
}

export function DashboardChatbot({ allSymbols, allQuotes }: DashboardChatbotProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const { watchlist, toggleWatchlist } = useWatchlist();
    const { addPosition: addToPortfolio } = usePortfolio();

    // Initial message
    useEffect(() => {
        if (messages.length === 0) {
            setMessages([
                {
                    id: 'welcome',
                    role: 'assistant',
                    content: "Hi! I'm your Smart AI Market Agent. I can now search across over 25,000 stocks globally. Ask me about any company or symbol!",
                    timestamp: Date.now(),
                }
            ]);
        }
    }, [messages.length]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const handleSend = () => {
        if (!inputValue.trim()) return;

        const newUserMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: inputValue,
            timestamp: Date.now(),
        };

        setMessages(prev => [...prev, newUserMessage]);
        setInputValue('');
        setIsTyping(true);

        // Process response logic
        setTimeout(() => {
            const lowerInput = inputValue.toLowerCase();
            let response = "";
            let actions: Message['actions'] = [];

            // 1. Check for specific stock info (Global Search)
            const words = lowerInput.split(' ');
            let foundStock = null;

            // Priority 1: Exact symbol match
            const potentialSymbol = words.find(w => allSymbols.some(s => s.symbol.toLowerCase() === w.replace(/[^a-z]/g, '')));
            if (potentialSymbol) {
                const sym = potentialSymbol.replace(/[^a-z]/g, '').toUpperCase();
                const metadata = allSymbols.find(s => s.symbol === sym);
                if (metadata) foundStock = { ...metadata, ...allQuotes[sym] };
            }

            // Priority 2: Name match if no symbol found
            if (!foundStock) {
                foundStock = allSymbols.find(s => s.description?.toLowerCase().includes(lowerInput));
                if (foundStock) {
                    const sym = foundStock.symbol;
                    foundStock = { ...foundStock, ...allQuotes[sym] };
                }
            }

            if (foundStock && (lowerInput.includes('info') || lowerInput.includes('details') || lowerInput.includes('what is') || lowerInput.includes('price') || foundStock.symbol.toLowerCase() === lowerInput)) {
                const sym = foundStock.symbol;
                const price = foundStock.price || allQuotes[sym]?.price;
                const change = foundStock.changePercent || allQuotes[sym]?.changePercent;

                response = `I found **${foundStock.description || sym}** (${sym}) in the global market. `;
                if (price) {
                    response += `It is currently trading at **$${price.toFixed(2)}** (${change >= 0 ? '+' : ''}${change.toFixed(2)}%).`;
                } else {
                    response += `I have the metadata, but I'll need you to view its details to fetch the live price.`;
                }

                actions = [
                    { type: 'watchlist', symbol: sym, label: `Track ${sym}` },
                    { type: 'portfolio', symbol: sym, label: `Buy ${sym}` }
                ];
            }
            // 2. Recommend Logic (Global scan)
            else if (lowerInput.includes('recommend') || lowerInput.includes('buy') || lowerInput.includes('good stock')) {
                const allFetched = Object.values(allQuotes);
                const topGainer = allFetched.sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0))[0];

                if (topGainer) {
                    const meta = allSymbols.find(s => s.symbol === topGainer.symbol);
                    response = `Based on my global market scan, **${meta?.description || topGainer.symbol}** is showing the strongest momentum today, up **${topGainer.changePercent.toFixed(2)}%**.`;
                    actions = [
                        { type: 'watchlist', symbol: topGainer.symbol, label: `Watch ${topGainer.symbol}` },
                        { type: 'portfolio', symbol: topGainer.symbol, label: `Buy ${topGainer.symbol}` }
                    ];
                } else {
                    response = "I'm scanning the global pages now. Try asking me about a specific sector or company like 'Apple' or 'Tesla'!";
                }
            }
            // 3. Top Gainer Search
            else if (lowerInput.includes('high') || lowerInput.includes('gainer')) {
                const allFetched = Object.values(allQuotes);
                const topGainer = allFetched.sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0))[0];

                if (topGainer) {
                    response = `The highest performing stock I've found across all pages so far is **${topGainer.symbol}**, surging **${topGainer.changePercent.toFixed(2)}%**!`;
                    actions = [{ type: 'watchlist', symbol: topGainer.symbol, label: `Watch ${topGainer.symbol}` }];
                } else {
                    response = "I'm still indexing the market. As you browse more pages, I'll be able to tell you exactly which stock is leading the market!";
                }
            }
            else {
                response = "I've searched all available market records. I can help you find any stock by name or symbol, provide price summaries, and track them for you. Try 'What is Apple's price?'";
            }

            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: response,
                timestamp: Date.now(),
                actions
            }]);
            setIsTyping(false);
        }, 1500);
    };

    const performAction = (action: { type: 'watchlist' | 'portfolio', symbol: string }) => {
        if (action.type === 'watchlist') {
            toggleWatchlist(action.symbol);
            setMessages(prev => [...prev, {
                id: Date.now().toString(),
                role: 'assistant',
                content: `Success! **${action.symbol}** has been added to your global watchlist. ⭐️`,
                timestamp: Date.now(),
            }]);
        } else if (action.type === 'portfolio') {
            const price = allQuotes[action.symbol]?.price || 0;
            if (price > 0) {
                addToPortfolio(action.symbol, 10, price);
                setMessages(prev => [...prev, {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: `Transaction complete! Added 10 shares of **${action.symbol}** to your portfolio at $${price.toFixed(2)}. 💼`,
                    timestamp: Date.now(),
                }]);
            } else {
                setMessages(prev => [...prev, {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: `I'm sorry, I can't process the purchase of **${action.symbol}** without a verified real-time price. Please view the stock details first!`,
                    timestamp: Date.now(),
                }]);
            }
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end gap-4">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{
                            opacity: 1,
                            scale: 1,
                            y: 0,
                            height: isMinimized ? '60px' : '500px',
                            width: isMinimized ? '200px' : '380px'
                        }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="bg-card border border-border shadow-2xl rounded-3xl overflow-hidden flex flex-col"
                    >
                        {/* Header */}
                        <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                    <Bot className="w-5 h-5" />
                                </div>
                                <span className="font-bold text-sm">AI Agent</span>
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse ml-1" />
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setIsMinimized(!isMinimized)}
                                    className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                                >
                                    {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1.5 hover:bg-muted rounded-lg transition-colors"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        {!isMinimized && (
                            <>
                                {/* Chat Body */}
                                <div
                                    ref={scrollRef}
                                    className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide"
                                >
                                    {messages.map((msg) => (
                                        <div key={msg.id} className="space-y-2">
                                            <div className={cn(
                                                "max-w-[85%] rounded-2xl p-3 text-sm leading-relaxed",
                                                msg.role === 'assistant'
                                                    ? "bg-muted text-foreground rounded-tl-none border border-border"
                                                    : "bg-primary text-primary-foreground ml-auto rounded-tr-none"
                                            )}>
                                                {msg.content.split('**').map((part, i) =>
                                                    i % 2 === 1 ? <b key={i} className="font-bold text-primary-foreground underline decoration-primary-foreground/30">{part}</b> : part
                                                )}
                                            </div>
                                            {msg.actions && (
                                                <div className="flex flex-wrap gap-2 pl-1">
                                                    {msg.actions.map((action, idx) => (
                                                        <button
                                                            key={idx}
                                                            onClick={() => performAction(action)}
                                                            className={cn(
                                                                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all",
                                                                action.type === 'watchlist'
                                                                    ? "bg-amber-400/10 text-amber-600 border border-amber-400/20 hover:bg-amber-400/20"
                                                                    : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
                                                            )}
                                                        >
                                                            {action.type === 'watchlist' ? <Star className="w-3 h-3" /> : <Briefcase className="w-3 h-3" />}
                                                            {action.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                    {isTyping && (
                                        <div className="bg-muted text-foreground w-fit rounded-2xl p-3 rounded-tl-none border border-border flex gap-1">
                                            <div className="w-1 h-1 rounded-full bg-foreground/40 animate-bounce" />
                                            <div className="w-1 h-1 rounded-full bg-foreground/40 animate-bounce [animation-delay:0.2s]" />
                                            <div className="w-1 h-1 rounded-full bg-foreground/40 animate-bounce [animation-delay:0.4s]" />
                                        </div>
                                    )}
                                </div>

                                {/* Input Footer */}
                                <div className="p-4 border-t border-border">
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={inputValue}
                                            onChange={(e) => setInputValue(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                            placeholder="Ask me anything..."
                                            className="w-full bg-muted border border-border rounded-xl py-3 pl-4 pr-10 text-xs focus:outline-none focus:ring-1 focus:ring-primary/30"
                                        />
                                        <button
                                            onClick={handleSend}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                        >
                                            <Send className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                                        <button
                                            onClick={() => { setInputValue("Which stock is going high?"); }}
                                            className="whitespace-nowrap bg-muted hover:bg-muted/80 text-[10px] font-medium px-3 py-1.5 rounded-lg border border-border transition-colors"
                                        >
                                            🚀 Top Gainer
                                        </button>
                                        <button
                                            onClick={() => { setInputValue("Recommend a stock to buy"); }}
                                            className="whitespace-nowrap bg-muted hover:bg-muted/80 text-[10px] font-medium px-3 py-1.5 rounded-lg border border-border transition-colors"
                                        >
                                            📈 Best Buy
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Bubble Button */}
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300",
                    isOpen ? "bg-card text-foreground border border-border" : "bg-primary text-primary-foreground"
                )}
            >
                {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
                {!isOpen && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-primary"></span>
                    </span>
                )}
            </motion.button>
        </div>
    );
}
