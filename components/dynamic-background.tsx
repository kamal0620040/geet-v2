"use client";

import Gradient from "@/components/gradient";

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
    <div className="pointer-events-none absolute inset-0 z-[-1]">
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0"
        style={{
          background: `linear-gradient(145deg, ${first} 0%, ${second} 52%, ${third} 100%)`,
        }}
      />
      {active ? <Gradient colors={gradientColors} /> : null}
    </div>
  );
}
