import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { Home } from "@/pages/Home";
import { Projects } from "@/pages/Projects";
import { Blog } from "@/pages/Blog";
import { Agents } from "@/pages/Agents";
import { Contact } from "@/pages/Contact";
import { ThemeProvider } from "@/components/theme-provider";
import PillNav from "@/components/ui/pill-nav";
import { useEffect, useState } from "react";

// Component to handle navigation visibility based on scroll state
function AppContent() {
  const location = useLocation();
  const [navOpacity, setNavOpacity] = useState(1);
  const [isModelViewerActive, setIsModelViewerActive] = useState(false);

  // Check if we're on the home page with model viewer hash
  useEffect(() => {
    const checkModelViewer = () => {
      const isHome = location.pathname === '/';
      const hasModelHash = location.hash === '#model-viewer';
      setIsModelViewerActive(isHome && hasModelHash);
    };

    checkModelViewer();

    // Listen for hash changes
    window.addEventListener('hashchange', checkModelViewer);
    return () => window.removeEventListener('hashchange', checkModelViewer);
  }, [location]);

  // Handle scroll to fade navigation when entering model section
  useEffect(() => {
    if (location.pathname !== '/') {
      setNavOpacity(1);
      return;
    }

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      // Calculate scroll progress (0 to 1)
      const scrollProgress = scrollY / (documentHeight - windowHeight);

      // Fade out navigation when scroll progress > 0.6 (entering model section)
      if (scrollProgress > 0.6) {
        const fadeProgress = Math.min(1, (scrollProgress - 0.6) / 0.2);
        setNavOpacity(1 - fadeProgress);
      } else {
        setNavOpacity(1);
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial check

    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  return (
    <>
      <PillNav
        logo="/assets/profile-full.jpg"
        logoAlt="Shibendu"
        items={[
          { label: 'Home', href: '/' },
          { label: 'Projects', href: '/projects' },
          { label: 'Blog', href: '/blog' },
          { label: 'AGENTS', href: '/agents' }
        ]}
        baseColor="rgba(255, 255, 255, 0.05)"
        pillColor="rgba(255, 255, 255, 0.1)"
        pillTextColor="#fff"
        hoveredPillTextColor="#fff"
        className="fixed top-2 pointer-events-none [&>*]:pointer-events-auto transition-opacity duration-700"
        style={{
          opacity: navOpacity,
          zIndex: isModelViewerActive ? 95 : 1000 // Ensure nav is above model viewer when active
        }}
      />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/agents" element={<Agents />} />
        <Route path="/contact" element={<Contact />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  );
}

export default App
