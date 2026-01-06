import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const projects = [
    {
        title: "Beacons.ai - Market Research and Analytics Agents",
        description: "Intelligent autonomous agents built using Google ADK. Model agnostic and scalable on Vertex AI Cloud using the Agent Engine.",
        longDescription: "Building an open-source suite of autonomous AI agents using Google ADK, A2A, A2UI, Google Cloud, Agent Engine and Vertex AI.",
        tags: ["Google ADK", "A2A", "A2UI", "Vertex AI", "Agent Engine", "GCP", "Python"],
        date: "Dec 2025",
        type: "Personal Project",
        links: [
            { label: "GitHub", url: "https://github.com/Sidd-mukho77/beacons.ai", icon: <ExternalLink className="w-4 h-4 mr-2" /> }
        ]
    },
    {
        title: "Gorilla Battle Simulator",
        description: "3D battle simulation with AI-controlled entities.",
        longDescription: "Developed a 3D battle simulation using Three.js and WebGL with 50+ AI-controlled bots and Transformers integration for intelligent combat decision-making.",
        tags: ["Three.js", "WebGL", "Transformers", "AI"],
        date: "Dec 2025",
        type: "Personal Project",
        links: []
    },
    {
        title: "AI powered chatbots and voice agents",
        description: "Conversational AI system with Voice & RAG capabilities.",
        longDescription: "Built full-stack conversational AI systems with FastAPI, Pinecone vector database, Gemini, and ElevenLabs voice agents, including model tuning (PEFT), achieving 98% query accuracy on eval sets.",
        tags: ["FastAPI", "Pinecone", "Google Gemini", "ElevenLabs", "RAG", "n8n", "PostgreSQL", "Python"],
        date: "Nov 2025",
        type: "Synos",
        links: [
            { label: "Live Demo", url: "https://doc-rag-conversive-front.onrender.com", icon: <ExternalLink className="w-4 h-4 mr-2" /> }
        ]
    },
    {
        title: "EnerWe Analytics Dashboard",
        description: "Real-time weather & energy analytics platform.",
        longDescription: "Built a full-stack analytics platform processing 1K+ data points daily with real-time weather and energy visualizations.",
        tags: ["React", "Analytics", "Full-Stack", "Visualization"],
        date: "July 2025",
        type: "Personal Project",
        links: [
            { label: "Live Demo", url: "https://enerwe-dashboard.onrender.com", icon: <ExternalLink className="w-4 h-4 mr-2" /> }
        ]
    },
    {
        title: "Custom Quadcopter Drone",
        description: "Functional quadcopter with Arduino-based flight control.",
        longDescription: "Designed and built a functional quadcopter with Arduino-based flight control, implementing PID algorithms for stable autonomous flight.",
        tags: ["Arduino", "C++", "Hardware", "PID Algorithms"],
        date: "Sep 2023",
        type: "Personal Project",
        links: []
    }
];

export function Projects() {
    return (
        <div className="min-h-screen bg-black text-white pt-24 px-4 md:pt-28 md:px-8 pb-32 font-sans">
            <Link to="/" className="inline-flex items-center text-white/60 hover:text-white mb-8 transition-colors">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
            </Link>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto"
            >
                <h1 className="text-4xl md:text-6xl font-bold mb-4">Projects</h1>
                <p className="text-xl text-white/60 mb-12">Building intelligent systems and data-driven solutions.</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {projects.map((project, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <SpotlightCard className="h-full" spotlightColor="rgba(0, 229, 255, 0.2)">
                                <div className="flex justify-between items-start mb-4">
                                    <Badge variant="outline" className="text-white border-white/20">{project.type}</Badge>
                                    <span className="text-sm text-zinc-400">{project.date}</span>
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-2">{project.title}</h3>
                                <p className="text-zinc-400 text-sm mb-4">{project.description}</p>

                                <p className="text-sm text-zinc-300 mb-6 leading-relaxed">{project.longDescription}</p>

                                <div className="flex flex-wrap gap-2 mb-6">
                                    {project.tags.map((tag, i) => (
                                        <Badge key={i} variant="secondary" className="bg-zinc-800 text-zinc-300 hover:bg-zinc-700">
                                            {tag}
                                        </Badge>
                                    ))}
                                </div>

                                {project.links.length > 0 && (
                                    <div className="flex gap-2">
                                        {project.links.map((link, i) => (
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
