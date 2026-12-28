import { type ReactElement, useCallback, useEffect, useRef } from "react";
import { calculateBarData, draw, drawWaveform, drawRadial } from "./utils";

export type VisualizerMode = "spectrum" | "waveform" | "radial";

export interface Props {
  analyser: AnalyserNode;
  mode?: VisualizerMode;
  active?: boolean;

  width?: number;
  height?: number;

  barWidth?: number;
  gap?: number;

  backgroundColor?: string;
  barColor?: string;

  className?: string;
}

export function MusicVisualizer({
  analyser,
  mode = "spectrum",
  active = true,
  width = 500,
  height = 150,
  barWidth = 2,
  gap = 1,
  backgroundColor = "transparent",
  barColor = "rgb(160, 198, 255)",
  className,
}: Props): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const processAudioData = useCallback(
    (data: Uint8Array) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      if (mode === "waveform") {
        drawWaveform(data, canvas, backgroundColor, barColor);
      } else if (mode === "radial") {
        drawRadial(data, canvas, backgroundColor, barColor);
      } else {
        const dataPoints = calculateBarData(
          data,
          canvas.width,
          barWidth,
          gap,
        );
        draw(dataPoints, canvas, barWidth, gap, backgroundColor, barColor);
      }
    },
    [mode, barWidth, gap, backgroundColor, barColor],
  );

  useEffect(() => {
    if (!active || analyser.context.state === "closed") {
      return;
    }

    const data = new Uint8Array(analyser.frequencyBinCount);
    let frame = 0;
    let running = false;

    const render = () => {
      if (!running) return;
      if (mode === "waveform") {
        analyser.getByteTimeDomainData(data);
      } else {
        analyser.getByteFrequencyData(data);
      }

      processAudioData(data);
      frame = requestAnimationFrame(render);
    };

    const start = () => {
      if (running || document.hidden) return;
      running = true;
      frame = requestAnimationFrame(render);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else start();
    };

    start();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [active, analyser, mode, processAudioData]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      style={{
        width: "100%",
        height: "100%",
      }}
    />
  );
}
