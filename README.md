# ⚡ Quidditch Network Defense System (QNDS)
### Wireless Network Anomaly Detection with Magical Intelligence

---

## 🏆 Overview

QNDS is a full-stack cybersecurity web application that analyzes wireless
network traffic and detects anomalies using a Harry Potter Quidditch-themed
futuristic UI.

```
┌─────────────────────────────────────────────────────────────────┐
│              Quidditch Network Defense System                   │
│                                                                 │
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────────┐   │
│  │  React.js    │   │  Spring Boot │   │  SQLite (Kismet) │   │
│  │  Frontend    │◄──│  Backend     │◄──│  TShark (PCAP)   │   │
│  │  Port 5173   │   │  Port 8080   │   │  Analysis        │   │
│  └──────────────┘   └──────────────┘   └──────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🗂️ Project Structure

```
quidditch-net/
│
├── frontend/                          ← React + Vite
│   ├── src/
│   │   ├── App.jsx                    ← Router + global state
│   │   ├── main.jsx                   ← Entry point
│   │   ├── components/
│   │   │   ├── CustomCursor.jsx       ← Harry on broomstick cursor
│   │   │   ├── StarField.jsx          ← Canvas starfield + nebula
│   │   │   └── QuidditchBalls.jsx     ← Animated Snitch/Quaffle/Bludgers
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx        ← Upload UI (drag & drop)
│   │   │   ├── LandingPage.module.css
│   │   │   ├── Dashboard.jsx          ← Full analysis dashboard
│   │   │   └── Dashboard.module.css
│   │   ├── utils/
│   │   │   └── mockData.js            ← Demo data generator
│   │   └── styles/
│   │       └── global.css             ← CSS variables + global styles
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
└── backend/                           ← Spring Boot 3 (Java 17)
    ├── pom.xml
    └── src/main/java/com/qnds/
        ├── QNDSApplication.java        ← @SpringBootApplication
        ├── config/
        │   └── CorsConfig.java         ← CORS setup
        ├── controller/
        │   └── AnalysisController.java ← REST: /upload /analyze /results
        ├── model/
        │   ├── AnalysisResult.java     ← Full result DTO
        │   └── UploadResponse.java
        └── service/
            ├── PcapAnalysisService.java    ← TShark integration
            ├── KismetAnalysisService.java  ← SQLite .kismet reader
            ├── CorrelationEngine.java      ← Multi-source rule engine
            ├── AnalysisOrchestrator.java   ← Master coordinator
            └── FileStorageService.java     ← Upload handling
```

---

## 🚀 Quick Start

### Prerequisites

| Tool        | Version  | Required For          |
|-------------|----------|-----------------------|
| Node.js     | ≥ 18     | Frontend              |
| Java        | ≥ 17     | Backend               |
| Maven       | ≥ 3.8    | Backend build         |
| TShark      | any      | PCAP analysis (opt.)  |

Install TShark (optional but recommended):
```bash
# Ubuntu/Debian
sudo apt-get install tshark

# macOS
brew install wireshark

# Windows
# Download Wireshark installer — includes TShark
```

---

### 1. Start the Frontend

```bash
cd quidditch-net/frontend
npm install
npm run dev
```
Opens at → **http://localhost:5173**

> **Demo Mode**: If the backend is not running, the frontend automatically
> generates realistic mock analysis data when you click "Cast Analysis Spell".

---

### 2. Start the Backend

```bash
cd quidditch-net/backend
mvn spring-boot:run
```
API available at → **http://localhost:8080**

---

## 🎨 UI Features

### Landing Page
- 🌌 **Animated starfield** — canvas-rendered stars, nebulas, and magic particles
- ⚡ **Harry Potter cursor** — broomstick SVG following your mouse with tilt physics
- 🏆 **Quidditch balls**:
  - 🟡 **Golden Snitch** — fast random movement with wings
  - ⚽ **Quaffle** — slow sinusoidal floating
  - ⚙️ **Bludgers (×2)** — aggressive bouncing with random velocity changes
- 📂 **Drag & drop upload zones** — glow + pulse animations
- 🔮 **Magic loader** — spinning runic circles during analysis

### Dashboard
- 📊 **Stat cards** — animated counters with glow effects
- 🚨 **Alerts panel** — color-coded by risk level, click to expand
- 📈 **Traffic timeline** — Recharts AreaChart (24-hour view)
- 🧩 **Protocol distribution** — PieChart + custom legend bars
- 📡 **Access Point table** — encryption badges, signal strength colors
- 🧠 **Correlation insights** — confidence bars, source tags
- 🔥 **Top talkers** — BarChart with anomaly highlighting
- Tab-based navigation between all sections

---

## 🔌 REST API

### `POST /upload`
Upload `.pcap`/`.pcapng` and/or `.kismet` files.

```bash
curl -X POST http://localhost:8080/upload \
  -F "pcapFile=@capture.pcap" \
  -F "kismetFile=@scan.kismet"
