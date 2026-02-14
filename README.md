# 时序邮递员 Time Postman

> 日历式邮件排期系统，轻松安排每一天的邮件内容

## ✨ 程序亮点

- 📅 **日历式排期** - 在日历上点击日期，即可安排该天的邮件内容，一目了然
- 📧 **自动发送不同内容** - 每天发送不同的邮件，支持批量排期，一次安排多天
- 🎨 **精美邮件模板** - 内置 6 种风格模板（Apple简约、活力彩色、极简商务、自然清新、海洋蓝、国风山水）
- ⏰ **循环任务支持** - 支持每周、每日、Cron表达式等多种调度方式
- 🔐 **多账号管理** - 支持配置多个发件邮箱账号
- 📱 **移动端适配** - Apple 风格极简设计，响应式布局

## 界面预览

| 登录页面 | 任务列表 |
|:---:|:---:|
| ![登录页面](screenshots/01_login.png) | ![任务列表](screenshots/02_tasks.png) |

| 写邮件 | 批量排期 |
|:---:|:---:|
| ![写邮件](screenshots/03_send_email.png) | ![批量排期](screenshots/04_bulk_schedule.png) |

| 模板管理 | 发送队列 |
|:---:|:---:|
| ![模板管理](screenshots/05_templates.png) | ![发送队列](screenshots/06_queue.png) |

| 邮箱账号 |
|:---:|
| ![邮箱账号](screenshots/07_accounts.png) |

## 功能特性

- JWT 登录认证
- 邮件任务 CRUD
- APScheduler 定时发送
- 支持文本/HTML 邮件
- 支持内嵌图片 (cid)
- 支持附件
- 运行日志记录
- 批量排期功能
- 多种邮件模板

## 密钥模式

系统支持两种密钥模式，通过 `SECRET_MODE` 环境变量切换：

### 模式 A: user_input (默认)

- 前端提供"邮箱账号 + 授权码"表单
- 支持多账号管理
- 账号保存到 `data/accounts.json`

### 模式 B: server_config

- 授权码写在后端配置/环境变量
- 前端不显示账号配置页
- 单账号发件

---

## 部署教程

### 方式一：开发环境运行

#### 1. 环境要求

- Python 3.10+
- Node.js 18+

#### 2. 安装后端依赖

```bash
cd backend
pip install -r requirements.txt
```

#### 3. 配置环境变量 (可选)

创建 `.env` 文件或设置环境变量：

```bash
# 密钥模式
SECRET_MODE=user_input  # 或 server_config

# JWT 密钥
JWT_SECRET=your-secret-key

# 模式 B 专用
QQ_SMTP_USER=xxx@qq.com
QQ_SMTP_AUTH_CODE=your-auth-code
QQ_FROM_NAME=My App

# 默认管理员账号
DEFAULT_ADMIN_USERNAME=admin
DEFAULT_ADMIN_PASSWORD=admin123
```

#### 4. 启动后端

```bash
cd backend
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

#### 5. 安装前端依赖

```bash
cd frontend
npm install
```

#### 6. 启动前端

```bash
cd frontend
npm run dev
```

访问 http://localhost:5173

---

### 方式二：生产环境部署

#### 1. 构建前端

```bash
cd frontend
npm install
npm run build
```

构建产物在 `frontend/dist` 目录。

#### 2. 配置 Nginx (推荐)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/time-postman/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 代理
    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### 3. 使用 Gunicorn 运行后端

```bash
cd backend
pip install gunicorn
gunicorn app:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000
```

#### 4. 使用 systemd 管理服务 (Linux)

创建 `/etc/systemd/system/time-postman.service`:

```ini
[Unit]
Description=Time Postman API
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/path/to/time-postman/backend
Environment="PATH=/path/to/venv/bin"
ExecStart=/path/to/venv/bin/gunicorn app:app -w 4 -k uvicorn.workers.UvicornWorker -b 127.0.0.1:8000
Restart=always

