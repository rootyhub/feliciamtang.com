/*
  Habitgotchi  -  a habit tracker Tamagotchi
  for the Waveshare ESP32-S3-Touch-LCD-1.28 (round touch screen)

  What it does
    - Star button     -> "project finished?"  -> YES = the HUGE power-up
    - Friends button  -> logs seeing a friend
    - Dumbbell        -> volleyball, tennis, gym or hike
    - 4 seconds to undo after every exercise or friends log
    - Tap the days    -> This week.   Swipe left -> the year.
    - On This week, tap a star to turn it on or off, for any day so far
    - Weekly goals: 3 exercise, 1 friends. Weeks run Monday to Sunday.
    - The cat gets lonely, restless or worried, and sleeps from 10 pm to 7 am
      (every screen uses night colors then)
    - Secret button: tap the sun for night, tap the moon for day
    - Side button (brown wire = GPIO15, black wire = GND): press for off, press again for on.
      It also turns off by itself after a minute without a touch (see SCREEN_TIMEOUT_MS).
      Only the button turns it back on. While it is off, the board is in deep sleep to save the battery.
    - No button? Set HAS_BUTTON to false below. Then a tap turns the screen back on
      (the board stays awake for that, so the battery runs down faster).
    - Every log is remembered, even with the battery out.

  Files
    habitgotchi.ino  this file: buttons, saving, clock, screen on and off
    pet_draw.h       draws the screens
    pet_art.h        the pictures and letters
    secrets.h        Wi-Fi name and password. PRIVATE: never share or upload it.

  Library needed: "GFX Library for Arduino" by Moon On Our Nation
*/

#include <Arduino_GFX_Library.h>
#include <Wire.h>
#include <Preferences.h>
#include <math.h>
#include <WiFi.h>
#include <time.h>
#include <sys/time.h>
#include <esp_sntp.h>
#include <esp_sleep.h>
#include <driver/gpio.h>
#include <driver/rtc_io.h>
#include "secrets.h"      // your Wi-Fi name and password (kept in its own file)
#include "pet_draw.h"

// ---------------- board pins (from Waveshare's pin table) ----------------
#define PIN_LCD_DC   8
#define PIN_LCD_CS   9
#define PIN_LCD_CLK  10
#define PIN_LCD_MOSI 11
#define PIN_LCD_MISO 12
#define PIN_LCD_RST  14
#define PIN_LCD_BL   2
#define PIN_I2C_SDA  6
#define PIN_I2C_SCL  7
#define PIN_TP_INT   5
#define PIN_TP_RST   13
#define PIN_BATTERY  1    // battery voltage, divided by 3
#define PIN_BUTTON   15   // side button: brown wire here, black wire to GND

#define ADDR_TOUCH 0x15   // CST816S touch chip
#define ADDR_IMU   0x6B   // QMI8658 motion sensor (some boards use 0x6A)

// ---------------- things you might want to change ----------------
const bool HAS_BUTTON = true;                      // false if you build it without the button
const int GOAL_EXERCISE = 3;                       // a week
const int GOAL_FRIENDS  = 1;                       // a week
const int NIGHT_FROM = 22, NIGHT_TO = 7;           // the cat sleeps from 10 pm to 7 am
const unsigned long SCREEN_TIMEOUT_MS = 60000;     // screen off after a minute without a touch
const unsigned long SLEEP_AFTER_MS = 3000;         // deep sleep this long after the screen goes off
const unsigned long UNDO_MS  = 4000;               // time to undo
const unsigned long POWER_MS = 6000;               // how long the power-up plays

// ---------------- clock (time over Wi-Fi) ----------------
const char *TIME_ZONE = "PST8PDT,M3.2.0,M11.1.0";   // Pacific time, switches for daylight saving
const unsigned long WIFI_TIMEOUT_MS = 20000;              // give up on Wi-Fi after 20 s
const unsigned long RESYNC_EVERY_MS = 12UL * 3600UL * 1000UL;   // re-check the time every 12 h
const unsigned long RETRY_AFTER_MS  = 10UL * 60UL * 1000UL;     // if it failed, try again in 10 min
const time_t FIRST_TIME = 1798056000;                     // Dec 23, 2026: used only until the clock is first set

