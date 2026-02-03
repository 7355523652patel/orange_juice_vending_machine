# Tauri Kiosk App for Raspberry Pi - Complete Guide

This guide shows you how to convert your payment gateway kiosk into a Tauri desktop app that runs on Raspberry Pi.

---

## 📋 **Prerequisites**

### Hardware Requirements
- **Raspberry Pi 4** (4GB+ RAM recommended)
- **Raspberry Pi 3B+** (minimum, 2GB RAM)
- **Touch screen** (optional, for kiosk mode)
- **SD Card** (32GB+ recommended)

### Software Requirements
- **Raspberry Pi OS** (64-bit recommended)
- **Node.js** 18+ and npm
- **Rust** (for building Tauri)

---

## 🎯 **Architecture Overview**

```
┌─────────────────────────────────────────┐
│  Raspberry Pi (Kiosk Mode)              │
│  ┌───────────────────────────────────┐  │
│  │  Tauri App (Fullscreen)           │  │
│  │  ┌─────────────────────────────┐  │  │
│  │  │  Your Kiosk Frontend        │  │  │
│  │  │  (HTML/CSS/JS)              │  │  │
│  │  └─────────────────────────────┘  │  │
│  │  ┌─────────────────────────────┐  │  │
│  │  │  Node.js Backend            │  │  │
│  │  │  (Express + PhonePe)        │  │  │
│  │  └─────────────────────────────┘  │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

---

## 🛠️ **Step 1: Install Tauri in Your Project**

### 1.1 Initialize Tauri

```bash
cd c:\Users\LENOVO\Downloads\payment_gateway_testing
npm install --save-dev @tauri-apps/cli
npm install @tauri-apps/api
```

### 1.2 Create Tauri Configuration

```bash
npx tauri init
```

**Answer the prompts:**
- App name: `Fresh Juice Kiosk`
- Window title: `Fresh Juice Vending Machine`
- Web assets location: `./` (current directory)
- Dev server URL: `http://localhost:3000`
- Frontend dev command: `npm start`
- Frontend build command: (leave empty for now)

This creates a `src-tauri` folder with Rust configuration.

---

## 🔧 **Step 2: Configure Tauri for Kiosk Mode**

Edit `src-tauri/tauri.conf.json`:

```json
{
  "build": {
    "beforeDevCommand": "npm start",
    "beforeBuildCommand": "",
    "devPath": "http://localhost:3000",
    "distDir": "../dist"
  },
  "package": {
    "productName": "fresh-juice-kiosk",
    "version": "1.0.0"
  },
  "tauri": {
    "allowlist": {
      "all": false,
      "shell": {
        "all": false,
        "open": false
      },
      "window": {
        "all": true,
        "close": false,
        "hide": false,
        "show": true,
        "maximize": true,
        "minimize": false,
        "unmaximize": false,
        "unminimize": false,
        "startDragging": false,
        "print": false,
        "setResizable": false,
        "setTitle": false,
        "setFullscreen": true
      }
    },
    "bundle": {
      "active": true,
      "targets": "all",
      "identifier": "com.freshjuice.kiosk",
      "icon": [
        "icons/32x32.png",
        "icons/128x128.png",
        "icons/128x128@2x.png",
        "icons/icon.icns",
        "icons/icon.ico"
      ]
    },
    "security": {
      "csp": null
    },
    "windows": [
      {
        "fullscreen": true,
        "resizable": false,
        "title": "Fresh Juice Vending Machine",
        "width": 1920,
        "height": 1080,
        "decorations": false,
        "alwaysOnTop": true,
        "skipTaskbar": true,
        "center": true
      }
    ]
  }
}
```

**Key Kiosk Settings:**
- `fullscreen: true` - Runs in fullscreen mode
- `decorations: false` - No window borders/title bar
- `alwaysOnTop: true` - Stays on top of other windows
- `skipTaskbar: true` - Doesn't appear in taskbar
- `resizable: false` - User can't resize window

---

## 📦 **Step 3: Restructure Your Project**

### 3.1 Create a Unified Entry Point

Create `src-tauri/src/main.rs` (should already exist):

