"""Cross-platform demo launcher (alternative to START.bat)."""
from __future__ import annotations

import os
import signal
import subprocess
import sys
import time
import webbrowser
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
LOGS = ROOT / "logs"
VENV_PY = ROOT / "venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
FRONTEND = ROOT / "frontend"
procs: list[subprocess.Popen] = []


def read_env(key: str) -> str | None:
    for path in (ROOT / ".env", ROOT / "backend" / ".env"):
        if not path.exists():
            continue
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith(f"{key}="):
                return line.split("=", 1)[1].strip()
    return None


def wait_url(url: str, timeout: int = 90) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urlopen(url, timeout=3) as r:
                if 200 <= r.status < 500:
                    return True
        except OSError:
            pass
        time.sleep(1)
    return False


def stop_all() -> None:
    for p in procs:
        if p.poll() is None:
            p.terminate()
    for p in procs:
        try:
            p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            p.kill()


def main() -> None:
    LOGS.mkdir(exist_ok=True)
    os.chdir(ROOT)

    if not VENV_PY.exists():
        subprocess.check_call([sys.executable, "-m", "venv", str(ROOT / "venv")])
    py = str(VENV_PY)

    env = {**os.environ, "PIP_NO_CACHE_DIR": "1"}
    subprocess.check_call([py, "-m", "pip", "install", "-q", "--upgrade", "pip"], env=env)
    subprocess.check_call(
        [py, "-m", "pip", "install", "-q", "--no-cache-dir", "-r", "backend/requirements.txt"],
        env=env,
    )

    if not (FRONTEND / "node_modules").exists():
        subprocess.check_call(["npm", "install", "--no-fund", "--no-audit"], cwd=FRONTEND)

    admin = read_env("ADMIN_IDS")
    if admin:
        tid = admin.split(",")[0].strip()
        subprocess.run([py, "-m", "backend.create_admin", tid, "Admin"], check=False)

    webapp = read_env("WEBAPP_URL") or "http://localhost:8080"

    backend = subprocess.Popen(
        [py, "-m", "backend.run"],
        cwd=ROOT,
        stdout=(LOGS / "backend.log").open("w", encoding="utf-8"),
        stderr=(LOGS / "backend.err.log").open("w", encoding="utf-8"),
    )
    procs.append(backend)

    if not wait_url("http://127.0.0.1:8000/"):
        print("API failed. See logs/backend.err.log")
        stop_all()
        sys.exit(1)

    npm = "npm.cmd" if os.name == "nt" else "npm"
    frontend = subprocess.Popen(
        [npm, "run", "dev"],
        cwd=FRONTEND,
        stdout=(LOGS / "frontend.log").open("w", encoding="utf-8"),
        stderr=(LOGS / "frontend.err.log").open("w", encoding="utf-8"),
        shell=os.name == "nt",
    )
    procs.append(frontend)

    if not wait_url("http://127.0.0.1:8080/"):
        print("Frontend failed. See logs/frontend.err.log")
        stop_all()
        sys.exit(1)

    print(f"Open: {webapp}")
    webbrowser.open(webapp)
    print("Ctrl+C to stop")

    def on_sig(*_):
        stop_all()
        sys.exit(0)

    signal.signal(signal.SIGINT, on_sig)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, on_sig)

    try:
        while True:
            time.sleep(2)
            for p in procs:
                if p.poll() is not None:
                    stop_all()
                    sys.exit(1)
    except KeyboardInterrupt:
        stop_all()


if __name__ == "__main__":
    main()
