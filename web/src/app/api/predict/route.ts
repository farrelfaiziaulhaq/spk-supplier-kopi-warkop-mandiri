import { db, ml, rateLimit } from "../../../db";
import { Feature, check, Notice, validValue, csvKey } from "../../../domain";
const throttle = rateLimit(60);
export async function POST(request: Request) {
  try {
    throttle();
  } catch {
    return Response.json(
      { message: "Tunggu satu menit sebelum mencoba lagi." },
      { status: 429 },
    );
  }
  try {
    const [model] = await db.list<{
      model_id: number;
      feature_schema: Feature[];
    }>("SELECT model_id,feature_schema FROM ml_models WHERE is_active=1");
    check(model, "Belum ada model aktif.");
    const f = await request.formData();
    check(
      model.model_id === Number(f.get("model")),
      "Model berubah. Silakan muat ulang.",
    );
    const values: Record<string, number> = {};
    for (const c of model.feature_schema) {
      const value = Number(f.get(csvKey(c)));
      validValue(c, value);
      values[c.criterion_code] = value;
    }
    const data = await ml("predict", {
      model_id: model.model_id,
      coffee_type: f.get("coffee_type"),
      values,
    });
    const time = new Date().toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
    });
    return Response.json({
      message: `${data.label} · ${data.model} · ${time} WIB. Rekomendasi awal untuk ditinjau pemilik.`,
    });
  } catch (e) {
    return Response.json(
      { message: e instanceof Notice ? e.message : "Prediksi belum tersedia." },
      { status: 422 },
    );
  }
}
