"""Run the schema in a fresh disposable loopback PostgreSQL instance and race a code.
Never touches an existing Supabase or local database. Requires PostgreSQL binaries.
Set PG_BIN if the default install path is different.
"""
import concurrent.futures
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent.parent
def executable(name):
    root = os.environ.get("PG_BIN")
    if not root and os.name == "nt":
        root = r"C:\Program Files\PostgreSQL\18\bin"
    ext = ".exe" if os.name == "nt" else ""
    path = str(Path(root) / (name+ext)) if root else shutil.which(name)
    if not path or not Path(path).is_file():
        raise SystemExit(f"Missing {name}; set PG_BIN to your PostgreSQL bin directory")
    return path

def run():
    with tempfile.TemporaryDirectory(prefix="trycatch-db-") as tmp:
        path = Path(tmp)
        db = path / "db"
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        subprocess.run([executable("initdb"), "-D", str(db), "-U", "postgres", "-A", "trust", "--no-locale"],
                       check=True, stdout=subprocess.DEVNULL)
        ctl = [executable("pg_ctl"), "-D", str(db)]
        psql = [executable("psql"), "-X", "-h", "127.0.0.1", "-p", str(port), "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1"]
        try:
            subprocess.run(ctl+["-l", str(path/"pg.log"), "-o", f"-p {port} -h 127.0.0.1", "-w", "start"], check=True)
            subprocess.run(psql+["-f", str(ROOT/"tools/check_security_db.sql")], check=True, cwd=ROOT)
            token = subprocess.check_output(psql+["-At", "-c", "select code from tc_private.test_tokens where label='race'"], text=True).strip()
            assert token.startswith("TC2-") and len(token)==68
            def claim(attempt):
                # Both test values are generated constants. Use psql variables for SQL literal binding.
                sql = "set role anon; select public.tc_claim_transfer(:'token', :'attempt'::uuid, null);"
                return subprocess.run(psql+["-v", f"token={token}", "-v", f"attempt={attempt}"],
                                      input=sql, text=True, capture_output=True)
            with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
                outcomes=list(pool.map(claim, ["11110000-1111-4111-8111-111111111111","22220000-2222-4222-8222-222222222222"]))
            assert sorted(x.returncode==0 for x in outcomes)==[False,True], [(x.returncode,x.stderr) for x in outcomes]
            assert any("CODE_USED" in x.stderr for x in outcomes)
            print("PASS: real concurrent claim race; exactly one winner.")
        finally:
            subprocess.run(ctl+["-w", "stop"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

if __name__ == "__main__":
    run()
