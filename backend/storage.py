import json
import uuid
import time
import threading
from pathlib import Path
from typing import Any, Optional
import bcrypt

from config import DATA_DIR, DEFAULT_ADMIN_USERNAME, DEFAULT_ADMIN_PASSWORD

_lock = threading.Lock()

def _read_json(filename: str) -> dict:
    filepath = DATA_DIR / filename
    if not filepath.exists():
        return {}
    with open(filepath, "r", encoding="utf-8") as f:
        return json.load(f)

def _write_json(filename: str, data: dict):
    filepath = DATA_DIR / filename
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def init_default_user():
    with _lock:
        data = _read_json("users.json")
        if not data.get("users"):
            data["users"] = [{
                "id": str(uuid.uuid4()),
                "username": DEFAULT_ADMIN_USERNAME,
                "password_hash": hash_password(DEFAULT_ADMIN_PASSWORD)
            }]
            _write_json("users.json", data)

def init_default_template():
    with _lock:
        data = _read_json("templates.json")
        if not data.get("templates"):
            data["templates"] = [
                {
                    "id": "tpl_blank",
                    "name": "空白模板",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px 20px; background: #ffffff;">
<div style="color: #1d1d1f; font-size: 16px; line-height: 1.7; white-space: pre-wrap;">#content#</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_apple",
                    "name": "Apple 简约风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px 20px; background: #ffffff;">
<div style="text-align: center; margin-bottom: 32px;">
<h1 style="color: #1d1d1f; font-size: 28px; font-weight: 600; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #86868b; font-size: 15px; margin: 0;">#date# #weekday#</p>
</div>
<hr style="border: none; border-top: 1px solid #d2d2d7; margin: 0 0 32px 0;">
<div style="color: #1d1d1f; font-size: 16px; line-height: 1.7; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 48px; padding-top: 24px; border-top: 1px solid #f0f0f0; text-align: center;">
<p style="color: #86868b; font-size: 13px; margin: 0;">此邮件由系统自动发送</p>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_colorful",
                    "name": "活力彩色风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
<div style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 8px 16px; border-radius: 20px; font-size: 13px; font-weight: 500; margin-bottom: 16px;">
#weekday# · #date#
</div>
<h1 style="color: #1a1a2e; font-size: 26px; font-weight: 700; margin: 0 0 24px 0;">#title#</h1>
<div style="color: #4a4a68; font-size: 15px; line-height: 1.8; white-space: pre-wrap; background: #f8f9ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea;">#content#</div>
<div style="margin-top: 32px; text-align: center;">
<p style="color: #9ca3af; font-size: 12px; margin: 0;">✨ 每天进步一点点</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_minimal",
                    "name": "极简商务风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
<tr>
<td style="padding-bottom: 20px; border-bottom: 2px solid #000;">
<h1 style="color: #000; font-size: 22px; font-weight: 700; margin: 0; letter-spacing: -0.5px;">#title#</h1>
</td>
</tr>
<tr>
<td style="padding: 20px 0;">
<p style="color: #666; font-size: 13px; margin: 0 0 20px 0; text-transform: uppercase; letter-spacing: 1px;">#date# #weekday#</p>
<div style="color: #333; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
</td>
</tr>
<tr>
<td style="padding-top: 30px; border-top: 1px solid #eee;">
<p style="color: #999; font-size: 12px; margin: 0;">—</p>
</td>
</tr>
</table>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_nature",
                    "name": "自然清新风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(180deg, #e8f5e9 0%, #ffffff 100%); padding: 40px 20px; border-radius: 16px;">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">🌿</div>
<h1 style="color: #2e7d32; font-size: 24px; font-weight: 600; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #66bb6a; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="background: #ffffff; border-radius: 12px; padding: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
<div style="color: #424242; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #81c784; font-size: 12px; margin: 0;">🌱 今日事今日毕</p>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_ocean",
                    "name": "海洋蓝色风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: rgba(255,255,255,0.95); border-radius: 12px; padding: 32px;">
<div style="border-left: 4px solid #1e88e5; padding-left: 16px; margin-bottom: 24px;">
<p style="color: #1e88e5; font-size: 13px; font-weight: 500; margin: 0 0 4px 0;">#date# #weekday#</p>
<h1 style="color: #0d47a1; font-size: 24px; font-weight: 700; margin: 0;">#title#</h1>
</div>
<div style="color: #37474f; font-size: 15px; line-height: 1.8; white-space: pre-wrap; background: #e3f2fd; padding: 20px; border-radius: 8px;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #90caf9; font-size: 12px; margin: 0;">🌊 保持专注，持续前行</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_chinese",
                    "name": "国风山水风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: 'SimSun', 'STSong', serif; max-width: 600px; margin: 0 auto; background: linear-gradient(180deg, #f5f0e6 0%, #e8dcc8 100%); padding: 40px 20px; border: 1px solid #c9b896;">
<div style="text-align: center; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 2px solid #8b7355;">
<div style="font-size: 14px; color: #8b7355; letter-spacing: 8px; margin-bottom: 12px;">#date# · #weekday#</div>
<h1 style="color: #2c1810; font-size: 28px; font-weight: 400; margin: 0; letter-spacing: 4px; font-family: 'STKaiti', 'KaiTi', serif;">#title#</h1>
</div>
<div style="background: rgba(255,252,245,0.8); border-radius: 4px; padding: 28px; margin: 20px 0; border-left: 3px solid #8b7355;">
<div style="color: #3d2914; font-size: 16px; line-height: 2; white-space: pre-wrap; letter-spacing: 1px;">#content#</div>
</div>
<div style="margin-top: 32px; padding-top: 20px; border-top: 1px dashed #c9b896; text-align: center;">
<p style="color: #8b7355; font-size: 12px; margin: 0; letter-spacing: 2px;">山水有相逢 · 来日皆可期</p>
</div>
<div style="margin-top: 20px; text-align: center; opacity: 0.3;">
<p style="font-size: 40px; margin: 0;">🏔️</p>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_sunset",
                    "name": "日落橙霞风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #ff6b6b 0%, #feca57 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">🌅</div>
<h1 style="color: #2d3436; font-size: 26px; font-weight: 700; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #e17055; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #2d3436; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #fdcb6e; font-size: 12px; margin: 0;">☀️ 每一天都是新的开始</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_aurora",
                    "name": "极光紫韵风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #a29bfe 0%, #6c5ce7 50%, #fd79a8 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: rgba(255,255,255,0.95); border-radius: 16px; padding: 32px;">
<div style="text-align: center; margin-bottom: 24px;">
<h1 style="color: #2d3436; font-size: 26px; font-weight: 700; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #6c5ce7; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #2d3436; font-size: 15px; line-height: 1.8; white-space: pre-wrap; background: linear-gradient(135deg, rgba(162,155,254,0.1) 0%, rgba(253,121,168,0.1) 100%); padding: 20px; border-radius: 12px;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #a29bfe; font-size: 12px; margin: 0;">✨ 追逐梦想，如极光般绚烂</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_forest",
                    "name": "森林绿野风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(180deg, #134e5e 0%, #71b280 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: rgba(255,255,255,0.95); border-radius: 12px; padding: 32px;">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">🌲</div>
<h1 style="color: #1e3a2b; font-size: 26px; font-weight: 700; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #2d7a4d; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #1e3a2b; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #71b280; font-size: 12px; margin: 0;">🍃 在知识的森林中探索</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_starry",
                    "name": "星空夜幕风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: rgba(255,255,255,0.95); border-radius: 12px; padding: 32px;">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">🌟</div>
<h1 style="color: #1a1a2e; font-size: 26px; font-weight: 700; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #6c5ce7; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #1a1a2e; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #a29bfe; font-size: 12px; margin: 0;">⭐ 每一颗星都是一个梦想</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_sakura",
                    "name": "樱花粉韵风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">🌸</div>
<h1 style="color: #4a4a4a; font-size: 26px; font-weight: 600; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #e8a598; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #4a4a4a; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #f8a5a0; font-size: 12px; margin: 0;">🌸 花开有时，学习无止</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_tech",
                    "name": "科技未来风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: 'SF Mono', 'Consolas', monospace; max-width: 600px; margin: 0 auto; background: #0d1117; padding: 40px 20px; border-radius: 16px; border: 1px solid #30363d;">
<div style="background: #161b22; border-radius: 12px; padding: 32px; border: 1px solid #30363d;">
<div style="margin-bottom: 24px;">
<span style="background: #238636; color: #ffffff; padding: 4px 12px; border-radius: 16px; font-size: 12px;">#date# #weekday#</span>
</div>
<h1 style="color: #58a6ff; font-size: 24px; font-weight: 600; margin: 0 0 24px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">#title#</h1>
<div style="color: #c9d1d9; font-size: 14px; line-height: 1.8; white-space: pre-wrap; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">#content#</div>
<div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #30363d;">
<p style="color: #8b949e; font-size: 11px; margin: 0;">⚡ Powered by Time Postman</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_newspaper",
                    "name": "报纸新闻风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: 'Times New Roman', 'SimSun', serif; max-width: 600px; margin: 0 auto; background: #f5f5dc; padding: 40px 20px;">
<div style="background: #ffffff; padding: 32px; border: 2px solid #333;">
<div style="text-align: center; border-bottom: 3px double #333; padding-bottom: 16px; margin-bottom: 24px;">
<p style="color: #666; font-size: 12px; margin: 0 0 8px 0; letter-spacing: 4px;">每日通讯 DAILY NEWS</p>
<h1 style="color: #000; font-size: 32px; font-weight: 900; margin: 0; text-transform: uppercase;">#title#</h1>
<p style="color: #666; font-size: 11px; margin: 8px 0 0 0;">#date# #weekday# · 第1版</p>
</div>
<div style="color: #333; font-size: 15px; line-height: 1.9; white-space: pre-wrap; text-align: justify;">#content#</div>
<div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #ccc; text-align: center;">
<p style="color: #999; font-size: 10px; margin: 0;">© 时序邮递员 Time Postman</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_gradient",
                    "name": "渐变彩虹风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #f093fb 0%, #f5576c 25%, #4facfe 50%, #00f2fe 75%, #43e97b 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: rgba(255,255,255,0.95); border-radius: 16px; padding: 32px;">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">🌈</div>
<h1 style="color: #2d3436; font-size: 26px; font-weight: 700; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #636e72; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #2d3436; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #74b9ff; font-size: 12px; margin: 0;">🎨 生活如彩虹般多彩</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_minimalist",
                    "name": "极简白纸风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 60px 40px;">
<div style="border-left: 3px solid #000; padding-left: 24px;">
<p style="color: #999; font-size: 12px; margin: 0 0 12px 0; text-transform: uppercase; letter-spacing: 2px;">#date# #weekday#</p>
<h1 style="color: #000; font-size: 32px; font-weight: 300; margin: 0 0 32px 0; line-height: 1.2;">#title#</h1>
<div style="color: #333; font-size: 16px; line-height: 1.9; white-space: pre-wrap;">#content#</div>
</div>
<div style="margin-top: 48px; text-align: right;">
<p style="color: #ccc; font-size: 11px; margin: 0;">— Time Postman</p>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_warm",
                    "name": "温馨咖啡风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #d4a574 0%, #c4956a 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: #fff8f0; border-radius: 12px; padding: 32px;">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">☕</div>
<h1 style="color: #5d4037; font-size: 26px; font-weight: 600; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #8d6e63; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #4e342e; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #a1887f; font-size: 12px; margin: 0;">🍵 静心阅读，品味知识</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_ice",
                    "name": "冰雪蓝晶风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #e0f7fa 0%, #80deea 50%, #4dd0e1 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: rgba(255,255,255,0.9); border-radius: 12px; padding: 32px;">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">❄️</div>
<h1 style="color: #006064; font-size: 26px; font-weight: 600; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #0097a7; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #004d40; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #26c6da; font-size: 12px; margin: 0;">💎 清晰思考，冷静前行</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_lavender",
                    "name": "薰衣草紫风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(180deg, #e6e6fa 0%, #d8bfd8 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">💜</div>
<h1 style="color: #4a4a6a; font-size: 26px; font-weight: 600; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #9370db; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #4a4a6a; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #ba55d3; font-size: 12px; margin: 0;">🌸 优雅从容，静待花开</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_dark",
                    "name": "暗夜深邃风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #1a1a2e; padding: 40px 20px; border-radius: 16px;">
<div style="background: #16213e; border-radius: 12px; padding: 32px; border: 1px solid #0f3460;">
<div style="margin-bottom: 24px;">
<span style="background: #e94560; color: #ffffff; padding: 4px 12px; border-radius: 16px; font-size: 12px;">#date# #weekday#</span>
</div>
<h1 style="color: #eaeaea; font-size: 26px; font-weight: 600; margin: 0 0 24px 0;">#title#</h1>
<div style="color: #b8b8b8; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #0f3460;">
<p style="color: #533483; font-size: 11px; margin: 0;">🌙 深夜思考，静心学习</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                },
                {
                    "id": "tpl_spring",
                    "name": "春日暖阳风格",
                    "subject_tpl": "",
                    "html_tpl": """<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(180deg, #fff9c4 0%, #fff59d 100%); padding: 40px 20px; border-radius: 16px;">
<div style="background: #ffffff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="text-align: center; margin-bottom: 24px;">
<div style="font-size: 48px; margin-bottom: 8px;">🌻</div>
<h1 style="color: #f57f17; font-size: 26px; font-weight: 600; margin: 0 0 8px 0;">#title#</h1>
<p style="color: #fbc02d; font-size: 14px; margin: 0;">#date# #weekday#</p>
</div>
<div style="color: #5d4037; font-size: 15px; line-height: 1.8; white-space: pre-wrap;">#content#</div>
<div style="margin-top: 24px; text-align: center;">
<p style="color: #ffca28; font-size: 12px; margin: 0;">☀️ 春暖花开，万物复苏</p>
</div>
</div>
</div>""",
                    "updated_at": int(time.time())
                }
            ]
            _write_json("templates.json", data)

