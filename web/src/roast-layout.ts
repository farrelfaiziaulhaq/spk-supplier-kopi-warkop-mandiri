// Offset dari tengah gelas, kedalaman, ukuran, sudut dan blur tiap biji.
function layout(rows: number[][]) {
  return rows.map(([asset, x, y, z, width, angle, blur]) => ({
    asset,
    x,
    y,
    z,
    width,
    angle,
    blur,
  }));
}

export const beans = layout([
  [0, -80, 324, 88, 69, 47, 0],
  [3, 97, 291, -75, 85, 58, 0],
  [1, -208, 211, 60, 55, 54, 1],
  [2, 201, 179, -184, 76, 57, 4],
  [3, 11, 205, 184, 59, 22, 0],
  [4, -224, 31, -205, 62, 115, 4],
  [0, 178, -27, 140, 75, -52, 0],
  [3, -162, -149, 205, 82, -68, 0],
  [1, 216, -243, -82, 54, 60, 1],
  [2, -289, -289, -155, 45, -21, 3],
]);

// Komposisi lebar untuk Beranda. Biji depan dan belakang bergerak berbeda.
export const harvest = layout([
  [3, -362, 66, -130, 86, -44, 3],
  [0, -225, -162, -60, 113, 41, 0],
  [2, -187, 166, 104, 100, -59, 1],
  [1, 154, 181, -202, 50, 7, 5],
  [4, 300, 65, -68, 130, 75, 1],
  [1, 313, -186, 160, 131, -51, 5],
  [0, 438, 133, 40, 58, -34, 0],
  [2, -412, -190, -85, 37, 35, 2],
  [5, -8, 15, 125, 409, -63, 0],
  [0, 106, -173, 184, 74, -17, 0],
]);
