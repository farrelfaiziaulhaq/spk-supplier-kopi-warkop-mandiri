"""Windows, Codespaces, CI: isolated MySQL, FastAPI and Next.js."""

import os
import secrets
import socket
import subprocess
import sys
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

import bcrypt
import pymysql
from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / ".demo"
WINDOWS = os.name == "nt"
MYSQL = (
    Path(os.getenv("MYSQL_BIN", r"C:\Program Files\MySQL\MySQL Server 8.0\bin"))
    / "mysqld.exe"
)
DATA = HOME / "mysql"
ACCOUNTS = HOME / "akun.env"
USERS = ("admin", "penilai", "pimpinan")


def settings():
    HOME.mkdir(exist_ok=True)
    if not ACCOUNTS.exists():
        if DATA.exists():
            raise RuntimeError(
                "Pulihkan .demo/akun.env untuk membuka database demo ini."
            )
        with ACCOUNTS.open("x") as f:
            for key in (
                *USERS,
                "MYSQL_PASSWORD",
                "MYSQL_ROOT_PASSWORD",
                "JWT_SECRET",
                "ML_SERVICE_KEY",
            ):
                f.write(f"{key}={secrets.token_hex(8 if key in USERS else 32)}\n")
    return dotenv_values(ACCOUNTS)


def database(config):
    if not WINDOWS:
        # Linux: lepas dari konfigurasi layanan MySQL host. Volume hidup setelah proses berhenti.
        return subprocess.Popen(
            [
                "docker",
                "run",
                "--rm",
                "--name",
                "wm-demo-db",
                "-p",
                "127.0.0.1:3317:3306",
                "-v",
                "wm-demo-db:/var/lib/mysql",
                "-e",
                "MYSQL_ROOT_PASSWORD",
                "-e",
                "MYSQL_ROOT_HOST=%",
                "mysql:8.0",
                "--default-time-zone=+07:00",
                "--mysqlx=OFF",
            ],
            env={**os.environ, "MYSQL_ROOT_PASSWORD": config["MYSQL_ROOT_PASSWORD"]},
        )
    if not DATA.exists():
        subprocess.run(
            [
                MYSQL,
                "--no-defaults",
                "--initialize-insecure",
                f"--datadir={DATA}",
                "--innodb-buffer-pool-size=64M",
            ],
            check=True,
        )
    # The initialization SQL runs before TCP connections are accepted.
    init = HOME / "first.sql"
    args = [
        MYSQL,
        "--no-defaults",
        f"--datadir={DATA}",
        "--port=3317",
        "--bind-address=127.0.0.1",
        "--mysqlx=OFF",
        "--performance-schema=OFF",
        "--innodb-buffer-pool-size=64M",
        "--max-connections=30",
        "--default-time-zone=+07:00",
    ]
    if not (HOME / "ready").exists():
        root = config["MYSQL_ROOT_PASSWORD"]
        if not root.isalnum():
            raise ValueError("Konfigurasi demo tidak sesuai.")
        init.write_text(
            "ALTER USER 'root'@'localhost' IDENTIFIED BY '" + root + "';\n",
            encoding="ascii",
        )
        args.append(f"--init-file={init}")
    return subprocess.Popen(
        args, creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if WINDOWS else 0
    )


def connect(config):
    return pymysql.connect(
        host="127.0.0.1",
        port=3317,
        user="root",
        password=config["MYSQL_ROOT_PASSWORD"],
        autocommit=True,
        charset="utf8mb4",
    )


def provision(db, config):
    with db.cursor() as cur:
        cur.execute("SHOW DATABASES LIKE %s", ("spk_supplier_kopi",))
        if cur.fetchone():
            if (HOME / "ready").exists():
                return
            raise RuntimeError(
                "Basis data sudah ada. Periksa inisialisasi parsial sebelum melanjutkan."
            )
        for name in ["schema.sql", "seed_baseline.sql"]:
            lines = (ROOT / "database" / name).read_text(encoding="utf-8").splitlines()
            sql = "\n".join(
                line for line in lines if not line.lstrip().startswith("--")
            )
            for statement in sql.split(";\n"):
                if statement.strip():
                    cur.execute(statement)
        host = "127.0.0.1" if WINDOWS else "%"
        cur.execute(
            "CREATE USER 'spk_user'@%s IDENTIFIED BY %s",
            (host, config["MYSQL_PASSWORD"]),
        )
        cur.execute(
            "GRANT SELECT,INSERT,UPDATE,DELETE ON spk_supplier_kopi.* TO 'spk_user'@%s",
            (host,),
        )
        for name in USERS:
            password = bcrypt.hashpw(config[name].encode(), bcrypt.gensalt(rounds=12))
            cur.execute(
                "UPDATE users SET password_hash=%s WHERE username=%s",
                (password.decode(), name),
            )
    (HOME / "ready").touch()


