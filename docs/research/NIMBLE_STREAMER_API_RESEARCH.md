# Nimble Streamer API Research

**Research Date:** October 16, 2025
**Purpose:** Evaluate Nimble Streamer HTTP API capabilities for programmatic configuration management

---

## Executive Summary

Nimble Streamer has a **two-tier API architecture** with significant limitations by design:
- **Native API** (free): Runtime monitoring & control, NON-persistent operations
- **WMSPanel API** (paid subscription): Persistent configuration management
- **Configuration Files**: Direct JSON manipulation + reload API (free but undocumented)

**Key Finding:** Native API is intentionally limited - persistent configuration requires WMSPanel subscription or direct file manipulation.

---

## 1. Native API Capabilities (Port 8082, Free)

### 1.1 Server Monitoring & Status ✅

**Available Endpoints:**
```bash
GET /manage/server_status?token=SECRET
# Returns: connections, transmission speed, CPU, memory, cache metrics

GET /manage/live_streams_status?token=SECRET
# Returns: all active streams with app/stream names, bandwidth, resolution, codecs, protocols

GET /manage/sessions?token=SECRET
# Returns: active viewer sessions with detailed client information
```

**Use Cases:**
- Real-time monitoring dashboards
- Performance metrics tracking
- Active stream monitoring
- Client session analytics

### 1.2 Configuration Reload (Without Restart) ✅

**Available Endpoints:**
```bash
POST /manage/reload_config?token=SECRET
# Reloads rules.conf (routes, applications, streams) without service restart
# Added in version 3.5.2-1 (October 2018)

POST /manage/reload_config?drm=true&token=SECRET
# Reloads DRM configuration from /etc/nimble/drm.conf

POST /manage/reload_ssl_certificates?token=SECRET
# Reloads SSL certificates without restart

POST /manage/sync_panel_settings?token=SECRET
# Forces configuration sync from WMSPanel (if registered)
```

**Critical Feature:** Hot-reload capability enables zero-downtime configuration updates.

### 1.3 RTMP Stream Re-publishing ⚠️ (NON-PERSISTENT)

**Available Endpoints:**
```bash
GET /manage/rtmp_settings?token=SECRET
# Returns: RTMP configuration including ABR stream settings

GET /manage/rtmp/republish?token=SECRET
# Lists RTMP re-publishing rules created via API

GET /manage/rtmp/republish/{id}?token=SECRET
# Gets specific rule details

POST /manage/rtmp/republish?token=SECRET
# Creates new re-publishing rule
# Body: {
#   "src_app": "live",
#   "src_stream": "stream1",
#   "dest_addr": "192.168.1.100",
#   "dest_port": 1935,
#   "dest_app": "remote",
#   "dest_stream": "stream1"
# }
# Auth types: NONE, NIMBLE, AKAMAI, LIMELIGHT, PERISCOPE

DELETE /manage/rtmp/republish/{id}?token=SECRET
# Removes specific rule
```

**⚠️ CRITICAL LIMITATION:** Re-publishing rules via native API are **NOT persistent** and reset on config reload.

### 1.4 Session Management ✅

**Available Endpoints:**
```bash
POST /manage/sessions/delete?token=SECRET
# Terminates specific client sessions
# Body: {"data": ["session_id_1", "session_id_2"]}
```

**Use Cases:**
- Kick abusive clients
- Force session termination
- Emergency bandwidth management

### 1.5 API Authentication

**Configuration:** `/etc/nimble/nimble.conf`
```ini
management_listen_interfaces = 127.0.0.1  # IP addresses accepting API requests
management_port = 8082                     # API port (default 8082)
management_token = your_secret_token       # API password
```

**Request Format:**
```bash
curl "http://nimble-server:8082/manage/server_status?token=your_secret_token"
```

---

## 2. What CANNOT Be Done via Native API ❌

### 2.1 Application Management ❌
- **Cannot** create/delete RTMP applications persistently
- **Cannot** configure application-level settings (authentication, chunk size)
- **Cannot** modify apps array in rules.conf
- **Alternative:** Edit `/etc/nimble/rules.conf` directly + reload API

