"use client";

import dynamic from "next/dynamic";
import { m } from "framer-motion";

const Gradient = dynamic(() => import("@/components/gradient"), {
  ssr: false,
  loading: () => null,
});

interface DynamicBackgroundProps {
  gradientColors: [string, string, string];
  active?: boolean;
}

export function DynamicBackground({
  gradientColors,
  active = true,
}: DynamicBackgroundProps) {
  const [first, second, third] = gradientColors;

  return (
    <m.div
      className="absolute inset-0 z-[-1] pointer-events-none"
      animate={{ opacity: 1 }}
      initial={{ opacity: 0 }}
      transition={{ ease: "easeInOut", duration: 1 }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: `linear-gradient(145deg, ${first} 0%, ${second} 52%, ${third} 100%)`,
        }}
      />
      {active ? <Gradient colors={gradientColors} /> : null}
    </m.div>
  );
}
