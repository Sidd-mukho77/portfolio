import { motion } from "framer-motion";
import { ArrowLeft, Github } from "lucide-react";
import { Link } from "react-router-dom";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const agents = [
    {
        title: "Beacons.ai - Market Research and Analytics Agents",
        description: "Building an open-source suite of autonomous AI agents using Google ADK, A2A, A2UI, Google Cloud, Agent Engine and Vertex AI.",
        tags: ["Google ADK", "A2A", "A2UI", "Vertex AI", "Agent Engine", "GCP"],
        links: [
            { label: "GitHub", url: "https://github.com/Sidd-mukho77/beacons.ai", icon: <Github className="w-4 h-4 mr-2" /> }
        ]
    }
];

export function Agents() {
    return (
        <div className="min-h-screen bg-black text-white pt-24 px-4 md:pt-28 md:px-8 font-sans">
            <Link to="/" className="inline-flex items-center text-white/60 hover:text-white mb-8 transition-colors">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
            </Link>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto"
            >
                <h1 className="text-4xl md:text-6xl font-bold mb-4">AI Agents</h1>
                <p className="text-xl text-white/60 mb-12">Autonomous systems and intelligent assistants.</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {agents.map((agent, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <SpotlightCard className="h-full" spotlightColor="rgba(0, 229, 255, 0.2)">
                                <h3 className="text-2xl font-bold text-white mb-2">{agent.title}</h3>
                                <p className="text-zinc-400 mb-6">{agent.description}</p>

                                <div className="flex flex-wrap gap-2 mb-6">
                                    {agent.tags.map((tag, i) => (
                                        <Badge key={i} variant="secondary" className="bg-zinc-800 text-zinc-300 hover:bg-zinc-700">
                                            {tag}
                                        </Badge>
                                    ))}
                                </div>

                                {agent.links.length > 0 && (
                                    <div className="flex gap-2">
                                        {agent.links.map((link, i) => (
                                            <Button key={i} variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10" asChild>
                                                <a href={link.url} target="_blank" rel="noopener noreferrer">
                                                    {link.icon}
                                                    {link.label}
                                                </a>
                                            </Button>
                                        ))}
                                    </div>
                                )}
                            </SpotlightCard>
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        </div>
    );
}
