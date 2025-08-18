# only run this script if you want to reset the database in development
from app import db   # adjust the import to your actual app structure
from app import create_app  # if you have a factory pattern, otherwise import app directly

app = create_app()   # only if using factory; else remove

with app.app_context():
    print("⚠ Dropping all tables...")
    db.drop_all()
    print("✅ All tables dropped.")

    print("🔧 Creating all tables...")
    db.create_all()
    print("✅ All tables created fresh!")

# use this function to truncate all tables in the database in production
# from app.models import User, HuidDetails, HuidCapture, QCStage, WeighingStage
# def truncate_all_tables():
#     # Delete children before parents due to FK constraints
#     db.session.query(HuidCapture).delete()
#     db.session.query(WeighingStage).delete()
#     db.session.query(QCStage).delete()
#     db.session.query(HuidDetails).delete()
#     db.session.query(User).delete()
#     db.session.commit()

# from sqlalchemy import text

# def reset_sqlite_autoincrement():
#     db.session.execute(text("DELETE FROM sqlite_sequence;"))
#     db.session.commit()

# def production_reset():
#     truncate_all_tables()
#     reset_sqlite_autoincrement()


# production_reset()  # Call this function to reset the database in production
# print("✅ Database reset for production!")