```

Response:
```json
{
  "analysisId": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Files uploaded successfully. Ready to analyze.",
  "pcapUploaded": true,
  "kismetUploaded": true
}
```

---

### `POST /analyze`
Trigger analysis for an uploaded session.

```bash
curl -X POST http://localhost:8080/analyze \
  -H "Content-Type: application/json" \
  -d '{"analysisId": "550e8400-..."}'
```

---

### `GET /results?analysisId=...`
Poll for results.

---

### `GET /health`
Returns service status.

---

## 🧠 Detection Engine

### PCAP Anomalies (via TShark)

| Anomaly        | Threshold                         | Risk   |
|----------------|-----------------------------------|--------|
| Traffic Spike  | > 3× baseline volume              | MEDIUM |
| DNS Flood      | > 100 queries/sec                 | HIGH   |
| ICMP Flood     | > 200 packets/sec                 | MEDIUM |
| Port Scan      | Single IP hitting > 100 ports     | MEDIUM |

### Kismet Anomalies (via SQLite)

| Anomaly         | Detection Method                         | Risk   |
|-----------------|------------------------------------------|--------|
| Rogue AP        | Unknown manufacturer + high signal       | HIGH   |
| Evil Twin       | Same SSID, multiple distinct BSSIDs      | HIGH   |
| Open Network    | Encryption = OPEN or NONE                | LOW    |
| Weak Encryption | Encryption = WEP                         | MEDIUM |
| Device Surge    | Unique device count > 30                 | MEDIUM |

### Correlation Rules

| Rule | Condition                        | Risk     | Confidence |
|------|----------------------------------|----------|------------|
| R1   | Rogue AP + Traffic Spike         | CRITICAL | 87%        |
| R2   | Device Surge + Traffic Spike     | CRITICAL | 91%        |
| R3   | Port Scan + Rogue AP             | HIGH     | 73%        |
| R4   | DNS Flood + Device Surge         | HIGH     | 64%        |
| R5   | Evil Twin detected               | HIGH     | 95%        |
| R6   | Open Network + Port Scan         | MEDIUM   | 68%        |
| R7   | ICMP Flood + Traffic Spike       | HIGH     | 82%        |

### Risk Scoring

```
Alert contribution:  CRITICAL=25pts  HIGH=15pts  MEDIUM=8pts  LOW=3pts
Correlation bonus:   CRITICAL=10pts  HIGH=5pts   MEDIUM=2pts
Max score: 100
```

---

## ⚙️ Configuration

Edit `backend/src/main/resources/application.properties`:

```properties
# TShark binary location (if not in PATH)
app.tshark.path=/usr/bin/tshark

# Upload directory
app.upload.dir=./uploads

# CORS origins
app.cors.allowed-origins=http://localhost:5173,https://yourdomain.com

# File size limits
spring.servlet.multipart.max-file-size=500MB
```

---

## 🔒 Security Notes

- File type validation on all uploads (extension whitelist)
- Path traversal protection in FileStorageService
- Auto-cleanup of uploaded files after 30 minutes
- In-memory session storage (no database required for results)
- CORS configured to allowed origins only

---

## 🧪 Testing with Sample Files

No Wireshark/Kismet files? Use these open datasets:
- **PCAP**: https://wiki.wireshark.org/SampleCaptures
- **Kismet**: Export from any Kismet 2020+ scan (produces `.kismet` SQLite file)

Or just click "Cast Analysis Spell" without uploading — demo mode generates
a realistic full analysis with all anomaly types.

---

## 📦 Build for Production

```bash
# Frontend build
cd frontend && npm run build   # outputs to frontend/dist/

# Backend JAR
cd backend && mvn clean package
java -jar target/quidditch-net-defense-1.0.0.jar
```

Serve `frontend/dist/` from a static host (Nginx, Vercel, S3) and
point `VITE_API_URL` to your backend URL.

---

*⚡ Mischief Managed.*