def get_user_by_username(username: str) -> Optional[dict]:
    with _lock:
        data = _read_json("users.json")
        for user in data.get("users", []):
            if user["username"] == username:
                return user
        return None

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def change_password(user_id: str, new_password: str) -> bool:
    with _lock:
        data = _read_json("users.json")
        for user in data.get("users", []):
            if user["id"] == user_id:
                user["password_hash"] = hash_password(new_password)
                _write_json("users.json", data)
                return True
        return False

def get_user_profile(user_id: str) -> Optional[dict]:
    with _lock:
        data = _read_json("users.json")
        for user in data.get("users", []):
            if user["id"] == user_id:
                return {
                    "id": user["id"],
                    "username": user["username"],
                    "display_name": user.get("display_name", user["username"]),
                    "avatar": user.get("avatar", "")
                }
        return None

def update_user_profile(user_id: str, display_name: str = None, avatar: str = None) -> bool:
    with _lock:
        data = _read_json("users.json")
        for user in data.get("users", []):
            if user["id"] == user_id:
                if display_name is not None:
                    user["display_name"] = display_name
                if avatar is not None:
                    user["avatar"] = avatar
                _write_json("users.json", data)
                return True
        return False

def verify_current_password(user_id: str, password: str) -> bool:
    user = get_user_by_id(user_id)
    if user:
        return verify_password(password, user["password_hash"])
    return False

