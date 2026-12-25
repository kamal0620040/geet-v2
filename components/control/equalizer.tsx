"use client";

import { useMusicPlayer } from "@/lib/player-context";
import { VisualizerMode } from "@/components/music-visualizer";
import { cn } from "@/lib/utils";

const MODES: { id: VisualizerMode; label: string }[] = [
  { id: "spectrum", label: "Spectrum" },
  { id: "waveform", label: "Waveform" },
  { id: "radial", label: "Radial" },
];

const SECTION_LABEL =
  "text-[10px] font-semibold uppercase tracking-[0.16em] text-purple-200/55";

export function Equalizer() {
  const { eq, setEq, visualizerMode, setVisualizerMode } = useMusicPlayer();
  const isFlat = eq.bass === 0 && eq.mid === 0 && eq.treble === 0;

  const handleBassChange = (val: number) => {
    setEq({ ...eq, bass: val });
  };

  const handleMidChange = (val: number) => {
    setEq({ ...eq, mid: val });
  };

  const handleTrebleChange = (val: number) => {
    setEq({ ...eq, treble: val });
  };

  const resetEq = () => {
    setEq({ bass: 0, mid: 0, treble: 0 });
  };

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-xl border border-purple-200/10 bg-purple-200/[0.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div className="mb-2.5 flex items-center justify-between">
          <span className={SECTION_LABEL}>Visualizer Mode</span>
          <span className="size-1.5 rounded-full bg-purple-300 shadow-[0_0_8px_rgba(216,180,254,0.8)]" />
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/15 p-1">
          {MODES.map((mode) => {
            const selected = visualizerMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setVisualizerMode(mode.id)}
                className={cn(
                  "group flex flex-col items-center gap-1.5 rounded-md px-2 py-2 text-[11px] font-medium transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-purple-300/70",
                  selected
                    ? "bg-purple-500/45 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_8px_rgba(0,0,0,0.22)] ring-1 ring-purple-300/25"
                    : "text-purple-200/60 hover:bg-purple-200/10 hover:text-purple-100",
                )}
              >
                <ModeIcon mode={mode.id} />
                {mode.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-purple-200/10 bg-purple-200/[0.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div className="mb-3 flex items-center justify-between">
          <span className={SECTION_LABEL}>3-Band Equalizer</span>
          <button
            type="button"
            aria-label="Reset equalizer"
            onClick={resetEq}
            disabled={isFlat}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-purple-200/65 transition-colors hover:bg-purple-200/10 hover:text-purple-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300/70 disabled:cursor-default disabled:text-purple-200/25 disabled:hover:bg-transparent"
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Reset
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <EqBand
            label="Bass"
            frequency="200 Hz"
            ariaLabel="Bass"
            value={eq.bass}
            onChange={handleBassChange}
          />
          <EqBand
            label="Mid"
            frequency="1 kHz"
            ariaLabel="Mid"
            value={eq.mid}
            onChange={handleMidChange}
          />
          <EqBand
            label="Treble"
            frequency="4 kHz"
            ariaLabel="Treble"
            value={eq.treble}
            onChange={handleTrebleChange}
          />
        </div>
      </section>
    </div>
  );
}

function ModeIcon({ mode }: { mode: VisualizerMode }) {
  if (mode === "spectrum") {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 18V10" />
        <path d="M9.5 18V6" />
        <path d="M14.5 18V8" />
        <path d="M19 18V4" />
      </svg>
    );
  }
  if (mode === "waveform") {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 12h2l2-6 3 12 3-9 2 5 2-2h4" />
      </svg>
    );
  }
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="2.5" />
      <circle cx="12" cy="12" r="6" opacity="0.65" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
    </svg>
  );
}

type EqBandProps = {
  label: string;
  frequency: string;
  ariaLabel: string;
  value: number;
  onChange: (value: number) => void;
};

function EqBand({ label, frequency, ariaLabel, value, onChange }: EqBandProps) {
  const fill = ((value + 12) / 24) * 100;
  const nonZero = value !== 0;
  const display = value > 0 ? `+${value}` : `${value}`;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-purple-100/85">
          {label}
          <span className="ml-1.5 text-[10px] font-normal text-purple-200/40">
            {frequency}
          </span>
        </span>
        <span
          className={cn(
            "min-w-14 text-right text-[11px] font-semibold tabular-nums transition-colors",
            nonZero ? "text-fuchsia-200" : "text-purple-200/45",
          )}
        >
          {display} dB
        </span>
      </div>
      <input
        type="range"
        aria-label={ariaLabel}
        min={-12}
        max={12}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="eq-slider w-full cursor-pointer"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(216, 180, 254, 0.95) 0%, rgba(192, 132, 252, 0.95) ${fill}%, rgba(255, 255, 255, 0.13) ${fill}%, rgba(255, 255, 255, 0.13) 100%)`,
          backgroundSize: "100% 6px",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />
    </div>
  );
}
