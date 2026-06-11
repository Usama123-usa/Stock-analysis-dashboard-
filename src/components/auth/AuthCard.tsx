'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AuthCardProps {
    front: React.ReactNode;
    back: React.ReactNode;
    isFlipped: boolean;
}

export default function AuthCard({ front, back, isFlipped }: AuthCardProps) {
    return (
        <div className="perspective-1000 w-full h-[550px]">
            <motion.div
                className="relative w-full h-full preserve-3d"
                initial={false}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.8, type: "spring", stiffness: 260, damping: 20 }}
            >
                {/* Front Side */}
                <div
                    className="absolute inset-0 backface-hidden"
                    style={{ WebkitBackfaceVisibility: 'hidden' }}
                >
                    <div className="w-full h-full bg-card border border-border rounded-3xl shadow-lg overflow-hidden p-8 flex flex-col">
                        {front}
                    </div>
                </div>

                {/* Back Side */}
                <div
                    className="absolute inset-0 backface-hidden rotate-y-180"
                    style={{ WebkitBackfaceVisibility: 'hidden' }}
                >
                    <div className="w-full h-full bg-card border border-border rounded-3xl shadow-lg overflow-hidden p-8 flex flex-col">
                        {back}
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
