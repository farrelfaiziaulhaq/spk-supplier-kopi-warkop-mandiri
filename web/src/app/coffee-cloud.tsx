"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

export function CoffeeCloud({
  paused = false,
  compact = false,
}: {
  paused?: boolean;
  compact?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const element = canvas.current;
    const area = element?.closest("aside, .intro");
    if (!area || !element || reduced) return;
    const ctx = element.getContext("2d");
    if (!ctx) return;
    let disposed = false,
      frame = 0,
      visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(element);
    let targetX = 0,
      targetY = 0;
    function track(e: Event) {
      const box = element!.getBoundingClientRect();
      targetX = Math.tanh(
        (((e as PointerEvent).clientX - box.left) / box.width) * 2 - 1,
      );
      targetY = Math.tanh(
        (((e as PointerEvent).clientY - box.top) / box.height) * 2 - 1,
      );
    }
    function reset() {
      targetX = targetY = 0;
    }
    area.addEventListener("pointermove", track);
    area.addEventListener("pointerleave", reset);
    import("../bean")
      .then(({ coffeePoints, project }) => {
        if (disposed) return;
        const small = compact || element.clientWidth < 420;
        const size = small ? 560 : 1060;
        element.width = element.height = size;
        const dots = coffeePoints(small ? 0.63 : 1);
        const colors = Array.from(
          { length: 32 },
          (_, i) =>
            `rgb(${Math.min(255, 105 + 6 * i)} ${42 + 6 * i} ${13 + 4 * i})`,
        );
        let x = 0,
          y = 0,
          last = 0,
          t = 0;
        function render(now: number) {
          if (disposed) return;
          frame = requestAnimationFrame(render);
          if (
            !visible ||
            document.hidden ||
            element!.dataset.paused === "true" ||
            now - last < (small ? 55 : 36)
          )
            return;
          t += Math.min(80, now - last) * 0.001;
          last = now;
          x += (targetX - x) * 0.085;
          y += (targetY - y) * 0.085;
          ctx!.clearRect(0, 0, size, size);
          project(dots, t, x, y, (px, py, diameter, shade) => {
            ctx!.fillStyle = colors[Math.floor(shade * 31)];
            const d = diameter * size * (small ? 1.48 : 1);
            ctx!.fillRect(px * size, py * size, d, d);
          });
          element!.dataset.ready = "true";
        }
        frame = requestAnimationFrame(render);
      })
      .catch(() => {
        /* The local poster remains visible if the animation cannot load. */
      });
    return () => {
      disposed = true;
      ctx.clearRect(0, 0, element.width, element.height);
      delete element.dataset.ready;
      cancelAnimationFrame(frame);
      observer.disconnect();
      area.removeEventListener("pointermove", track);
      area.removeEventListener("pointerleave", reset);
    };
  }, [compact, reduced]);
  useEffect(() => {
    if (canvas.current) canvas.current.dataset.paused = String(paused);
  }, [paused]);
  return (
    <div className="coffee-cloud" aria-hidden="true">
      <span />
      <span />
      <canvas ref={canvas} />
    </div>
  );
}