def get_user_by_id(user_id: str) -> Optional[dict]:
    with _lock:
        data = _read_json("users.json")
        for user in data.get("users", []):
            if user["id"] == user_id:
                return user
        return None

def get_all_accounts() -> list:
    with _lock:
        data = _read_json("accounts.json")
        return data.get("accounts", [])

def get_account_by_id(account_id: str) -> Optional[dict]:
    with _lock:
        data = _read_json("accounts.json")
        for account in data.get("accounts", []):
            if account["id"] == account_id:
                return account
        return None

def create_account(account_data: dict) -> dict:
    with _lock:
        data = _read_json("accounts.json")
        if "accounts" not in data:
            data["accounts"] = []
        account = {
            "id": str(uuid.uuid4()),
            **account_data
        }
        data["accounts"].append(account)
        _write_json("accounts.json", data)
        return account

def update_account(account_id: str, account_data: dict) -> Optional[dict]:
    with _lock:
        data = _read_json("accounts.json")
        for i, account in enumerate(data.get("accounts", [])):
            if account["id"] == account_id:
                data["accounts"][i] = {**account, **account_data}
                _write_json("accounts.json", data)
                return data["accounts"][i]
        return None

def delete_account(account_id: str) -> bool:
    with _lock:
        data = _read_json("accounts.json")
        accounts = data.get("accounts", [])
        for i, account in enumerate(accounts):
            if account["id"] == account_id:
                accounts.pop(i)
                _write_json("accounts.json", data)
                return True
        return False