### 2.2 Input Routes Configuration ❌
- **Cannot** define pull routes (RTMP, RTSP, SRT, Icecast sources)
- **Cannot** configure push receivers
- **Cannot** set dynamic stream names for on-demand pulling
- **Cannot** configure idle timeouts for pulled streams
- **Alternative:** Manual rules.conf editing

### 2.3 HLS/DASH Transmuxing ❌
- **Cannot** enable/disable HLS or DASH output for applications
- **Cannot** configure segment duration, chunk count
- **Cannot** set transmuxing protocols per application
- **No direct packaging API** - handled via routes/applications config
- **Alternative:** Configure in rules.conf

### 2.4 ABR Ladder Configuration ❌
- **Cannot** create ABR (Adaptive Bitrate) streams via API
- **Cannot** define bitrate ladders programmatically
- **Cannot** map single-bitrate streams to ABR variants
- **Can only READ** ABR config via `GET /manage/rtmp_settings`
- **Alternative:** WMSPanel UI or manual rules.conf editing

### 2.5 DRM Settings ❌
- **Cannot** configure Widevine, FairPlay, PlayReady via API
- **Cannot** modify /etc/nimble/drm.conf programmatically
- **Can only RELOAD** existing DRM config via API
- **Alternative:** Manual file editing

### 2.6 Global Settings ❌
- **Cannot** change ports (RTMP, HTTP, management)
- **Cannot** modify network interfaces
- **Cannot** configure SSL/TLS settings
- **Cannot** adjust resource limits (memory, connections)
- **All require:** nimble.conf editing + service restart

---

## 3. WMSPanel API (Paid Subscription Required)

### 3.1 Overview
**WMSPanel Control API** provides persistent configuration management through cloud service.

**Base URL:** `https://api.wmspanel.com/v1`

**Authentication:** Query parameters in all requests
```bash
?client_id=[your_client_id]&api_key=[your_api_key]
```

### 3.2 Available Endpoints

**Server Management:**
```bash
GET https://api.wmspanel.com/v1/servers?client_id=X&api_key=Y
# List all registered servers

DELETE https://api.wmspanel.com/v1/server/{server_id}?client_id=X&api_key=Y
# Remove server from management
```

**Routes (Applications) Management:**
```bash
GET /v1/routes?client_id=X&api_key=Y
# List all routes

GET /v1/routes/{route_id}?client_id=X&api_key=Y
# Get route details

POST /v1/routes?client_id=X&api_key=Y
# Create new route
# Body: {"name": "MyApp", "path": "/live"}

PUT /v1/routes/{route_id}?client_id=X&api_key=Y
# Update route configuration

DELETE /v1/routes/{route_id}?client_id=X&api_key=Y
# Delete route
```

**Push API Control:**
```bash
POST /v1/push_api_settings?client_id=X&api_key=Y
PUT /v1/push_api_settings/{id}?client_id=X&api_key=Y
DELETE /v1/push_api_settings/{id}?client_id=X&api_key=Y
```

### 3.3 Business Model
- **Nimble Streamer Software:** FREE to use
- **WMSPanel Management Platform:** PAID subscription (after trial period)
- **API Control:** Requires active WMSPanel subscription

**Why This Exists:** Persistent configuration APIs are monetized through WMSPanel service.

---

## 4. Configuration File Management (Free Alternative)

### 4.1 Configuration File Architecture

**Files:**
```
/etc/nimble/nimble.conf    # General settings (requires restart to apply)
/etc/nimble/rules.conf     # Routes, apps, streams (reloadable via API)
/etc/nimble/drm.conf       # DRM settings (reloadable via API)
```

### 4.2 rules.conf Structure (JSON Format)

**Example Configuration:**
```json
{
  "Routes": [
    {
      "host": "example.com",
      "path": "/vod",
      "origin": "file:///var/media",
      "protocols": ["HLS", "DASH"]
    }
  ],
  "RTMP": {
    "interfaces": ["0.0.0.0:1935"],
    "login": "user",
    "password": "pass",
    "duration": 5,
    "chunk_count": 4,
    "protocols": ["HLS", "RTMP", "DASH", "SLDP"],
    "apps": [
      {
        "app_name": "live",
        "abr_settings": [
          {
            "abr_app": "live",
            "abr_stream": "master",
            "streams": [
              {"app": "live", "stream": "720p"},
              {"app": "live", "stream": "480p"},
              {"app": "live", "stream": "360p"}
            ]
          }
        ]
      }
    ]
  }
}
```

