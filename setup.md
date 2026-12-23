# Local Setup Guide — AWS ToDo List Project

This guide explains how to clone, configure, and run the entire **AWS ToDo List** microservices stack locally using Docker Compose and React.

---

## 1. Prerequisites

| Tool | Purpose | Notes |
|---|---|---|
| **Docker & Docker Compose v2** | Runs MySQL 8.0, Redis 7.2, Zookeeper, Kafka 3.5, AKHQ, 5 Spring Boot 3.4 (Java 21) services, and the Python/Flask AI service | No local Java/Maven or Python installation is required when running via Docker |
| **Node.js (v18+ or v20 LTS) & npm** | Runs the React frontend (`todolist-frontend/`) | Uses **Create React App (`react-scripts` 5.0.1)** — not Vite |
| **Git** | Clone repository | On Windows, ensure `todolist-database/redis-init.sh` uses **LF** line endings (not CRLF) |

> **Stack note:** All backend services share a **MySQL 8** database (`aws_todolist_database`), **Redis 7**, and **Apache Kafka 3.5** (not PostgreSQL).

---

## 2. Quick Start (3 Steps)

### Step 1: Configure environment variables

Copy the environment template at the repository root:

```bash
cp .env.example .env
```

The default values in `.env.example` are ready for local Docker Compose development (`DB_*`, `REDIS_*`, `KAFKA_BOOTSTRAP_SERVERS`, and a valid Base64 dev `JWT_SECRET`).

*(Optional)* If you want to customize the frontend API URL or Google OAuth Client ID:

```bash
cp todolist-frontend/.env.example todolist-frontend/.env
```

*(Linux/macOS only)* Make sure the Redis seed script is executable:

```bash
chmod +x todolist-database/redis-init.sh
```

> **Windows note:** Make sure `todolist-database/redis-init.sh` is saved with **LF** line endings (see [infrac/todo1.jpeg](./infrac/todo1.jpeg)), otherwise the Redis container will fail with `: not found`.

---

### Step 2: Start Infrastructure & Backend Services

From the repository root, build and start all containers (MySQL, Redis, Kafka, Zookeeper, AKHQ, 5 Spring Boot services, and the Flask AI service):

```bash
docker compose up --build
```

Run in detached mode if preferred:

```bash
docker compose up -d --build
```

To reset all containers and database volumes cleanly:

```bash
docker compose down -v
docker compose up --build
```

---

### Step 3: Start Frontend

In a new terminal:

```bash
cd todolist-frontend
npm install
npm start
```