def get_all_tasks() -> list:
    with _lock:
        data = _read_json("tasks.json")
        return data.get("tasks", [])

def get_task_by_id(task_id: str) -> Optional[dict]:
    with _lock:
        data = _read_json("tasks.json")
        for task in data.get("tasks", []):
            if task["id"] == task_id:
                return task
        return None

def create_task(task_data: dict) -> dict:
    with _lock:
        data = _read_json("tasks.json")
        if "tasks" not in data:
            data["tasks"] = []
        now = int(time.time())
        task = {
            "id": str(uuid.uuid4()),
            "enabled": True,
            "last_run_at": None,
            "next_run_at": None,
            "created_at": now,
            "updated_at": now,
            **task_data
        }
        data["tasks"].append(task)
        _write_json("tasks.json", data)
        return task

def update_task(task_id: str, task_data: dict) -> Optional[dict]:
    with _lock:
        data = _read_json("tasks.json")
        for i, task in enumerate(data.get("tasks", [])):
            if task["id"] == task_id:
                now = int(time.time())
                data["tasks"][i] = {**task, **task_data, "updated_at": now}
                _write_json("tasks.json", data)
                return data["tasks"][i]
        return None

def delete_task(task_id: str) -> bool:
    with _lock:
        data = _read_json("tasks.json")
        tasks = data.get("tasks", [])
        for i, task in enumerate(tasks):
            if task["id"] == task_id:
                tasks.pop(i)
                _write_json("tasks.json", data)
                return True
        return False

