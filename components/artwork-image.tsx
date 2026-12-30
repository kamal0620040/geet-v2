"use client";

import Image from "next/image";
import { Music } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type LoadStatus = "loading" | "loaded" | "error";

type ArtworkState = {
  src: string | undefined;
  status: LoadStatus;
};

export function ArtworkImage({
  src,
  alt,
  sizes,
  className,
}: {
  src: string | undefined;
  alt: string;
  sizes: string;
  className?: string;
}) {
  const [state, setState] = useState<ArtworkState>({ src, status: "loading" });
  const status: LoadStatus = !src
    ? "error"
    : state.src === src
      ? state.status
      : "loading";

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {src ? (
        <Image
          key={src}
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          onLoad={() => setState({ src, status: "loaded" })}
          onError={() => setState({ src, status: "error" })}
          className={cn(
            "size-full object-cover transition-opacity duration-500 ease-out motion-reduce:transition-none",
            status === "loaded" ? "opacity-100" : "opacity-0",
          )}
        />
      ) : null}
      {status === "error" ? (
        <div className="flex size-full items-center justify-center bg-white/10 text-white/35">
          <Music className="size-1/3" strokeWidth={1.5} aria-hidden="true" />
        </div>
      ) : status === "loading" ? (
        <div aria-hidden="true" className="artwork-placeholder absolute inset-0" />
      ) : null}
    </div>
  );
}
