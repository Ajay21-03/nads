# NADS Deployment Guide
## Network Anomaly Detection System — Full Stack Deployment

---

## Overview

The project has two parts to deploy:

| Part | Tech | Recommended Host |
|------|------|-----------------|
| Frontend (React + Vite) | Static files | Vercel / Netlify / Nginx |
| Backend (Spring Boot Java 17) | JAR / Docker | Railway / Render / VPS |

---

## Option A — Quickest: Vercel (Frontend) + Railway (Backend)

### Step 1 — Build the Frontend

```bash
cd quidditch-net/frontend
npm install
npm run build
```

This creates a `dist/` folder with your static site.

Set the backend URL before building. Create `.env.production` inside `frontend/`:

```env
VITE_API_URL=https://your-backend.railway.app
```

Then update `vite.config.js` — add the `build` base and env variable:

```js
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, '')
        }
      }
    }
  }
})
```

---

### Step 2 — Deploy Frontend to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repo **or** drag-drop the `frontend/` folder
3. Set these build settings:
   - **Framework**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add environment variable:
   - `VITE_API_URL` = `https://your-backend-url.railway.app`
5. Click **Deploy**

Your frontend URL will be something like `https://nads.vercel.app`

---

### Step 3 — Build the Backend JAR

```bash
cd quidditch-net/backend
mvn clean package -DskipTests
```

This creates `target/quidditch-net-defense-1.0.0.jar`

---

### Step 4 — Deploy Backend to Railway

