import os
import socket
from app import create_app
import logging
import threading
import webview
from config import ProdConfig, DevConfig
from logging.handlers import RotatingFileHandler
import os

# --- App Config Selection ---
# Change here if you want to switch environments
CONFIG = ProdConfig()   # or DevConfig()

# --- Log folder under %APPDATA% ---
APPDATA = os.getenv("APPDATA", os.path.expanduser("~"))
LOG_FOLDER = os.path.join(APPDATA, "HUID Tracker", "logs")
os.makedirs(LOG_FOLDER, exist_ok=True)

LOG_FILE = os.path.join(LOG_FOLDER, "huid_tracker.log")

# --- Choose log level based on config ---
log_level = logging.DEBUG if CONFIG.DEBUG else logging.INFO

# --- Rotating log handler ---
log_handler = RotatingFileHandler(
    LOG_FILE, maxBytes=5*1024*1024, backupCount=5, encoding="utf-8"
)

logging.basicConfig(
    level=log_level,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[log_handler, logging.StreamHandler()]
)

logging.info("Logging initialized at level: %s", logging.getLevelName(log_level))

APP_VERSION = "1.0.0"
APP_NAME = ProdConfig.APP_NAME
APP_TITLE = f"{APP_NAME} v{APP_VERSION}"

logging.basicConfig(level=logging.DEBUG)
app = create_app()
# ------------------------------
# Utility: find a free port
# ------------------------------
def get_free_port(start_port=8000):
    port = start_port
    while True:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", port)) != 0:
                return port
        port += 1
        
def run_flask():
    app.run(debug=True, port=free_port, use_reloader=False)  # Don't use reloader in thread

if __name__ == '__main__':
    # Start Flask in a thread
    free_port = get_free_port(5000)
    flask_thread = threading.Thread(target=run_flask)
    flask_thread.daemon = True
    flask_thread.start()

    # Open webview window
    webview.create_window(
        APP_TITLE,
        f"http://127.0.0.1:{free_port}",
        width=1200,
        height=800,
        confirm_close=True,
        min_size=(800, 600)
        )
    
    webview.start()