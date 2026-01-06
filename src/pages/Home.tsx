import { memo, useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, BookOpen, FileText, Sun, Cloud, CloudRain, CloudSnow, CloudLightning, CloudFog, FolderOpen, ArrowUp, Code, Mail, Link as LinkIcon, Download, Linkedin } from "lucide-react";
import { SiPython, SiTypescript, SiReact, SiTensorflow, SiNodedotjs, SiDocker, SiFastapi, SiLangchain, SiSupabase, SiTableau, SiGithub, SiLinkedin } from "react-icons/si";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import VideoBackground from "@/components/ui/video-background";
import MagicBento from "@/components/MagicBento";
import type { BentoCardProps } from "@/components/MagicBento";
import LogoLoop from "@/components/LogoLoop";
import Shuffle from "@/components/ui/shuffle";
import { SketchfabViewer, customAnnotations } from "@/components/SketchfabViewer";
import type { SketchfabViewerRef } from "@/components/SketchfabViewer";
import {
    Stepper,
    StepperIndicator,
    StepperItem,
    StepperSeparator,
    StepperTrigger,
} from "@/components/ui/stepper";

gsap.registerPlugin(ScrollTrigger);

const techLogos = [
    { node: <SiPython className="text-white" />, title: "Python" },
    { node: <SiTypescript className="text-white" />, title: "TypeScript" },
    { node: <SiReact className="text-white" />, title: "React" },
    { node: <SiFastapi className="text-white" />, title: "FastAPI" },
    { node: <SiTensorflow className="text-white" />, title: "TensorFlow" },
    { node: <SiLangchain className="text-white" />, title: "LangChain" },
    { node: <SiSupabase className="text-white" />, title: "Supabase" },
    { node: <SiNodedotjs className="text-white" />, title: "Node.js" },
    { node: <SiDocker className="text-white" />, title: "Docker" },
    { node: <SiTableau className="text-white" />, title: "Tableau" },
];

const MemoizedLogoLoop = memo(LogoLoop);

const getWeatherIcon = (code: number) => {
    if (code === 0) return Sun;
    if (code >= 1 && code <= 3) return Cloud;
    if (code >= 45 && code <= 48) return CloudFog;
    if (code >= 51 && code <= 67) return CloudRain;
    if (code >= 71 && code <= 77) return CloudSnow;
    if (code >= 80 && code <= 82) return CloudRain;
    if (code >= 85 && code <= 86) return CloudSnow;
    if (code >= 95 && code <= 99) return CloudLightning;
    return Cloud;
};

const bentoItems: BentoCardProps[] = [
    {
        title: 'GitHub',
        description: 'Check out my code',
        label: <Code className="w-5 h-5" />,
        color: 'rgba(24, 23, 23, 0.2)',
        onClick: () => window.open('https://github.com/Sidd-mukho77', '_blank')
    },
    {
        title: 'Contact',
        description: "Let's connect",
        label: <Mail className="w-5 h-5" />,
        color: 'rgba(101, 31, 255, 0.2)',
    },
    {
        title: 'LinkedIn',
        description: 'Professional profile',
        label: <Linkedin className="w-5 h-5" />,
        color: 'rgba(0, 119, 181, 0.2)',
        onClick: () => window.open('https://linkedin.com/in/shibendu-mukhopadhyay', '_blank')
    },
    {
        title: 'Resume',
        description: 'My CV',
        label: <Download className="w-5 h-5" />,
        color: 'rgba(255, 87, 34, 0.2)',
        onClick: () => window.open('/assets/Shibendu_CV_2025 (15).pdf', '_blank')
    },
    {
        title: 'Projects',
        description: 'My Work',
        label: <FolderOpen className="w-5 h-5" />,
        color: 'rgba(41, 121, 255, 0.2)',
    },
    {
        title: 'Blog',
        description: 'Articles',
        label: <BookOpen className="w-5 h-5" />,
        color: 'rgba(0, 200, 83, 0.2)',
    }
];

