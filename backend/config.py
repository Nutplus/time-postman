import os
from pathlib import Path

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"

DATA_DIR.mkdir(exist_ok=True)
UPLOAD_DIR.mkdir(exist_ok=True)

SECRET_MODE = os.getenv("SECRET_MODE", "user_input")

JWT_SECRET = os.getenv("JWT_SECRET", "your-super-secret-key-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 24

QQ_SMTP_HOST = os.getenv("QQ_SMTP_HOST", "smtp.qq.com")
QQ_SMTP_PORT = int(os.getenv("QQ_SMTP_PORT", "465"))
QQ_SMTP_SSL = os.getenv("QQ_SMTP_SSL", "true").lower() == "true"

QQ_SMTP_USER = os.getenv("QQ_SMTP_USER", "")
QQ_SMTP_AUTH_CODE = os.getenv("QQ_SMTP_AUTH_CODE", "")
QQ_FROM_NAME = os.getenv("QQ_FROM_NAME", "Mail Scheduler")

DEFAULT_ADMIN_USERNAME = os.getenv("DEFAULT_ADMIN_USERNAME", "admin")
DEFAULT_ADMIN_PASSWORD = os.getenv("DEFAULT_ADMIN_PASSWORD", "admin123")
