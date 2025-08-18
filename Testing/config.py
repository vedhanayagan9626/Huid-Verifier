# config.py

import os

class Config:
    SECRET_KEY = 'demohuid9626'
    SESSION_PERMANENT = False
    UPLOAD_FOLDER = os.path.join("static", "uploads")

    DB_FOLDER = r'C:\HuidDB'
    os.makedirs(DB_FOLDER, exist_ok=True)
    DB_PATH = os.path.join(DB_FOLDER, 'demohuid.db')
    SQLALCHEMY_DATABASE_URI = f'sqlite:///{DB_PATH}'

    SQLALCHEMY_TRACK_MODIFICATIONS = False  # Optional but recommended
    APP_NAME = "HUID Tracker"

class DevConfig(Config):
    DEBUG = True

class ProdConfig(Config):
    DEBUG = False