def update_task_run_times(task_id: str, last_run_at: Optional[int], next_run_at: Optional[int]):
    with _lock:
        data = _read_json("tasks.json")
        for i, task in enumerate(data.get("tasks", [])):
            if task["id"] == task_id:
                if last_run_at is not None:
                    task["last_run_at"] = last_run_at
                if next_run_at is not None:
                    task["next_run_at"] = next_run_at
                _write_json("tasks.json", data)
                return

def get_runs_by_task(task_id: str, limit: int = 50) -> list:
    with _lock:
        data = _read_json("runs.json")
        runs = data.get("runs", [])
        task_runs = [r for r in runs if r["task_id"] == task_id]
        task_runs.sort(key=lambda x: x["time"], reverse=True)
        return task_runs[:limit]

def create_run(run_data: dict) -> dict:
    with _lock:
        data = _read_json("runs.json")
        if "runs" not in data:
            data["runs"] = []
        run = {
            "id": str(uuid.uuid4()),
            **run_data
        }
        data["runs"].append(run)
        _write_json("runs.json", data)
        return run

def save_file(file_id: str, content: bytes, filename: str, content_type: str) -> dict:
    file_path = DATA_DIR / "uploads" / file_id
    with open(file_path, "wb") as f:
        f.write(content)
    meta = {
        "id": file_id,
        "filename": filename,
        "content_type": content_type,
        "size": len(content)
    }
    with _lock:
        data = _read_json("files.json")
        if "files" not in data:
            data["files"] = []
        data["files"].append(meta)
        _write_json("files.json", data)
    return meta

def get_file_meta(file_id: str) -> Optional[dict]:
    with _lock:
        data = _read_json("files.json")
        for f in data.get("files", []):
            if f["id"] == file_id:
                return f
        return None