```rust
#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

use std::process::{Command, Child};
use std::sync::Mutex;

struct AppState {
    backend_process: Mutex<Option<Child>>,
}

fn main() {
    // Start Node.js backend server
    let backend = Command::new("node")
        .arg("server.js")
        .spawn()
        .expect("Failed to start backend server");

    let app_state = AppState {
        backend_process: Mutex::new(Some(backend)),
    };

    tauri::Builder::default()
        .manage(app_state)
        .on_window_event(|event| match event.event() {
            tauri::WindowEvent::CloseRequested { api, .. } => {
                // Prevent window from closing
                api.prevent_close();
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

**What this does:**
- Starts your Node.js backend automatically
- Prevents users from closing the kiosk window
- Manages the backend process lifecycle

### 3.2 Update Package.json

Add Tauri scripts to `package.json`:

```json
{
  "scripts": {
    "start": "node server.js",
    "tauri:dev": "tauri dev",
    "tauri:build": "tauri build",
    "tauri:build:rpi": "tauri build --target aarch64-unknown-linux-gnu"
  }
}
```

---

## 🏗️ **Step 4: Build for Raspberry Pi**

### 4.1 On Your Windows PC (Cross-Compilation)

Install Rust cross-compilation tools:

```bash
# Install Rust (if not already installed)
# Download from: https://rustup.rs/

# Add ARM64 target for RPi
rustup target add aarch64-unknown-linux-gnu

# Install cross-compilation toolchain
cargo install cross
```

### 4.2 Build for RPi

```bash
cd c:\Users\LENOVO\Downloads\payment_gateway_testing
npm run tauri:build:rpi
```

**Output:** `src-tauri/target/aarch64-unknown-linux-gnu/release/fresh-juice-kiosk`

### 4.3 Alternative: Build Directly on RPi

If cross-compilation is complex, build directly on Raspberry Pi:

```bash
# On Raspberry Pi
sudo apt update
sudo apt install -y curl git build-essential libwebkit2gtk-4.0-dev \
    libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev

# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Clone your project
git clone <your-repo-url>
cd payment_gateway_testing

# Install dependencies
npm install

# Build Tauri app
npm run tauri:build
```

---

## 🚀 **Step 5: Deploy to Raspberry Pi**

### 5.1 Transfer Files

**Option A: Using SCP (from Windows)**
```bash
scp -r c:\Users\LENOVO\Downloads\payment_gateway_testing pi@raspberrypi.local:/home/pi/kiosk
```

**Option B: Using USB Drive**
1. Copy project folder to USB
2. Insert USB into RPi
3. Copy to `/home/pi/kiosk`

### 5.2 Install Dependencies on RPi

```bash
ssh pi@raspberrypi.local

cd /home/pi/kiosk
npm install --production
```

### 5.3 Set Environment Variables

Create `/home/pi/kiosk/.env`:

```env
PORT=3000
STRIPE_SECRET_KEY=your_production_key
PHONEPE_MERCHANT_ID=your_merchant_id
PHONEPE_SALT_KEY=your_salt_key
PHONEPE_SALT_INDEX=1
PHONEPE_HOST_URL=https://api.phonepe.com/apis/hermes
```

---

## 🔄 **Step 6: Auto-Start on Boot**

### 6.1 Create Systemd Service

Create `/etc/systemd/system/juice-kiosk.service`:

```ini
[Unit]
Description=Fresh Juice Kiosk
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/kiosk
ExecStart=/home/pi/kiosk/src-tauri/target/release/fresh-juice-kiosk
Restart=always
RestartSec=10
Environment=DISPLAY=:0
Environment=XAUTHORITY=/home/pi/.Xauthority

[Install]
WantedBy=graphical.target
```

### 6.2 Enable Auto-Start

```bash
sudo systemctl daemon-reload
sudo systemctl enable juice-kiosk.service
sudo systemctl start juice-kiosk.service
```

### 6.3 Check Status

```bash
sudo systemctl status juice-kiosk.service
```

---

## 🖥️ **Step 7: Configure Kiosk Mode on RPi**

### 7.1 Disable Screen Blanking

Edit `/etc/lightdm/lightdm.conf`:

```ini
[Seat:*]
xserver-command=X -s 0 -dpms
```

### 7.2 Hide Mouse Cursor

Install unclutter:

```bash
sudo apt install unclutter
```

Add to `/etc/xdg/lxsession/LXDE-pi/autostart`:

```
@unclutter -idle 0.1 -root
```

### 7.3 Auto-Login

```bash
sudo raspi-config
```

Navigate to: **System Options → Boot / Auto Login → Desktop Autologin**

---

## 🎨 **Step 8: Optimize for Touch Screen**

### 8.1 Update CSS for Touch

Add to `kiosk-styles.css`:

```css
/* Touch-friendly buttons */
.btn-primary, .btn-secondary {
    min-height: 60px;
    min-width: 120px;
    font-size: 1.2rem;
    touch-action: manipulation;
}