// ---------------- display ----------------
Arduino_DataBus *bus = new Arduino_ESP32SPI(PIN_LCD_DC, PIN_LCD_CS, PIN_LCD_CLK, PIN_LCD_MOSI, PIN_LCD_MISO);
Arduino_GFX *panelGfx = new Arduino_GC9A01(bus, PIN_LCD_RST, 0 /*rotation*/, true /*IPS*/);
Arduino_Canvas *gfx = new Arduino_Canvas(240, 240, panelGfx);   // draw off-screen, then show it (no flicker)

Preferences prefs;
unsigned long lastActivity = 0, lastSave = 0;
bool screenOn = true;
// RTC_DATA_ATTR things are remembered during deep sleep, but not when the power is lost.
RTC_DATA_ATTR bool clockIsReal = false;      // true once Wi-Fi has given us the time since switching on
RTC_DATA_ATTR time_t nextSyncTime = 0;       // when to check the time over Wi-Fi again

// ---------------- I2C helpers ----------------
bool i2cWrite(uint8_t addr, uint8_t reg, uint8_t val) {
  Wire.beginTransmission(addr); Wire.write(reg); Wire.write(val);
  return Wire.endTransmission() == 0;
}
bool i2cRead(uint8_t addr, uint8_t reg, uint8_t *buf, uint8_t n) {
  Wire.beginTransmission(addr); Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom((int)addr, (int)n) != n) return false;
  for (uint8_t i = 0; i < n; i++) buf[i] = Wire.read();
  return true;
}

// ---------------- touch (CST816S) ----------------
void touchBegin() {
  pinMode(PIN_TP_RST, OUTPUT);
  digitalWrite(PIN_TP_RST, LOW);  delay(10);
  digitalWrite(PIN_TP_RST, HIGH); delay(60);
  pinMode(PIN_TP_INT, INPUT_PULLUP);
  i2cWrite(ADDR_TOUCH, 0xFE, 0x01);   // keep the touch chip awake
}
bool touchRead(int &x, int &y) {
  uint8_t b[6];
  if (!i2cRead(ADDR_TOUCH, 0x01, b, 6)) return false;
  if ((b[1] & 0x0F) == 0) return false;            // no finger
  x = ((b[2] & 0x0F) << 8) | b[3];
  y = ((b[4] & 0x0F) << 8) | b[5];
  return true;
}

void touchSleep() { i2cWrite(ADDR_TOUCH, 0xA5, 0x03); }   // touchBegin() wakes it again

// ---------------- motion sensor (QMI8658): not used, so it is switched off to save the battery ----------------
void imuOff() {
  const uint8_t addrs[2] = {ADDR_IMU, 0x6A};
  for (uint8_t a : addrs) {
    uint8_t id = 0;
    if (!i2cRead(a, 0x00, &id, 1) || id != 0x05) continue;
    i2cWrite(a, 0x08, 0x00);       // CTRL7: sensors off
    i2cWrite(a, 0x02, 0x41);       // CTRL1: its clock off too
    return;
  }
}

// ---------------- clock: get the time over Wi-Fi, then switch Wi-Fi off ----------------
// Runs a little at a time from loop(), so the cat keeps moving while Wi-Fi connects.
void clockChecked();
enum SyncStep { SYNC_IDLE, SYNC_CONNECTING, SYNC_WAITING };
SyncStep syncStep = SYNC_IDLE;
unsigned long syncStarted = 0, nextSyncAt = 0;
volatile bool gotTime = false;
volatile int wifiReason = 0;   // why Wi-Fi last dropped (ESP-IDF reason code)
int failReason = -1;           // reason saved when the last attempt failed; -1 = no failure

void onTimeArrived(struct timeval *) { gotTime = true; }

