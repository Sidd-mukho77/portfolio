import { motion } from "framer-motion";

interface SimpleBlurTextProps {
    text: string;
    className?: string;
    delay?: number;
}

// Simple blur text animation using framer-motion (replaces ReactBits BlurText)
export function SimpleBlurText({ text, className = "", delay = 0 }: SimpleBlurTextProps) {
    const words = text.split(" ");

    return (
        <span className={`flex flex-wrap ${className}`}>
            {words.map((word, index) => (
                <motion.span
                    key={index}
                    initial={{ filter: "blur(10px)", opacity: 0, y: 20 }}
                    animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
                    transition={{
                        duration: 0.5,
                        delay: delay + index * 0.1,
                        ease: "easeOut"
                    }}
                    style={{ display: "inline-block", marginRight: "0.25em" }}
                >
                    {word}
                </motion.span>
            ))}
        </span>
    );
}

export default SimpleBlurText;
