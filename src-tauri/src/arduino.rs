use serialport::SerialPort;
use std::time::Duration;
use std::io::{Read, Write};

pub struct ArduinoController {
    port: Box<dyn SerialPort>,
}

impl ArduinoController {
    /// Create a new Arduino controller
    /// port_name: "COM3" on Windows, "/dev/ttyUSB0" on Linux/RPi
    pub fn new(port_name: &str, baud_rate: u32) -> Result<Self, String> {
        let port = serialport::new(port_name, baud_rate)
            .timeout(Duration::from_millis(2000))
            .open()
            .map_err(|e| format!("Failed to open port {}: {}", port_name, e))?;
        
        // Wait for Arduino to reset after serial connection
        std::thread::sleep(Duration::from_millis(2000));
        
        Ok(ArduinoController { port })
    }
    
    /// Send a command to Arduino and wait for response
    pub fn send_command(&mut self, command: &str) -> Result<String, String> {
        // Clear any pending data
        self.port.clear(serialport::ClearBuffer::All)
            .map_err(|e| format!("Clear error: {}", e))?;
        
        // Send command with newline
        let cmd = format!("{}\n", command);
        self.port.write_all(cmd.as_bytes())
            .map_err(|e| format!("Write error: {}", e))?;
        
        // Flush to ensure data is sent
        self.port.flush()
            .map_err(|e| format!("Flush error: {}", e))?;
        
        // Wait a bit for Arduino to process
        std::thread::sleep(Duration::from_millis(100));
        
        // Read response with multiple attempts
        let mut response = String::new();
        let mut buffer = [0u8; 256];
        let mut attempts = 0;
        let max_attempts = 10;
        
        while attempts < max_attempts {
            match self.port.read(&mut buffer) {
                Ok(n) if n > 0 => {
                    let chunk = String::from_utf8_lossy(&buffer[..n]).to_string();
                    response.push_str(&chunk);
                    
                    // If we got a newline, we have the complete response
                    if response.contains('\n') {
                        break;
                    }
                    
                    // Wait a bit for more data
                    std::thread::sleep(Duration::from_millis(50));
                }
                Ok(_) => {
                    // No data yet, wait and retry
                    std::thread::sleep(Duration::from_millis(50));
                }
                Err(ref e) if e.kind() == std::io::ErrorKind::TimedOut => {
                    // Timeout, but we might have partial data
                    if !response.is_empty() {
                        break;
                    }
                }
                Err(e) => {
                    return Err(format!("Read error: {}", e));
                }
            }
            attempts += 1;
        }
        
        if response.is_empty() {
            Err("No response from Arduino".to_string())
        } else {
            Ok(response.trim().to_string())
        }
    }
    
    /// Dispense juice
    pub fn dispense_juice(&mut self, flavor: &str, quantity: u8) -> Result<String, String> {
        let command = format!("DISPENSE:{}:{}", flavor, quantity);
        self.send_command(&command)
    }
    
    /// Check Arduino status
    pub fn check_status(&mut self) -> Result<String, String> {
        self.send_command("STATUS")
    }
    
    /// Test connection
    pub fn test_connection(&mut self) -> Result<String, String> {
        self.send_command("PING")
    }
    
    /// List all available serial ports
    pub fn list_ports() -> Vec<String> {
        serialport::available_ports()
            .unwrap_or_default()
            .iter()
            .map(|p| {
                let port_type = match &p.port_type {
                    serialport::SerialPortType::UsbPort(info) => {
                        format!(" (USB: {})", info.product.as_deref().unwrap_or("Unknown"))
                    }
                    serialport::SerialPortType::PciPort => " (PCI)".to_string(),
                    serialport::SerialPortType::BluetoothPort => " (Bluetooth)".to_string(),
                    serialport::SerialPortType::Unknown => "".to_string(),
                };
                format!("{}{}", p.port_name, port_type)
            })
            .collect()
    }
}
