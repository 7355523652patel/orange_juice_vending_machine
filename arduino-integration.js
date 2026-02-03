// Arduino Integration Functions

async function initializeArduino() {
    console.log('🔌 Initializing Arduino...');

    if (!window.__TAURI__) {
        console.log('⚠️ Not running in Tauri - Arduino disabled');
        return;
    }

    // Don't reconnect if already connected
    if (arduinoConnected) {
        console.log('✅ Arduino already connected');
        return;
    }

    try {
        // List available ports
        const ports = await invoke('list_serial_ports');
        console.log('📍 Available ports:', ports);

        if (!ports || ports.length === 0) {
            console.warn('⚠️ No serial ports found');
            return;
        }

        // Try to find Arduino port
        let arduinoPort = ports.find(p =>
            p.includes('Arduino') ||
            p.includes('USB') ||
            p.includes('CP210') ||
            p.includes('CH340')
        );

        if (!arduinoPort) {
            // If no Arduino-specific port found, use first available port
            arduinoPort = ports[0];
            console.log('⚠️ No Arduino port detected, trying first port:', arduinoPort);
        }

        // Extract port name (COM3 from "COM3 (USB: ...)")
        const portName = arduinoPort.split(' ')[0];

        // Connect to Arduino
        const result = await invoke('connect_arduino', { port: portName });

        if (result) {
            arduinoConnected = true;
            console.log('✅ Arduino connected:', result);

            // Test connection
            const ping = await invoke('test_arduino');
            console.log('🏓 Arduino ping:', ping);
        }

    } catch (error) {
        console.error('❌ Arduino initialization failed:', error);
        arduinoConnected = false;
    }
}

async function dispenseJuiceViaArduino(productName, qty) {
    if (!arduinoConnected) {
        console.warn('⚠️ Arduino not connected - skipping hardware dispensing');
        return false;
    }

    try {
        // Convert product name to flavor
        const flavorMap = {
            'Fresh Orange': 'orange',
            'Tropical Mango': 'mango',
            'Golden Apple': 'apple',
            'Mixed Fruit': 'mixed'
        };

        const flavor = flavorMap[productName] || 'orange';

        console.log(`🚀 Dispensing ${qty} cup(s) of ${flavor} juice...`);

        // Send dispense command to Arduino
        const response = await invoke('dispense_juice', {
            flavor: flavor,
            quantity: qty
        });

        console.log('✅ Arduino response:', response);
        return true;

    } catch (error) {
        console.error('❌ Arduino dispense error:', error);
        return false;
    }
}

async function checkArduinoStatus() {
    if (!arduinoConnected) {
        return null;
    }

    try {
        const status = await invoke('check_arduino_status');
        return status;
    } catch (error) {
        console.error('❌ Arduino status check failed:', error);
        return null;
    }
}
