"""Install the local translation runtime using 64-bit Python 3.12."""
from pathlib import Path
import hashlib
import subprocess
import sys

root = Path(__file__).resolve().parents[2] / ".tools" / "translator"
model = root / "model"
model.mkdir(parents=True, exist_ok=True)
revision = "7c1b2620a4e58dacecbd8bf89cfd6da7eb9eb7b0"
base = f"https://huggingface.co/jncraton/m2m100_418M-ct2-int8/resolve/{revision}/"
for name, checksum in {
    "model.bin": "d6703dd9f920ff896e45c3d97b490761bed5944937b90bbe6a7245f5652542d4",
    "sentencepiece.bpe.model": "d8f7c76ed2a5e0822be39f0a4f95a55eb19c78f4593ce609e2edbc2aea4d380a",
    "shared_vocabulary.json": None,
    "config.json": None,
}.items():
    dest = model / name
    temp = dest.with_suffix(".download")
    if not dest.exists():
        subprocess.run(["curl", "--fail", "--silent", "--show-error", "--location", "--retry", "3",
                        "--output", str(temp), base + name], check=True)
    check = temp if temp.exists() else dest
    with check.open("rb") as f:
        if checksum and hashlib.file_digest(f, "sha256").hexdigest() != checksum:
            raise RuntimeError(f"Hash incorrecto: {name}")
    if check == temp:
        temp.replace(dest)
subprocess.run([sys.executable, "-m", "venv", str(root / "venv")], check=True)
python = root / "venv" / ("Scripts/python.exe" if sys.platform == "win32" else "bin/python")
subprocess.run([str(python), "-m", "pip", "install", "--only-binary=:all:",
                "ctranslate2==4.9.1", "sentencepiece==0.2.1", "opencc-python-reimplemented==0.1.7"], check=True)
