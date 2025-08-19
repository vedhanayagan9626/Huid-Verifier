
from flask import Blueprint, render_template, request, jsonify, session, redirect, url_for, current_app, flash
from . import db
from .models import HuidCapture, User, QCStage, WeighingStage, HuidDetails
from werkzeug.security import generate_password_hash
from datetime import datetime, timezone
from werkzeug.security import check_password_hash, generate_password_hash
import base64
from app.ocrtext import ocrimage
import pandas as pd
import io
import logging
logging.basicConfig(level=logging.DEBUG)

bp = Blueprint('main', __name__)
@bp.before_request
def require_login():
    allowed_routes = [
        'main.login_page',  # Use blueprint-prefixed endpoint names
        'main.login',
        'main.signup_page',
        'main.signup',
        'static'
    ]
    if request.endpoint in allowed_routes:
        return
    if 'user_id' not in session:
        return redirect(url_for('main.login_page'))  # Redirect to login page

@bp.route('/login', methods=['GET'])
def login_page():
    # If already logged in, redirect to index
    if 'user_id' in session:
        return redirect(url_for('main.index'))
    return render_template('login.html')

@bp.route('/logout')
def logout():
    session.clear()  # Clear all session data
    return redirect(url_for('main.login_page'))  # Redirect to login page

@bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({"success": False, "error": "Missing email or password"}), 400

    user = User.query.filter_by(email=email).first()
    if user and check_password_hash(user.password_hash, password):
        session['user_id'] = user.id
        session['user_email'] = user.email
        return jsonify({
            "success": True,
            "redirect": url_for('main.index')  # Tell frontend where to redirect
        })
    return jsonify({"success": False, "error": "Invalid credentials"}), 401

@bp.route('/signup', methods=['GET'])
def signup_page():
    # If already logged in, redirect to index
    if 'user_id' in session:
        return redirect(url_for('main.index'))
    return render_template('signup.html')

@bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({"success": False, "error": "Missing email or password"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"success": False, "error": "User already exists"}), 400

    new_user = User()
    new_user.email = email
    new_user.password_hash = generate_password_hash(password)
    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        "success": True,
        "redirect": url_for('main.login_page')  # Redirect to login after signup
    })

@bp.route('/forgot-password', methods=['GET'])
def forgot_password_page():
    return render_template('forgot_password.html')

@bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    email = request.form.get('email')
    # Add your password reset logic here
    # Typically you would:
    # 1. Check if email exists
    # 2. Generate a reset token
    # 3. Send email with reset link
    flash('If an account exists with this email, you will receive a password reset link')
    return redirect(url_for('main.login_page'))

@bp.route("/")
def index():
    if 'user_id' not in session:
        return redirect(url_for('main.login_page'))
    return render_template("index.html")


def ocr_after(image_file):
    file = image_file
    if file:
        image_bytes = file.read()
        ocr_huid = ocrimage(image_bytes)
        if ocr_huid is None:
            return None
        return ocr_huid.strip().upper()
    return "No image provided for OCR"

