# Tauri Setup Guide for Windows - Test Locally First

This guide will help you set up and test your kiosk as a Tauri desktop app on Windows before deploying to Raspberry Pi.

---

## 🎯 **Step 1: Install Rust**

### 1.1 Download Rust Installer

1. **Open browser** and go to: https://rustup.rs/
2. **Download** `rustup-init.exe` (64-bit)
3. **Run the installer**

### 1.2 Install Rust

When the installer runs, you'll see:

```
1) Proceed with installation (default)
2) Customize installation
3) Cancel installation
```

**Press 1 and Enter** to proceed with default installation.

The installer will:
- Install Rust compiler (`rustc`)
- Install Cargo (Rust package manager)
- Install `rustup` (Rust toolchain manager)
- Add Rust to your PATH

**This will take 5-10 minutes.**

### 1.3 Verify Installation

**Close and reopen PowerShell**, then run:

```powershell
rustc --version
cargo --version
```

You should see:
```
rustc 1.75.0 (or newer)
cargo 1.75.0 (or newer)
```

---

## 🎯 **Step 2: Install Visual Studio Build Tools**

Tauri needs C++ build tools on Windows.

### 2.1 Download VS Build Tools

1. Go to: https://visualstudio.microsoft.com/downloads/
2. Scroll down to **"Tools for Visual Studio"**
3. Download **"Build Tools for Visual Studio 2022"**

### 2.2 Install Build Tools

1. **Run the installer**
2. Select **"Desktop development with C++"**
3. Make sure these are checked:
   - MSVC v143 - VS 2022 C++ x64/x86 build tools
   - Windows 10/11 SDK
4. **Click Install** (this takes 10-20 minutes)

---

## 🎯 **Step 3: Install WebView2**

Tauri uses Microsoft Edge WebView2 (usually already installed on Windows 10/11).

### 3.1 Check if WebView2 is Installed

```powershell
Get-AppxPackage -Name "Microsoft.WebView2Runtime"
```

If you see output, it's installed. If not:

### 3.2 Install WebView2

Download from: https://developer.microsoft.com/en-us/microsoft-edge/webview2/

Choose **"Evergreen Standalone Installer"** and run it.

---

## 🎯 **Step 4: Install Tauri CLI**

Now install Tauri in your project:

```powershell
cd C:\Users\LENOVO\Downloads\payment_gateway_testing
npm install --save-dev @tauri-apps/cli@latest
npm install @tauri-apps/api@latest
```

---

## 🎯 **Step 5: Initialize Tauri**

```powershell
npx tauri init
```

**Answer the prompts:**

```
✔ What is your app name? · Fresh Juice Kiosk
✔ What should the window title be? · Fresh Juice Vending Machine
✔ Where are your web assets (HTML/CSS/JS) located? · .
✔ What is the url of your dev server? · http://localhost:3000
✔ What is your frontend dev command? · npm start
✔ What is your frontend build command? · (leave empty, press Enter)
```

This creates a `src-tauri` folder with Rust configuration.

---

## 🎯 **Step 6: Configure Tauri for Kiosk Mode**

I'll create the configuration file for you.

