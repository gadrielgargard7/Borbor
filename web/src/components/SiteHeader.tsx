import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Menu, X } from "lucide-react";
import { SPRING_STANDARD, TRANSITION_MOUNT } from "../motion/presets";
import { SurfaceButton } from "./MotionPrimitives";
import type { AppRoute } from "../router";

interface SiteHeaderProps {
  route: AppRoute;
  onNavigate: (to: string) => void;
}

const NAV_ITEMS = [
  { label: "Overview", href: "/#overview" },
  { label: "Sequence analysis", href: "/#sequence-analysis" },
  { label: "Structure analysis", href: "/#structure-analysis" },
  { label: "Privacy", href: "/#privacy" },
];

export function SiteHeader({ route, onNavigate }: SiteHeaderProps) {
  const [floating, setFloating] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      // Hysteresis avoids toggling rapidly around a single threshold while scrolling.
      setFloating((prev) => (prev ? y > 48 : y > 96));
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function handleNavClick(href: string) {
    setMenuOpen(false);
    onNavigate(href);
  }

  return (
    <>
      <motion.header
        className={`site-header ${floating ? "floating" : ""}`}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={reduced ? { duration: 0.1 } : { duration: 0.2 }}
      >
        <div className={`header-inner ${floating ? "is-floating" : ""}`}>
          <a
            href="/"
            className="brand-wordmark"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("/");
            }}
          >
            Borbor
          </a>

          <nav className="desktop-nav" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="nav-link"
                onMouseEnter={() => setHoveredHref(item.href)}
                onMouseLeave={() => setHoveredHref(null)}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.href);
                }}
              >
                {hoveredHref === item.href && (
                  <motion.span
                    layoutId="nav-hover-bg"
                    className="nav-link-bg"
                    transition={reduced ? { duration: 0.1 } : SPRING_STANDARD}
                  />
                )}
                <span className="nav-link-label">{item.label}</span>
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <div className="desktop-cta">
              {route === "studio" ? (
                <SurfaceButton
                  variant="secondary"
                  onClick={() => handleNavClick("/")}
                >
                  Overview
                </SurfaceButton>
              ) : (
                <SurfaceButton
                  variant="primary"
                  onClick={() => handleNavClick("/studio")}
                >
                  Open Studio
                </SurfaceButton>
              )}
            </div>

            <button
              ref={triggerRef}
              type="button"
              className="mobile-menu-trigger"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-menu-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={
              reduced
                ? { duration: 0.1 }
                : { ...TRANSITION_MOUNT, duration: 0.3 }
            }
          >
            <div className="mobile-menu-panel">
              {NAV_ITEMS.map((item, idx) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  className="mobile-nav-link"
                  initial={reduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reduced
                      ? { duration: 0.1 }
                      : { duration: 0.24, delay: Math.min(0.2, idx * 0.04) }
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.href);
                  }}
                >
                  {item.label}
                </motion.a>
              ))}
              <div className="mobile-menu-cta">
                <SurfaceButton
                  variant="primary"
                  onClick={() => handleNavClick("/studio")}
                >
                  Open Studio
                </SurfaceButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