### 4.3 Programmatic Configuration Workflow

**Step 1: Generate Configuration**
```javascript
const config = {
  RTMP: {
    interfaces: ["0.0.0.0:1935"],
    protocols: ["HLS", "RTMP", "DASH"],
    apps: [
      {
        app_name: "live",
        abr_settings: [
          {
            abr_app: "live",
            abr_stream: "master",
            streams: [
              { app: "live", stream: "1080p" },
              { app: "live", stream: "720p" },
              { app: "live", stream: "480p" }
            ]
          }
        ]
      }
    ]
  }
};
```

**Step 2: Write via SSH/SCP**
```bash
# Upload new configuration
scp rules.conf nimble-manager@nimble-server:/etc/nimble/rules.conf

# Or use SSH commands
ssh nimble-manager@nimble-server "cat > /etc/nimble/rules.conf" < rules.conf
```

**Step 3: Reload via HTTP API**
```bash
curl -X POST "http://nimble-server:8082/manage/reload_config?token=SECRET"
```

**Step 4: Verify Changes**
```bash
curl "http://nimble-server:8082/manage/rtmp_settings?token=SECRET"
```

### 4.4 Limitations
- ⚠️ **No official rules.conf syntax documentation**
- ⚠️ **Reverse engineering required** (configure via WMSPanel, export rules.conf)
- ⚠️ **Manual schema management**
- ⚠️ **Risk of breaking changes** between Nimble versions

### 4.5 Community Tools

