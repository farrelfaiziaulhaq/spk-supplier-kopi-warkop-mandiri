import { check } from "./domain";

// UAS, halaman 2. Pertahankan nol di depan sampai setiap digit diambil.
export function personal(nim: string) {
  check(/^\d{4,20}$/.test(nim), "Masukkan NIM atau empat digit terakhir.");
  const suffix = nim.slice(-4);
  const weights = [
    ...Array.from(suffix, Number).map((d) => d + 1),
    (Number(suffix.slice(-2)) % 5) + 1,
  ];
  const seed = Number(suffix.slice(-3));
  const split = Number(suffix[3]) % 2 === 0 ? 70 : 80;
  const modules: Record<string, string> = {
    "0262": "SPK WP dan laporan",
    "0176": "Autentikasi dan master data",
    "0048": "Machine Learning dan Mode Pengguna",
  };
  return { weights, seed, split, suffix, module: modules[suffix] ?? "" };
}
