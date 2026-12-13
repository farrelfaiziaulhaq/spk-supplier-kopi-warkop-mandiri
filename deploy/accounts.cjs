// Input lewat stdin dari VM. Perbarui hanya akun dengan hash placeholder bawaan.
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const { readFileSync } = require("node:fs");

async function initialize() {
  const accounts = JSON.parse(readFileSync(0, "utf8"));
  const env = process.env;
  const db = await mysql.createConnection({
    host: env.MYSQL_HOST,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
  });
  try {
    await db.beginTransaction();
    for (const name of ["admin", "penilai", "pimpinan"]) {
      const hash = await bcrypt.hash(accounts[name], 12);
      await db.execute(
        "UPDATE users SET password_hash=? WHERE username=? AND password_hash=?",
        [
          hash,
          name,
          `$2b$12$REPLACE_WITH_REAL_BCRYPT_HASH_${name.toUpperCase()}`,
        ],
      );
    }
    await db.commit();
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    await db.end();
  }
}
initialize().catch(() => {
  console.error("Inisialisasi akun VM gagal.");
  process.exitCode = 1;
});
