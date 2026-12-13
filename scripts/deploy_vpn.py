"""Kirim hanya berkas aplikasi dari commit aktif ke VM tim melalui OpenSSH."""

import argparse
import ipaddress
import subprocess
from pathlib import Path
from tempfile import TemporaryFile
from urllib.request import ProxyHandler, build_opener

ROOT = Path(__file__).resolve().parents[1]


def package(archive):
    paths = [
        "database/schema.sql",
        "database/seed_baseline.sql",
        "deploy",
        "ml-service/app",
        "ml-service/requirements.txt",
        "web/src",
        "web/public",
        "web/package.json",
        "web/package-lock.json",
        "web/next.config.mjs",
        "web/tsconfig.json",
        "web/postcss.config.mjs",
    ]
    revision = subprocess.check_output(
        ["git", "rev-parse", "HEAD"], cwd=ROOT, text=True
    ).strip()
    subprocess.run(
        [
            "git",
            "archive",
            "--format=tar.gz",
            f"--add-virtual-file=web/public/revision.txt:{revision}",
            revision,
            *paths,
        ],
        cwd=ROOT,
        stdout=archive,
        check=True,
    )
    return revision


def verify(ip, revision):
    url = f"http://{ip}:3000/"
    web = build_opener(ProxyHandler({}))
    for suffix, marker in [
        ("", b"Seleksi"),
        ("?tab=prediksi", b"Prediksi kelayakan"),
        ("revision.txt", revision.encode()),
    ]:
        with web.open(url + suffix, timeout=15) as response:
            if response.status != 200 or marker not in response.read():
                raise RuntimeError("Periksa versi aplikasi VM: " + url + suffix)
    print("Terverifikasi dari laptop:", url, revision[:8])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("ip", type=ipaddress.IPv4Address, nargs="?")
    parser.add_argument("user", nargs="?")
    parser.add_argument("--package", type=Path, help="Buat arsip VM tanpa koneksi SSH")
    args = parser.parse_args()
    if args.package:
        with args.package.open("xb") as output:
            print("Paket VM:", args.package, package(output))
        return
    if (
        not args.user
        or not args.user.replace("_", "").replace("-", "").isalnum()
        or args.user.startswith("-")
    ):
        parser.error("Nama pengguna SSH tidak sesuai.")
    ip = args.ip
    if not ip or not ip.is_private or ip.is_loopback or ip.is_unspecified:
        parser.error("Gunakan IP privat VM tim.")
    # Git archive mengabaikan .env, akun lokal, database, dan berkas yang belum di-commit.
    remote = f"""set -eu
umask 077
if docker compose version >/dev/null 2>&1; then docker compose version; else docker-compose version; fi
mkdir -p "$HOME/warkop-mandiri-vpn"
cd "$HOME/warkop-mandiri-vpn"
tar -xzf -
chmod 644 database/schema.sql database/seed_baseline.sql
python3 deploy/start.py {ip}
"""
    with TemporaryFile() as archive:
        revision = package(archive)
        archive.seek(0)
        subprocess.run(
            [
                "ssh",
                "-T",
                "-o",
                "StrictHostKeyChecking=ask",
                "-o",
                "NumberOfPasswordPrompts=1",
                "-o",
                "ConnectTimeout=12",
                f"{args.user}@{ip}",
                remote,
            ],
            stdin=archive,
            check=True,
        )
    verify(ip, revision)


if __name__ == "__main__":
    main()