[Install]
WantedBy=multi-user.target
```

启动服务：

```bash
sudo systemctl enable time-postman
sudo systemctl start time-postman
```

---

### 方式三：Docker 部署

#### 1. 构建镜像

项目根目录创建 `Dockerfile`:

```dockerfile
# 前端构建
FROM node:18-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# 后端
FROM python:3.11-slim
WORKDIR /app

# 安装后端依赖
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# 复制后端代码
COPY backend/ ./

# 复制前端构建产物
COPY --from=frontend-build /app/frontend/dist ./static

# 创建数据目录
RUN mkdir -p /app/data/uploads

EXPOSE 8000

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### 2. 构建并运行

```bash
docker build -t time-postman .
docker run -d -p 8000:8000 -v $(pwd)/data:/app/data time-postman
```

---

## 默认账号

首次启动时自动创建默认管理员账号：
- 用户名: `admin`
- 密码: `admin123`

**重要：** 首次登录后请立即修改密码！

## 目录结构

```
backend/
├── app.py          # FastAPI 入口
├── scheduler.py    # APScheduler 定时任务
├── mailer.py       # SMTP 发送实现
├── auth.py         # JWT 认证
├── storage.py      # JSON 数据持久化
├── config.py       # 配置
├── requirements.txt
└── data/
    ├── users.json
    ├── accounts.json
    ├── tasks.json
    ├── runs.json
    ├── files.json
    └── uploads/

frontend/
├── src/
│   ├── api/        # API 服务
│   ├── contexts/   # React Context
│   ├── pages/      # 页面组件
│   └── main.tsx
├── dist/           # 构建产物
└── package.json
```

## API 接口

### 认证
- `POST /api/login` - 登录获取 JWT
- `POST /api/change-password` - 修改密码

### 任务
- `GET /api/tasks` - 获取所有任务
- `POST /api/tasks` - 创建任务
- `PUT /api/tasks/{id}` - 更新任务
- `DELETE /api/tasks/{id}` - 删除任务
- `POST /api/tasks/{id}/enable` - 启用任务
- `POST /api/tasks/{id}/disable` - 停用任务
- `POST /api/tasks/{id}/run-once` - 立即执行
- `GET /api/tasks/{id}/runs` - 获取执行记录

### 邮件发送
- `POST /api/send-email` - 立即发送邮件

### 账号 (仅 user_input 模式)
- `GET /api/accounts` - 获取所有账号
- `POST /api/accounts` - 创建账号
- `PUT /api/accounts/{id}` - 更新账号
- `DELETE /api/accounts/{id}` - 删除账号
- `POST /api/accounts/{id}/test` - 测试连接

### 文件
- `POST /api/upload` - 上传文件
- `GET /api/files/{id}` - 下载文件

### 模板
- `GET /api/templates` - 获取所有模板
- `POST /api/templates` - 创建模板
- `PUT /api/templates/{id}` - 更新模板
- `DELETE /api/templates/{id}` - 删除模板

### 队列
- `GET /api/queue` - 获取发送队列
- `POST /api/queue/{id}/cancel` - 取消发送
- `DELETE /api/queue/{id}` - 删除队列项

### 批量排期
- `POST /api/bulk/commit` - 提交批量排期

## 技术栈

**后端:**
- FastAPI
- APScheduler
- python-jose (JWT)
- passlib (bcrypt)

**前端:**
- React + TypeScript
- Vite
- Tailwind CSS
- React Router

## 设计风格

Apple / iOS 风格极简设计：
- 大留白、轻字体
- 毛玻璃效果 (backdrop-blur)
- 黑白为主 + 粉色点缀
- 柔和阴影
- 移动端优先

## 常见问题

### Q: 如何获取QQ邮箱授权码？
登录 mail.qq.com → 设置 → 账户 → 开启SMTP服务 → 生成授权码

### Q: 邮件发送失败怎么办？
检查邮箱账号配置是否正确，确认授权码有效，查看发送队列中的错误信息。

### Q: 如何修改已创建的任务？
在任务列表中点击「编辑」按钮，修改后保存即可。

### Q: 批量排期和循环任务有什么区别？
批量排期适合一次性安排多天不同的邮件内容；循环任务适合定期发送相同内容的邮件。

## License

MIT
