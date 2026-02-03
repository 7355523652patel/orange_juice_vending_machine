void setup() {
  Serial.begin(9600);
  
  // Initialize LED for testing
  pinMode(LED_BUILTIN, OUTPUT);
  
  // Initialize pump/motor pins (adjust as needed)
  pinMode(2, OUTPUT); // Orange pump
  pinMode(3, OUTPUT); // Mango pump
  pinMode(4, OUTPUT); // Apple pump
  pinMode(5, OUTPUT); // Mixed pump
  
  // Send ready message
  Serial.println("ARDUINO_READY");
}

void loop() {
  if (Serial.available() > 0) {
    String command = Serial.readStringUntil('\n');
    command.trim();
    
    if (command.startsWith("DISPENSE:")) {
      handleDispense(command);
    } else if (command == "STATUS") {
      Serial.println("OK:READY");
    } else if (command == "PING") {
      Serial.println("PONG");
    } else {
      Serial.println("ERROR:UNKNOWN_COMMAND");
    }
  }
}

void handleDispense(String command) {
  // Parse: DISPENSE:orange:2
  int firstColon = command.indexOf(':');
  int secondColon = command.indexOf(':', firstColon + 1);
  
  if (firstColon == -1 || secondColon == -1) {
    Serial.println("ERROR:INVALID_FORMAT");
    return;
  }
  
  String flavor = command.substring(firstColon + 1, secondColon);
  int quantity = command.substring(secondColon + 1).toInt();
  
  if (quantity < 1 || quantity > 5) {
    Serial.println("ERROR:INVALID_QUANTITY");
    return;
  }
  
  Serial.print("DISPENSING:");
  Serial.print(flavor);
  Serial.print(":");
  Serial.println(quantity);
  
  // Get pump pin based on flavor
  int pumpPin = getPumpPin(flavor);
  
  if (pumpPin == -1) {
    Serial.println("ERROR:INVALID_FLAVOR");
    return;
  }
  
  // Dispense juice
  for (int i = 0; i < quantity; i++) {
    // Blink LED to show activity
    digitalWrite(LED_BUILTIN, HIGH);
    
    // Activate pump
    digitalWrite(pumpPin, HIGH);
    delay(5000); // Dispense for 5 seconds per cup
    digitalWrite(pumpPin, LOW);
    
    digitalWrite(LED_BUILTIN, LOW);
    
    // Wait between cups
    if (i < quantity - 1) {
      delay(1000);
    }
  }
  
  Serial.println("DONE");
}

int getPumpPin(String flavor) {
  flavor.toLowerCase();
  
  if (flavor == "orange") return 2;
  if (flavor == "mango") return 3;
  if (flavor == "apple") return 4;
  if (flavor == "mixed") return 5;
  
  return -1; // Invalid flavor
}
