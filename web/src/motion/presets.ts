import { useEffect, useState } from "react";

export const SPRING_STANDARD = {
  type: "spring" as const,
  stiffness: 500,
  damping: 60,
  mass: 1,
};

export const SPRING_SOFT = {
  type: "spring" as const,
  stiffness: 300,
  damping: 60,
  mass: 1,
};

export const SPRING_ACCORDION = {
  type: "spring" as const,
  stiffness: 600,
  damping: 60,
  mass: 1,
};

export const TRANSITION_MOUNT = {
  type: "spring" as const,
  duration: 0.4,
  bounce: 0.2,
};

export const TRANSITION_ROUTE = {
  duration: 0.2,
  ease: [0.27, 0, 0.51, 1] as const,
};

export const FALLBACK_EASE = [0.22, 1, 0.36, 1] as const;

export function useIsPhoneViewport(): boolean {
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 810 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 809px)");
    const update = () => setIsPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isPhone;
}

export function scaleOffset(desktopPx: number, isPhone: boolean): number {
  if (!isPhone) return desktopPx;
  if (desktopPx <= 32) return Math.round(desktopPx * 0.6);
  if (desktopPx <= 64) return 32;
  if (desktopPx <= 96) return 40;
  if (desktopPx <= 128) return 48;
  return 56;
}