export function Home() {
    const navigate = useNavigate();
    const [currentTime, setCurrentTime] = useState<string>("");
    const [weather, setWeather] = useState<{ temp: number; code: number } | null>(null);
    const [currentAnnotation, setCurrentAnnotation] = useState(0);

    const modelSectionRef = useRef<HTMLDivElement>(null);
    const viewerRef = useRef<SketchfabViewerRef>(null);

    // Time update effect
    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            setCurrentTime(now.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
                timeZone: "Asia/Kolkata"
            }));
        };
        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, []);

    // Weather fetch effect
    useEffect(() => {
        const fetchWeather = async () => {
            try {
                const res = await fetch(
                    "https://api.open-meteo.com/v1/forecast?latitude=18.52&longitude=73.86&current=temperature_2m,weather_code&timezone=Asia/Kolkata"
                );
                const data = await res.json();
                setWeather({
                    temp: Math.round(data.current.temperature_2m),
                    code: data.current.weather_code
                });
            } catch (e) {
                console.error("Failed to fetch weather:", e);
            }
        };
        fetchWeather();
        const interval = setInterval(fetchWeather, 10 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    const handleStepperClick = useCallback((step: number) => {
        setCurrentAnnotation(step);
        viewerRef.current?.gotoAnnotation(step);
    }, []);

    const scrollToTop = useCallback(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    const WeatherIcon = weather ? getWeatherIcon(weather.code) : Cloud;

    return (
        <div className="bg-black">
            <div className="min-h-screen supports-[min-height:100dvh]:min-h-[100dvh] text-white relative">
                <div className="fixed inset-0 z-0">
                    <VideoBackground />
                </div>

                <div className="relative z-10 p-4 md:p-6 pb-10 pt-24 md:pt-6">
                    <motion.header
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="flex flex-col md:flex-row justify-center md:justify-end items-center mb-6 md:mb-2 gap-2 md:gap-0"
                    >
                        <div className="flex flex-col md:flex-row items-center gap-2 md:gap-6 text-sm text-white/90">
                            <span>AI Engineer and MLOps</span>
                            <div className="flex items-center gap-3">
                                <span>Pune</span>
                                {currentTime && <span>{currentTime}</span>}
                                {weather && (
                                    <div className="flex items-center gap-1">
                                        <WeatherIcon className="w-4 h-4 stroke-white stroke-[1.5] fill-none" />
                                        <span>{weather.temp}°C</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.header>

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 1, delay: 0.3 }}
                    >
                        <div className="flex justify-center w-full mt-6">
                            <Shuffle
                                text="Hi! I am Shibendu"
                                className="text-[1.75rem] sm:text-[2rem] md:text-[4rem] lg:text-[5rem] text-white text-center"
                                duration={0.6}
                                loop={false}
                                triggerOnce={true}
                            />
                        </div>
                    </motion.div>

                    <motion.div
                        className="mt-4 px-4 md:px-6 relative z-20"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                    >
                        <div className="flex justify-center w-full">
                            <MagicBento
                                items={bentoItems.map(item => ({
                                    ...item,
                                    onClick: item.title === 'Projects' ? () => navigate('/projects') :
                                        item.title === 'Blog' ? () => navigate('/blog') :
                                            item.title === 'Contact' ? () => navigate('/contact') :
                                                item.onClick
                                }))}
                                spotlightRadius={200}
                                enableMagnetism={true}
                            />
                        </div>

                        {/* Scroll indicator - above logo loop */}
                        <div className="flex justify-center mt-4 mb-2">
                            <motion.div
                                animate={{ y: [0, 10, 0] }}
                                transition={{ duration: 2, repeat: Infinity }}
                                className="text-white text-sm flex flex-col items-center gap-2"
                            >
                                <span>Scroll down for the journey of projects</span>
                                <span>↓</span>
                            </motion.div>
                        </div>

                        {/* Logo loop - moved up */}
                        <div className="mt-2 px-4 md:px-6">
                            <div className="flex flex-col justify-center items-center">
                                <MemoizedLogoLoop
                                    logos={techLogos}
                                    speed={100}
                                    direction="left"
                                    logoHeight={40}
                                    gap={30}
                                    fadeOut={true}
                                    fadeOutColor="#0A0A0A"
                                    scaleOnHover={true}
                                    hoverSpeed={0}
                                />
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* 3D Model Section - Full viewport height */}
            <div
                ref={modelSectionRef}
                className="h-screen supports-[height:100dvh]:h-[100dvh] w-full relative overflow-hidden z-10"
            >
                {/* Animated gradient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-black to-blue-900/30" />
                <div
                    className="absolute inset-0 opacity-30"
                    style={{
                        background: 'radial-gradient(ellipse at 30% 20%, rgba(120, 0, 255, 0.3) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(0, 100, 255, 0.3) 0%, transparent 50%)'
                    }}
                />

                {/* Sketchfab Embed with Viewer API */}
                <div className="absolute inset-0 overflow-hidden">
                    {/* Top cover to hide Sketchfab header */}
                    <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black via-black to-transparent z-20 pointer-events-none" />

                    {/* Bottom cover to hide Sketchfab controls */}
                    <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black via-black to-transparent z-20 pointer-events-none" />

                    <SketchfabViewer
                        ref={viewerRef}
                        onAnnotationChange={setCurrentAnnotation}
                    />
                </div>

                {/* Project Stepper - Bottom center */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 w-full max-w-2xl px-4">
                    <Stepper
                        value={currentAnnotation}
                        onValueChange={handleStepperClick}
                        className="w-full"
                    >
                        {customAnnotations.map((annotation, index) => (
                            <StepperItem
                                key={index}
                                step={index}
                                className="flex-1"
                            >
                                <StepperTrigger className="flex flex-col items-center gap-1 group">
                                    <StepperIndicator
                                        className="size-8 bg-white/10 text-white/60 data-[state=active]:bg-white data-[state=active]:text-black data-[state=completed]:bg-white/30 data-[state=completed]:text-white transition-all duration-300 hover:scale-110"
                                    />
                                    <span className="text-[10px] text-white/50 group-hover:text-white/80 transition-colors max-w-[80px] text-center truncate hidden md:block">
                                        {annotation.title.replace(/^[^\s]+\s/, '')}
                                    </span>
                                </StepperTrigger>
                                {index < customAnnotations.length - 1 && (
                                    <StepperSeparator className="bg-white/20 data-[state=completed]:bg-white/50 mx-1" />
                                )}
                            </StepperItem>
                        ))}
                    </Stepper>
                </div>

                {/* Custom Artist Credit */}
                <a
                    href="https://sketchfab.com/dyvonnet"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-28 right-6 z-30 flex items-center gap-2 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1.5 text-white/50 text-[10px] hover:text-white/80 hover:bg-black/60 transition-all"
                >
                    <span>🎨 Art by <span className="font-medium">Diosmel</span></span>
                </a>

                {/* Back to Top Button */}
                <motion.button
                    onClick={scrollToTop}
                    className="absolute bottom-28 left-6 z-30 flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full p-3 text-white/70 hover:text-white hover:bg-white/20 transition-all"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    title="Back to top"
                >
                    <ArrowUp className="w-5 h-5" />
                </motion.button>
            </div>
        </div>
    );
}