@bp.route("/ocr_QC", methods=["POST"])
def ocr_qc():
    if 'image' not in request.files:
        return jsonify({"success": False, "error": "No image uploaded"}), 400
    
    try:
        job_no = request.form.get('job_no', '').strip()
        itemcode = request.form.get('itemcode', '').strip()
        
        # Get the expected HUID from database
        expected_huid = None
        if job_no and itemcode:
            stage1_record = QCStage.query.filter_by(job_no=job_no, itemcode=itemcode).first()
            if stage1_record:
                expected_huid = stage1_record.huid_no
        
        # Process image (pseudo-code - implement your actual OCR logic)
        image_file = request.files['image']
        ocr_result = ocr_after(image_file)  # Your OCR implementation
        if ocr_result is None:
            return jsonify({"success": False, "error": "Unique number not detected"}), 400
        
        # Validate against expected HUID if available
        is_valid = False
        if expected_huid and ocr_result:
            is_valid = (ocr_result.upper() == expected_huid.upper())
        
        return jsonify({
            "success": True,
            "unique_number": ocr_result,
            "is_valid": is_valid,
            "expected_huid": expected_huid
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# List all records
@bp.route("/list")
def list_records():
    try:
        records = HuidCapture.query.order_by(HuidCapture.date_created.desc()).all()
        
        # Verify image data is bytes before passing to template
        for record in records:
            if record.qc_image and not isinstance(record.qc_image, bytes):
                record.qc_image = None
            if record.weighing_image and not isinstance(record.weighing_image, bytes):
                record.weighing_image = None

            # Ensure verification status is set
            if not record.verification:
                if record.actual_huid and record.ocr_huid:
                    if record.actual_huid.upper() == record.ocr_huid.upper():
                        record.verification = 'matched'
                    else:
                        record.verification = 'mismatched'
                elif record.ocr_huid:
                    record.verification = 'pending'
                else:
                    record.verification = 'not_verified'
        
            #set overall completion status
            record.is_completed =  record.qc_image is not None and record.weighing_image is not None
        return render_template("list.html", records=records)
    except Exception as e:
        current_app.logger.error(f"Error loading records: {str(e)}")
        return render_template("error.html", message="Failed to load records"), 500

#store a data from excel to databases => huiddetails, stage1,stage2, etc if stages extend
@bp.route("/upload_excel", methods=["POST"])
def upload_excel():
    file = request.files.get("file")
    if not file or not file.filename:
        return jsonify({"success": False, "error": "No file provided"}), 400

    if not file.filename.lower().endswith(('.xlsx', '.xls')):
        return jsonify({"success": False, "error": "Only Excel files allowed"}), 400

    try:
        df = pd.read_excel(io.BytesIO(file.read()), engine='openpyxl')
        df.columns = df.columns.str.strip().str.title()
        
        required_columns = ['Job No', 'Itemcode', 'Huid No']
        missing_cols = [col for col in required_columns if col not in df.columns]
        if missing_cols:
            return jsonify({"success": False, "error": f"Missing columns: {', '.join(missing_cols)}"}), 400

        # Clean data
        df = df.dropna(subset=required_columns)
        df = df[df[required_columns].ne('').all(axis=1)]
        
        df['Job No'] = df['Job No'].astype(str).str.strip()
        df['Itemcode'] = df['Itemcode'].astype(str).str.strip()
        df['Huid No'] = df['Huid No'].astype(str).str.strip()
        
        if 'Weight' in df.columns:
            df['Weight'] = pd.to_numeric(df['Weight'], errors='coerce')
        
        if df.empty:
            return jsonify({"success": False, "error": "No valid data found"}), 400

        added_count = 0
        skipped_rows = 0

        for _, row in df.iterrows():
            try:
                job_no = str(row['Job No'])
                itemcode = str(row['Itemcode'])
                huid_no = str(row['Huid No'])
                weight = float(row['Weight']) if 'Weight' in row and pd.notna(row['Weight']) else None

                if not all([job_no, itemcode, huid_no]):
                    skipped_rows += 1
                    continue

                # Check if record already exists in HuidDetails
                existing_details = HuidDetails.query.filter_by(job_no=job_no, itemcode=itemcode).first()
                if existing_details:
                    skipped_rows += 1
                    continue

                # Create HuidDetails record first
                huid_details = HuidDetails()
                huid_details.job_no = job_no
                huid_details.itemcode = itemcode
                huid_details.huid_no = huid_no
                huid_details.weight = weight
                db.session.add(huid_details)
                db.session.flush()  # Ensure we get an ID

                # Create QCStage
                qc_stage = QCStage()
                qc_stage.job_no = job_no
                qc_stage.itemcode = itemcode
                qc_stage.huid_no = huid_no
                qc_stage.status = 'pending'
                db.session.add(qc_stage)
                db.session.flush()  # Ensure stage1 gets an ID

                # Create WeighingStage
                weighing_stage = WeighingStage()
                weighing_stage.job_no = job_no
                weighing_stage.itemcode = itemcode
                weighing_stage.huid_no = huid_no
                weighing_stage.weight = weight
                weighing_stage.status = 'pending'
                weighing_stage.qc_stage_id = qc_stage.id
                db.session.add(weighing_stage)

                added_count += 1

            except Exception as e:
                db.session.rollback()
                skipped_rows += 1
                current_app.logger.error(f"Error processing row: {str(e)}")
                continue

        db.session.commit()
        return jsonify({
            "success": True,
            "message": f"Processed {len(df)} rows. Added {added_count} new records. Skipped {skipped_rows} rows."
        })

    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f"Excel upload error: {str(e)}")
        return jsonify({"success": False, "error": f"Processing error: {str(e)}"}), 500

# Get job items for a specific stage
@bp.route("/get_job_items")
def get_job_items():
    stage = request.args.get('stage', 'QC')  # Default to QC now
    
    try:
        if stage == 'QC':
            # Show all pending QC items
            query = db.session.query(
                QCStage.job_no,
                QCStage.itemcode,
                QCStage.huid_no
            ).filter(
                QCStage.status == 'pending'
            )
            
        elif stage == 'Weighing':
            # Show items that are completed in QC and pending in Weighing
            completed_qc = db.session.query(
                QCStage.job_no,
                QCStage.itemcode,
                QCStage.huid_no
            ).filter(
                QCStage.status == 'completed'
            ).subquery()
            
            query = db.session.query(
                WeighingStage.job_no,
                WeighingStage.itemcode,
                WeighingStage.huid_no
            ).join(
                completed_qc,
                (WeighingStage.job_no == completed_qc.c.job_no) &
                (WeighingStage.itemcode == completed_qc.c.itemcode)
            ).filter(
                WeighingStage.status == 'pending'
            )
            
        else:
            return jsonify({'error': 'Invalid stage'}), 400
        
        # Execute the query
        items = query.all()
        result = {}
        for job_no, itemcode, huid_no in items:
            if job_no not in result:
                result[job_no] = []
            result[job_no].append({
                'itemcode': itemcode,
                'huid_no': huid_no if huid_no else ''  # Ensure we always return a huid_no field
            })
        
        return jsonify({
            'success': True,
            'data': result
        })
        
    except Exception as e:
        current_app.logger.error(f"Error in get_job_items: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e),
            'data': {}
        }), 500
    
