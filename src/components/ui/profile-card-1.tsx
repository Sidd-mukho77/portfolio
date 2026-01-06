import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

/**
 * --- Glassmorphism Profile Card Component ---
 * A responsive, animated, and themeable profile card with a glassmorphism effect.
 */

interface ActionButtonProps {
    text: string;
    href: string;
}

interface GlassmorphismProfileCardProps {
    avatarUrl: string;
    name: string;
    title: string;
    bio: string;
    actionButton: ActionButtonProps;
}

const GlassmorphismProfileCard: React.FC<GlassmorphismProfileCardProps> = ({
    avatarUrl,
    name,
    title,
    bio,
    actionButton,
}) => {
    return (
        <div className="relative w-full max-w-sm">
            <div
                className="relative flex flex-col items-center p-8 rounded-3xl border transition-all duration-500 ease-out backdrop-blur-xl bg-transparent border-white/10"
                style={{
                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                }}
            >
                <div className="w-24 h-24 mb-4 rounded-full p-1 border-2 border-white/20">
                    <img
                        src={avatarUrl}
                        alt={`${name}'s Avatar`}
                        className="w-full h-full rounded-full object-cover"
                        onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.onerror = null;
                            target.src = `https://placehold.co/96x96/6366f1/white?text=${name.charAt(0)}`;
                        }}
                    />
                </div>

                <h2 className="text-2xl font-bold text-card-foreground">{name}</h2>
                <p className="mt-1 text-sm font-medium text-primary">{title}</p>
                <p className="mt-4 text-center text-sm leading-relaxed text-muted-foreground">{bio}</p>

                <div className="w-1/2 h-px my-6 rounded-full bg-border" />

                <ActionButton action={actionButton} />
            </div>

            <div className="absolute inset-0 rounded-3xl -z-10 transition-all duration-500 ease-out blur-2xl opacity-30 bg-gradient-to-r from-[#2979FF]/50 to-[#FF80AB]/50" />
        </div>
    );
};

const ActionButton: React.FC<{ action: ActionButtonProps }> = ({ action }) => (
    <a
        href={action.href}
        onClick={(e) => e.preventDefault()}
        className="flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-base backdrop-blur-sm transition-all duration-300 ease-out hover:scale-[1.03] active:scale-95 group bg-[#FF6D00] text-white"
        style={{ boxShadow: '0 4px 20px rgba(255, 109, 0, 0.3)' }}
    >
        <span>{action.text}</span>
        <ArrowUpRight size={16} className="transition-transform duration-300 ease-out group-hover:rotate-45" />
    </a>
);

export { GlassmorphismProfileCard };
export type { GlassmorphismProfileCardProps };
export default GlassmorphismProfileCard;
