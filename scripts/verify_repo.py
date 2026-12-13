"""Verifikasi integritas struktur repositori, skema SQL 3NF, CSV template, dan konfigurasi."""

from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

REQUIRED_FILES = [
    "README.md",
    "AGENTS.md",
    "CONTRIBUTING.md",
    "CHANGELOG.md",
    "SECURITY.md",
    ".gitignore",
    ".gitattributes",
    ".env.example",
    "compose.yaml",
    "database/schema.sql",
    "database/seed_baseline.sql",
    "docs/SRS_Sistem_Kelayakan_Supplier_Biji_Kopi_v1.1.docx",
    "docs/diagrams/pemodelan-sistem.md",
    "docs/panduan-validasi-warkop-mandiri.md",
    "docs/panduan-pengumpulan-data.md",
    "docs/panduan-git-tim.md",
    "docs/template-dataset-supplier.csv",
    ".github/CODEOWNERS",
    ".github/pull_request_template.md",
    ".github/dependabot.yml",
    ".github/workflows/ci.yml",
    ".github/workflows/release-please.yml",
    "release-please-config.json",
    ".release-please-manifest.json",
]

REQUIRED_TABLES = [
    "roles",
    "users",
    "suppliers",
    "criteria",
    "weight_configs",
    "weight_details",
    "rating_scales",
    "assessments",
    "assessment_details",
    "wp_results",
    "expert_validations",
    "ml_experiments",
    "ml_models",
    "audit_logs",
]

EXPECTED_CSV_HEADERS = [
    "supplier_code",
    "supplier_name",
    "coffee_type",
    "address",
    "phone",
    "source_url",
    "c1_harga_per_kg",
    "c2_kualitas_1_5",
    "c3_jarak_km",
    "c4_stok_1_5",
    "c5_moq_kg",
    "notes",
]


def main() -> int:
    errors: list[str] = []

    # 1. Check required files
    for rel in REQUIRED_FILES:
        if not (ROOT / rel).is_file():
            errors.append(f"Missing required file: {rel}")

    # 2. Validate SQL 3NF 14 tables & critical columns
    schema_path = ROOT / "database/schema.sql"
    if schema_path.is_file():
        sql_text = schema_path.read_text(encoding="utf-8")
        found_tables = re.findall(r"CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?(\w+)`?", sql_text, re.IGNORECASE)
        missing_tables = [t for t in REQUIRED_TABLES if t not in found_tables]
        if missing_tables:
            errors.append(f"database/schema.sql missing tables: {', '.join(missing_tables)}")
        for critical_col in ["coffee_type_scope", "per_class_metrics", "feature_schema", "expert_agreement_rate"]:
            if critical_col not in sql_text:
                errors.append(f"database/schema.sql missing required v1.1 column: {critical_col}")

    # 3. Ensure seed_baseline.sql does not insert synthetic suppliers
    seed_path = ROOT / "database/seed_baseline.sql"
    if seed_path.is_file():
        seed_text = seed_path.read_text(encoding="utf-8")
        if re.search(r"INSERT\s+INTO\s+`?suppliers`?", seed_text, re.IGNORECASE):
            errors.append("Academic guardrail violation: seed_baseline.sql must not insert synthetic suppliers.")

    # 4. Validate CSV template header
    csv_path = ROOT / "docs/template-dataset-supplier.csv"
    if csv_path.is_file():
        with csv_path.open("r", encoding="utf-8", newline="") as fh:
            reader = csv.reader(fh)
            header = next(reader, [])
            if header != EXPECTED_CSV_HEADERS:
                errors.append(f"CSV header mismatch: got {header}, expected {EXPECTED_CSV_HEADERS}")

    # 5. Validate JSON config files
    for jf in ["release-please-config.json", ".release-please-manifest.json"]:
        p = ROOT / jf
        if p.is_file():
            try:
                json.loads(p.read_text(encoding="utf-8"))
            except json.JSONDecodeError as exc:
                errors.append(f"Invalid JSON in {jf}: {exc}")

    if errors:
        print("REPOSITORY VERIFICATION FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(f"OK: {len(REQUIRED_FILES)} required files, {len(REQUIRED_TABLES)} SQL 3NF tables, CSV schema, and JSON configs verified.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
