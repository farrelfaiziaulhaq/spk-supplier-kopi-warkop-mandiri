import test from "node:test";
import assert from "node:assert/strict";
import { personal } from "../src/individual";
import { normalize, validValue, csvHeader, type Feature } from "../src/domain";

test("NIM tim termasuk nol depan dan pembagian ganjil", () => {
  for (const [nim, weights, seed] of [
    ["0262", [1, 3, 7, 3, 3], 262],
    ["240605110176", [1, 2, 8, 7, 2], 176],
    ["0048", [1, 1, 5, 9, 4], 48],
  ] as const) {
    const params = personal(nim);
    assert.deepEqual(params.weights, weights);
    assert.equal(params.seed, seed);
    assert.equal(params.split, 70);
  }
  assert.equal(personal("0123").split, 80);
  assert.throws(() => personal("48"));
});
test("normalisasi tidak berubah saat berpindah dari pecahan ke poin", () => {
  const points = [30, 30, 15, 15, 10];
  assert.deepEqual(normalize(points), normalize(points.map((w) => w / 100)));
  assert.throws(() => normalize([0, 1]));
});
test("C6 muncul di CSV, jarak dan skor mengikuti batas", () => {
  const c: Feature = {
    criterion_code: "C3",
    criterion_name: "Jarak",
    input_mode: "Numeric",
    min_value: 0.01,
    max_value: null,
    unit: "km",
    scales: [],
  };
  assert.throws(() => validValue(c, 0.49));
  validValue(c, 0.5);
  const extra: Feature = { ...c, criterion_code: "C6", input_mode: "Scale" };
  assert.ok(csvHeader([c, extra]).includes("c6"));
  assert.throws(() => validValue(extra, 2));
});
