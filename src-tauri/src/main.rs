// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod arduino;
use arduino::ArduinoController;
use std::sync::Mutex;

struct AppState {
    arduino: Mutex<Option<ArduinoController>>,
}

#[tauri::command]
fn list_serial_ports() -> Vec<String> {
    ArduinoController::list_ports()
}

#[tauri::command]
fn connect_arduino(port: String, state: tauri::State<AppState>) -> Result<String, String> {
    let mut arduino = state.arduino.lock().unwrap();
    
    // Check if already connected
    if arduino.is_some() {
        return Ok("Arduino already connected".to_string());
    }
    
    // Create new connection
    let controller = ArduinoController::new(&port, 9600)?;
    *arduino = Some(controller);
    Ok(format!("Connected to Arduino on {}", port))
}

#[tauri::command]
fn test_arduino(state: tauri::State<AppState>) -> Result<String, String> {
    let mut arduino = state.arduino.lock().unwrap();
    
    match arduino.as_mut() {
        Some(controller) => controller.test_connection(),
        None => Err("Arduino not connected. Please connect first.".to_string())
    }
}

#[tauri::command]
fn dispense_juice(
    flavor: String,
    quantity: u8,
    state: tauri::State<AppState>
) -> Result<String, String> {
    let mut arduino = state.arduino.lock().unwrap();
    
    match arduino.as_mut() {
        Some(controller) => controller.dispense_juice(&flavor, quantity),
        None => Err("Arduino not connected. Please connect first.".to_string())
    }
}

#[tauri::command]
fn check_arduino_status(state: tauri::State<AppState>) -> Result<String, String> {
    let mut arduino = state.arduino.lock().unwrap();
    
    match arduino.as_mut() {
        Some(controller) => controller.check_status(),
        None => Err("Arduino not connected. Please connect first.".to_string())
    }
}

#[tauri::command]
fn disconnect_arduino(state: tauri::State<AppState>) -> Result<String, String> {
    *state.arduino.lock().unwrap() = None;
    Ok("Arduino disconnected".to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_log::Builder::new().build())
        .manage(AppState {
            arduino: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            list_serial_ports,
            connect_arduino,
            test_arduino,
            dispense_juice,
            check_arduino_status,
            disconnect_arduino
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
