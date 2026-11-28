import { HeroSection } from "../components/landing/HeroSection";
import { CapabilitiesSection } from "../components/landing/CapabilitiesSection";
import { ModulesSection } from "../components/landing/ModulesSection";
import { LocalControlSection } from "../components/landing/LocalControlSection";
import { ThreeStageSection } from "../components/landing/ThreeStageSection";
import { WorkflowTimelineSection } from "../components/landing/WorkflowTimelineSection";
import { MeasurementsBentoSection } from "../components/landing/MeasurementsBentoSection";
import { InterpretationSection } from "../components/landing/InterpretationSection";
import { OpenSourceSection } from "../components/landing/OpenSourceSection";
import { FaqSection } from "../components/landing/FaqSection";

interface LandingPageProps {
  onNavigate: (to: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  return (
    <main>
      <HeroSection onNavigate={onNavigate} />
      <CapabilitiesSection />
      <ModulesSection onNavigate={onNavigate} />
      <LocalControlSection />
      <ThreeStageSection />
      <WorkflowTimelineSection />
      <MeasurementsBentoSection />
      <InterpretationSection />
      <OpenSourceSection onNavigate={onNavigate} />
      <FaqSection />
    </main>
  );
}