void onWifiEvent(WiFiEvent_t e, WiFiEventInfo_t info) {
  if (e == ARDUINO_EVENT_WIFI_STA_DISCONNECTED) {
    wifiReason = info.wifi_sta_disconnected.reason;
    Serial.printf("wifi dropped, reason %d\n", wifiReason);
  } else if (e == ARDUINO_EVENT_WIFI_STA_GOT_IP) {
    Serial.println("wifi connected: " + WiFi.localIP().toString());
  }
}

// Short Wi-Fi status for the screen, shown until the clock is known.
String wifiStatusText() {
  if (strlen(WIFI_NAME) == 0) return "wifi: no details";
  if (syncStep == SYNC_CONNECTING) return "wifi: connecting";
  if (syncStep == SYNC_WAITING) return "getting time";
  if (failReason < 0) return "";
  switch (failReason) {
    case 201: case 211: case 212: return "wifi: network not found";
    case 210: return "wifi: security type?";
    case 2: case 15: case 202: case 204: return "wifi: password wrong?";
    case 0: return "wifi: no time reply";
    default: return "wifi error " + String(failReason);
  }
}

void stopWifi(bool ok) {
  failReason = ok ? -1 : (syncStep == SYNC_WAITING ? 0 : wifiReason);
  Serial.printf("wifi status %d, last reason %d\n", (int)WiFi.status(), (int)wifiReason);
  if (syncStep == SYNC_WAITING) esp_sntp_stop();
  WiFi.disconnect(true); WiFi.mode(WIFI_OFF);
  syncStep = SYNC_IDLE;
  unsigned long pause = ok ? RESYNC_EVERY_MS : RETRY_AFTER_MS;
  nextSyncAt = millis() + pause;
  nextSyncTime = time(nullptr) + pause / 1000;
  Serial.println(ok ? "time synced" : "time sync failed");
}

void updateClock() {
  if (strlen(WIFI_NAME) == 0) return;   // no Wi-Fi details yet: skip
  unsigned long now = millis();
  switch (syncStep) {
    case SYNC_IDLE:
      if ((long)(now - nextSyncAt) >= 0) {
        Serial.println("wifi: connecting");
        wifiReason = 0;
        WiFi.mode(WIFI_STA); WiFi.begin(WIFI_NAME, WIFI_PASSWORD);
        syncStep = SYNC_CONNECTING; syncStarted = now;
      }
      break;
    case SYNC_CONNECTING:
      if (WiFi.status() == WL_CONNECTED) {
        gotTime = false;
        sntp_set_time_sync_notification_cb(onTimeArrived);
        configTzTime(TIME_ZONE, "pool.ntp.org", "time.google.com");
        syncStep = SYNC_WAITING;
      } else if (now - syncStarted > WIFI_TIMEOUT_MS) stopWifi(false);
      break;
    case SYNC_WAITING:
      if (gotTime) { stopWifi(true); clockChecked(); }
      else if (now - syncStarted > WIFI_TIMEOUT_MS) stopWifi(false);
      break;
  }
}


// ---------------- days and weeks ----------------
// Day 0 is Monday, Dec 21, 2026, so day / 7 is a week and day % 7 is the weekday (0 = Monday).
// The tracked year starts on day 14: Monday, Jan 4, 2027.
const int YEAR_WEEK = 2;

int dayNumber(int y, int m, int d) {               // days since Dec 21, 2026
  y -= m <= 2;
  int era = y / 400, yoe = y - era * 400, doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
  return era * 146097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719468 - 20808;
}
int hourNow = 12;
int todayNumber() {
  time_t n = time(nullptr); struct tm t; localtime_r(&n, &t);
  hourNow = t.tm_hour;
  int d = dayNumber(t.tm_year + 1900, t.tm_mon + 1, t.tm_mday);
  return d < 0 ? 0 : d;
}

