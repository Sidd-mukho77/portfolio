import { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react';

// Sketchfab API type declarations
declare global {
  interface Window {
    Sketchfab: new (iframe: HTMLIFrameElement) => SketchfabClient;
  }
}

interface SketchfabClient {
  init: (uid: string, options: SketchfabInitOptions) => void;
}

interface GotoAnnotationOptions {
  preventCameraAnimation?: boolean;
  preventCameraMove?: boolean;
}

interface SketchfabAPI {
  start: (callback?: () => void) => void;
  addEventListener: (event: string, callback: (index?: number) => void) => void;
  updateAnnotation: (
    index: number,
    options: { title: string; content: string },
    callback?: (err: Error | null, info: unknown) => void
  ) => void;
  getAnnotationList: (callback: (err: Error | null, annotations: unknown[]) => void) => void;
  gotoAnnotation: (
    index: number,
    options: GotoAnnotationOptions,
    callback?: (err: Error | null, index: number) => void
  ) => void;
  setUserInteraction: (enabled: boolean, callback?: (err: Error | null) => void) => void;
}

interface SketchfabInitOptions {
  success: (api: SketchfabAPI) => void;
  error: () => void;
  autostart?: number;
  preload?: number;
  transparent?: number;
  annotations_visible?: number;
  annotation_cycle?: number;
  ui_stop?: number;
  ui_inspector?: number;
  ui_infos?: number;
  ui_watermark?: number;
  ui_help?: number;
  ui_settings?: number;
  ui_vr?: number;
  ui_fullscreen?: number;
  ui_annotations?: number;
  ui_hint?: number;
  scrollwheel?: number;
}

// Your custom annotation content
export const customAnnotations = [
  {
    title: "🤖 Beacons.ai - Market Research Agents",
    content: `**Autonomous AI agents for parallel market research**

Building an open-source suite using Google ADK, A2A, A2UI, Google Cloud, Agent Engine and Vertex AI.

**Tech Stack:** Google ADK, A2A, A2UI, Vertex AI, Agent Engine, GCP, Python

🔗 [GitHub](https://github.com/Sidd-mukho77/beacons.ai)

📅 Dec 2025 | Personal Project`
  },
  {
    title: "🦍 Gorilla Battle Simulator",
    content: `**3D battle simulation with AI-controlled entities**

Developed using Three.js and WebGL with 50+ AI-controlled bots and Transformers integration for intelligent combat decision-making.

**Tech Stack:** Three.js, WebGL, Transformers, AI

📅 Dec 2025 | Personal Project`
  },
  {
    title: "💬 AI Powered Chatbots & Voice Agents",
    content: `**Conversational AI system with Voice & RAG capabilities**

Built full-stack AI systems with FastAPI, Pinecone, Gemini, and ElevenLabs voice agents, including model tuning (PEFT), achieving 98% query accuracy.

**Tech Stack:** FastAPI, Pinecone, Google Gemini, ElevenLabs, RAG, n8n, PostgreSQL, Python

🔗 [Live Demo](https://doc-rag-conversive-front.onrender.com)

📅 Nov 2025 | Synos`
  },
  {
    title: "📊 EnerWe Analytics Dashboard",
    content: `**Real-time weather & energy analytics platform**

Processing 1K+ data points daily with interactive visualizations.

**Tech Stack:** React, Analytics, Full-Stack, Visualization

🔗 [Live Demo](https://enerwe-dashboard.onrender.com)

📅 July 2025 | Personal Project`
  },
  {
    title: "🚁 Custom Quadcopter Drone",
    content: `**Functional quadcopter with Arduino-based flight control**

Designed and built from scratch, implementing PID algorithms for stable autonomous flight.

**Tech Stack:** Arduino, C++, Hardware, PID Algorithms

📅 Sep 2023 | Personal Project`
  }
];

export interface SketchfabViewerRef {
  gotoAnnotation: (index: number) => void;
  isReady: () => boolean;
}

interface SketchfabViewerProps {
  onReady?: () => void;
  onAnnotationChange?: (index: number) => void;
}

export const SketchfabViewer = forwardRef<SketchfabViewerRef, SketchfabViewerProps>(
  ({ onReady, onAnnotationChange }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const apiRef = useRef<SketchfabAPI | null>(null);
    const isReadyRef = useRef(false);

    const gotoAnnotation = useCallback((index: number) => {
      if (!apiRef.current || !isReadyRef.current) return;

      apiRef.current.gotoAnnotation(index, {
        preventCameraAnimation: false,
        preventCameraMove: false
      }, (err) => {
        if (!err) {
          onAnnotationChange?.(index);
        }
      });
    }, [onAnnotationChange]);

    useImperativeHandle(ref, () => ({
      gotoAnnotation,
      isReady: () => isReadyRef.current
    }), [gotoAnnotation]);

    useEffect(() => {
      // Load Sketchfab API script
      const script = document.createElement('script');
      script.src = 'https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js';
      script.async = true;
      script.onload = initViewer;
      document.head.appendChild(script);

      return () => {
        if (document.head.contains(script)) {
          document.head.removeChild(script);
        }
      };
    }, []);

    const initViewer = () => {
      if (!iframeRef.current || !window.Sketchfab) return;

      const client = new window.Sketchfab(iframeRef.current);
      const uid = '4e2519964d4e42d891314777e4258e28';

      client.init(uid, {
        success: (api) => {
          apiRef.current = api;
          api.start(() => {
            console.log('Sketchfab viewer started');
          });

          api.addEventListener('viewerready', () => {
            console.log('Viewer is ready, updating annotations...');
            updateAnnotations(api);
            isReadyRef.current = true;
            onReady?.();
          });

          // Listen for annotation selection events to sync stepper
          api.addEventListener('annotationSelect', (index) => {
            if (typeof index === 'number') {
              console.log('Annotation selected:', index);
              onAnnotationChange?.(index);
            }
          });
        },
        error: () => {
          console.error('Sketchfab viewer failed to initialize');
        },
        autostart: 1,
        preload: 1,
        transparent: 1,
        annotations_visible: 1,
        annotation_cycle: 5, // Enable Sketchfab's built-in cycling (5 seconds)
        scrollwheel: 0, // Disable scroll zoom
        ui_stop: 0,
        ui_inspector: 0,
        ui_infos: 0,
        ui_watermark: 0,
        ui_help: 0,
        ui_settings: 0,
        ui_vr: 0,
        ui_fullscreen: 0,
        ui_annotations: 0,
        ui_hint: 0
      });
    };

    const updateAnnotations = (api: SketchfabAPI) => {
      api.getAnnotationList((err, annotations) => {
        if (err) {
          console.error('Failed to get annotations:', err);
          return;
        }

        console.log(`Found ${annotations.length} annotations`);

        customAnnotations.forEach((annotation, index) => {
          if (index < annotations.length) {
            api.updateAnnotation(
              index,
              {
                title: annotation.title,
                content: annotation.content
              },
              (updateErr) => {
                if (updateErr) {
                  console.error(`Failed to update annotation ${index}:`, updateErr);
                }
              }
            );
          }
        });
      });
    };

    return (
      <iframe
        ref={iframeRef}
        title="A Mysterious Adventure - 3D Editor Challenge"
        allowFullScreen
        allow="autoplay; fullscreen; xr-spatial-tracking"
        className="absolute border-0"
        style={{
          top: '-60px',
          left: '0',
          width: '100%',
          height: 'calc(100% + 120px)',
        }}
      />
    );
  }
);

SketchfabViewer.displayName = 'SketchfabViewer';

export default SketchfabViewer;
