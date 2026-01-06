import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export function Blog() {
    return (
        <div className="min-h-screen bg-black text-white pt-24 px-4 md:pt-28 md:px-8">
            <Link to="/" className="inline-flex items-center text-white/60 hover:text-white mb-8 transition-colors">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
            </Link>
            <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-4xl md:text-6xl font-bold mb-8"
            >
                Blog
            </motion.h1>
            <div className="text-white/60">
                Articles coming soon...
            </div>
        </div>
    );
}
