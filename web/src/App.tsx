import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useAppRouter } from "./router";
import { SiteHeader } from "./components/SiteHeader";
import { SiteFooter } from "./components/SiteFooter";
import { DesktopNoticeModal } from "./components/DesktopNoticeModal";
import { LandingPage } from "./pages/LandingPage";
import { StudioPage } from "./pages/StudioPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { TRANSITION_ROUTE } from "./motion/presets";

function RoutedView({
  route,
  search,
  navigate,
}: {
  route: "landing" | "studio" | "not-found";
  search: string;
  navigate: (to: string) => void;
}) {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={route}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduced ? undefined : { opacity: 0 }}
        transition={reduced ? { duration: 0.1 } : TRANSITION_ROUTE}
      >
        {route === "landing" && <LandingPage onNavigate={navigate} />}
        {route === "studio" && <StudioPage search={search} />}
        {route === "not-found" && <NotFoundPage onNavigate={navigate} />}
      </motion.div>
    </AnimatePresence>
  );
}

export function App() {
  const { route, search, navigate } = useAppRouter();

  return (
    <MotionConfig reducedMotion="user">
      <SiteHeader route={route} onNavigate={navigate} />
      <RoutedView route={route} search={search} navigate={navigate} />
      <SiteFooter onNavigate={navigate} />
      <DesktopNoticeModal />
    </MotionConfig>
  );
}