The React app will start at **[http://localhost:3000](http://localhost:3000)** and automatically point to API Gateway at `http://localhost:8080/api` (via `REACT_APP_API_BASE_URL || "http://localhost:8080"`).

---

## 3. Environment Variables Reference

### Root `.env` (Required for Local)

| Variable | Default in `.env.example` | Description |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` | Active Spring profile (`dev` or `prod`) |
| `DB_NAME` | `aws_todolist_database` | MySQL database name |
| `DB_URL` | `jdbc:mysql://mysql_db:3306/aws_todolist_database?...` | JDBC URL (`mysql_db` in Docker, `localhost` when running Spring Boot directly on host) |
| `DB_USERNAME` | `root` | MySQL username |
| `DB_PASSWORD` | `todolist_dev_password` | MySQL root/app password |
| `REDIS_HOST` | `redis_cache` | Redis host (`redis_cache` in Docker, `localhost` on host) |
| `REDIS_PORT` | `6379` | Redis port |
| `REDIS_PASSWORD` | *(empty)* | Redis password (empty for local Docker Redis) |
| `KAFKA_BOOTSTRAP_SERVERS` | `kafka_broker:29092` | Kafka bootstrap address (`kafka_broker:29092` inside Docker, `localhost:9092` from host) |
| `JWT_SECRET` | *(sample Base64 dev key)* | **Must be valid Base64** decoding to ≥ 32 bytes for `HmacSHA256`. Generate a real secret with `openssl rand -base64 48` |
| `DOMAIN_FRONTEND` | `http://localhost:3000` | Frontend origin used in OAuth2 callbacks and email verification links |

### Root `.env` (Optional — Extended Features)

| Variable | Used By | Description |
|---|---|---|
| `MAIL_HOST` / `MAIL_PORT` | `notification-service` | SMTP server (defaults to `smtp.gmail.com:587`) |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | `notification-service` | Gmail address and **App Password** for OTP/registration emails |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | `auth-service` | Google OAuth2 credentials for Sign in with Google |
| `GOOGLE_REDIRECT_URI` | `auth-service` | OAuth2 callback URL (local default: `http://localhost:8080/api/auth/login/oauth2/code/google`) |
| `AWS_REGION` / `AWS_S3_BUCKET` | `taskflow-service` | S3 region & bucket name for comment file attachments |
| `AWS_ACCOUNT_ID` | `deploy.ps1` scripts | 12-digit AWS Account ID (only needed when running manual ECS/ECR deploy scripts) |

### Frontend `todolist-frontend/.env` (Optional)

| Variable | Default | Description |
|---|---|---|
| `REACT_APP_API_BASE_URL` | `http://localhost:8080` | Base origin of API Gateway (`/api` is appended automatically if omitted) |
| `REACT_APP_GOOGLE_CLIENT_ID` | *(empty)* | Google OAuth2 Client ID for the frontend Google login button |

---

## 4. Optional Integrations Setup

### A. Gmail App Password (Email OTP / Account Verification)
1. Enable **2-Step Verification** in your Google Account (**Google Account → Security**).
2. Open **App passwords**, create a new password (e.g., `Todolist Local`), and copy the 16-character code.
3. Set `MAIL_USERNAME=<your-email@gmail.com>` and `MAIL_PASSWORD=<app-password>` in `.env`.

### B. Google OAuth 2.0 (Sign in with Google)
1. Go to **Google Cloud Console → APIs & Services → Credentials → Create Credentials → OAuth client ID** (Application type: **Web application**).
2. Add Authorized JavaScript origin: `http://localhost:3000`.
3. Add Authorized redirect URI: `http://localhost:8080/api/auth/login/oauth2/code/google`.
4. Copy the Client ID & Client Secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env` (and optionally `REACT_APP_GOOGLE_CLIENT_ID` in `todolist-frontend/.env`).

### C. AWS S3 Attachments (Task Comments)
`taskflow-service` uses AWS SDK v2 (`S3Client.builder().region(...).build()`) which automatically loads credentials from the default AWS credential chain:
- On **AWS ECS/EC2**: attach an IAM Task Role with `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` permissions on your bucket.
- On **Local**: run `aws configure` (or pass `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` via environment variables — never commit them to Git), and set `AWS_REGION` & `AWS_S3_BUCKET` in `.env`.

---

## 5. Local Service Ports & Swagger UI

| Service | Port | Local URL / Health / Docs |
|---|---|---|
| **Frontend (React CRA)** | `3000` | [http://localhost:3000](http://localhost:3000) |
| **API Gateway** | `8080` | [http://localhost:8080](http://localhost:8080) · Unified Swagger UI: **[http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)** |
| **User Service** | `8081` | [http://localhost:8081/api/user/swagger-ui/index.html](http://localhost:8081/api/user/swagger-ui/index.html) |
| **Taskflow Service** | `8082` | [http://localhost:8082/api/taskflow/swagger-ui/index.html](http://localhost:8082/api/taskflow/swagger-ui/index.html) |
| **Notification Service** | `9998` | [http://localhost:9998/api/notification/swagger-ui/index.html](http://localhost:9998/api/notification/swagger-ui/index.html) |
| **Auth Service** | `9999` | [http://localhost:9999/api/auth/swagger-ui/index.html](http://localhost:9999/api/auth/swagger-ui/index.html) |
| **AI Model Service (Flask)** | `9997` | Health check: [http://localhost:9997/health](http://localhost:9997/health) · Predict via Gateway: `POST /api/model/predict` |
| **AKHQ (Kafka UI)** | `8083` | [http://localhost:8083](http://localhost:8083) |
| **MySQL 8** | `3306` | `localhost:3306` (`aws_todolist_database`) |
| **Redis 7** | `6379` | `localhost:6379` |
| **Kafka / Zookeeper** | `9092` / `2181` | Host Kafka listener: `localhost:9092` |
