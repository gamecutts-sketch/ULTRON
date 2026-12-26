// Arduino side of the "serial" driver. Commands, one per line:
//   H (heartbeat) | ON | OFF | S <channel> <angle 0-180> | E <rrggbb> <pattern>
// If no command arrives for 2 seconds, the servos detach (go limp): a
// dead-man's switch in case the robot computer crashes or the cable comes out.
#include <Servo.h>

const int NUM = 8;
const int PINS[NUM] = {2, 3, 4, 5, 6, 7, 8, 9};
Servo servos[NUM];
bool enabled = false;
unsigned long lastCmd = 0;

void detachAll() { for (int i = 0; i < NUM; i++) servos[i].detach(); enabled = false; }

void setup() { Serial.begin(115200); }

void loop() {
  if (Serial.available()) {
    String line = Serial.readStringUntil('\n');
    line.trim();
    lastCmd = millis();
    if (line == "ON") enabled = true;
    else if (line == "OFF") detachAll();
    else if (line.startsWith("S ") && enabled) {
      int sp = line.indexOf(' ', 2);
      int ch = line.substring(2, sp).toInt();
      int ang = constrain(line.substring(sp + 1).toInt(), 0, 180);
      if (ch >= 0 && ch < NUM) {
        if (!servos[ch].attached()) servos[ch].attach(PINS[ch]);
        servos[ch].write(ang);
      }
    }
    // "E ..." eye commands: add your LED code here.
  }
  if (enabled && millis() - lastCmd > 2000) detachAll();
}