1. Go to [railway.app](https://railway.app) → **New Project → Deploy from GitHub**
2. Push your project to GitHub first, or use the Railway CLI:

```bash
npm install -g @railway/cli
railway login
cd quidditch-net/backend
railway init
railway up
```

3. Set these environment variables in Railway dashboard:

```
SERVER_PORT=8080
APP_UPLOAD_DIR=/tmp/uploads
APP_TSHARK_PATH=tshark
APP_CORS_ALLOWED_ORIGINS=https://nads.vercel.app
```

4. Railway auto-detects the Maven project and runs it.

**Note:** TShark won't be available on Railway by default. The app automatically falls back to simulation mode — real PCAP analysis requires a VPS (see Option B).

---

## Option B — Full Control: VPS (DigitalOcean / AWS EC2 / Hetzner)

This is the **recommended option** if you need real TShark PCAP analysis.

### Prerequisites on the server

```bash
# Update packages
sudo apt update && sudo apt upgrade -y

# Install Java 17
sudo apt install -y openjdk-17-jdk

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Maven
sudo apt install -y maven

# Install TShark (for real PCAP analysis)
sudo apt install -y tshark
sudo usermod -aG wireshark $USER

# Install Nginx (to serve frontend + reverse proxy)
sudo apt install -y nginx

# Install Certbot for HTTPS
sudo apt install -y certbot python3-certbot-nginx
```

---

### Step 1 — Clone and build on server

```bash
# Upload your project (from local machine)
scp -r quidditch-net/ user@your-server-ip:~/

# SSH into server
ssh user@your-server-ip
cd ~/quidditch-net
```

**Build backend:**
```bash
cd backend
mvn clean package -DskipTests
```

**Build frontend:**
```bash
cd ../frontend
npm install
npm run build
```

---

### Step 2 — Configure backend for production

Edit `backend/src/main/resources/application.properties`:

```properties
server.port=8080

spring.autoconfigure.exclude=\
  org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration,\
  org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration,\
  org.springframework.boot.autoconfigure.jdbc.DataSourceTransactionManagerAutoConfiguration

spring.servlet.multipart.max-file-size=500MB
spring.servlet.multipart.max-request-size=500MB

app.upload.dir=/var/nads/uploads
app.tshark.path=/usr/bin/tshark
app.cors.allowed-origins=https://yourdomain.com
```

Create the upload directory:
```bash
sudo mkdir -p /var/nads/uploads
sudo chown $USER:$USER /var/nads/uploads
```

---

### Step 3 — Run backend as a system service

Create a systemd service so it starts automatically:

```bash
sudo nano /etc/systemd/system/nads-backend.service
```

Paste this content:

```ini
[Unit]
Description=NADS Spring Boot Backend
After=network.target

[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/quidditch-net/backend
ExecStart=/usr/bin/java -jar target/quidditch-net-defense-1.0.0.jar
SuccessExitStatus=143
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Enable and start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable nads-backend
sudo systemctl start nads-backend

# Check it's running
sudo systemctl status nads-backend
# View logs
sudo journalctl -u nads-backend -f
```

---

### Step 4 — Configure Nginx

Copy frontend build to web root:

```bash
sudo cp -r ~/quidditch-net/frontend/dist/* /var/www/html/
```

Create Nginx config:

```bash
sudo nano /etc/nginx/sites-available/nads
```

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Serve React frontend
    root /var/www/html;
    index index.html;

    # React Router — serve index.html for all routes
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API calls to Spring Boot
    location /api/ {
        proxy_pass         http://localhost:8080/;
        proxy_http_version 1.1;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;

        # Large file uploads
        client_max_body_size 500M;
        proxy_read_timeout   300s;
        proxy_send_timeout   300s;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/nads /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

### Step 5 — Enable HTTPS with Let's Encrypt

```bash
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

Follow the prompts. Certbot automatically edits your Nginx config for HTTPS and sets up auto-renewal.

---

### Step 6 — Update CORS for production

After you have your domain, update the backend:

```bash
sudo nano ~/quidditch-net/backend/src/main/resources/application.properties
# Change: app.cors.allowed-origins=https://yourdomain.com

# Rebuild
cd ~/quidditch-net/backend
mvn clean package -DskipTests

# Restart service
sudo systemctl restart nads-backend
```

---

## Option C — Docker (Easiest Reproducible Deploy)

### Create `backend/Dockerfile`

```dockerfile
FROM eclipse-temurin:17-jdk-alpine AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN apk add --no-cache maven && mvn clean package -DskipTests

FROM eclipse-temurin:17-jre-alpine
RUN apk add --no-cache tshark
WORKDIR /app
COPY --from=build /app/target/quidditch-net-defense-1.0.0.jar app.jar
RUN mkdir -p /var/nads/uploads
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

### Create `frontend/Dockerfile`

```dockerfile
FROM node:18-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

### Create `frontend/nginx.conf`

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://backend:8080/;
        client_max_body_size 500M;
    }
}
```

### Create root `docker-compose.yml`

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    container_name: nads-backend
    ports:
      - "8080:8080"
    environment:
      - APP_UPLOAD_DIR=/var/nads/uploads
      - APP_TSHARK_PATH=/usr/bin/tshark
      - APP_CORS_ALLOWED_ORIGINS=http://localhost
    volumes:
      - uploads:/var/nads/uploads
    restart: unless-stopped

  frontend:
    build: ./frontend
    container_name: nads-frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  uploads:
```

### Run with Docker Compose

```bash
# Build and start everything
docker-compose up --build -d

# Check logs
docker-compose logs -f

# Stop
docker-compose down
```

---

## Environment Variable Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `SERVER_PORT` | `8080` | Backend port |
| `APP_UPLOAD_DIR` | `./uploads` | Where uploaded files are stored |
| `APP_TSHARK_PATH` | `tshark` | Path to TShark binary |
| `APP_CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Frontend URL for CORS |
| `SPRING_SERVLET_MULTIPART_MAX_FILE_SIZE` | `500MB` | Max upload size |
| `VITE_API_URL` | _(proxy)_ | Backend URL for production frontend |

---

## Quick Troubleshooting

**Frontend shows blank page after deploy**
→ Make sure Nginx has `try_files $uri $uri/ /index.html` — required for React Router.

**API calls return 404**
→ Check the `/api/` proxy block in Nginx is forwarding correctly to `:8080`.

**File uploads fail with 413 error**
→ Add `client_max_body_size 500M` to Nginx config and restart.

**CORS errors in browser console**
→ Update `app.cors.allowed-origins` in `application.properties` to match your exact frontend URL (no trailing slash).

**TShark not found — simulation mode**
→ Install with `sudo apt install tshark` and set `app.tshark.path=/usr/bin/tshark`. The app works without it using deterministic simulation.

**Backend service won't start**
→ Run `sudo journalctl -u nads-backend -n 50` to see the last 50 log lines.

---

## Recommended Stack by Use Case

| Use Case | Frontend | Backend | Cost |
|----------|----------|---------|------|
| Demo / testing | Vercel (free) | Railway (free tier) | $0 |
| Real PCAP analysis | VPS Nginx | VPS systemd | ~$6/mo (Hetzner CX21) |
| Team / production | Vercel | Docker on VPS | ~$10/mo |
| Full control | Docker | Docker Compose | ~$6–20/mo |
