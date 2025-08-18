from . import db
from datetime import datetime, timezone
from werkzeug.security import generate_password_hash

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
class HuidDetails(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    job_no = db.Column(db.String(50), nullable=False)
    itemcode = db.Column(db.String(20), unique=True, nullable=False)
    huid_no = db.Column(db.String(20), nullable=False)
    weight = db.Column(db.Float, nullable=True)
    date_created = db.Column(db.DateTime, default=datetime.now(timezone.utc))
    

class HuidCapture(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    job_no = db.Column(db.String(50), nullable=False)
    itemcode = db.Column(db.String(50))
    ocr_huid = db.Column(db.String(100))
    actual_huid = db.Column(db.String(20))
    weight = db.Column(db.Float, nullable=True)
    qc_image = db.Column(db.LargeBinary)  # Formerly stage1_image
    weighing_image = db.Column(db.LargeBinary)  # Formerly qc_image
    verification = db.Column(db.String(20), default='not_verified')
    date_created = db.Column(db.DateTime, default=datetime.now(timezone.utc))
    
    # Foreign keys
    qc_stage_id = db.Column(db.Integer, db.ForeignKey('qc_stage.id'))  # Formerly stage1_id
    weighing_stage_id = db.Column(db.Integer, db.ForeignKey('weighing_stage.id'))  # Formerly stage2_id
    
    # Relationships
    qc_stage = db.relationship('QCStage', backref='huid_captures')
    weighing_stage = db.relationship('WeighingStage', backref='huid_captures')

class QCStage(db.Model):  # Formerly Stage1
    id = db.Column(db.Integer, primary_key=True)
    job_no = db.Column(db.String(50), nullable=False)
    itemcode = db.Column(db.String(20), nullable=False)
    huid_no = db.Column(db.String(20), nullable=False)
    ocr_huid = db.Column(db.String(20), nullable=True)
    qc_image = db.Column(db.LargeBinary, nullable=True)
    status = db.Column(db.String(20), default='pending')
    date_created = db.Column(db.DateTime, default=datetime.now(timezone.utc))
    
    # Relationship to WeighingStage
    weighing_stage = db.relationship('WeighingStage', backref='qc_stage', uselist=False)

class WeighingStage(db.Model):  # Formerly Stage2
    id = db.Column(db.Integer, primary_key=True)
    job_no = db.Column(db.String(50), nullable=False)
    itemcode = db.Column(db.String(20), nullable=False)
    huid_no = db.Column(db.String(20), nullable=False)
    weight = db.Column(db.Float, nullable=True)
    weighing_image = db.Column(db.LargeBinary, nullable=True)
    status = db.Column(db.String(20), default='pending')
    date_created = db.Column(db.DateTime, default=datetime.now(timezone.utc))
    
    # Foreign key to QCStage
    qc_stage_id = db.Column(db.Integer, db.ForeignKey('qc_stage.id'))