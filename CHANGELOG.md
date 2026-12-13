# Changelog

Seluruh perubahan penting pada proyek ini dicatat dalam dokumen ini mengikuti format [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) dan [Semantic Versioning](https://semver.org/spec/v2.0.0.html), serta disiapkan untuk otomasi [Release Please](https://github.com/googleapis/release-please).

## [0.2.0](https://github.com/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri/compare/v0.1.0...v0.2.0) (2026-12-13)


### Fitur Baru

* **db:** add 14-table 3NF MySQL schema and baseline criteria seed ([a8dd93d](https://github.com/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri/commit/a8dd93d024521e94b5ec1106eaa7effbea22173b))


### Dokumentasi

* add revised SRS v1.1, Mermaid diagrams, validation and data guides ([73b020a](https://github.com/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri/commit/73b020af381a8af86773b04c4555e7df669bf073))
* **governance:** upgrade README and add CONTRIBUTING, CHANGELOG, SECURITY, AGENTS ([f2bc3a9](https://github.com/farrelfaiziaulhaq/spk-supplier-kopi-warkop-mandiri/commit/f2bc3a9115f5de163111d071363cb820ce40df81))

## [Unreleased]

### Added
- Tata kelola repositori lengkap: `CONTRIBUTING.md`, `SECURITY.md`, `AGENTS.md`, `CHANGELOG.md`, `.gitattributes`, dan `compose.yaml`.
- Template kolaborasi GitHub: `.github/CODEOWNERS`, `.github/pull_request_template.md`, dan `.github/ISSUE_TEMPLATE/` (Bug, Fitur, Skenario UAT).
- Otomasi GitHub Actions: `ci.yml` (validasi repo/SQL/CSV, Gitleaks secret scan, Python/Node check), `dependabot.yml`, dan `release-please.yml`.
- Skrip validasi lokal (`scripts/verify_repo.py`) dan kerangka direktori `tests/`.

## [0.1.0] - 2026-12-13

### Added
- Inisialisasi struktur monorepo (`web/`, `ml-service/`, `database/`, `docs/`).
- Revisi dokumen **SRS v1.1** (`docs/SRS_Sistem_Kelayakan_Supplier_Biji_Kopi_v1.1.docx`) mencakup 4 artikel acuan (`[A1]`, `[A3]`, `[A4]`, `[A6]`), segmen WP Arabika/Robusta + fitur `coffee_type`, `FR-21` validasi 10 keputusan manual narasumber, metrik per kelas, dan skema dinamis demo < 10 menit.
- Skema database MySQL 8+ 3NF 14 entitas (`database/schema.sql`) beserta seed master baseline (`database/seed_baseline.sql`).
- Diagram visual standar Mermaid (`docs/diagrams/pemodelan-sistem.md`): Diagram Konteks, DFD Level 1, Use Case Diagram, dan ERD 14 entitas.
- Panduan validasi lapangan Warkop Mandiri, pedoman pengumpulan 75–90 supplier nyata, template CSV, dan panduan Git tim.
