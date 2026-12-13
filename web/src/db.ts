import mysql, {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { Assessment, Config, Criterion, Scale, User, check } from "./domain";

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT || 3306),
  database: process.env.MYSQL_DATABASE,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  connectionLimit: 5,
  dateStrings: true,
  decimalNumbers: true,
});
type Param = string | number | null;
export function queries(conn: PoolConnection | typeof pool) {
  return {
    async list<T>(sql: string, args: Param[] = []) {
      const [rows] = await conn.execute<RowDataPacket[]>(sql, args);
      return rows as T[];
    },
    async run(sql: string, args: Param[] = []) {
      const [result] = await conn.execute<ResultSetHeader>(sql, args);
      return result;
    },
  };
}
export const db = queries(pool);
export type DB = typeof db;
export async function transaction<T>(fn: (q: DB) => Promise<T>) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(queries(conn));
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
function secret() {
  const key = process.env.JWT_SECRET;
  check(key && key.length >= 32, "Konfigurasi sesi belum lengkap.");
  return new TextEncoder().encode(key);
}
export async function startSession(id: number) {
  const token = await new SignJWT({})
    .setSubject(String(id))
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("6h")
    .sign(secret());
  (await cookies()).set("wm", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: 21600,
    path: "/",
  });
}
export async function session() {
  const token = (await cookies()).get("wm")?.value;
  if (!token) return null;
  const verified = await jwtVerify(token, secret(), {
    algorithms: ["HS256"],
  }).catch(() => null);
  if (!verified) return null;
  return (
    (
      await db.list<User>(
        "SELECT user_id,full_name,role_name FROM users JOIN roles USING(role_id) WHERE user_id=? AND is_active=1",
        [Number(verified.payload.sub)],
      )
    )[0] ?? null
  );
}
export async function configuration(q: DB, lock = false) {
  const [config] = await q.list<Config>(
    lock
      ? "SELECT * FROM weight_configs WHERE is_active=1 FOR UPDATE"
      : "SELECT * FROM weight_configs WHERE is_active=1",
  );
  check(config, "Belum ada konfigurasi aktif.");
  const criteria = await q.list<Criterion>(
    "SELECT c.*,d.weight_value,d.justification FROM criteria c LEFT JOIN weight_details d ON d.criterion_id=c.criterion_id AND d.config_id=? WHERE c.is_active=1 ORDER BY c.criterion_id",
    [config.config_id],
  );
  const scales = await q.list<Scale>(
    "SELECT * FROM rating_scales WHERE is_active=1 ORDER BY scale_value",
  );
  for (const c of criteria)
    c.scales = scales.filter((s) => s.criterion_id === c.criterion_id);
  return { config, criteria };
}
export async function latest(q: DB) {
  const rows =
    await q.list<Assessment>(`SELECT s.*,a.assessment_id,a.assessment_date,JSON_OBJECTAGG(c.criterion_code,d.numeric_value) AS \`values\`
 FROM suppliers s JOIN assessments a USING(supplier_id) JOIN assessment_details d USING(assessment_id) JOIN criteria c USING(criterion_id)
 WHERE a.assessment_id=(SELECT MAX(assessment_id) FROM assessments WHERE supplier_id=s.supplier_id AND status!='Draft')
 GROUP BY s.supplier_id,a.assessment_id ORDER BY s.supplier_code`);
  return rows;
}
export async function ml(endpoint: string, body?: object) {
  const key = process.env.ML_SERVICE_KEY;
  check(key && key.length >= 32, "Konfigurasi FastAPI belum lengkap.");
  const response = await fetch(
    `${process.env.ML_SERVICE_URL}/api/ml/${endpoint}`,
    {
      cache: "no-store",
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-Service-Key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    },
  );
  const data = await response.json();
  check(
    response.ok,
    typeof data.detail === "string" ? data.detail : "Parameter ML tidak valid.",
  );
  return data;
}
export function rateLimit(limit: number) {
  let reset = 0,
    count = 0;
  return () => {
    if (Date.now() > reset) {
      reset = Date.now() + 60000;
      count = 0;
    }
    check(++count <= limit, "Terlalu banyak permintaan. Tunggu satu menit.");
  };
}