/* Prevent text selection */
* {
    -webkit-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
}

/* Larger tap targets */
.product-card {
    min-height: 200px;
    cursor: pointer;
}
```

### 8.2 Add Touch Event Handling

Update `kiosk-script.js`:

```javascript
// Add touch feedback
document.querySelectorAll('.btn-primary, .btn-secondary').forEach(btn => {
    btn.addEventListener('touchstart', function() {
        this.style.transform = 'scale(0.95)';
    });
    
    btn.addEventListener('touchend', function() {
        this.style.transform = 'scale(1)';
    });
});
```

---

## 🔒 **Step 9: Security & Maintenance**

### 9.1 Disable Keyboard Shortcuts

Add to `src-tauri/tauri.conf.json`:

```json
{
  "tauri": {
    "allowlist": {
      "globalShortcut": {
        "all": false
      }
    }
  }
}
```

### 9.2 Remote Access for Updates

Install SSH (if not already):

```bash
sudo systemctl enable ssh
sudo systemctl start ssh
```

### 9.3 Update Script

Create `/home/pi/update-kiosk.sh`:

```bash
#!/bin/bash
cd /home/pi/kiosk
git pull
npm install
npm run tauri:build
sudo systemctl restart juice-kiosk.service
```

Make executable:

```bash
chmod +x /home/pi/update-kiosk.sh
```

---

## 📊 **Performance Optimization**

### 9.1 Reduce Memory Usage

Edit `/boot/config.txt`:

```ini
# Reduce GPU memory (more for system)
gpu_mem=128

# Overclock (RPi 4 only)
over_voltage=2
arm_freq=1750
```

### 9.2 Disable Unnecessary Services

```bash
sudo systemctl disable bluetooth
sudo systemctl disable cups
sudo systemctl disable avahi-daemon
```

---

## 🧪 **Testing Checklist**

- [ ] App starts in fullscreen on boot
- [ ] Touch screen responds correctly
- [ ] Payment flow works (UPI, Cards, NetBanking)
- [ ] Preparing animation plays smoothly
- [ ] Success modal appears after payment
- [ ] App auto-restarts if it crashes
- [ ] Screen doesn't blank during idle
- [ ] Mouse cursor is hidden
- [ ] Keyboard shortcuts are disabled
- [ ] Remote SSH access works for updates

---

## 🆘 **Troubleshooting**

### App doesn't start on boot
```bash
# Check service status
sudo systemctl status juice-kiosk.service

# View logs
sudo journalctl -u juice-kiosk.service -f
```

### Touch screen not working
```bash
# Check input devices
xinput list

# Calibrate touch screen
sudo apt install xinput-calibrator
xinput_calibrator
```

### Backend server not starting
```bash
# Check if port 3000 is in use
sudo netstat -tulpn | grep 3000

# Test backend manually
cd /home/pi/kiosk
node server.js
```

### Performance issues
```bash
# Check CPU/RAM usage
htop

# Monitor temperature
vcgencmd measure_temp

# Reduce resolution in /boot/config.txt
hdmi_mode=16  # 1024x768 instead of 1920x1080
```

---

## 📁 **Final Project Structure**

```
payment_gateway_testing/
├── src-tauri/              # Tauri app
│   ├── src/
│   │   └── main.rs        # Rust entry point
│   ├── tauri.conf.json    # Tauri config
│   └── Cargo.toml         # Rust dependencies
├── server.js              # Node.js backend
├── kiosk.html             # Frontend
├── kiosk-script.js        # Frontend logic
├── kiosk-styles.css       # Styles
├── .env                   # Environment variables
└── package.json           # Node dependencies
```

---

## 🎉 **You're Done!**

Your kiosk app will now:
- ✅ Start automatically on RPi boot
- ✅ Run in fullscreen kiosk mode
- ✅ Handle touch screen input
- ✅ Process PhonePe payments
- ✅ Show preparing animation
- ✅ Auto-restart if it crashes
- ✅ Be remotely updatable via SSH

**Next Steps:**
1. Test on RPi with real payments
2. Add monitoring/logging
3. Set up automatic backups
4. Deploy to production!

---

## 📞 **Resources**

- **Tauri Docs:** https://tauri.app/
- **RPi Documentation:** https://www.raspberrypi.com/documentation/
- **Tauri + RPi Guide:** https://tauri.app/v1/guides/building/linux