def get_file_content(file_id: str) -> Optional[bytes]:
    file_path = DATA_DIR / "uploads" / file_id
    if file_path.exists():
        with open(file_path, "rb") as f:
            return f.read()
    return None

def get_all_templates() -> list:
    with _lock:
        data = _read_json("templates.json")
        return data.get("templates", [])

def get_template_by_id(template_id: str) -> Optional[dict]:
    with _lock:
        data = _read_json("templates.json")
        for template in data.get("templates", []):
            if template["id"] == template_id:
                return template
        return None

def create_template(template_data: dict) -> dict:
    with _lock:
        data = _read_json("templates.json")
        if "templates" not in data:
            data["templates"] = []
        template = {
            "id": f"tpl_{str(uuid.uuid4())[:8]}",
            "updated_at": int(time.time()),
            **template_data
        }
        data["templates"].append(template)
        _write_json("templates.json", data)
        return template

def update_template(template_id: str, template_data: dict) -> Optional[dict]:
    with _lock:
        data = _read_json("templates.json")
        for i, template in enumerate(data.get("templates", [])):
            if template["id"] == template_id:
                data["templates"][i] = {**template, **template_data, "updated_at": int(time.time())}
                _write_json("templates.json", data)
                return data["templates"][i]
        return None

def delete_template(template_id: str) -> bool:
    with _lock:
        data = _read_json("templates.json")
        templates = data.get("templates", [])
        for i, template in enumerate(templates):
            if template["id"] == template_id:
                templates.pop(i)
                _write_json("templates.json", data)
                return True
        return False

def get_all_queue_items(status: Optional[str] = None) -> list:
    with _lock:
        data = _read_json("send_queue.json")
        items = data.get("items", [])
        if status:
            items = [item for item in items if item.get("status") == status]
        items.sort(key=lambda x: x.get("send_at", ""))
        return items

def get_queue_item_by_id(item_id: str) -> Optional[dict]:
    with _lock:
        data = _read_json("send_queue.json")
        for item in data.get("items", []):
            if item["id"] == item_id:
                return item
        return None

def create_queue_item(item_data: dict) -> dict:
    with _lock:
        data = _read_json("send_queue.json")
        if "items" not in data:
            data["items"] = []
        item = {
            "id": f"sq_{str(uuid.uuid4())[:8]}",
            "status": "scheduled",
            "last_error": None,
            "created_at": int(time.time()),
            **item_data
        }
        data["items"].append(item)
        _write_json("send_queue.json", data)
        return item

def create_queue_items(items_data: list) -> list:
    with _lock:
        data = _read_json("send_queue.json")
        if "items" not in data:
            data["items"] = []
        created = []
        for item_data in items_data:
            item = {
                "id": f"sq_{str(uuid.uuid4())[:8]}",
                "status": "scheduled",
                "last_error": None,
                "created_at": int(time.time()),
                **item_data
            }
            data["items"].append(item)
            created.append(item)
        _write_json("send_queue.json", data)
        return created

def update_queue_item(item_id: str, item_data: dict) -> Optional[dict]:
    with _lock:
        data = _read_json("send_queue.json")
        for i, item in enumerate(data.get("items", [])):
            if item["id"] == item_id:
                data["items"][i] = {**item, **item_data}
                _write_json("send_queue.json", data)
                return data["items"][i]
        return None

def delete_queue_item(item_id: str) -> bool:
    with _lock:
        data = _read_json("send_queue.json")
        items = data.get("items", [])
        for i, item in enumerate(items):
            if item["id"] == item_id:
                items.pop(i)
                _write_json("send_queue.json", data)
                return True
        return False

def get_due_queue_items() -> list:
    from datetime import datetime, timezone
    with _lock:
        data = _read_json("send_queue.json")
        items = data.get("items", [])
        now = datetime.now(timezone.utc)
        due_items = []
        for item in items:
            if item.get("status") != "scheduled":
                continue
            send_at_str = item.get("send_at")
            if not send_at_str:
                continue
            try:
                send_at = datetime.fromisoformat(send_at_str.replace("Z", "+00:00"))
                if send_at <= now:
                    due_items.append(item)
            except:
                continue
        return due_items
