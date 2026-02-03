# Arduino/ESP32 Serial Communication Testing Guide

This guide will help you test serial communication between your Tauri app and Arduino/ESP32 on Windows.

---

## 🔌 **Step 1: Upload Arduino Code**

### **1.1 Open Arduino IDE**
- Download from: https://www.arduino.cc/en/software
- Install and open Arduino IDE

### **1.2 Upload the Sketch**
1. Open `arduino_dispenser/arduino_dispenser.ino`
2. Select your board: **Tools → Board → Arduino Uno** (or ESP32)
3. Select COM port: **Tools → Port → COM3** (or your port)
4. Click **Upload** button (→)

### **1.3 Verify Upload**
Open **Serial Monitor** (Ctrl+Shift+M):
- Set baud rate to **9600**
- You should see: `ARDUINO_READY`

---

## 🧪 **Step 2: Test Serial Communication Manually**

### **2.1 Test Commands in Serial Monitor**

Type these commands and press Enter:

**Test 1: Ping**
```
PING
```
Expected response: `PONG`

**Test 2: Status**
```
STATUS
```
Expected response: `OK:READY`

**Test 3: Dispense**
```
DISPENSE:orange:1
```
Expected response:
```
DISPENSING:orange:1
DONE
```

You should see the built-in LED blink!

---

## 🚀 **Step 3: Test with Tauri App**

### **3.1 Find Your COM Port**

**Windows:**
- Open Device Manager
- Expand "Ports (COM & LPT)"
- Find "Arduino Uno (COM3)" or similar
- Note the COM port number (e.g., COM3, COM4)

**Or run in PowerShell:**
```powershell
Get-WmiObject Win32_SerialPort | Select-Object Name, DeviceID
```

### **3.2 Update Tauri App**

The Tauri app now has Arduino commands! You can call them from JavaScript.

### **3.3 Test in Browser Console**

1. **Start Tauri app:**
```powershell
$env:Path += ";$env:USERPROFILE\.cargo\bin"; npm run tauri:dev
```

2. **Open DevTools** in the Tauri window:
   - Press `F12`
   - Go to Console tab

3. **Test Commands:**

```javascript
// List available ports
const ports = await window.__TAURI__.core.invoke('list_serial_ports');
console.log('Available ports:', ports);

// Connect to Arduino (replace COM3 with your port)
const result = await window.__TAURI__.core.invoke('connect_arduino', { 
    port: 'COM3' 
});
console.log(result);

// Test connection
const ping = await window.__TAURI__.core.invoke('test_arduino');
console.log('Ping response:', ping);

// Check status
const status = await window.__TAURI__.core.invoke('check_arduino_status');
console.log('Status:', status);

// Dispense juice!
const dispense = await window.__TAURI__.core.invoke('dispense_juice', {
    flavor: 'orange',
    quantity: 1
});
console.log('Dispense response:', dispense);
```

---

## 🎯 **Step 4: Integrate with Payment Flow**

Update `kiosk-script.js` to call Arduino after successful payment:

```javascript
// Add at the top of the file
const { invoke } = window.__TAURI__?.core || {};

// Initialize Arduino on page load
async function initializeArduino() {
    if (!invoke) {
        console.log('Not running in Tauri - Arduino disabled');
        return;
    }
    
    try {
        // List ports
        const ports = await invoke('list_serial_ports');
        console.log('Available ports:', ports);
        
        // Auto-connect to first Arduino port
        const arduinoPort = ports.find(p => p.includes('Arduino') || p.includes('USB'));
        
        if (arduinoPort) {
            const portName = arduinoPort.split(' ')[0]; // Extract COM3 from "COM3 (USB: Arduino)"
            await invoke('connect_arduino', { port: portName });
            console.log('✅ Arduino connected:', portName);
        } else {
            console.warn('⚠️ No Arduino found. Available ports:', ports);
        }
    } catch (error) {
        console.error('❌ Arduino initialization failed:', error);
    }
}

// Call after successful payment
async function handlePaymentSuccess(data) {
    const orderDetails = JSON.parse(localStorage.getItem('phonepe_order_details') || '{}');
    
    // Send command to Arduino
    if (invoke) {
        try {
            const response = await invoke('dispense_juice', {
                flavor: (orderDetails.productName || 'orange').toLowerCase(),
                quantity: orderDetails.quantity || 1
            });
            console.log('Arduino response:', response);
        } catch (error) {
            console.error('Arduino error:', error);
        }
    }
    
    // Show preparing animation
    showPreparingAnimation();
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeArduino();
});
```

---

## 🔧 **Troubleshooting**

### **"Failed to open port"**
- **Check:** Is Arduino plugged in?
- **Check:** Is Serial Monitor closed? (Can't have both open)
- **Check:** Correct COM port number?

### **"Arduino timeout - no response"**
- **Check:** Is Arduino code uploaded?
- **Check:** Baud rate is 9600 in both Arduino and Tauri
- **Check:** Arduino is powered (LED should be on)

### **"No data received"**
- **Check:** Serial Monitor is closed
- **Wait:** 2 seconds after connecting (Arduino resets)
- **Try:** Unplug and replug Arduino

### **ESP32 Specific**
If using ESP32 instead of Arduino:
- Install ESP32 board support in Arduino IDE
- Select **Tools → Board → ESP32 Dev Module**
- COM port might be different (e.g., COM5)

---

## 📊 **Testing Checklist**

- [ ] Arduino code uploaded successfully
- [ ] Serial Monitor shows `ARDUINO_READY`
- [ ] Manual commands work in Serial Monitor
- [ ] Tauri app can list serial ports
- [ ] Tauri app can connect to Arduino
- [ ] PING command returns PONG
- [ ] STATUS command returns OK:READY
- [ ] DISPENSE command works (LED blinks)
- [ ] Payment flow triggers Arduino
- [ ] Preparing animation syncs with dispensing

---

## 🎉 **Next Steps**

Once testing works on Windows:
1. Test on Raspberry Pi
2. Wire up actual pumps/motors
3. Adjust timing in Arduino code
4. Add error handling for hardware failures

**Ready to test? Upload the Arduino code and run the Tauri app!** 🚀