def wait_ready(children, *, ml_only=False):
    endpoints = [
        ("http://127.0.0.1:8000/api/ml/health", b'"ok"'),
        ("http://127.0.0.1:3000/?tab=prediksi", b"Prediksi kelayakan"),
    ]
    for url, marker in endpoints[:1] if ml_only else endpoints:
        for _ in range(100):
            if any(p.poll() is not None for p in children):
                raise RuntimeError("Layanan berhenti saat persiapan.")
            try:
                with urlopen(url, timeout=15) as response:
                    if marker in response.read():
                        break
            except (URLError, TimeoutError):
                pass
            time.sleep(0.5)
        else:
            raise RuntimeError(f"Layanan belum siap: {url}")


def run():
    if not WINDOWS:
        os.umask(0o077)
    live = "--live" in sys.argv
    init_only = "--init" in sys.argv
    for port in [3317] if init_only else [3317, 3000, 8000]:
        with socket.socket() as probe:
            probe.bind(("127.0.0.1", port))
    config = settings()
    env = {
        **os.environ,
        "MYSQL_HOST": "127.0.0.1",
        "MYSQL_PORT": "3317",
        "MYSQL_USER": "spk_user",
        "MYSQL_DATABASE": "spk_supplier_kopi",
        "ML_SERVICE_URL": "http://127.0.0.1:8000",
        "OPENBLAS_NUM_THREADS": "1",
        "OMP_NUM_THREADS": "1",
        "NEXT_TELEMETRY_DISABLED": "1",
        "WM_DEMO_CATALOG": os.getenv("WM_DEMO_CATALOG", "1"),
    }
    for key in ("JWT_SECRET", "ML_SERVICE_KEY", "MYSQL_PASSWORD"):
        env[key] = config[key]
    mysql = database(config)
    children = []
    db = None
    try:
        for _ in range(240):
            if mysql.poll() is not None:
                raise RuntimeError("MySQL gagal dimulai. Periksa .demo/mysql/*.err")
            try:
                db = connect(config)
                break
            except pymysql.OperationalError as exc:
                if exc.args[0] not in (2003, 2013):
                    raise
                time.sleep(0.5)
        if not db:
            raise RuntimeError("MySQL belum siap.")
        (HOME / "first.sql").unlink(missing_ok=True)
        provision(db, config)
        print("MySQL siap. Akun lokal:", ACCOUNTS, flush=True)
        if init_only:
            return
        children.append(
            subprocess.Popen(
                [
                    sys.executable,
                    "-m",
                    "uvicorn",
                    "app.main:app",
                    "--host",
                    "127.0.0.1",
                    "--port",
                    "8000",
                    *(["--reload", "--reload-dir", "app"] if live else []),
                ],
                cwd=ROOT / "ml-service",
                env=env,
            )
        )
        # Match Compose startup order: the catalog hook needs a ready application database.
        wait_ready(children, ml_only=True)
        children.append(
            subprocess.Popen(
                [
                    "node",
                    "node_modules/next/dist/bin/next",
                    *(["dev", "--webpack"] if live else ["start"]),
                    "-H",
                    "127.0.0.1",
                    "-p",
                    "3000",
                ],
                cwd=ROOT / "web",
                env=env,
            )
        )
        wait_ready(children)
        print(
            "MySQL, FastAPI, Next.js siap | http://127.0.0.1:3000 | Ctrl+C untuk berhenti.",
            flush=True,
        )
        if "--test" in sys.argv:
            subprocess.run(
                [sys.executable, ROOT / "tests" / "browser.py"], check=True, cwd=ROOT
            )
            return
        while all(p.poll() is None for p in [*children, mysql]):
            time.sleep(1)
        raise RuntimeError("Layanan demo berhenti.")
    except KeyboardInterrupt:
        pass
    finally:
        for child in children:
            if child.poll() is None:
                if WINDOWS and live:
                    # Pengawas reload menjalankan proses tambahan untuk setiap server.
                    subprocess.run(
                        ["taskkill", "/PID", str(child.pid), "/T", "/F"], check=False
                    )
                else:
                    child.terminate()
        if mysql.poll() is None:
            if db:
                if not db.open:
                    db = connect(config)
                db.cursor().execute("SHUTDOWN")
            else:
                mysql.terminate()
            mysql.wait(timeout=45)


if __name__ == "__main__":
    run()