// ---------------- the log: everything you've done ----------------
// Each entry is one number: day * 8 + what it was (see Kind in pet_draw.h).
const int MAX_LOGS = 1200;
uint16_t logs[MAX_LOGS];
int logCount = 0;
int firstDay = 0;                 // the day the pet was first switched on

void saveLogs() { if (logCount) prefs.putBytes("log", logs, logCount * 2); prefs.putInt("n", logCount); }
void loadLogs() {
  logCount = prefs.getInt("n", 0);
  size_t want = logCount * 2;
  if (logCount < 0 || logCount > MAX_LOGS || (want && prefs.getBytes("log", logs, want) != want)) logCount = 0;
}
void addLogOn(int day, Kind k) {
  if (logCount == MAX_LOGS) { memmove(logs, logs + 1, (MAX_LOGS - 1) * 2); logCount--; }
  logs[logCount++] = day * 8 + k;
  saveLogs();
}
void addLog(Kind k) { addLogOn(todayNumber(), k); }
void undoLog() { if (logCount) { logCount--; saveLogs(); } }

// Keeps a rough time across power cuts, so logs land on about the right day until Wi-Fi corrects it.
void saveTime() { prefs.putLong64("time", (int64_t)time(nullptr)); }
void clockChecked() {
  clockIsReal = true;
  if (!prefs.getBool("started", false)) { firstDay = todayNumber(); prefs.putInt("first", firstDay); prefs.putBool("started", true); }
  saveTime();
}

// ---------------- what the cat shows ----------------
Scene scene;
View view = V_HOME;               // V_HOME means "whatever mood the cat is in"
Kind lastAct = K_VOLLEY;
unsigned long viewSince = 0;      // when this view was opened
View lastShown = V_HOME; unsigned long shownSince = 0;

void go(View v) { view = v; viewSince = millis(); }

// The secret button: the sun (or moon) flips day and night until the next usual change, at 7 am or 10 pm.
RTC_DATA_ATTR bool flipNight = false;
RTC_DATA_ATTR int8_t lastUsual = -1;      // was it night at the last look? -1 = not looked yet

// Fills in the scene from the log. Cheap enough to do for every picture.
void updateScene() {
  int today = todayNumber(), week = today / 7, lastExercise = firstDay - 1;
  bool usualNight = hourNow >= NIGHT_FROM || hourNow < NIGHT_TO;
  if (usualNight != lastUsual) { lastUsual = usualNight; flipNight = false; }
  bool night = usualNight != flipNight;
  static uint8_t ex[52], fr[52], pr[52];
  memset(ex, 0, 52); memset(fr, 0, 52); memset(pr, 0, 52);
  scene = Scene();
  scene.night = night; scene.today = today % 7;
  for (int i = 0; i < logCount; i++) {
    int d = logs[i] >> 3, k = logs[i] & 7, w = d / 7, kind = k <= K_HIKE ? 0 : k == K_FRIEND ? 1 : 2;
    if (kind == 0 && d <= today && d > lastExercise) lastExercise = d;
    if (kind == 2) scene.level++;
    if (w == week) { scene.did[d % 7][kind] = true; (kind == 0 ? scene.exercise : kind == 1 ? scene.friends : scene.projects)++; }
    int y = w - YEAR_WEEK;
    if (y >= 0 && y < 52) { uint8_t &c = kind == 0 ? ex[y] : kind == 1 ? fr[y] : pr[y]; if (c < 255) c++; }
  }
  int now = week - YEAR_WEEK;
  scene.weekNow = now >= 0 && now < 52 ? now : -1;
  for (int i = 0; i < 52; i++) {
    bool met = ex[i] >= GOAL_EXERCISE && fr[i] >= GOAL_FRIENDS;
    scene.week[i] = i > now ? W_TO_COME : met ? W_MET : i == now ? W_OPEN : W_MISSED;
    scene.weekStar[i] = pr[i] > 0;
  }
  scene.act = lastAct;
  scene.left = 4 - (int)((millis() - viewSince) / 1000);
  static String status; status = clockIsReal ? String("") : wifiStatusText(); scene.status = status.c_str();

  scene.view = view;
  if (view == V_HOME) {
    bool open = scene.exercise < GOAL_EXERCISE || scene.friends < GOAL_FRIENDS;
    if (night) scene.view = V_NIGHT;
    else if (scene.today >= 5 && open) scene.view = V_WORRIED;                 // the weekend, and a goal is still open
    else if (scene.today >= 3 && scene.friends < GOAL_FRIENDS) scene.view = V_LONELY;   // Thursday or later
    else if (today - lastExercise >= 3) scene.view = V_RESTLESS;               // three days without exercise
  }
  if (scene.view != lastShown) { lastShown = scene.view; shownSince = millis(); }
}
bool isHome(View v) { return v == V_HOME || v == V_NIGHT || v == V_LONELY || v == V_RESTLESS || v == V_WORRIED; }

