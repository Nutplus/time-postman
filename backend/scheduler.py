import time
import re
from datetime import datetime, timezone, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.date import DateTrigger
import pytz

import storage
import mailer

scheduler = BackgroundScheduler()

WEEKDAY_NAMES = {
    0: "周日", 1: "周一", 2: "周二", 3: "周三", 4: "周四", 5: "周五", 6: "周六"
}

def render_template(template: dict, vars: dict) -> tuple[str, str]:
    subject = template.get("subject_tpl", "")
    html = template.get("html_tpl", "")
    
    for key, value in vars.items():
        placeholder = f"#{key}#"
        subject = subject.replace(placeholder, str(value))
        html = html.replace(placeholder, str(value))
    
    return subject, html

def run_task(task_id: str):
    task = storage.get_task_by_id(task_id)
    if not task:
        return
    
    success, message = mailer.send_email(
        account_id=task.get("account_id"),
        to=task.get("to", []),
        subject=task.get("subject", ""),
        body=task.get("body", ""),
        body_type=task.get("body_type", "plain"),
        cc=task.get("cc", []),
        bcc=task.get("bcc", []),
        attachments=task.get("attachments", []),
        inline_images=task.get("inline_images", [])
    )
    
    storage.create_run({
        "task_id": task_id,
        "time": int(time.time()),
        "status": "success" if success else "failed",
        "error": None if success else message
    })
    
    storage.update_task_run_times(task_id, int(time.time()), None)

def send_queue_item(item: dict):
    item_id = item.get("id")
    template_id = item.get("template_id")
    vars = item.get("vars", {})
    to = item.get("to", [])
    attachments = item.get("attachments", [])
    
    template = storage.get_template_by_id(template_id)
    if not template:
        storage.update_queue_item(item_id, {
            "status": "failed",
            "last_error": f"Template not found: {template_id}"
        })
        return
    
    subject, html = render_template(template, vars)
    
    inline_images = []
    for att_id in attachments:
        file_meta = storage.get_file_meta(att_id)
        if file_meta and file_meta.get("content_type", "").startswith("image/"):
            inline_images.append({"cid": att_id, "file_id": att_id})
    
    success, message = mailer.send_email(
        account_id=None,
        to=to,
        subject=subject,
        body=html,
        body_type="html",
        cc=[],
        bcc=[],
        attachments=attachments,
        inline_images=inline_images
    )
    
    if success:
        storage.update_queue_item(item_id, {
            "status": "sent",
            "last_error": None
        })
        storage.create_run({
            "task_id": f"queue_{item_id}",
            "time": int(time.time()),
            "status": "success",
            "error": None
        })
    else:
        storage.update_queue_item(item_id, {
            "status": "failed",
            "last_error": message
        })
        storage.create_run({
            "task_id": f"queue_{item_id}",
            "time": int(time.time()),
            "status": "failed",
            "error": message
        })

def scan_send_queue():
    due_items = storage.get_due_queue_items()
    for item in due_items:
        try:
            send_queue_item(item)
        except Exception as e:
            storage.update_queue_item(item.get("id"), {
                "status": "failed",
                "last_error": str(e)
            })

def add_job_for_task(task: dict):
    if not task.get("enabled"):
        return
    
    schedule = task.get("schedule", {})
    schedule_type = schedule.get("type")
    
    trigger = None
    next_run = None
    
    if schedule_type == "cron":
        expr = schedule.get("expr", "0 9 * * *")
        timezone = schedule.get("timezone", "Asia/Shanghai")
        parts = expr.split()
        if len(parts) == 5:
            trigger = CronTrigger(
                minute=parts[0],
                hour=parts[1],
                day=parts[2],
                month=parts[3],
                day_of_week=parts[4],
                timezone=timezone
            )
    elif schedule_type == "weekly":
        days = schedule.get("days", [])
        time_str = schedule.get("time", "09:00")
        timezone = schedule.get("timezone", "Asia/Shanghai")
        if days and time_str:
            hour, minute = time_str.split(":")
            day_of_week = ",".join(map(str, days))
            trigger = CronTrigger(
                minute=minute,
                hour=hour,
                day_of_week=day_of_week,
                timezone=timezone
            )
    elif schedule_type == "interval":
        interval_seconds = schedule.get("seconds", 3600)
        trigger = IntervalTrigger(seconds=interval_seconds)
    elif schedule_type == "once":
        run_at = schedule.get("run_at")
        if run_at:
            timezone = schedule.get("timezone", "Asia/Shanghai")
            tz = pytz.timezone(timezone)
            run_dt = datetime.fromtimestamp(run_at, tz)
            trigger = DateTrigger(run_date=run_dt, timezone=timezone)
    
    if trigger:
        scheduler.add_job(
            run_task,
            trigger=trigger,
            id=f"task_{task['id']}",
            args=[task["id"]],
            replace_existing=True
        )
        try:
            next_run = int(trigger.get_next_fire_time(None, datetime.now(pytz.UTC)).timestamp())
        except:
            next_run = None
        storage.update_task_run_times(task["id"], None, next_run)

