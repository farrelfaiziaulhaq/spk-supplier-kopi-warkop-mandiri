"use client";
import { useState } from "react";
import { Button } from "./controls";
import { Workflow, Network } from "lucide-react";

export function Training({
  admin,
  ready,
  total,
  algorithms,
}: {
  admin: boolean;
  ready: boolean;
  total: number;
  algorithms: Record<string, string>;
}) {
  const [ratio, choose] = useState("both");
  const minimum = Math.max(60, total);
  const splits = ratio === "both" ? [70, 80] : [Number(ratio)];
  return (
    <div className="training">
      <div className="learners">
        {Object.entries(algorithms).map(([name, description], i) => (
          <div key={name}>
            <strong>
              {i ? <Network /> : <Workflow />}
              {name}
            </strong>
            <small>{description}</small>
          </div>
        ))}
      </div>
      <div className="between">
        <div
          className="coffee-tabs"
          role="group"
          aria-label="Rasio latih dan uji"
        >
          {[
            ["both", "Keduanya"],
            ["70", "70:30"],
            ["80", "80:20"],
          ].map(([id, label]) => (
            <button
              type="button"
              className="quiet"
              key={id}
              aria-pressed={id === ratio}
              onClick={() => choose(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <input type="hidden" name="split" value={ratio} />
        {admin && (
          <label className="seed">
            Random state
            <input
              type="number"
              min="0"
              max="4294967295"
              step="1"
              required
              defaultValue="176"
              name="seed"
            />
          </label>
        )}
      </div>
      <div className="split-plan" aria-live="polite">
        <small>
          {total < 60
            ? "Rencana untuk minimal 60 hasil WP"
            : "Pembagian hasil WP"}{" "}
          · sama untuk kedua algoritma
        </small>
        {splits.map((percent) => {
          const test = Math.ceil((minimum * (100 - percent)) / 100);
          return (
            <div key={percent}>
              <b>
                {percent}:{100 - percent}
              </b>
              <span className="track">
                <i
                  style={{ width: `${(100 * (minimum - test)) / minimum}%` }}
                />
              </span>
              <span>
                {minimum - test} latih · {test} uji
              </span>
            </div>
          );
        })}
      </div>
      {admin && ready && <Button>Latih Decision Tree dan BPNN</Button>}
    </div>
  );
}