// ---------------- buttons ----------------
bool inBox(int x, int y, int a, int b, int w, int h) { return x >= a && x <= a + w && y >= b && y <= b + h; }

int pickDay = -1;                 // the day the picker is for, or -1 for a normal log today

void logExercise(Kind k) {
  if (pickDay >= 0) { addLogOn(pickDay, k); go(V_WEEK); return; }
  lastAct = k; addLog(k); go(V_EXERCISE);
}

// ---------------- changing This week by tapping its stars ----------------
// Logs that were turned off are kept while the screen is open, so a second tap brings back exactly the same ones.
const int MAX_REMOVED = 64;
uint16_t removed[MAX_REMOVED];
int removedCount = 0;

int groupOf(uint16_t e) { int k = e & 7; return k <= K_HIKE ? 0 : k == K_FRIEND ? 1 : 2; }   // 0 exercise, 1 friends, 2 project

void openWeek() { removedCount = 0; go(V_WEEK); }

void toggleStar(int day, int group) {
  int kept = 0, before = logCount;
  for (int i = 0; i < logCount; i++) {
    if ((logs[i] >> 3) == day && groupOf(logs[i]) == group) { if (removedCount < MAX_REMOVED) removed[removedCount++] = logs[i]; }
    else logs[kept++] = logs[i];
  }
  logCount = kept;
  if (kept < before) { saveLogs(); return; }          // it was on: now it's off

  int left = 0; bool back = false;                    // it was off: bring back what was there
  for (int i = 0; i < removedCount; i++) {
    if ((removed[i] >> 3) == day && groupOf(removed[i]) == group) { addLogOn(day, (Kind)(removed[i] & 7)); back = true; }
    else removed[left++] = removed[i];
  }
  removedCount = left;
  if (back) return;
  if (group == 0) { pickDay = day; go(V_PICKER); }    // ask which exercise it was
  else addLogOn(day, group == 1 ? K_FRIEND : K_PROJECT);
}

void tapWeek(int x, int y) {
  if (!inBox(x, y, 34, 45, 172, 148) || y < 78) { go(V_HOME); return; }   // outside the panel, or on its title
  if (y < 95 || x < 71) return;                       // the day letters and the little pictures do nothing
  int d = (x - 82 + 8 + 17) / 17 - 1, row = (y - 95) / 30;               // the nearest star
  if (d < 0) d = 0;
  if (d > 6) d = 6;
  if (row > 2) row = 2;
  int today = todayNumber();
  if (d <= today % 7) toggleStar(today / 7 * 7 + d, 2 - row);            // rows: project, friends, exercise
}

// ---------------- the side button ----------------
// The board notices a press right away, even while it is busy drawing. After a press, the button must be let
// go and stay still for 50 ms before the next press counts, so the tiny bounces inside it don't count twice.
bool lockedOff = false;                          // true while the screen is off: only the button wakes it
unsigned long screenOffAt = 0;
volatile bool buttonPressed = false, buttonReady = false;
volatile unsigned long buttonEdgeAt = 0;