#get the pending and completed status on each stage
@bp.route("/get_stage_status_summary")
def get_stage_status_summary():
    stage = request.args.get('stage', 'QC')  # Default to QC now
    
    try:
        if stage == 'QC':
            pending = QCStage.query.filter(QCStage.status == 'pending').count()
            completed = QCStage.query.filter(QCStage.status == 'completed').count()
        elif stage == 'Weighing':
            completed_qc = db.session.query(
                QCStage.job_no,
                QCStage.itemcode
            ).filter(
                QCStage.status == 'completed'
            ).subquery()
            
            pending = db.session.query(WeighingStage)\
                .join(
                    completed_qc,
                    (WeighingStage.job_no == completed_qc.c.job_no) & 
                    (WeighingStage.itemcode == completed_qc.c.itemcode)
                )\
                .filter(WeighingStage.status == 'pending').count()
                
            completed = db.session.query(WeighingStage)\
                .join(
                    completed_qc,
                    (WeighingStage.job_no == completed_qc.c.job_no) & 
                    (WeighingStage.itemcode == completed_qc.c.itemcode)
                )\
                .filter(WeighingStage.status == 'completed').count()
        else:
            return jsonify({"success": False, "error": "Invalid stage"}), 400
        
        return jsonify({
            "success": True,
            "stage": stage,
            "pending": pending,
            "completed": completed,
            "total": pending + completed
        })
    except Exception as e:
        current_app.logger.error(f"Error in get_stage_status_summary: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

# Save stage data
@bp.route("/save_stage_data", methods=["POST"])
def save_stage_data():
    stage = request.form.get('stage', '').strip()
    job_no = request.form.get('job_no', '').strip()
    itemcode = request.form.get('itemcode', '').strip()
    
    if not all([stage, job_no, itemcode]):
        return jsonify({"success": False, "error": "Missing required parameters"}), 400

    try:
        if stage == "QC":
            qc_stage = QCStage.query.filter_by(job_no=job_no, itemcode=itemcode).first()
            if not qc_stage:
                return jsonify({"success": False, "error": "QC record not found"}), 404
            
            if 'image' in request.files:
                qc_stage.qc_image = request.files['image'].read()
            
            ocr_huid = request.form.get('ocr_huid', '').strip() or None
            if ocr_huid:
                qc_stage.ocr_huid = ocr_huid
            
            # Set verification status
            verification_status = 'not_verified'
            if qc_stage.huid_no and ocr_huid:
                verification_status = 'matched' if qc_stage.huid_no.upper() == ocr_huid.upper() else 'mismatched'
            elif ocr_huid:
                verification_status = 'pending'
            
            qc_stage.status = 'completed'
            qc_stage.verification = verification_status
            db.session.commit()
            
            # Create or update HuidCapture
            huid_capture = HuidCapture.query.filter_by(job_no=job_no, itemcode=itemcode).first()
            if not huid_capture:
                huid_capture = HuidCapture()
                huid_capture.job_no = job_no
                huid_capture.itemcode = itemcode
                huid_capture.qc_stage_id = qc_stage.id
                huid_capture.actual_huid = qc_stage.huid_no
                huid_capture.ocr_huid = qc_stage.ocr_huid
                huid_capture.qc_image = qc_stage.qc_image
                huid_capture.verification = verification_status
                db.session.add(huid_capture)
            else:
                huid_capture.actual_huid = qc_stage.huid_no
                huid_capture.ocr_huid = qc_stage.ocr_huid
                huid_capture.qc_image = qc_stage.qc_image
                huid_capture.verification = verification_status
            
            db.session.commit()
            return jsonify({
                "success": True, 
                "message": "QC data saved",
                "verification": verification_status
            })
        
        elif stage == "Weighing":
            weighing_stage = WeighingStage.query.filter_by(job_no=job_no, itemcode=itemcode).first()
            if not weighing_stage:
                return jsonify({"success": False, "error": "Weighing record not found"}), 404
            
            if 'image' in request.files:
                weighing_stage.weighing_image = request.files['image'].read()
            
            weight = request.form.get('weight', '').strip()
            if weight:
                try:
                    weighing_stage.weight = float(weight)
                except ValueError:
                    pass
            
            weighing_stage.status = 'completed'
            db.session.commit()
            
            # Update HuidCapture
            huid_capture = HuidCapture.query.filter_by(job_no=job_no, itemcode=itemcode).first()
            if huid_capture:
                huid_capture.weighing_stage_id = weighing_stage.id
                huid_capture.weighing_image = weighing_stage.weighing_image
                huid_capture.weight = weighing_stage.weight
                
                if huid_capture.actual_huid and huid_capture.ocr_huid:
                    if huid_capture.actual_huid.upper() == huid_capture.ocr_huid.upper():
                        huid_capture.verification = 'matched'
                    else:
                        huid_capture.verification = 'mismatched'
                elif huid_capture.ocr_huid:
                    huid_capture.verification = 'pending'
                
                db.session.commit()
            
            return jsonify({"success": True, "message": "Weighing data saved"})
        
        return jsonify({"success": False, "error": "Invalid stage"}), 400
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": str(e)}), 500

# Update HUID capture record
def update_huid_capture(job_no, itemcode):
    """Update or create HuidCapture record when any stage is completed"""
    stage1 = QCStage.query.filter_by(job_no=job_no, itemcode=itemcode).first()
    stage2 = WeighingStage.query.filter_by(job_no=job_no, itemcode=itemcode).first()

    huid_capture = HuidCapture.query.filter_by(job_no=job_no, itemcode=itemcode).first()
    if not huid_capture:
        huid_capture = HuidCapture()
        huid_capture.job_no = job_no
        huid_capture.itemcode = itemcode
        db.session.add(huid_capture)
    
    # Update fields based on available stage data
    if stage1:
        huid_capture.actual_huid = stage1.huid_no
        huid_capture.ocr_huid = stage1.ocr_huid
        huid_capture.qc_image = stage1.qc_image

    if stage2:
        huid_capture.actual_huid = stage2.huid_no
        huid_capture.weighing_image = stage2.weighing_image

    # Set verification status if both HUIDs are available
    if huid_capture.actual_huid and huid_capture.ocr_huid:
        if huid_capture.actual_huid.upper() == huid_capture.ocr_huid.upper():
            huid_capture.verification = 'matched'
        else:
            huid_capture.verification = 'mismatched'
    elif huid_capture.ocr_huid:  # Only OCR HUID available
        huid_capture.verification = 'pending'
    else:  # No OCR HUID available
        huid_capture.verification = 'not_verified'
    
    db.session.commit()
    

@bp.route("/save_all_completed", methods=["POST"])
def save_all_completed():
    if not request.is_json:
        return jsonify({"success": False, "error": "Missing JSON in request"}), 400
        
    data = request.get_json() or {}
    job_no = data.get('job_no', '').strip()
    itemcode = data.get('itemcode', '').strip()
    
    if not all([job_no, itemcode]):
        return jsonify({"success": False, "error": "Missing job_no or itemcode"}), 400

    try:
        # Verify all stages are completed
        stage1 = QCStage.query.filter_by(job_no=job_no, itemcode=itemcode, status='completed').first()
        stage2 = WeighingStage.query.filter_by(job_no=job_no, itemcode=itemcode, status='completed').first()
        
        if not all([stage1, stage2]):
            missing = []
            if not stage1: missing.append("QC")
            if not stage2: missing.append("Weighing")
            return jsonify({
                "success": False, 
                "error": f"Missing completed stages: {', '.join(missing)}"
            }), 400
        
        # Check for existing HuidCapture record
        if HuidCapture.query.filter_by(job_no=job_no, itemcode=itemcode).first():
            return jsonify({
                "success": False, 
                "error": "Record already exists in HuidCapture"
            }), 400
        
        # Helper function to safely extract value
        def get_single_value(value):
            if value is None:
                return None
            if isinstance(value, (tuple, list)) and len(value) > 0:
                return value[0]
            return value
        
        # Create new HuidCapture record
        new_capture = HuidCapture()
        new_capture.job_no = job_no
        new_capture.itemcode = itemcode
        
        # Handle ocr_huid
        ocr_huid = stage2.ocr_huid if stage2 else None
        new_capture.ocr_huid = str(get_single_value(ocr_huid)) if ocr_huid is not None else None
        
        # Handle actual_huid
        actual_huid = stage1.huid_no if stage1 else None
        new_capture.actual_huid = str(get_single_value(actual_huid)) if actual_huid is not None else None
        
        # Handle weight - simplified since field is nullable
        weight_value = stage2.weight if stage2 else None
        if isinstance(weight_value, (tuple, list)) and len(weight_value) > 0:
            weight_value = weight_value[0]
        try:
            new_capture.weight = float(str(weight_value)) if weight_value is not None else None
        except (ValueError, TypeError):
            new_capture.weight = None  # Explicitly set to None if conversion fails
        
        # Handle images
        new_capture.qc_image = stage1.qc_image if stage1 else None
        new_capture.weighing_image = stage2.weighing_image if stage2 else None

        db.session.add(new_capture)
        db.session.commit()
        
        return jsonify({
            "success": True, 
            "message": "Data saved to HuidCapture",
            "data": {
                "id": new_capture.id,
                "job_no": new_capture.job_no,
                "itemcode": new_capture.itemcode
            }
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            "success": False, 
            "error": f"Database error: {str(e)}"
        }), 500
    
#
@bp.route("/check_completed_records")
def check_completed_records():
    try:
        completed = db.session.query(
            QCStage.job_no,
            QCStage.itemcode
        ).join(
            WeighingStage,
            (QCStage.job_no == WeighingStage.job_no) & 
            (QCStage.itemcode == WeighingStage.itemcode)
        ).filter(
            QCStage.status == 'completed',
            WeighingStage.status == 'completed',
        ).outerjoin(
            HuidCapture,
            (QCStage.job_no == HuidCapture.job_no) & 
            (QCStage.itemcode == HuidCapture.itemcode)
        ).filter(
            HuidCapture.id.is_(None)
        ).all()
        
        return jsonify({
            "success": True,
            "completed": [{"job_no": r[0], "itemcode": r[1]} for r in completed]
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    
#delete a record from HuidCapture list
# @bp.route("/delete/<job_no>/<itemcode>", methods=["POST"])
# def delete_record(job_no, itemcode):
#     record = HuidCapture.query.filter_by(
#         job_no=job_no,
#         itemcode=itemcode
#     ).first()
    
#     if record:
#         db.session.delete(record)
#         db.session.commit()
#         return jsonify({"success": True})
#     return jsonify({"success": False, "error": "Record not found"}), 404

