# -*- mode: python ; coding: utf-8 -*-

import sys
import os
from pathlib import Path
from PyInstaller.utils.hooks import collect_all
import logging

# === Collect packages ===
packages = [
    "passlib", "pdf2image", "pymssql", "fastapi", "webview",
    "ocrmypdf", "pdfplumber", "SQLAlchemy", "jinja2", "uvicorn"
]

binaries, datas, hiddenimports = [], [], []
for pkg in packages:
    try:
        collected = collect_all(pkg)
        binaries += collected[0]
        datas += collected[1]
        hiddenimports += collected[2]
    except Exception:
        pass  # avoid crash if package doesn't support collect_all

# === Application structure ===
base_dir = Path(os.getcwd()).resolve()

# Add app/templates
datas += [(str(base_dir / "app" / "templates"), "app/templates")]

# Add app/static (all subfolders & files)
datas += [(str(base_dir / "app" / "static"), "app/static")]

# Add individual JS files if needed (but since they’re inside static, above covers them)
# datas += [(str(base_dir / "app" / "static" / "capture.js"), "app/static")]
# datas += [(str(base_dir / "app" / "static" / "excel.js"), "app/static")]
# datas += [(str(base_dir / "app" / "static" / "login.js"), "app/static")]

# Add .py application files from app/
for pyfile in (base_dir / "app").glob("*.py"):
    datas.append((str(pyfile), "app"))

# Add app.ico
datas += [(str(base_dir / "app.ico"), ".")]

# === Logging Setup ===
log_dir = Path(os.getenv("APPDATA")) / "HUID Tracker" / "logs"
log_dir.mkdir(parents=True, exist_ok=True)
log_file = log_dir / "application.log"

logging.basicConfig(
    filename=str(log_file),
    filemode="a",
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    level=logging.INFO
)

logger = logging.getLogger("pyinstaller-spec")
logger.info("PyInstaller spec execution started.")

block_cipher = None

a = Analysis(
    ["run.py"],
    pathex=[os.getcwd()],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    cipher=block_cipher,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.zipfiles,
    a.datas,
    [],
    name="HUID-Tracker",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=str(base_dir / "app.ico"),
)