void IRAM_ATTR onButtonEdge() {
  buttonEdgeAt = millis();
  if (buttonReady && digitalRead(PIN_BUTTON) == LOW) { buttonReady = false; buttonPressed = true; }
}
void checkButtonReleased() {
  if (!buttonReady && digitalRead(PIN_BUTTON) == HIGH && millis() - buttonEdgeAt > 50) buttonReady = true;
}

void onTap(int x, int y) {
  View v = scene.view;
  if (isHome(v)) {
    int b = v == V_HOME || v == V_NIGHT ? 163 : 169;
    if (y > b - 24 && y < b + 32 && x > 48 && x < 192) {
      if (x < 97) go(V_QUESTION);
      else if (x < 143) { addLog(K_FRIEND); go(V_FRIENDS); }
      else { pickDay = -1; go(V_PICKER); }
      return;
    }
    for (int i = 0; i < 7; i++) { float a, c; polar(-156 + i * 22, 94, a, c); if (hypotf(a - x, c - y) < 18) { openWeek(); return; } }
    if (hypotf(202 - x, 118 - y) < 24) { flipNight = !flipNight; go(V_HOME); }   // the sun or moon
  } else if (v == V_WEEK) {
    tapWeek(x, y);
  } else if (v == V_PICKER) {
    if (!inBox(x, y, 44, 40, 152, 158)) go(pickDay >= 0 ? V_WEEK : V_HOME);
    else if (y < 119) logExercise(x < 120 ? K_VOLLEY : K_TENNIS);
    else logExercise(x < 120 ? K_GYM : K_HIKE);
  } else if (v == V_EXERCISE || v == V_FRIENDS) {
    if (inBox(x, y, 64, 178, 112, 38)) undoLog();
    go(V_HOME);
  } else if (v == V_QUESTION) {
    if (inBox(x, y, 42, 142, 78, 56)) { addLog(K_PROJECT); go(V_POWER); }
    else if (inBox(x, y, 120, 142, 78, 56)) go(V_HOME);
  } else go(V_HOME);                                 // power-up, year
}
void onSwipe(int dx) {
  if (dx < 0 && isHome(scene.view)) go(V_YEAR);
  else if (dx > 0 && !isHome(scene.view)) go(V_HOME);
}

void wake() {
  if (lockedOff) return;                         // switched off with the button: only the button wakes it
  lastActivity = millis();
  if (!screenOn) { screenOn = true; go(V_HOME); shownSince = millis(); updateScene(); drawPet(gfx->getFramebuffer(), scene, 0); gfx->flush(); digitalWrite(PIN_LCD_BL, HIGH); }
}

void sleepScreen() { screenOn = false; lockedOff = HAS_BUTTON; screenOffAt = millis(); digitalWrite(PIN_LCD_BL, LOW); go(V_HOME); }

void pressButton() {
  Serial.println(screenOn ? "button: off" : "button: on");
  if (screenOn) sleepScreen();
  else { lockedOff = false; wake(); }
}

// Everything off except the clock and the side button. A press starts the program again from setup().
void deepSleep() {
  Serial.println("deep sleep"); Serial.flush();
  saveTime();
  touchSleep();
  panelGfx->displayOff();
  gpio_hold_en((gpio_num_t)PIN_LCD_BL);           // keep the backlight off while asleep
  gpio_deep_sleep_hold_en();
  rtc_gpio_pulldown_dis((gpio_num_t)PIN_BUTTON);
  rtc_gpio_pullup_en((gpio_num_t)PIN_BUTTON);
  esp_sleep_pd_config(ESP_PD_DOMAIN_RTC_PERIPH, ESP_PD_OPTION_ON);   // the pull-up needs this
  esp_sleep_enable_ext0_wakeup((gpio_num_t)PIN_BUTTON, 0);
  esp_deep_sleep_start();
}