**GitHub Examples:**
- [azrilnazli/nimble](https://github.com/azrilnazli/nimble) - Configuration examples
- [vsperson/nimble_conf](https://github.com/vsperson/nimble_conf) - rules.conf templates
- [rjrivero/docker-nimble](https://github.com/rjrivero/docker-nimble) - Dockerized setup

**nimble_regutil Tool:**
```bash
# Command-line config sync with WMSPanel
sudo /usr/bin/nimble_regutil \
  -u admin@account.com \
  -p password \
  --apply-rules-conf
```

---

## 5. Capability Matrix

| Feature | Native API | WMSPanel API | Config Files |
|---------|------------|--------------|--------------|
| **Application Management** | ❌ (read-only) | ✅ (via routes) | ✅ (manual) |
| **Input Routes (Pull/Push)** | ❌ | ✅ | ✅ (manual) |
| **HLS/DASH Packaging** | ❌ (read-only) | ✅ (via routes) | ✅ (manual) |
| **ABR Ladder Setup** | ❌ (read-only) | ✅ (UI-based) | ✅ (manual) |
| **DRM Configuration** | ⚠️ (reload only) | ✅ | ✅ (manual) |
| **Global Settings** | ❌ | ❌ | ⚠️ (requires restart) |
| **Runtime Control** | ✅ | ✅ | ❌ |
| **Session Management** | ✅ | ❌ | ❌ |
| **Status Monitoring** | ✅ | ✅ | ❌ |
| **Persistence** | ❌ | ✅ | ✅ |
| **Cost** | FREE | PAID | FREE |

---

## 6. Recommended Implementation Approach

### Option A: Hybrid SSH + Native API (Free)

**Architecture:**
```
Management App
    ↓
SSH/SCP → Edit /etc/nimble/rules.conf
    ↓
HTTP API → POST /manage/reload_config
    ↓
HTTP API → GET /manage/server_status (verify)
```

**Advantages:**
- ✅ Free (no WMSPanel subscription)
- ✅ Full control over configuration
- ✅ Zero-downtime hot-reload
- ✅ Can be automated

**Disadvantages:**
- ⚠️ Requires SSH access
- ⚠️ Undocumented rules.conf schema
- ⚠️ Manual schema management
- ⚠️ Version compatibility risks

**Implementation Components:**
1. **SSH Service** - Connect and transfer files
2. **Config Generator** - Generate valid rules.conf JSON
3. **HTTP API Client** - Reload and monitor
4. **Backup System** - Config versioning and rollback

### Option B: WMSPanel Subscription (Paid)

**Architecture:**
```
Management App
    ↓
WMSPanel API → CRUD operations
    ↓
WMSPanel Cloud → Push to Nimble Servers
    ↓
Automatic sync and reload
```

**Advantages:**
- ✅ Official API support
- ✅ Documented endpoints
- ✅ Multi-server management
- ✅ No SSH required
- ✅ Automatic sync

**Disadvantages:**
- ❌ Ongoing subscription cost
- ❌ Vendor dependency
- ❌ Cloud dependency

### Option C: Nimble Native API Only (Limited)

**Use Cases:**
- Read-only monitoring dashboards
- Session management
- Status tracking
- Temporary re-publishing rules

**Not Suitable For:**
- Persistent configuration management
- Application/route CRUD
- ABR setup
- DRM configuration

---

## 7. Required Setup on Nimble Server

### 7.1 Enable HTTP API

**Edit `/etc/nimble/nimble.conf`:**
```ini
# Allow management from specific IP
management_listen_interfaces = YOUR_MANAGEMENT_APP_IP

# API port
management_port = 8082

# API authentication token
management_token = YOUR_SECURE_TOKEN_HERE
```

### 7.2 Configure SSH Access (for Option A)

**Create service account:**
```bash
# Create user
sudo useradd -m -s /bin/bash nimble-manager

# Add to nimble group
sudo usermod -aG nimble nimble-manager

# Set permissions on config directory
sudo chmod 775 /etc/nimble
sudo chown -R nimble:nimble /etc/nimble
```

**Set up SSH key authentication:**
```bash
# On management server, generate key
ssh-keygen -t ed25519 -C "nimble-manager@kailasa-live"

# Copy public key to Nimble server
ssh-copy-id nimble-manager@nimble-server

# Test connection
ssh nimble-manager@nimble-server "ls -la /etc/nimble"
```

### 7.3 Firewall Configuration

```bash
# Allow HTTP API
sudo ufw allow 8082/tcp

# Allow RTMP
sudo ufw allow 1935/tcp

# Allow HLS/HTTP
sudo ufw allow 8085/tcp

# Allow SSH (if using config file approach)
sudo ufw allow 22/tcp
```

### 7.4 Restart Nimble

```bash
sudo systemctl restart nimble
sudo systemctl enable nimble
sudo systemctl status nimble
```

---

## 8. API Limitations Summary

### Native API: What You Get
✅ Real-time monitoring
✅ Session management
✅ Hot-reload capability
✅ Temporary re-publishing rules
✅ Status and statistics

### Native API: What You Don't Get
❌ Persistent configuration management
❌ Application CRUD operations
❌ Route configuration
❌ ABR ladder setup
❌ DRM configuration
❌ Global settings changes

### Why These Limitations Exist
The API restrictions are a **business model feature**, not a technical limitation. Nimble Streamer software is free, but advanced configuration management is monetized through WMSPanel subscription.

---

## 9. Official Documentation Sources

- **Native API Reference:** https://softvelum.com/nimble/api/
- **WMSPanel API Reference:** https://wmspanel.com/api_info
- **Configuration Parameters:** https://softvelum.com/nimble/param/
- **Routes Control API Blog:** https://blog.wmspanel.com/2015/03/nimble-streamer-routes-control-api.html

---

## 10. Conclusion

**For KAILASA Live Platform:**

**Recommended Approach:** Option A (SSH + Native API)
- Free solution with full control
- Suitable for self-hosted infrastructure
- Requires SSH access but no ongoing costs
- Can implement complete configuration management

**Implementation Estimate:** 8-10 hours
- SSH service integration: 2-3 hours
- Config generator and validator: 3-4 hours
- HTTP API client: 1-2 hours
- Testing and error handling: 2-3 hours

**Alternative:** If budget allows and multi-server management is needed, WMSPanel subscription provides official API with less maintenance burden.

---

**Document Version:** 1.0
**Last Updated:** October 16, 2025
**Research By:** KAILASA Live Development Team
