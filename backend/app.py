import uuid
import time
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from config import SECRET_MODE
import storage
import auth
import scheduler
import mailer

app = FastAPI(title="Time Postman", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class LoginRequest(BaseModel):
    username: str
    password: str

class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str

class AccountCreate(BaseModel):
    name: str
    smtp_host: str = "smtp.qq.com"
    smtp_port: int = 465
    smtp_ssl: bool = True
    smtp_user: str
    smtp_auth_code: str
    from_name: str = ""

class AccountUpdate(BaseModel):
    name: Optional[str] = None
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    smtp_ssl: Optional[bool] = None
    smtp_user: Optional[str] = None
    smtp_auth_code: Optional[str] = None
    from_name: Optional[str] = None

class ScheduleConfig(BaseModel):
    type: str
    expr: Optional[str] = None
    seconds: Optional[int] = None
    days: Optional[List[int]] = None
    time: Optional[str] = None
    run_at: Optional[int] = None
    timezone: str = "Asia/Shanghai"

class InlineImage(BaseModel):
    cid: str
    file_id: str

class TaskCreate(BaseModel):
    name: str
    account_id: Optional[str] = None
    to: List[str]
    cc: Optional[List[str]] = []
    bcc: Optional[List[str]] = []
    subject: str
    body_type: str = "plain"
    body: str
    inline_images: Optional[List[InlineImage]] = []
    attachments: Optional[List[str]] = []
    schedule: ScheduleConfig

class TaskUpdate(BaseModel):
    name: Optional[str] = None
    account_id: Optional[str] = None
    to: Optional[List[str]] = None
    cc: Optional[List[str]] = None
    bcc: Optional[List[str]] = None
    subject: Optional[str] = None
    body_type: Optional[str] = None
    body: Optional[str] = None
    inline_images: Optional[List[InlineImage]] = None
    attachments: Optional[List[str]] = None
    schedule: Optional[ScheduleConfig] = None

class TemplateCreate(BaseModel):
    name: str
    subject_tpl: str
    html_tpl: str

class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    subject_tpl: Optional[str] = None
    html_tpl: Optional[str] = None

class BulkCommitRequest(BaseModel):
    start_date: str
    send_time: str
    timezone: str = "Asia/Shanghai"
    to: List[str]
    template_id: str
    editor_text: str

@app.on_event("startup")
async def startup_event():
    storage.init_default_user()
    storage.init_default_template()
    scheduler.start_scheduler()

@app.on_event("shutdown")
async def shutdown_event():
    scheduler.stop_scheduler()

@app.get("/api/config")
async def get_config():
    return {"secret_mode": SECRET_MODE}

@app.post("/api/login")
async def login(req: LoginRequest):
    user = storage.get_user_by_username(req.username)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not storage.verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = auth.create_access_token({"sub": user["username"], "user_id": user["id"]})
    return {"token": token, "username": user["username"]}

@app.post("/api/change-password")
async def change_password(req: ChangePasswordRequest, current_user: dict = Depends(auth.get_current_user)):
    if not storage.verify_password(req.old_password, current_user["password_hash"]):
        raise HTTPException(status_code=400, detail="Old password is incorrect")
    storage.change_password(current_user["id"], req.new_password)
    return {"message": "Password changed successfully"}

class ProfileUpdate(BaseModel):
    display_name: Optional[str] = None

class AvatarUpdate(BaseModel):
    avatar: str

class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str

@app.get("/api/profile")
async def get_profile(current_user: dict = Depends(auth.get_current_user)):
    profile = storage.get_user_profile(current_user["id"])
    if not profile:
        raise HTTPException(status_code=404, detail="User not found")
    return profile

@app.put("/api/profile")
async def update_profile(req: ProfileUpdate, current_user: dict = Depends(auth.get_current_user)):
    storage.update_user_profile(current_user["id"], display_name=req.display_name)
    return {"message": "Profile updated successfully"}

@app.post("/api/profile/avatar")
async def update_avatar(req: AvatarUpdate, current_user: dict = Depends(auth.get_current_user)):
    storage.update_user_profile(current_user["id"], avatar=req.avatar)
    return {"message": "Avatar updated successfully"}

@app.put("/api/profile/password")
async def update_password(req: PasswordUpdate, current_user: dict = Depends(auth.get_current_user)):
    if not storage.verify_current_password(current_user["id"], req.current_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    storage.change_password(current_user["id"], req.new_password)
    return {"message": "Password changed successfully"}

@app.get("/api/tasks")
async def get_tasks(current_user: dict = Depends(auth.get_current_user)):
    tasks = storage.get_all_tasks()
    return {"tasks": tasks}

@app.post("/api/tasks")
async def create_task(req: TaskCreate, current_user: dict = Depends(auth.get_current_user)):
    task_data = req.model_dump()
    task = storage.create_task(task_data)
    scheduler.reload_task(task["id"])
    return task

@app.get("/api/tasks/{task_id}")
async def get_task(task_id: str, current_user: dict = Depends(auth.get_current_user)):
    task = storage.get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@app.put("/api/tasks/{task_id}")
async def update_task(task_id: str, req: TaskUpdate, current_user: dict = Depends(auth.get_current_user)):
    task_data = {k: v for k, v in req.model_dump().items() if v is not None}
    task = storage.update_task(task_id, task_data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    scheduler.reload_task(task_id)
    return task

@app.delete("/api/tasks/{task_id}")
async def delete_task(task_id: str, current_user: dict = Depends(auth.get_current_user)):
    if not storage.delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    scheduler.remove_job_for_task(task_id)
    return {"message": "Task deleted"}

@app.post("/api/tasks/{task_id}/enable")
async def enable_task(task_id: str, current_user: dict = Depends(auth.get_current_user)):
    task = storage.update_task(task_id, {"enabled": True})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    scheduler.reload_task(task_id)
    return task

@app.post("/api/tasks/{task_id}/disable")
async def disable_task(task_id: str, current_user: dict = Depends(auth.get_current_user)):
    task = storage.update_task(task_id, {"enabled": False})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    scheduler.remove_job_for_task(task_id)
    return task

@app.post("/api/tasks/{task_id}/run-once")
async def run_task_once(task_id: str, current_user: dict = Depends(auth.get_current_user)):
    task = storage.get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    success, message = scheduler.run_task_once(task_id)
    return {"success": success, "message": message}

class SendEmailRequest(BaseModel):
    account_id: Optional[str] = None
    to: List[str]
    cc: Optional[List[str]] = []
    bcc: Optional[List[str]] = []
    subject: str
    body_type: str = "plain"
    body: str
    attachments: Optional[List[str]] = []
    inline_images: Optional[List[InlineImage]] = []

@app.post("/api/send-email")
async def send_email(req: SendEmailRequest, current_user: dict = Depends(auth.get_current_user)):
    try:
        success, message = mailer.send_email(
            account_id=req.account_id,
            to=req.to,
            subject=req.subject,
            body=req.body,
            body_type=req.body_type,
            cc=req.cc,
            bcc=req.bcc,
            attachments=req.attachments,
            inline_images=req.inline_images
        )
        if success:
            storage.create_run({
                "task_id": "manual",
                "time": int(time.time()),
                "status": "success",
                "error": None
            })
        else:
            storage.create_run({
                "task_id": "manual",
                "time": int(time.time()),
                "status": "failed",
                "error": message
            })
        return {"success": success, "message": message}
    except Exception as e:
        return {"success": False, "message": f"Error: {str(e)}"}

@app.get("/api/tasks/{task_id}/runs")
async def get_task_runs(task_id: str, limit: int = 50, current_user: dict = Depends(auth.get_current_user)):
    runs = storage.get_runs_by_task(task_id, limit)
    return {"runs": runs}

@app.get("/api/accounts")
async def get_accounts(current_user: dict = Depends(auth.get_current_user)):
    if SECRET_MODE != "user_input":
        raise HTTPException(status_code=403, detail="Accounts not available in server_config mode")
    accounts = storage.get_all_accounts()
    safe_accounts = []
    for acc in accounts:
        safe_acc = {**acc}
        safe_acc["smtp_auth_code"] = "******"
        safe_accounts.append(safe_acc)
    return {"accounts": safe_accounts}

@app.post("/api/accounts")
async def create_account(req: AccountCreate, current_user: dict = Depends(auth.get_current_user)):
    if SECRET_MODE != "user_input":
        raise HTTPException(status_code=403, detail="Accounts not available in server_config mode")
    account = storage.create_account(req.model_dump())
    return account

@app.put("/api/accounts/{account_id}")
async def update_account(account_id: str, req: AccountUpdate, current_user: dict = Depends(auth.get_current_user)):
    if SECRET_MODE != "user_input":
        raise HTTPException(status_code=403, detail="Accounts not available in server_config mode")
    task_data = {k: v for k, v in req.model_dump().items() if v is not None}
    account = storage.update_account(account_id, task_data)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account

@app.delete("/api/accounts/{account_id}")
async def delete_account(account_id: str, current_user: dict = Depends(auth.get_current_user)):
    if SECRET_MODE != "user_input":
        raise HTTPException(status_code=403, detail="Accounts not available in server_config mode")
    if not storage.delete_account(account_id):
        raise HTTPException(status_code=404, detail="Account not found")
    return {"message": "Account deleted"}

@app.post("/api/accounts/{account_id}/test")
async def test_account(account_id: str, current_user: dict = Depends(auth.get_current_user)):
    if SECRET_MODE != "user_input":
        raise HTTPException(status_code=403, detail="Accounts not available in server_config mode")
    success, message = mailer.test_smtp_connection(account_id)
    return {"success": success, "message": message}

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...), current_user: dict = Depends(auth.get_current_user)):
    file_id = str(uuid.uuid4())
    content = await file.read()
    meta = storage.save_file(file_id, content, file.filename, file.content_type or "application/octet-stream")
    return meta

@app.get("/api/files/{file_id}")
async def get_file(file_id: str, current_user: dict = Depends(auth.get_current_user)):
    meta = storage.get_file_meta(file_id)
    if not meta:
        raise HTTPException(status_code=404, detail="File not found")
    content = storage.get_file_content(file_id)
    if not content:
        raise HTTPException(status_code=404, detail="File content not found")
    from fastapi.responses import Response
    return Response(content=content, media_type=meta["content_type"], headers={
        "Content-Disposition": f'attachment; filename="{meta["filename"]}"'
    })

@app.get("/api/templates")
async def get_templates(current_user: dict = Depends(auth.get_current_user)):
    templates = storage.get_all_templates()
    return {"templates": templates}

@app.post("/api/templates")
async def create_template(req: TemplateCreate, current_user: dict = Depends(auth.get_current_user)):
    template = storage.create_template(req.model_dump())
    return template

@app.get("/api/templates/{template_id}")
async def get_template(template_id: str, current_user: dict = Depends(auth.get_current_user)):
    template = storage.get_template_by_id(template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

@app.put("/api/templates/{template_id}")
async def update_template(template_id: str, req: TemplateUpdate, current_user: dict = Depends(auth.get_current_user)):
    template_data = {k: v for k, v in req.model_dump().items() if v is not None}
    template = storage.update_template(template_id, template_data)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

@app.delete("/api/templates/{template_id}")
async def delete_template(template_id: str, current_user: dict = Depends(auth.get_current_user)):
    if not storage.delete_template(template_id):
        raise HTTPException(status_code=404, detail="Template not found")
    return {"message": "Template deleted"}

@app.get("/api/queue")
async def get_queue(status: Optional[str] = None, current_user: dict = Depends(auth.get_current_user)):
    items = storage.get_all_queue_items(status)
    return {"items": items}

@app.post("/api/queue/{item_id}/cancel")
async def cancel_queue_item(item_id: str, current_user: dict = Depends(auth.get_current_user)):
    item = storage.get_queue_item_by_id(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Queue item not found")
    if item.get("status") != "scheduled":
        raise HTTPException(status_code=400, detail="Can only cancel scheduled items")
    storage.update_queue_item(item_id, {"status": "canceled"})
    return {"message": "Item canceled"}

@app.delete("/api/queue/{item_id}")
async def delete_queue_item(item_id: str, current_user: dict = Depends(auth.get_current_user)):
    if not storage.delete_queue_item(item_id):
        raise HTTPException(status_code=404, detail="Queue item not found")
    return {"message": "Item deleted"}

@app.post("/api/bulk/commit")
async def bulk_commit(req: BulkCommitRequest, current_user: dict = Depends(auth.get_current_user)):
    template = storage.get_template_by_id(req.template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    items = scheduler.create_bulk_schedule(
        start_date=req.start_date,
        send_time=req.send_time,
        timezone_str=req.timezone,
        to=req.to,
        template_id=req.template_id,
        editor_text=req.editor_text
    )
    
    return {
        "count": len(items),
        "items": [{"id": i["id"], "send_at": i["send_at"], "title": i["vars"].get("title", "")} for i in items]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