// ---------------- setup / loop ----------------
void setup() {
  Serial.begin(115200);
  bool woken = esp_sleep_get_wakeup_causes() & (1UL << ESP_SLEEP_WAKEUP_EXT0);
  pinMode(PIN_LCD_BL, OUTPUT); digitalWrite(PIN_LCD_BL, LOW);
  gpio_deep_sleep_hold_dis(); gpio_hold_dis((gpio_num_t)PIN_LCD_BL);
  rtc_gpio_deinit((gpio_num_t)PIN_BUTTON);        // back to a normal pin after deep sleep
  pinMode(PIN_BUTTON, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(PIN_BUTTON), onButtonEdge, CHANGE);
  if (!gfx->begin()) Serial.println("display failed to start");

  prefs.begin("starpet2", false);
  loadLogs();
  firstDay = prefs.getInt("first", 0);
  setenv("TZ", TIME_ZONE, 1); tzset();
  if (time(nullptr) < FIRST_TIME) {                  // clock forgotten: start from the last time we knew
    time_t t = (time_t)prefs.getLong64("time", FIRST_TIME);
    struct timeval tv = {t < FIRST_TIME ? FIRST_TIME : t, 0}; settimeofday(&tv, nullptr);
  }
  if (!prefs.getBool("started", false)) firstDay = todayNumber();

  time_t wait = nextSyncTime - time(nullptr);        // woken up before the next time check is due: skip Wi-Fi for now
  if (woken && wait > 0 && wait <= (time_t)(RESYNC_EVERY_MS / 1000)) nextSyncAt = millis() + wait * 1000UL;

  WiFi.onEvent(onWifiEvent);
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL, 400000);
  touchBegin();
  imuOff();
  Serial.printf("habitgotchi, %d logs saved, battery pin %.2f V, %s\n", logCount, analogReadMilliVolts(PIN_BATTERY) * 3 / 1000.0f, woken ? "woken by the button" : "fresh start");
  lastActivity = lastSave = millis();
  updateScene(); drawPet(gfx->getFramebuffer(), scene, 0); gfx->flush();
  digitalWrite(PIN_LCD_BL, HIGH);
}

bool fingerDown = false, ignoreTouch = false;
int startX = 120, startY = 120, fingerX = 120, fingerY = 120, misses = 0;

void loop() {
  unsigned long now = millis();
  if (buttonPressed) { buttonPressed = false; pressButton(); }
  checkButtonReleased();

  // touch: decide what it was when the finger lifts
  int x, y;
  if (touchRead(x, y)) {
    misses = 0;
    if (!fingerDown) { fingerDown = true; startX = x; startY = y; ignoreTouch = !screenOn; }   // the first touch only wakes the screen
    fingerX = x; fingerY = y;
    wake();
  } else if (fingerDown && ++misses >= 2) {           // two empty readings, so one glitch isn't a second tap
    fingerDown = false;
    if (!ignoreTouch && screenOn) {
      updateScene();
      int dx = fingerX - startX, dy = fingerY - startY;
      if (abs(dx) > 40 && abs(dx) > abs(dy)) onSwipe(dx);
      else if (abs(dx) < 25 && abs(dy) < 25) onTap(startX, startY);
    }
  }

  // screens that close by themselves
  now = millis();
  if ((view == V_EXERCISE || view == V_FRIENDS) && now - viewSince >= UNDO_MS) go(V_HOME);
  if (view == V_POWER && now - viewSince >= POWER_MS) go(V_HOME);
  if (screenOn && now - lastActivity > SCREEN_TIMEOUT_MS) sleepScreen();

  updateClock();
  if (now - lastSave > 1800000UL) { saveTime(); lastSave = now; }   // every half hour

  if (screenOn) {
    updateScene();
    drawPet(gfx->getFramebuffer(), scene, (millis() - shownSince) / 1000.0f);
    gfx->flush();
  }
  // Go to sleep once the screen has been off for a moment, Wi-Fi is finished and the button is let go.
  if (HAS_BUTTON && !screenOn && millis() - screenOffAt >= SLEEP_AFTER_MS && syncStep == SYNC_IDLE && buttonReady && !buttonPressed) deepSleep();
  delay(screenOn ? 10 : 60);
}
