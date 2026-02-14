import smtplib
import base64
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email.mime.image import MIMEImage
from email import encoders
from typing import Optional
import traceback

from config import (
    SECRET_MODE,
    QQ_SMTP_HOST, QQ_SMTP_PORT, QQ_SMTP_SSL,
    QQ_SMTP_USER, QQ_SMTP_AUTH_CODE, QQ_FROM_NAME
)
import storage

def get_smtp_config(account_id: Optional[str] = None) -> dict:
    if SECRET_MODE == "server_config":
        return {
            "host": QQ_SMTP_HOST,
            "port": QQ_SMTP_PORT,
            "ssl": QQ_SMTP_SSL,
            "user": QQ_SMTP_USER,
            "auth_code": QQ_SMTP_AUTH_CODE,
            "from_name": QQ_FROM_NAME
        }
    else:
        if account_id:
            account = storage.get_account_by_id(account_id)
            if account:
                return {
                    "host": account.get("smtp_host", QQ_SMTP_HOST),
                    "port": account.get("smtp_port", QQ_SMTP_PORT),
                    "ssl": account.get("smtp_ssl", QQ_SMTP_SSL),
                    "user": account["smtp_user"],
                    "auth_code": account["smtp_auth_code"],
                    "from_name": account.get("from_name", "")
                }
        else:
            accounts = storage.get_all_accounts()
            if accounts:
                account = accounts[0]
                return {
                    "host": account.get("smtp_host", QQ_SMTP_HOST),
                    "port": account.get("smtp_port", QQ_SMTP_PORT),
                    "ssl": account.get("smtp_ssl", QQ_SMTP_SSL),
                    "user": account["smtp_user"],
                    "auth_code": account["smtp_auth_code"],
                    "from_name": account.get("from_name", "")
                }
            if QQ_SMTP_USER and QQ_SMTP_AUTH_CODE:
                return {
                    "host": QQ_SMTP_HOST,
                    "port": QQ_SMTP_PORT,
                    "ssl": QQ_SMTP_SSL,
                    "user": QQ_SMTP_USER,
                    "auth_code": QQ_SMTP_AUTH_CODE,
                    "from_name": QQ_FROM_NAME
                }
    return None

def send_email(
    account_id: Optional[str],
    to: list,
    subject: str,
    body: str,
    body_type: str = "plain",
    cc: list = None,
    bcc: list = None,
    attachments: list = None,
    inline_images: list = None
) -> tuple[bool, str]:
    config = get_smtp_config(account_id)
    if not config:
        return False, "SMTP configuration not found"
    
    if not config["user"] or not config["auth_code"]:
        return False, "SMTP user or auth code not configured"
    
    try:
        msg = MIMEMultipart("related")
        from_name = config.get("from_name", "")
        if from_name:
            msg["From"] = f"{from_name} <{config['user']}>"
        else:
            msg["From"] = config["user"]
        msg["To"] = ", ".join(to)
        msg["Subject"] = subject
        
        if cc:
            msg["Cc"] = ", ".join(cc)
        if bcc:
            msg["Bcc"] = ", ".join(bcc)
        
        if body_type == "html":
            alt_part = MIMEMultipart("alternative")
            alt_part.attach(MIMEText(body, "html", "utf-8"))
            msg.attach(alt_part)
        else:
            msg.attach(MIMEText(body, "plain", "utf-8"))
        
        if inline_images:
            for img in inline_images:
                file_id = img.get("file_id") or img.get("cid")
                cid = img.get("cid", file_id)
                content = storage.get_file_content(file_id)
                if content:
                    mime_img = MIMEImage(content)
                    mime_img.add_header("Content-ID", f"<{cid}>")
                    mime_img.add_header("Content-Disposition", "inline")
                    msg.attach(mime_img)
        
        if attachments:
            for file_id in attachments:
                file_meta = storage.get_file_meta(file_id)
                content = storage.get_file_content(file_id)
                if content and file_meta:
                    part = MIMEBase("application", "octet-stream")
                    part.set_payload(content)
                    encoders.encode_base64(part)
                    part.add_header(
                        "Content-Disposition",
                        f"attachment; filename=\"{file_meta['filename']}\""
                    )
                    msg.attach(part)
        
        all_recipients = to.copy()
        if cc:
            all_recipients.extend(cc)
        if bcc:
            all_recipients.extend(bcc)
        
        if config["ssl"]:
            smtp = smtplib.SMTP_SSL(config["host"], config["port"])
        else:
            smtp = smtplib.SMTP(config["host"], config["port"])
            smtp.starttls()
        
        smtp.login(config["user"], config["auth_code"])
        smtp.sendmail(config["user"], all_recipients, msg.as_string())
        smtp.quit()
        
        return True, "Email sent successfully"
    
    except Exception as e:
        return False, f"Failed to send email: {str(e)}\n{traceback.format_exc()}"

def test_smtp_connection(account_id: Optional[str] = None) -> tuple[bool, str]:
    config = get_smtp_config(account_id)
    if not config:
        return False, "SMTP configuration not found"
    
    try:
        if config["ssl"]:
            smtp = smtplib.SMTP_SSL(config["host"], config["port"])
        else:
            smtp = smtplib.SMTP(config["host"], config["port"])
            smtp.starttls()
        
        smtp.login(config["user"], config["auth_code"])
        smtp.quit()
        return True, "SMTP connection successful"
    except Exception as e:
        return False, f"SMTP connection failed: {str(e)}"
