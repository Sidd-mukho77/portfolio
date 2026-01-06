import { motion } from "framer-motion";
import { ArrowLeft, Mail, MapPin, Linkedin, Github } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";

export function Contact() {
    return (
        <div className="min-h-screen bg-black text-white pt-24 px-4 md:pt-28 md:px-8 font-sans">
            <Link to="/" className="inline-flex items-center text-white/60 hover:text-white mb-8 transition-colors">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
            </Link>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-2xl mx-auto"
            >
                <h1 className="text-4xl md:text-6xl font-bold mb-4">Contact</h1>
                <p className="text-xl text-white/60 mb-12">Let's connect and build something amazing.</p>

                <Card className="bg-zinc-900 border-zinc-800 text-white">
                    <CardContent className="pt-6 space-y-6">
                        <a href="mailto:siddmukho.puneiat@gmail.com" className="flex items-center gap-4 text-zinc-300 hover:text-white transition-colors group">
                            <div className="p-3 rounded-full bg-zinc-800 group-hover:bg-zinc-700 transition-colors">
                                <Mail className="w-6 h-6" />
                            </div>
                            <span className="text-lg">siddmukho.puneiat@gmail.com</span>
                        </a>

                        <div className="flex items-center gap-4 text-zinc-300">
                            <div className="p-3 rounded-full bg-zinc-800">
                                <MapPin className="w-6 h-6" />
                            </div>
                            <span className="text-lg">Pune, Maharashtra</span>
                        </div>

                        <div className="flex gap-4 pt-4 border-t border-zinc-800">
                            <a
                                href="https://linkedin.com/in/shibendu-mukhopadhyay"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 flex items-center justify-center gap-2 p-3 rounded-lg bg-[#0077b5]/20 hover:bg-[#0077b5]/30 text-[#0077b5] font-medium transition-colors"
                            >
                                <Linkedin className="w-5 h-5" />
                                LinkedIn
                            </a>
                            <a
                                href="https://github.com/Sidd-mukho77"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 flex items-center justify-center gap-2 p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition-colors"
                            >
                                <Github className="w-5 h-5" />
                                GitHub
                            </a>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}
