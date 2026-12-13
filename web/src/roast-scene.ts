import { PerspectiveCamera, Scene, Vector2, MathUtils } from "three";
import {
  CSS3DObject,
  CSS3DRenderer,
} from "three/addons/renderers/CSS3DRenderer.js";
import type { beans } from "./roast-layout";

// World units are 1/1000th of the scene height. A CSS renderer lets the
// transparent photo textures share the page compositor on non-WebGL laptops.
export function startRoastScene(
  host: HTMLDivElement,
  stage: HTMLElement,
  layout: typeof beans,
) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 1, 4000);
  camera.position.z = 500 / Math.tan(MathUtils.degToRad(20));
  const renderer = new CSS3DRenderer();
  renderer.setSize(1000, 1000);
  const layer = renderer.domElement;
  layer.style.transformOrigin = "0 0";
  host.appendChild(layer);
  const actors = layout.map(({ asset, x, y, z, width, angle, blur }) => {
    const image = document.createElement("img");
    image.src = `/studio/bean-${asset}.webp`;
    image.alt = "";
    image.draggable = false;
    image.style.width = `${width}px`;
    image.style.maxWidth = "none";
    image.style.filter = `blur(${blur}px) drop-shadow(2px 3px 2px #10001950) drop-shadow(-1px -2px 1px #e4bcff82)`;
    const object = new CSS3DObject(image);
    object.rotation.z = -MathUtils.degToRad(angle);
    scene.add(object);
    // Keep the art-directed layout at rest, regardless of the depth plane.
    const plane = 1 - z / camera.position.z;
    object.scale.setScalar(plane);
    object.position.set(x * plane, y * plane, z);
    return {
      object,
      plane,
      home: object.position.clone(),
      angle: MathUtils.degToRad(angle),
    };
  });
  const pointer = new Vector2(),
    target = new Vector2();
  const clock = { time: 0, last: 0 };
  let frame = 0,
    over = false,
    visible = true;
  function resize() {
    const size = host.clientWidth;
    if (!size) return;
    layer.style.transform = `scale(${size / 1000})`;
    renderer.render(scene, camera);
  }
  function onPointer(e: PointerEvent) {
    const rect = host.getBoundingClientRect();
    if (!rect.width) return;
    target.set(
      ((e.clientX - rect.left) / rect.width - 0.5) * 1000,
      (0.5 - (e.clientY - rect.top) / rect.height) * 1000,
    );
    over = true;
  }
  function leave() {
    over = false;
    target.set(0, 0);
  }
  function render(now: number) {
    frame = requestAnimationFrame(render);
    const dt = Math.min(0.05, (now - clock.last) / 1000);
    if (dt < 1 / 40) return;
    clock.last = now;
    clock.time += dt;
    const t = clock.time;
    pointer.lerp(target, 1 - Math.exp(-7 * dt));
    actors.forEach(({ object, home, angle, plane }, i) => {
      const dx = home.x / plane - pointer.x,
        dy = home.y / plane - pointer.y;
      const proximity = over ? Math.max(0, 1 - Math.hypot(dx, dy) / 160) : 0;
      const push = proximity * (layout[i].width > 200 ? 0.35 : 1.55),
        phase = i * 2.35 + t * (0.68 + (i % 3) * 0.16);
      const depth = home.z / 230;
      const speed = 1 - Math.exp(-10 * dt);
      const x =
        home.x +
        Math.cos(phase) * 9 +
        depth * MathUtils.clamp(pointer.x * 0.052, -23, 23) +
        dx * push;
      const y =
        home.y + Math.sin(phase) * 14 + depth * pointer.y * 0.039 + dy * push;
      object.position.x = MathUtils.lerp(object.position.x, x, speed);
      object.position.y = MathUtils.lerp(object.position.y, y, speed);
      object.position.z = home.z + 21 * Math.cos(phase * 0.9);
      object.rotation.set(
        0.28 * Math.sin(phase),
        0.39 * Math.cos(phase * 0.7) +
          MathUtils.clamp(pointer.x * 0.0006, -0.35, 0.35),
        -angle + 0.22 * Math.sin(phase * 0.86),
      );
    });
    renderer.render(scene, camera);
  }
  // Pause in place: keep each object's last transform and the same time origin.
  function syncPlayback() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && stage.dataset.paused !== "true") {
      clock.last = performance.now();
      frame = requestAnimationFrame(render);
    }
  }
  const observer = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  const playback = new MutationObserver(syncPlayback);
  playback.observe(stage, { attributeFilter: ["data-paused"] });
  document.addEventListener("visibilitychange", syncPlayback);
  observer.observe(host);
  intersection.observe(host);
  stage.addEventListener("pointermove", onPointer);
  stage.addEventListener("pointerleave", leave);
  stage.addEventListener("pointercancel", leave);
  resize();
  syncPlayback();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    intersection.disconnect();
    playback.disconnect();
    document.removeEventListener("visibilitychange", syncPlayback);
    stage.removeEventListener("pointermove", onPointer);
    stage.removeEventListener("pointerleave", leave);
    stage.removeEventListener("pointercancel", leave);
    scene.clear();
    layer.remove();
  };
}
