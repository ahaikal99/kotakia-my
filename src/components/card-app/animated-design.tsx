"use client";

import type { CardLayer } from "./render";

// Paparan design berlapis dengan animasi CSS. `playing` mula animasi masuk & berulang.
export function AnimatedDesign({
  layers,
  width,
  height,
  playing,
  alt,
}: {
  layers: CardLayer[];
  width: number;
  height: number;
  playing: boolean;
  alt: string;
}) {
  return (
    <div
      role="img"
      aria-label={alt}
      className={`ca-stage relative size-full overflow-hidden ${playing ? "ca-play" : ""}`}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {layers.map((l, i) => {
        const a = l.anim;
        // Jarak gerakan ~7% tinggi kad, dinyatakan dalam % saiz lapisan sendiri
        const dy = Math.min(300, (0.07 * height * 100) / l.ph);
        const dx = Math.min(300, (0.12 * width * 100) / l.pw);
        const fy = Math.min(12, (0.008 * height * 100) / l.ph);
        const vars = a
          ? ({
              "--ca-in": a.in === "none" ? "none" : `ca-${a.in === "typewriter" ? "wipe" : a.in}`,
              "--ca-dur": `${a.dur}ms`,
              "--ca-delay": `${a.delay}ms`,
              "--ca-ease": a.in === "typewriter" ? `steps(${l.chars}, end)` : a.in === "pop" || a.in === "drop" ? "ease-out" : "cubic-bezier(.2,.7,.2,1)",
              "--ca-loop": a.loop === "none" ? "none" : `ca-loop-${a.loop}`,
              "--ca-loop-dur": `${a.loopDur}ms`,
              "--ca-loop-delay": `${a.in === "none" ? a.delay : a.delay + a.dur}ms`,
              "--ca-loop-ease": a.loop === "spin" ? "linear" : "ease-in-out",
              "--ca-dy": `${dy}%`,
              "--ca-dx": `${dx}%`,
              "--ca-fy": `${fy}%`,
            } as React.CSSProperties)
          : undefined;
        return (
          <div
            key={i}
            className={a ? "ca-in absolute" : "absolute"}
            style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`, height: `${l.h}%`, ...vars }}
          >
            {l.gif ? (
              <div
                className="size-full"
                style={{ transform: `rotate(${l.gif.rot}deg) scale(${l.gif.flipX ? -1 : 1}, ${l.gif.flipY ? -1 : 1})`, opacity: l.gif.opacity }}
              >
                <div className={`relative size-full overflow-hidden ${a && a.loop !== "none" ? "ca-loop" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={l.url}
                    alt=""
                    draggable={false}
                    className="absolute max-w-none select-none"
                    style={{ left: `${l.gif.ix}%`, top: `${l.gif.iy}%`, width: `${l.gif.iw}%`, height: `${l.gif.ih}%` }}
                  />
                </div>
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={l.url} alt="" draggable={false} className={`block size-full select-none ${a && a.loop !== "none" ? "ca-loop" : ""}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
