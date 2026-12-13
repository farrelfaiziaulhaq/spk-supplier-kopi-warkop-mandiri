import { readFile } from "node:fs/promises";
import { configuration, transaction } from "./db";
import { check } from "./domain";
import { importFile } from "./import-csv";

// Only first-run demo databases. Serialize with normal writes and retain the
// original research mode, source URLs, observation notes and incomplete cells.
export async function loadDemoCatalog() {
  await transaction(async (q) => {
    const { config, criteria } = await configuration(q, true);
    if (
      config.config_id !== 1 ||
      (await q.list("SELECT supplier_id FROM suppliers LIMIT 1")).length
    )
      return;
    const [admin] = await q.list<{ user_id: number }>(
      "SELECT user_id FROM users JOIN roles USING(role_id) WHERE role_name='Admin' AND users.is_active=1 ORDER BY user_id LIMIT 1",
    );
    check(admin, "Akun Admin demo belum tersedia.");
    const csv = await readFile("src/riset-60.csv", "utf8");
    const file = new File([csv], "riset-60.csv", { type: "text/csv" });
    const result = await importFile(q, criteria, file, admin.user_id);
    check(
      result.research && !result.scored,
      "Berkas awal harus berupa draf riset.",
    );
    await q.run(
      "INSERT INTO audit_logs(user_id,action,entity_name,details) VALUES(NULL,?,?,?)",
      [
        "demo-catalog",
        "suppliers",
        JSON.stringify({ source: file.name, mode: "riset" }),
      ],
    );
    console.log(result.message);
  });
}
