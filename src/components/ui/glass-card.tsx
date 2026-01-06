import React from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/ui/card"

type CardProps = React.ComponentProps<typeof Card>

interface GlassCardProps extends CardProps {
    colored?: boolean
}

export function GlassCard({ className, colored = false, ...props }: GlassCardProps) {
    return (
        <Card
            className={cn(
                "bg-white/10 dark:bg-black/40 backdrop-blur-xl border-white/20 dark:border-white/10 shadow-xl",
                colored && "bg-gradient-to-br from-white/20 to-white/5 dark:from-white/10 dark:to-transparent",
                className
            )}
            {...props}
        />
    )
}
