import Link from "next/link";
import {
  ArrowRight,
  LogOut,
  ClipboardCheck,
  Leaf,
  SlidersHorizontal,
} from "lucide-react";
import { configuration, db, latest, session } from "../db";
import { Feature, labels, Supplier, User, validValue } from "../domain";
import { Button, Export, Predict, Weights } from "./controls";
import { Action, Coffee, Criteria, Fields, Suppliers, Table } from "./forms";
import { Models, Ranking } from "./reports";
import { Individual, Run } from "./individual";

const menu = {
  beranda: "Beranda",
  supplier: "Supplier",
  kriteria: "Kriteria",
  bobot: "Bobot",
  nilai: "Penilaian",
  validasi: "Validasi",
  wp: "Peringkat",
  ml: "Model ML",
  audit: "Aktivitas",
  individu: "Individu",
  prediksi: "Prediksi",
  login: "Masuk",
};
type Tab = keyof typeof menu;
const pages: Record<User["role_name"] | "Publik", Tab[]> = {
  Admin: [
    "beranda",
    "supplier",
    "kriteria",
    "bobot",
    "nilai",
    "validasi",
    "wp",
    "ml",
    "individu",
    "audit",
    "prediksi",
  ],
  Penilai: ["beranda", "nilai", "prediksi"],
  Pimpinan: ["beranda", "wp", "validasi", "ml", "prediksi"],
  Publik: ["login", "prediksi"],
};
const titles: Record<Tab, string> = {
  ...menu,
  beranda: "Ringkasan pengadaan",
  login: "Ruang pengadaan",
  prediksi: "Prediksi kelayakan",
  supplier: "Daftar supplier",
  kriteria: "Kriteria dan skala",
  bobot: "Simulasi bobot",
  nilai: "Penilaian supplier",
  validasi: "Keputusan pemilik",
  wp: "Peringkat supplier",
  ml: "Model prediksi",
};
type Search = { tab?: string; filter?: string; msg?: string; failed?: string };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { tab: requested, filter, msg, failed } = await searchParams;
  const user = await session(),
    role = user?.role_name ?? "Publik";
  const allowed = pages[role];
  const tab = allowed.find((t) => t === requested) ?? allowed[0];
  return (
    <>
      <header>
        <div className="wrap line between">
          <Link className="brand" href={user ? "/?tab=beranda" : "/"}>
            Warkop Mandiri
          </Link>
          <div className="line">
            {user ? (
              <>
                <span>{role}</span>
                <Action ctx={{ tab, version: 0 }} op="logout">
                  <Button>
                    <LogOut />
                    Keluar
                  </Button>
                </Action>
              </>
            ) : (
              <Link
                className="link"
                href={tab === "login" ? "/?tab=prediksi" : "/"}
              >
                {tab === "login" ? "Prediksi publik" : "Masuk tim"}{" "}
                <ArrowRight />
              </Link>
            )}
          </div>
        </div>
        {user && (
          <nav className="wrap">
            {allowed.map((key) => (
              <Link
                key={key}
                href={`/?tab=${key}`}
                aria-current={key === tab ? "page" : undefined}
              >
                {menu[key]}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="wrap" key={tab}>
        <div className="intro">
          <span>
            Malang ·{" "}
            {tab === "prediksi"
              ? "Mode pengguna"
              : tab === "bobot"
                ? "Weighted Product"
                : "Biji kopi"}
          </span>
          <h1>{titles[tab]}</h1>
        </div>
        {msg && (
          <p className={failed === "1" ? "alert error" : "alert"} role="status">
            {msg}
          </p>
        )}
        {tab === "prediksi" ? (
          <Public />
        ) : user ? (
          <Workspace user={user} tab={tab} filter={filter ?? ""} />
        ) : (
          <Login />
        )}
      </main>
      <footer className="wrap line between">
        <span>Warkop Mandiri / Malang</span>
        <span>Arabika & Robusta</span>
      </footer>
    </>
  );
}
function Login() {
  return (
    <div className="split login">
      <section>
        <h2>Masuk ke ruang kerja</h2>
        <p>Gunakan akun Admin, Penilai, atau Pimpinan.</p>
        <Action op="login" ctx={{ tab: "login", version: 0 }}>
          <label>
            Nama pengguna
            <input name="username" autoComplete="username" required />
          </label>
          <label>
            Kata sandi
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <Button>
            Masuk <ArrowRight />
          </Button>
        </Action>
      </section>
      <section className="green">
        <Leaf size={32} />
        <h2>Cek penawaran baru</h2>
        <p>
          Masukkan jenis kopi dan nilai penawaran untuk melihat prediksi
          kelayakan tanpa mengatur bobot.
        </p>
        <Link className="link" href="/?tab=prediksi">
          Buka mode pengguna <ArrowRight />
        </Link>
      </section>
    </div>
  );
}
async function Public() {
  const [model] = await db.list<{
    model_id: number;
    feature_schema: Feature[];
  }>("SELECT model_id,feature_schema FROM ml_models WHERE is_active=1 LIMIT 1");
  return (
    <section>
      {model ? (
        <Predict>
          <input type="hidden" name="model" value={model.model_id} />
          <Coffee />
          <Fields fields={model.feature_schema} />
        </Predict>
      ) : (
        <>
          <h2>Belum ada model aktif</h2>
          <p>
            Prediksi tersedia setelah Admin melatih, mengevaluasi, dan
            mengaktifkan model.
          </p>
        </>
      )}
    </section>
  );
}
type Expert = {
  assessment_id: number;
  manual_label: string;
  rationale: string;
  narasumber_name: string;
};
async function Workspace({
  tab,
  user,
  filter,
}: {
  tab: Tab;
  user: User;
  filter: string;
}) {
  const { criteria, config } = await configuration(db);
  const ctx = { tab, version: config.config_id };
  const admin = user.role_name === "Admin";
  if (tab === "wp")
    return (
      <Ranking ctx={ctx} criteria={criteria} method={config.labeling_method} />
    );
  if (tab === "ml") return <Models ctx={ctx} admin={admin} />;
  if (tab === "audit") {
    const logs = await db.list<{
      created_at: string;
      full_name: string;
      action: string;
      entity_id: string;
    }>(
      "SELECT l.created_at,u.full_name,l.action,l.entity_id FROM audit_logs l LEFT JOIN users u USING(user_id) ORDER BY log_id DESC LIMIT 150",
    );
    return (
      <section>
        <h2>150 perubahan terakhir</h2>
        <Table
          head={["Waktu", "Pelaku", "Tindakan", "ID"]}
          rows={logs.map((l) => [
            l.created_at,
            l.full_name,
            l.action,
            l.entity_id,
          ])}
        />
      </section>
    );
  }
  if (tab === "kriteria")
    return (
      <Criteria
        ctx={ctx}
        criteria={criteria}
        inactive={await db.list("SELECT * FROM criteria WHERE is_active=0")}
      />
    );
  const suppliers = await db.list<Supplier>(
    "SELECT * FROM suppliers ORDER BY supplier_code",
  );
  if (tab === "supplier")
    return (
      <Suppliers
        ctx={ctx}
        criteria={criteria}
        items={suppliers}
        filter={filter}
      />
    );
  const items = await latest(db);
  if (tab === "individu") {
    const runs = await db.list<Run>(
      "SELECT experiment_id,algorithm_name,random_state,train_ratio,dataset_size,accuracy,f1_score,confusion_matrix,executed_at FROM ml_experiments WHERE config_id=? ORDER BY experiment_id DESC",
      [ctx.version],
    );
    return (
      <Individual
        items={items}
        config={config}
        criteria={criteria}
        runs={runs}
      />
    );
  }
  const complete = items.filter((a) =>
    criteria.every((c) => {
      try {
        validValue(c, a.values[c.criterion_code]);
        return true;
      } catch {
        return false;
      }
    }),
  );
  if (tab === "bobot")
    return (
      <Action ctx={ctx} op="weights">
        <Weights
          key={ctx.version}
          criteria={criteria}
          items={complete}
          config={config}
        />
      </Action>
    );
  if (tab === "nilai") {
    const gaps = criteria
      .map((c) => ({
        code: c.criterion_code,
        missing: items.filter((a) => a.values[c.criterion_code] === undefined),
      }))
      .filter((g) => g.missing.length);
    const history = await db.list<{
      assessment_date: string;
      supplier_code: string;
      coffee_type: string;
      full_name: string;
      notes: string;
      scores: string;
    }>(
      `SELECT a.assessment_date,s.supplier_code,s.coffee_type,u.full_name,a.notes,GROUP_CONCAT(CONCAT(c.criterion_code,': ',d.numeric_value) ORDER BY c.criterion_id SEPARATOR ' · ') AS scores FROM assessments a JOIN suppliers s USING(supplier_id) JOIN users u ON a.assessed_by=u.user_id JOIN assessment_details d USING(assessment_id) JOIN criteria c USING(criterion_id) GROUP BY a.assessment_id,s.supplier_id,u.user_id ORDER BY a.assessment_id DESC`,
    );
    return (
      <>
        {admin && gaps.length > 0 && (
          <section>
            <h2>Lengkapi kriteria baru</h2>
            <p>
              Unduh satu templat per kriteria, isi nilai nyata di kolom kedua,
              lalu unggah satu per satu. Hanya nilai kosong pada penilaian
              terakhir yang akan diisi. Keputusan lama tetap menjadi pembanding
              awal.
            </p>
            {gaps.map((g) => (
              <div key={g.code} className="line">
                {g.code} · {g.missing.length} belum diisi
                <Export
                  name={`nilai-${g.code}`}
                  rows={[
                    ["supplier_code", g.code],
                    ...g.missing.map((a) => [a.supplier_code, ""]),
                  ]}
                />
              </div>
            ))}
            <Action op="supplement" ctx={ctx}>
              <div className="line">
                <input type="file" name="csv" required accept=".csv" />
                <Button>Lengkapi nilai</Button>
              </div>
            </Action>
          </section>
        )}
        <section>
          <h2>Pemeriksaan penawaran</h2>
          {suppliers.length ? (
            <Action op="assess" ctx={ctx}>
              <label>
                Supplier
                <select name="id" defaultValue="" required>
                  <option value="" disabled>
                    Pilih supplier
                  </option>
                  {suppliers.map((s) => (
                    <option key={s.supplier_id} value={s.supplier_id}>
                      {s.supplier_code} · {s.supplier_name} · {s.coffee_type}
                      {complete.some((a) => a.supplier_id === s.supplier_id)
                        ? ""
                        : " · Perlu dinilai"}
                    </option>
                  ))}
                </select>
              </label>
              <Fields fields={criteria} />
              <label>
                Catatan
                <input name="notes" />
              </label>
              <Button>Simpan penilaian</Button>
            </Action>
          ) : (
            <p>Admin perlu menambahkan supplier terlebih dahulu.</p>
          )}
        </section>
        <section>
          <h2>Riwayat harga dan nilai</h2>
          <Table
            head={["Tanggal", "Kode", "Kopi", "Nilai", "Penilai", "Catatan"]}
            rows={history.map((h) => [
              h.assessment_date,
              h.supplier_code,
              h.coffee_type,
              h.scores,
              h.full_name,
              h.notes,
            ])}
          />
        </section>
      </>
    );
  }
  const experts = await db.list<Expert>(
    "SELECT assessment_id,manual_label,rationale,narasumber_name FROM expert_validations",
  );
  const pending = complete.filter(
    (a) => !experts.some((e) => e.assessment_id === a.assessment_id),
  );
  const count = complete.length - pending.length;
  if (tab === "validasi")
    return (
      <>
        <section>
          <h2>{count} dari 10 keputusan minimum</h2>
          <p>
            Tunjukkan profil penawaran kepada pemilik sebelum memperlihatkan
            hasil WP atau prediksi.
          </p>
          {!pending.length && (
            <p className="empty">
              Tidak ada penilaian lengkap yang menunggu keputusan.
            </p>
          )}
          {pending.map((a) => (
            <details key={a.assessment_id}>
              <summary>
                #{a.assessment_id} · {a.supplier_name} · {a.coffee_type}
              </summary>
              {criteria.map((c) => (
                <p key={c.criterion_id}>
                  {c.criterion_name}: {a.values[c.criterion_code]} {c.unit}
                </p>
              ))}
              <Action ctx={ctx} op="expert" id={a.assessment_id}>
                <label>
                  Narasumber
                  <input name="expert" required />
                </label>
                <label>
                  Keputusan
                  <select name="label" required defaultValue="">
                    <option value="" disabled>
                      Pilih jawaban
                    </option>
                    {labels.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Alasan
                  <input required name="reason" maxLength={500} />
                </label>
                <Button confirm="Simpan keputusan asli pemilik?">
                  Catat keputusan
                </Button>
              </Action>
            </details>
          ))}
        </section>
        <section>
          <h2>Riwayat keputusan</h2>
          <Table
            head={["ID penilaian", "Narasumber", "Keputusan", "Alasan"]}
            rows={experts.map((e) => [
              e.assessment_id,
              e.narasumber_name,
              e.manual_label,
              e.rationale,
            ])}
          />
        </section>
      </>
    );
  const [stats] = await db.list<{ wp: number; model: string | null }>(
    "SELECT COUNT(*) AS wp, (SELECT algorithm_name FROM ml_models WHERE is_active=1 LIMIT 1) AS model FROM wp_results WHERE config_id=?",
    [ctx.version],
  );
  const next =
    admin && suppliers.length < 60
      ? "supplier"
      : user.role_name === "Penilai" ||
          (admin && complete.length < suppliers.length)
        ? "nilai"
        : !stats.wp
          ? "wp"
          : count < 10
            ? "validasi"
            : stats.model
              ? "prediksi"
              : "ml";
  return (
    <>
      <div className="split">
        <section>
          <h2>Kesiapan penawaran</h2>
          <p>
            Konfigurasi #{ctx.version} · {criteria.length} kriteria aktif
          </p>
          <div className="metric">
            <ClipboardCheck />
            Penilaian lengkap <b>{complete.length} / 60</b>
          </div>
          <progress max={60} value={complete.length} />
          {user.role_name !== "Penilai" && (
            <>
              <div className="metric">
                <Leaf />
                Keputusan pemilik <b>{count} / 10</b>
              </div>
              <progress max={10} value={count} />
            </>
          )}
          <p>
            {suppliers.length} supplier terdaftar · {stats.wp} peringkat
            tersedia
          </p>
          <Link className="primary" href={`/?tab=${next}`}>
            Buka {menu[next]} <ArrowRight />
          </Link>
        </section>
        <section className="green">
          <SlidersHorizontal />
          <h2>
            {admin
              ? "Uji prioritas"
              : user.role_name === "Penilai"
                ? "Pemeriksaan mutu"
                : "Tinjau hasil"}
          </h2>
          <p>
            {admin
              ? "Bandingkan susunan bobot tanpa mengganti konfigurasi yang digunakan untuk pembelian."
              : user.role_name === "Penilai"
                ? "Catat harga, kualitas dan stok berdasarkan hasil pemeriksaan."
                : "Lihat urutan supplier Arabika dan Robusta secara terpisah."}
          </p>
          <Link
            className="link"
            href={`/?tab=${admin ? "bobot" : user.role_name === "Penilai" ? "nilai" : "wp"}`}
          >
            {admin
              ? "Simulasi bobot"
              : user.role_name === "Penilai"
                ? "Penilaian"
                : "Peringkat"}
            <ArrowRight />
          </Link>
        </section>
      </div>
      <section>
        <h2>Penilaian terbaru</h2>
        <Table
          head={[
            "Supplier",
            "Jenis kopi",
            "Tanggal",
            ...criteria.map((c) => c.criterion_name),
          ]}
          rows={items.map((a) => [
            a.supplier_name,
            a.coffee_type,
            a.assessment_date,
            ...criteria.map((c) => a.values[c.criterion_code] ?? "Belum diisi"),
          ])}
        />
      </section>
    </>
  );
}
