# 🧩 Self-Hosted Streaming Platform — Architecture Summary (Nimble Streamer + Custom Management Layer)

## 1. Overview

We explored how **Softvelum Nimble Streamer** and **WMSPanel** interact and how to build a **fully self-hosted live streaming control system** independent of WMSPanel.

Nimble Streamer is the core media server.
WMSPanel is Softvelum’s commercial cloud panel used for configuration, orchestration, and analytics.

Your goal:

> Run Nimble Streamer independently, disable WMSPanel sync, and build your own **custom configuration management application** (similar to WMSPanel) for controlling live applications, pull/push rules, and security policies.

---

## 2. How WMSPanel Works (Background)

When connected, each Nimble instance runs a small **agent (`nimble-agent`)** that:

* Authenticates with WMSPanel.
* Pulls config (apps, routes, pull/republish rules) from the cloud.
* Writes them to local `rules.conf` / `nimble.conf`.
* Triggers a reload of the Nimble process.

Essentially, **WMSPanel = remote orchestrator + analytics + UI**.
All actual configuration lives in those `.conf` files on the server.

---

## 3. Configuration Management Options

| Approach                          | Description                                                                                                                        | Pros                                                               | Cons                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| **A. Direct config file editing** | You generate/modify `/etc/nimble/nimble.conf` and `/etc/nimble/rules.conf`, then reload Nimble.                                    | Full control, all features accessible, persistent settings.        | High risk of misconfig; need to handle syntax and reload logic yourself. |
| **B. HTTP Management API**        | Enable Nimble’s internal management interface (default port `8082`) and call REST endpoints.                                       | Safe (read-only and limited write), real-time status, no restarts. | Limited configuration scope; can’t create new applications or routes.    |
| **C. Hybrid (Recommended)**       | Store desired config in your DB → generate `.conf` templates → write to `/etc/nimble` → call API to reload → monitor via HTTP API. | Combines safety of API + flexibility of direct config.             | Slightly more implementation effort.                                     |

You chose **Option B → Hybrid Path**, meaning:

> Use the HTTP API for monitoring and lightweight control, while keeping the ability to generate configs for persistent changes.

---

## 4. HTTP API Capabilities & Limitations

### ✅ What You Can Do

* Query live streams, publishers, subscribers.
* Monitor bandwidth, sessions, CPU, uptime, license status.
* Start/stop republishing tasks dynamically.
* Reload configuration without restarting the process.

### ❌ What You Cannot Do

* Create new Applications.
* Define permanent Pull/Republish rules.
* Configure transcoding, HLS/DASH packaging, ABR ladders.
* Set security (tokens, geo/IP rules).
* Modify protocol ports or global settings.

> **Summary:** The API is ideal for *runtime control and monitoring*, but not for *persistent provisioning*.

---

## 5. Disabling WMSPanel for Full Independence

To prevent your manual or API-based changes from being overwritten by WMSPanel sync, disable the agent:

```bash
systemctl stop nimble-agent
systemctl disable nimble-agent
# or remove completely
apt remove nimble-agent
```

Nimble will continue working standalone.
Ensure your license is locally cached (activation is stored once fetched).

---

## 6. Architecture for Custom Config Management App

### 🏗️ High-Level Design

```
┌──────────────────────────┐
│  Your Control Panel (UI) │  ← React / Next.js / Vue
└────────────┬─────────────┘
             │
     REST / GraphQL API
             │
┌────────────┴─────────────┐
│   Backend Service (FastAPI / Node) │
│  - Stores config in DB              │
│  - Generates nimble.conf/rules.conf │
│  - Validates via `nimble -checkconfig` │
│  - Reloads Nimble via HTTP API or CLI │
│  - Monitors via Nimble HTTP API     │
└────────────┬─────────────┘
             │
        SSH / Local access
             │
┌────────────┴─────────────┐
│      Nimble Streamer     │
│   (self-hosted instance) │
│   /etc/nimble/*.conf     │
│   HTTP API :8082         │
└──────────────────────────┘
```

### Key Components

| Component                | Function                                                          |
| ------------------------ | ----------------------------------------------------------------- |
| **Frontend UI**          | Manage applications, pull/push rules, and security settings.      |
| **Backend API**          | Stores desired config and translates it into Nimble config files. |
| **File writer / agent**  | Writes `.conf` files and calls reload commands.                   |
| **HTTP API integration** | Fetches stats and live session data directly from Nimble.         |
| **Validation step**      | Run `nimble -checkconfig` before applying to prevent bad reloads. |

---

## 7. WMSPanel Menu Flow (for Reference)

These explain the typical workflow and the order of configuration inside WMSPanel — useful when designing equivalent modules in your own app.

| Order | WMSPanel Menu     | Purpose                                                               |
| ----- | ----------------- | --------------------------------------------------------------------- |
| 1️⃣   | **Application**   | Logical container for streams. Defines protocols, outputs, and rules. |
| 2️⃣   | **Pull Settings** | Ingests live streams from remote sources into your Application.       |
| 3️⃣   | **Republishing**  | Pushes outgoing streams to other servers or platforms.                |

**Flow:**

```
Source (camera/origin) → Pull (ingest) → Application (processing/output) → Republish (distribution)
```

---

## 8. Recommended Development Path

1. **Enable Nimble HTTP API**

   ```ini
   management_listen_interfaces = 0.0.0.0
   management_http_port = 8082
   ```
2. **Disable nimble-agent** to stop WMSPanel sync.
3. **Inspect API docs:** [https://softvelum.com/nimble/api/](https://softvelum.com/nimble/api/)
4. **Design backend schema** for:

   * `applications`
   * `pull_routes`
   * `republish_targets`
5. **Implement CRUD → generate `rules.conf` template.**
6. **Integrate reload command:**

   ```bash
   /usr/bin/nimble -reload
   ```
7. **Add monitoring endpoints** calling Nimble API for stats/health.
8. **Implement validation & rollback** for config errors.
9. **Secure access** with API tokens and RBAC.

---

## 9. Key Learnings and Limitations Summary

| Category                    | Controlled by  | API Coverage                | Comments                        |
| --------------------------- | -------------- | --------------------------- | ------------------------------- |
| **Live Apps & Streams**     | rules.conf     | ❌                           | Must be file-based.             |
| **Pull/Republish Rules**    | rules.conf     | Partial (republish control) | Need config for persistence.    |
| **Monitoring & Stats**      | HTTP API       | ✅                           | Excellent for dashboards.       |
| **Security (WMSAuth, DRM)** | rules.conf     | ❌                           | Not exposed in API.             |
| **Service Reload**          | HTTP API / CLI | ✅                           | Use for safe live updates.      |
| **Agent Conflict**          | nimble-agent   | —                           | Disable to avoid WMS overwrite. |

---

## 10. Example GitHub Section Template

You can drop the following in your repo:

```markdown
### Chosen Stack
- **Media Server:** Softvelum Nimble Streamer (self-hosted)
- **Control Plane:** Custom-built configuration manager
- **Integration Type:** HTTP API (monitoring) + file-based config (provisioning)
- **Status:** WMSPanel agent disabled (standalone mode)

### Next Steps
- Implement backend config generator (Python/FastAPI)
- Add Nimble API-based monitoring dashboard
- Build Application → Pull → Republish workflow
- Support multi-server orchestration via SSH agent
```