def remove_job_for_task(task_id: str):
    job_id = f"task_{task_id}"
    if scheduler.get_job(job_id):
        scheduler.remove_job(job_id)

def reload_task(task_id: str):
    remove_job_for_task(task_id)
    task = storage.get_task_by_id(task_id)
    if task and task.get("enabled"):
        add_job_for_task(task)

def load_all_tasks():
    tasks = storage.get_all_tasks()
    for task in tasks:
        if task.get("enabled"):
            add_job_for_task(task)

def start_scheduler():
    if not scheduler.running:
        scheduler.start()
        load_all_tasks()
        scheduler.add_job(
            scan_send_queue,
            trigger=IntervalTrigger(minutes=1),
            id="queue_scanner",
            replace_existing=True
        )

def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()

def run_task_once(task_id: str) -> tuple[bool, str]:
    task = storage.get_task_by_id(task_id)
    if not task:
        return False, "Task not found"
    
    success, message = mailer.send_email(
        account_id=task.get("account_id"),
        to=task.get("to", []),
        subject=task.get("subject", ""),
        body=task.get("body", ""),
        body_type=task.get("body_type", "plain"),
        cc=task.get("cc", []),
        bcc=task.get("bcc", []),
        attachments=task.get("attachments", []),
        inline_images=task.get("inline_images", [])
    )
    
    storage.create_run({
        "task_id": task_id,
        "time": int(time.time()),
        "status": "success" if success else "failed",
        "error": None if success else message
    })
    
    storage.update_task_run_times(task_id, int(time.time()), None)
    
    return success, message

def parse_editor_text(editor_text: str) -> list[dict]:
    day_pattern = r'\[\[DAY:(\w+)\]\]'
    attach_pattern = r'\[\[ATTACH:([^\]]+)\]\]'
    
    day_map = {
        "mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6,
        "monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3, "friday": 4, "saturday": 5, "sunday": 6
    }
    
    sections = re.split(day_pattern, editor_text)
    
    results = []
    if len(sections) < 2:
        lines = editor_text.strip().split("\n")
        title = lines[0] if lines else ""
        content = "\n".join(lines[1:]) if len(lines) > 1 else ""
        attachments = re.findall(attach_pattern, editor_text)
        results.append({
            "day_offset": 0,
            "title": title.strip(),
            "content": content.strip(),
            "attachments": attachments
        })
        return results
    
    for i in range(1, len(sections), 2):
        day_key = sections[i].lower()
        content = sections[i + 1] if i + 1 < len(sections) else ""
        
        day_offset = day_map.get(day_key, 0)
        
        lines = content.strip().split("\n")
        title = lines[0] if lines else ""
        body = "\n".join(lines[1:]) if len(lines) > 1 else ""
        
        attachments = re.findall(attach_pattern, content)
        
        results.append({
            "day_offset": day_offset,
            "title": title.strip(),
            "content": body.strip(),
            "attachments": attachments
        })
    
    return results

def create_bulk_schedule(
    start_date: str,
    send_time: str,
    timezone_str: str,
    to: list,
    template_id: str,
    editor_text: str
) -> list[dict]:
    sections = parse_editor_text(editor_text)
    
    tz = pytz.timezone(timezone_str)
    year, month, day = map(int, start_date.split("-"))
    hour, minute = map(int, send_time.split(":"))
    
    base_date = datetime(year, month, day, hour, minute, tzinfo=tz)
    
    items = []
    for section in sections:
        day_offset = section.get("day_offset", 0)
        send_dt = base_date + timedelta(days=day_offset)
        
        weekday = send_dt.weekday()
        weekday_name = WEEKDAY_NAMES.get(weekday, "")
        date_str = send_dt.strftime("%Y-%m-%d")
        
        vars = {
            "date": date_str,
            "weekday": weekday_name,
            "title": section.get("title", ""),
            "content": section.get("content", "")
        }
        
        item_data = {
            "send_at": send_dt.isoformat(),
            "to": to,
            "template_id": template_id,
            "vars": vars,
            "attachments": section.get("attachments", [])
        }
        items.append(item_data)
    
    return storage.create_queue_items(items)
