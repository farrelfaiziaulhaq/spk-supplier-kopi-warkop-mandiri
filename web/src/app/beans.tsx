"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { beans, harvest } from "../roast-layout";

export function Beans({ wide = false }: { wide?: boolean }) {
  const holder = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const layout = wide ? harvest : beans;
  useEffect(() => {
    const host = holder.current,
      stage = host?.closest<HTMLElement>("[data-paused]");
    if (!host || !stage || reduce) return;
    let dispose: (() => void) | undefined;
    let stale = false;
    import("../roast-scene")
      .then(({ startRoastScene }) => {
        if (!stale) dispose = startRoastScene(host, stage, layout);
      })
      .catch(() => {
        /* The static layer stays visible when the scene cannot load. */
      });
    return () => {
      stale = true;
      dispose?.();
    };
  }, [layout, reduce]);
  return (
    <div className="beans-layer" aria-hidden="true">
      <div className="bean-space" ref={holder} />
      <div className="still-beans">
        {layout.map(({ asset, x, y, width, angle, blur }, i) => (
          <i
            key={i}
            style={{
              backgroundImage: `url(/studio/bean-${asset}.webp)`,
              width: `${width / 10}%`,
              left: `${50 + x / 10}%`,
              top: `${50 - y / 10}%`,
              transform: `translate(-50%,-50%) rotate(${angle}deg)`,
              filter: `blur(${blur * 0.65}px)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
