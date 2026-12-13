"""Kirim hanya berkas aplikasi dari commit aktif ke VM tim melalui OpenSSH."""

import argparse
import ipaddress
import subprocess
from pathlib import Path
from tempfile import TemporaryFile
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("ip", type=ipaddress.IPv4Address)
    parser.add_argument("user")
    args = parser.parse_args()
    if not args.user.replace("_", "").replace(
        "-", ""
    ).isalnum() or args.user.startswith("-"):
        parser.error("Nama pengguna SSH tidak sesuai.")
    ip = args.ip
    if not ip.is_private or ip.is_loopback or ip.is_unspecified:
        parser.error("Gunakan IP privat VM tim.")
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
    # Git archive mengabaikan .env, akun lokal, database, dan berkas yang belum di-commit.
    remote = f"""set -eu
umask 077
docker compose version
mkdir -p "$HOME/warkop-mandiri-vpn"
cd "$HOME/warkop-mandiri-vpn"
tar -xzf -
chmod 644 database/schema.sql database/seed_baseline.sql
python3 deploy/start.py {ip}
"""
    with TemporaryFile() as archive:
        subprocess.run(
            ["git", "archive", "--format=tar.gz", "HEAD", *paths],
            cwd=ROOT,
            stdout=archive,
            check=True,
        )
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
    url = f"http://{ip}:3000/"
    with urlopen(url + "?tab=prediksi", timeout=15) as response:
        if response.status != 200 or b"Prediksi kelayakan" not in response.read():
            raise RuntimeError("Periksa halaman prediksi dari VPN.")
    print("Terverifikasi dari laptop:", url)


if __name__ == "__main__":
    main()
