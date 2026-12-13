"use client";
import { useState } from "react";
import type { Feature } from "../domain";
import { Fields } from "./forms";
import { Button } from "./controls";

type Entry = {
  id: number;
  label: string;
  values: Record<string, number>;
  origin: string;
};
export function AssessmentEntry({
  entries,
  criteria,
}: {
  entries: Entry[];
  criteria: Feature[];
}) {
  const [id, setId] = useState(entries[0].id);
  const current = entries.find((e) => e.id === id) ?? entries[0];
  return (
    <>
      <label>
        Supplier
        <select
          name="id"
          required
          value={current.id}
          onChange={(e) => setId(Number(e.target.value))}
        >
          {entries.map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
      </label>
      <div key={current.id}>
        {current.origin && (
          <p>
            Nilai dari {current.origin} sudah terisi. Periksa kembali sebelum
            menyimpan.
          </p>
        )}
        <Fields fields={criteria} values={current.values} />
        <label>
          Catatan
          <input name="notes" />
        </label>
      </div>
      <Button>Simpan penilaian</Button>
    </>
  );
}
