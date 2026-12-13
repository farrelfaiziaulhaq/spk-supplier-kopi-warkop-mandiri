import { Euler, Matrix4, Vector3 } from "three";

// Biji dibentuk dari dua belahan. Lengkungan sumbu menjaga alur tengah tetap terlihat.
function surface(u: number, v: number, side: number) {
  const y = Math.sin(v),
    r = Math.cos(v),
    s = Math.sin(u);
  const seam = 0.12 * Math.sin(4 * y) + 0.055 * y;
  const x = seam * (1 - s) + side * (0.035 + 0.73 * s);
  const z = 0.52 * Math.cos(u) * (1 - 0.78 * Math.exp(-s * 9));
  return new Vector3(x * r, 1.13 * y, z * r);
}

export function coffeePoints(density = 1) {
  const dots = [];
  for (const side of [-1, 1]) {
    const rings = Math.round(124 * density);
    for (let i = 1; i < rings; i++) {
      const v = (i / rings - 0.5) * Math.PI;
      const count = Math.ceil(67 * density * Math.cos(v));
      for (let j = 0; j < count; j++) {
        const u = (j / count) * 1.84;
        const pos = surface(u, v, side);
        const normal = surface(u + 0.001, v, side)
          .sub(pos)
          .cross(surface(u, v + 0.001, side).sub(pos))
          .normalize()
          .multiplyScalar(side);
        dots.push({
          pos,
          normal,
          texture: 0.83 + 0.17 * Math.sin(373 * i + 213 * j),
          edge: j === 1,
        });
      }
    }
  }
  return dots;
}

// Three.js handles the 3D transform and lighting. Project onto a transparent 2D
// surface so presentation laptops without WebGL can display the same animation.
export function project(
  dots: ReturnType<typeof coffeePoints>,
  time: number,
  x: number,
  y: number,
  paint: (x: number, y: number, size: number, shade: number) => void,
) {
  const matrix = new Matrix4().makeRotationFromEuler(
    new Euler(
      0.16 + Math.sin(time * 0.59) * 0.1 + y * 0.15,
      -0.14 + 0.29 * Math.sin(time * 0.46) + x * 0.29,
      -0.66 + 0.09 * Math.cos(time * 0.5),
      "ZXY",
    ),
  );
  const p = new Vector3(),
    n = new Vector3(),
    light = new Vector3(-0.65, 0.68, 0.46).normalize();
  const scan = Math.sin(time * 0.81) * 1.65;
  for (const dot of dots) {
    n.copy(dot.normal).transformDirection(matrix);
    if (n.z <= 0) continue;
    p.copy(dot.pos).applyMatrix4(matrix);
    const diffuse = Math.max(0, n.dot(light));
    const rim = (1 - n.z) ** 3;
    const pulse = Math.max(0, 1 - Math.abs(scan - p.y - 0.24 * p.x) * 6);
    const intensity = Math.min(
      1,
      (0.3 +
        diffuse * 0.58 +
        rim * 0.66 +
        pulse * 0.31 +
        (dot.edge ? 0.46 : 0)) *
        dot.texture,
    );
    const zoom = 1 / (4.05 - p.z * 0.48);
    paint(
      0.5 + p.x * zoom,
      0.5 - p.y * zoom + Math.sin(time * 0.98) * 0.016,
      0.0021 + intensity * 0.0027,
      intensity,
    );
  }
}
