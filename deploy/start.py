"""Jalankan di VM Linux setelah ekstraksi rilis. Data tetap di volume Compose."""

import argparse
import ipaddress
import json
import os
import secrets
import subprocess
from pathlib import Path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("ip", type=ipaddress.IPv4Address)
    parser.add_argument(
        "--sudo",
        action="store_true",
        help="Gunakan sudo khusus Docker Compose bila diizinkan pengelola VM",
    )
    args = parser.parse_args()
    ip = args.ip
    if not ip.is_private or ip.is_unspecified or ip.is_loopback:
        raise ValueError("Pilih IP jaringan privat VM")
    os.umask(0o077)
    here = Path(__file__).resolve().parent
    os.chdir(here)
    env = here / ".env"
    accounts = here / "accounts.secret"
    if not env.exists():
        with env.open("x") as f:
            for key in (
                "MYSQL_ROOT_PASSWORD",
                "MYSQL_PASSWORD",
                "JWT_SECRET",
                "ML_SERVICE_KEY",
            ):
                print(f"{key}={secrets.token_hex(32)}", file=f)
        with accounts.open("x") as f:
            json.dump(
                {k: secrets.token_hex(12) for k in ("admin", "penilai", "pimpinan")},
                f,
                indent=2,
            )
    if not accounts.exists():
        raise RuntimeError("Pulihkan akun VM dari cadangan sebelum melanjutkan.")
    os.environ["VPN_IP"] = str(ip)
    compose = ["docker", "compose"]
    if subprocess.run(
        [*compose, "version"],
        check=False,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    ).returncode:
        compose = ["docker-compose"]
    compose.extend(["--env-file", str(env), "-f", "compose.vpn.yaml"])
    if args.sudo:
        # sudo filters VPN_IP. Pass a separate Compose env file, never the secrets on argv.
        network = here / ".vpn-ip"
        network.write_text(f"VPN_IP={ip}\n", encoding="ascii")
        compose = ["sudo", *compose, "--env-file", str(network)]
    subprocess.run([*compose, "config", "--quiet"], check=True)
    subprocess.run(
        [*compose, "up", "--build", "--wait", "--wait-timeout", "320", "-d"], check=True
    )
    with accounts.open("rb") as source:
        subprocess.run(
            [*compose, "exec", "-T", "web", "node", "accounts.cjs"],
            stdin=source,
            check=True,
        )
    print(f"Web VM siap: http://{ip}:3000/ | Akun aplikasi di VM: {accounts}")


if __name__ == "__main__":
    main()
