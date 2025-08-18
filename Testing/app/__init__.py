from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
import config
import os
import base64

db = SQLAlchemy() #database object creation
def create_app():
    app = Flask(__name__)  # application creation 
    app.config.from_object(config.DevConfig)   #load configuration from config.py
        
    CORS(app)
    db.init_app(app)

    with app.app_context():
        from .routes import bp as main_bp
        app.register_blueprint(main_bp)
        db.create_all()

    @app.template_filter('b64encode')
    def b64encode_filter(data):
        if data is None:
            return ''
        return base64.b64encode(data).decode('utf-8')
    
    return app