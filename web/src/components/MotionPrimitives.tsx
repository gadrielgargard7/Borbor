import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import {
  SPRING_SOFT,
  SPRING_STANDARD,
  TRANSITION_MOUNT,
  scaleOffset,
  useIsPhoneViewport,
} from "../motion/presets";

interface RevealProps {
  children: ReactNode;
  y?: number;
  delay?: number;
  preset?: "standard" | "soft";
  fade?: boolean;
  className?: string;
}

export function Reveal({
  children,
  y = 64,
  delay = 0,
  preset = "standard",
  fade = true,
  className,
}: RevealProps) {
  const reduced = useReducedMotion();
  const isPhone = useIsPhoneViewport();
  const offset = scaleOffset(y, isPhone);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: fade ? 0 : 1, y: offset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12, margin: "0px 0px -8% 0px" }}
      transition={{
        ...(preset === "soft" ? SPRING_SOFT : SPRING_STANDARD),
        delay,
      }}
    >
      {children}
    </motion.div>
  );
}

interface TextResolveProps {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "span";
}

export function TextResolve({ text, className, as = "h1" }: TextResolveProps) {
  const reduced = useReducedMotion();
  const isPhone = useIsPhoneViewport();
  const Tag = as;

  if (reduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  const words = text.split(" ");
  const totalChars = text.replace(/\s/g, "").length;
  const stepMs = Math.min(18, Math.max(12, Math.floor(550 / Math.max(1, totalChars))));
  const blurPx = isPhone ? 4 : 10;
  const durationSec = isPhone ? 0.35 : 0.4;

  let charCursor = 0;

  return (
    <Tag className={className} aria-label={text}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wIdx) => {
          const chars = Array.from(word);
          return (
            <span
              key={wIdx}
              style={{ display: "inline-block", whiteSpace: "nowrap" }}
            >
              {chars.map((ch, cIdx) => {
                const idx = charCursor++;
                return (
                  <motion.span
                    key={cIdx}
                    style={{ display: "inline-block" }}
                    initial={{
                      opacity: 0,
                      y: 10,
                      filter: `blur(${blurPx}px)`,
                    }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{
                      duration: durationSec,
                      delay: 0.05 + idx * (stepMs / 1000),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {ch}
                  </motion.span>
                );
              })}
              {wIdx < words.length - 1 ? "\u00A0" : ""}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}

export function ArrowWindow({
  hovered,
  size = 16,
}: {
  hovered: boolean;
  size?: number;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <span className="arrow-win" aria-hidden="true">
        <span className="arrow-win-item">
          <ArrowUpRight size={size} />
        </span>
      </span>
    );
  }

  return (
    <span className="arrow-win" aria-hidden="true">
      <motion.span
        className="arrow-win-item"
        animate={hovered ? { x: 24, y: -24 } : { x: 0, y: 0 }}
        transition={TRANSITION_MOUNT}
      >
        <ArrowUpRight size={size} />
      </motion.span>
      <motion.span
        className="arrow-win-item"
        initial={{ x: -24, y: 24 }}
        animate={hovered ? { x: 0, y: 0 } : { x: -24, y: 24 }}
        transition={TRANSITION_MOUNT}
      >
        <ArrowUpRight size={size} />
      </motion.span>
    </span>
  );
}

interface SurfaceButtonProps {
  variant?: "primary" | "secondary" | "inverse";
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  withArrow?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function SurfaceButton({
  variant = "primary",
  children,
  onClick,
  type = "button",
  disabled = false,
  withArrow = false,
  className = "",
  ariaLabel,
}: SurfaceButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();

  return (
    <button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`sbtn sbtn-${variant} ${className}`}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
    >
      <span className="sbtn-layer sbtn-base" aria-hidden="true" />
      <motion.span
        className="sbtn-layer sbtn-hover"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: hovered && !disabled ? 1 : 0 }}
        transition={reduced ? { duration: 0.1 } : TRANSITION_MOUNT}
      />
      <motion.span
        className="sbtn-inner"
        animate={{ scale: pressed && !reduced && !disabled ? 0.98 : 1 }}
        transition={{ duration: 0.12 }}
      >
        {children}
        {withArrow && <ArrowWindow hovered={hovered && !disabled} />}
      </motion.span>
    </button>
  );
}
