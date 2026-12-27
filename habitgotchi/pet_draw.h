// Draws every screen of the Habitgotchi.
// Nothing in here knows about the board: it only fills in a 240 x 240 picture.
#pragma once
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>
#include "pet_art.h"

enum View { V_HOME, V_PICKER, V_EXERCISE, V_FRIENDS, V_QUESTION, V_POWER, V_WEEK, V_YEAR, V_LONELY, V_RESTLESS, V_WORRIED, V_NIGHT };
enum Kind { K_VOLLEY, K_TENNIS, K_GYM, K_HIKE, K_FRIEND, K_PROJECT };
enum WeekMark { W_TO_COME, W_OPEN, W_MET, W_MISSED };

// Everything a screen needs to know
struct Scene {
  View view = V_HOME;
  bool night = false;
  int today = 0;                 // 0 = Monday
  bool did[7][3] = {};           // [day][0 exercise, 1 friends, 2 project]
  int exercise = 0, friends = 0, projects = 0;   // this week's totals
  int level = 1;
  Kind act = K_VOLLEY;           // the exercise just logged
  int left = 4;                  // seconds left to undo
  uint8_t week[52] = {};         // WeekMark for each week of 2027
  bool weekStar[52] = {};
  int weekNow = -1;              // 0 to 51, or -1 before the year starts
  const char *status = "";       // small Wi-Fi message on This week, normally empty
};

// ---- colors (the display library may have its own names for some of these)
#undef INK
#undef PAPER
#undef BLUE
#undef WHITE
#undef YELLOW
#undef GREEN
#undef DGREEN
#undef PINK
#undef CREAM
#undef PALE
#undef NONE
#define INK    0x12143A
#define PAPER  0xFFFBEA
#define BLUE   0x2F49FF
#define WHITE  0xFFFFFF
#define YELLOW 0xFFE53D
#define GREEN  0x9BE33B
#define DGREEN 0x557D20
#define PINK   0xFF8FB8
#define CREAM  0xF5E6A3
#define PALE   0xEFE2A6
#define NONE   0xFFFFFFFF

static uint16_t *fb;             // the picture being drawn
static bool N = false, raw = false, moving = true;
static float T = 0;              // seconds since this screen opened

static uint32_t nightColor(uint32_t c) {
  switch (c) {
    case 0xFFFBEA: return 0x2B3170; case 0xFFFFFF: return 0x434B93; case 0x8A847C: return 0x151945;
    case 0x12143A: return 0x0B0E2C; case 0xFFE53D: return 0xE0C640; case 0xFF8FB8: return 0xD0729A;
    case 0x9BE33B: return 0x76B043; case 0x2F49FF: return 0x8FA0FF; case 0xCFD6F5: return 0x4A5299;
    case 0xC9D6FF: return 0x3F4791; case 0x4DAA17: return 0x76C043; case 0xE03A3A: return 0xF0605A;
    case 0xAEB6E6: return 0x8C95D6;
  }
  return c;
}
static inline uint16_t to565(uint32_t c) { return ((c >> 8) & 0xF800) | ((c >> 5) & 0x07E0) | ((c >> 3) & 0x001F); }
static inline int rnd(float v) { return (int)floorf(v + 0.5f); }

static void R(float x, float y, float w, float h, uint32_t c) {
  if (N && !raw) c = nightColor(c);
  int a = rnd(x), b = rnd(y), e = rnd(x + w), f = rnd(y + h);
  if (a < 0) a = 0;
  if (b < 0) b = 0;
  if (e > 240) e = 240;
  if (f > 240) f = 240;
  uint16_t k = to565(c);
  for (int j = b; j < f; j++) { uint16_t *p = fb + j * 240; for (int i = a; i < e; i++) p[i] = k; }
}

// a small picture, centered on x, y; each of its blocks is s dots wide
struct Colors { uint32_t ink, a, b, w; };
static void pic(const Pic &p, float x, float y, float s, const Colors &cm) {
  float ox = x - p.w * s / 2, oy = y - p.h * s / 2;
  for (int j = 0; j < p.h; j++) {
    const char *r = p.rows[j];
    for (int i = 0; i < p.w;) {
      char k = r[i]; int st = i;
      while (i < p.w && r[i] == k) i++;
      uint32_t c = k == '#' ? cm.ink : k == 'a' ? cm.a : k == 'b' ? cm.b : k == 'w' ? cm.w : NONE;
      if (c != NONE) R(ox + st * s, oy + j * s, (i - st) * s, s, c);
    }
  }
}
static void icon(const Pic &p, float x, float y, float s, uint32_t a, uint32_t b) { pic(p, x, y, s, {INK, a, b, 0xFFF9E0}); }
static void starDot(float x, float y, float s, uint32_t a) { pic(PIC_S5O, x, y, s, {INK, a, NONE, NONE}); }

// ---- backgrounds (worked out once, then kept, because they are slow to draw)
static uint8_t *rimMap = nullptr;       // 1 = dark, 2 = light, 0 = not on the rim
static float *angles = nullptr;         // direction of each block, for the spinning stripes
static uint16_t *kept[4] = {};
#ifdef ESP32
static void *bigAlloc(size_t n) { void *p = ps_malloc(n); return p ? p : malloc(n); }
#else
static void *bigAlloc(size_t n) { return malloc(n); }
#endif

static void rim(bool n) {
  if (!rimMap && (rimMap = (uint8_t *)bigAlloc(57600))) {
    for (int y = 0; y < 240; y++) for (int x = 0; x < 240; x++) {
      float a = x - 119.5f, b = y - 119.5f, r = sqrtf(a * a + b * b);
      uint8_t v = 0;
      if (r >= 110 && r <= 121) v = r < 112 ? 1 : fmodf(atan2f(b, a) * 180 / (float)M_PI + 360, 12) < 6 ? 1 : 2;
      rimMap[y * 240 + x] = v;
    }
  }
  if (!rimMap) return;
  uint16_t d = to565(n ? 0x0E1730 : 0x111111), l = to565(n ? CREAM : WHITE);
  for (int i = 0; i < 57600; i++) if (rimMap[i]) fb[i] = rimMap[i] == 1 ? d : l;
}
static void paintMeadow(bool n, bool flash) {
  static const uint8_t B4[4][4] = {{0,8,2,10},{12,4,14,6},{3,11,1,9},{15,7,13,5}};
  uint32_t sky = flash ? (n ? 0x3A2A63 : 0xFFC2DA) : (n ? 0x1A2744 : 0xC9D6FF), dot = n ? 0x5A6A94 : WHITE;
  uint32_t h = n ? 0x2F6B2A : GREEN, hd = n ? 0x1E4A22 : DGREEN, sun = n ? CREAM : PINK;
  bool q = raw; raw = true;
  for (int x = 0; x < 60; x++) {
    int a = 35 + (int)(3.5f * sinf(x / 9.0f) + 1.5f * sinf(x / 4.0f)), b = 43 + (int)(3 * sinf(x / 7.0f + 2));
    for (int y = 0; y < 60; y++) {
      bool d = x % 3 == 1 && y % 3 == 1; uint32_t c;
      if (y >= b) c = y == b ? INK : d ? (n ? hd : WHITE) : h;
      else if (y >= a) c = y == a ? INK : (.35f * 16 > B4[y % 4][x % 4] + .5f ? hd : h);
      else if ((x - 50) * (x - 50) + (y - 29) * (y - 29) < 34) c = sun;
      else c = d ? dot : sky;
      R(x * 4, y * 4, 4, 4, c);
    }
  }
  rim(n); raw = q;
}
static void meadow(bool flash = false) {
  int k = (N ? 2 : 0) + (flash ? 1 : 0);
  if (kept[k]) { memcpy(fb, kept[k], 240 * 240 * 2); return; }
  paintMeadow(N, flash);
  if ((kept[k] = (uint16_t *)bigAlloc(240 * 240 * 2))) memcpy(kept[k], fb, 240 * 240 * 2);
}

// ---- boxes and letters
static uint32_t btnc(uint32_t c) { return N ? PALE : c; }   // things you press are pale yellow at night
static void box(float x, float y, float w, float h, uint32_t f, uint32_t ink = INK, float e = 3) {
  bool p = f == PALE;
  R(x - e, y - e, w + 2 * e, h + 2 * e, ink);
  R(x, y, w, h, p ? 0xA3945A : 0x8A847C);
  R(x, y, w - e, h - e, p ? 0xFFF7D6 : WHITE);
  R(x + e, y + e, w - 2 * e, h - 2 * e, f);
}
static void panel(float x, float y, float w, float h, uint32_t f = PAPER) { box(x + 3, y + 3, w - 6, h - 6, f); }

static const Glyph &glyph(char c, int z) { if (c < 32 || c > 126) c = '?'; return FONT[(z - FONT_MIN) * 95 + c - 32]; }
static bool narrow(char c) { return c == ' ' || c == '.' || c == '\''; }
static int advance(char c, int z, bool tight) { int a = glyph(c, z).adv; return tight && narrow(c) && a > 4 ? 4 : a; }
static int widthOf(const char *s, int z, bool tight = false) { int w = 0; for (; *s; s++) w += advance(*s, z, tight); return w; }

struct Text { int max = 0, cap = 0; bool left = false, on = false, tight = false; uint32_t c = NONE; };
static void letters(const char *s, float x, float y, int z, const Text &o) {
  int p = rnd(x - (o.left ? 0 : widthOf(s, z, o.tight) / 2.0f)), yy = rnd(y);
  uint32_t c = o.c != NONE ? o.c : (N && !o.on ? CREAM : INK);
  for (; *s; s++) {
    const Glyph &q = glyph(*s, z);
    int sh = o.tight && (*s == '.' || *s == '\'') && q.w ? 1 - q.x : 0;
    for (int j = 0; j < q.h; j++) for (int i = 0; i < q.w; i++)
      if ((FONT_ROWS[q.at + j] >> (q.w - 1 - i)) & 1) R(p + q.x + sh + i, yy + q.y + j, 1, 1, c);
    p += advance(*s, z, o.tight);
  }
}
static void text(const char *s, float x, float y, float size, Text o = Text()) {
  int z = rnd(size * 1.05f);
  if (z < FONT_MIN) z = FONT_MIN;
  if (z > FONT_MAX) z = FONT_MAX;
  if (o.max) while (z > FONT_MIN && widthOf(s, z, o.tight) > o.max) z--;
  if (o.cap && z > o.cap) z = o.cap;
  letters(s, x, y, z, o);
}
static Text fit(int max, bool on = false) { Text t; t.max = max; t.on = on; return t; }

static void polar(float deg, float r, float &x, float &y) { float a = deg * (float)M_PI / 180; x = 120 + r * cosf(a); y = 120 + r * sinf(a); }

// ---- movement
static int wave(float sec, float amp) { return moving ? rnd(sinf(T / sec * 2 * (float)M_PI) * amp) : 0; }
static int hop(float sec, float h) { return moving ? -rnd(fabsf(sinf(T / sec * (float)M_PI)) * h) : 0; }
static int sink(float h) {
  if (!moving) return 0;
  float t = fmodf(T, 5.5f);
  return rnd(h * (t < 2.6f ? t / 2.6f : t < 4.3f ? 1 : 1 - (t - 4.3f) / 1.2f));
}

// ---- the cat
static void cat(const Pic &p, float x, float y, int tilt = 0, bool blush = false) {
  static char src[66][106], out[78][106];
  static uint8_t tear[40][2]; int tears = 0;
  int W = p.w, H = p.h;
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    char c = p.rows[j][i];
    if (c == 't') { if (tears < 40) { tear[tears][0] = i; tear[tears++][1] = j; } c = 'a'; }
    src[j][i] = c;
  }
  if (blush) {                                        // rosy cheeks, just under each eye
    const float at[2][2] = {{.355f, .7f}, {.745f, .655f}};
    for (auto &e : at) for (int v = -1; v < 2; v++) for (int u = -3; u < 4; u++) {
      if (v && abs(u) > 2) continue;
      char &c = src[rnd(e[1] * H) + v][rnd(e[0] * W) + u];
      if (c == 'a' || c == 'b' || c == 'd') c = 'q';
    }
  }
  char (*g)[106] = src;
  if (tilt) {
    const int P = 6; float a = tilt * (float)M_PI / 180, cx = W / 2.0f, cy = H * .75f, ca = cosf(a), sa = sinf(a);
    for (int j = 0; j < H + 2 * P; j++) for (int i = 0; i < W; i++) {
      float u = i + .5f - cx, v = j - P + .5f - cy;
      int m = (int)floorf(cx + u * ca + v * sa), n = (int)floorf(cy - u * sa + v * ca);
      out[j][i] = m >= 0 && m < W && n >= 0 && n < H ? src[n][m] : '.';
    }
    g = out; H += 2 * P;
  }
  auto at = [&](int i, int j) { return j >= 0 && j < H && i >= 0 && i < W && g[j][i] != '.'; };
  int ox = rnd(x - W), oy = rnd(y - H);
  raw = true;                                         // the cat keeps its own colors at night
  for (int j = -1; j <= H; j++) for (int i = -1; i <= W; i++) if (!at(i, j)) {
    bool n = false;
    for (int b = -1; b < 2 && !n; b++) for (int c = -1; c < 2; c++) if (at(i + c, j + b)) { n = true; break; }
    if (n) R(ox + i * 2, oy + j * 2, 2, 2, N ? 0x8F99E0 : PAPER);
  }
  for (int j = 0; j < H; j++) for (int i = 0; i < W;) {
    char k = g[j][i]; int s = i;
    while (i < W && g[j][i] == k) i++;
    uint32_t c = NONE;
    switch (k) { case '#': c = INK; break; case 'a': c = YELLOW; break; case 'b': c = GREEN; break; case 'd': c = DGREEN; break;
                 case 'u': c = BLUE; break; case 'w': c = WHITE; break; case 'p': case 'q': c = PINK; break; }
    if (c != NONE) R(ox + s * 2, oy + j * 2, (i - s) * 2, 2, c);
  }
  if (tears) {                                        // the tear rolls off the cheek and falls, again and again
    float t = moving ? fmodf(T, 1.8f) : 0; int f = t < .5f ? 0 : rnd(34 * ((t - .5f) / 1.3f) * ((t - .5f) / 1.3f));
    for (int k = 0; k < tears; k++) R(ox + tear[k][0] * 2, oy + tear[k][1] * 2 + f, 2, 2, 0x4FA8FF);
  }
  raw = false;
}

// ---- pieces shared by several screens
static const char *const DAY[7] = {"M", "T", "W", "T", "F", "S", "S"};
static void dayRow(const Scene &s) {
  for (int i = 0; i < 7; i++) {
    float x, y; polar(-156 + i * 22, 94, x, y);
    bool on = s.did[i][0] || s.did[i][1] || s.did[i][2];
    box(x - 10, y - 10, 20, 20, on ? (N ? 0xF2C230 : YELLOW) : btnc(WHITE), i == s.today ? BLUE : INK, 2.5f);
    text(DAY[i], x, y + 5.5f, 16, fit(16, true));
  }
}
static void goalRow(const Scene &s) {
  const uint32_t c[5] = {BLUE, BLUE, BLUE, PINK, YELLOW};
  const bool on[5] = {s.exercise > 0, s.exercise > 1, s.exercise > 2, s.friends > 0, s.projects > 0};
  for (int i = 0; i < 5; i++) { float x, y; polar(90 + (2 - i) * 26, 95, x, y); starDot(x, y, 2.4f, on[i] ? c[i] : WHITE); }
}
static void buttons(int y) {
  const int x[3] = {74, 120, 166}, v[3] = {y, y + 6, y};
  for (int i = 0; i < 3; i++) {
    box(x[i] - 20, v[i] - 20, 40, 40, btnc(PAPER));
    raw = true;
    if (i == 0) icon(PIC_STAR, x[i], v[i], 2.2f, YELLOW, GREEN);
    else if (i == 1) icon(PIC_FRIENDS, x[i], v[i], 2.1f, PINK, GREEN);
    else icon(PIC_GYM, x[i], v[i], 1.9f, BLUE, PAPER);
    raw = false;
  }
}
static void bubble(const char *s) {
  int z = 15;
  while (z > 11 && widthOf(s, z, true) > 101) z--;
  float w = strlen(s) > 13 ? 113 : 108;
  panel(120 - w / 2, 50, w, 24);
  Text o; o.tight = true; letters(s, 120, 66, z, o);
}
static const Pic *const EX_PIC[4] = {&PIC_VOLLEY, &PIC_TENNIS, &PIC_GYM, &PIC_HIKE};
static const uint32_t EX_COL[4][2] = {{YELLOW, BLUE}, {GREEN, PINK}, {PAPER, INK}, {GREEN, 0x4F9A1E}};

// ---- the screens
static void drawHome(const Scene &s) {
  meadow(); dayRow(s); goalRow(s);
  if (s.view == V_NIGHT) cat(PIC_CAT_SLEEPY, 111, 101 + wave(4, 2));
  else cat(PIC_CAT_IDLE, 111, 101 + (moving ? 3 + hop(.95f, 7) : 0));
  buttons(163);
  if (s.view == V_NIGHT) for (int i = 0; i < 2; i++) {
    float t = fmodf((moving ? T / 3.6f : 0) + i / 2.0f + .15f, 1);
    Text o; o.c = t > .88f ? 0x8E8A78 : CREAM;
    text(t < .4f ? "z" : "Z", 108 + t * 18 + sinf(t * 7 + i) * 4, 90 - t * 34, 11 + t * 9, o);
  }
}
static void drawSad(const Scene &s, const char *say, int y) {
  meadow(); dayRow(s); goalRow(s); cat(PIC_CAT_SAD, 115, y + sink(11)); bubble(say); buttons(169);
}
static void drawPicker() {
  static const char *const name[4] = {"volley", "tennis", "gym", "hike"};
  const int at[4][2] = {{47, 43}, {122, 43}, {47, 121}, {122, 121}};
  const uint32_t f[4] = {0xC9D6FF, YELLOW, PINK, PAPER};
  meadow();
  for (int i = 0; i < 4; i++) {
    uint32_t q = i == 0 || i == 3 ? btnc(f[i]) : f[i]; float x = at[i][0], y = at[i][1];
    box(x, y, 71, 74, q);
    raw = q == PALE; icon(*EX_PIC[i], x + 35.5f, y + 27, i == 2 ? 2.6f : 2.7f, EX_COL[i][0], EX_COL[i][1]); raw = false;
    text(name[i], x + 35.5f, y + 64, 17, fit(56, true));
  }
}
static void drawLogged(const Scene &s) {
  static const char *const name[4] = {"volleyball!", "tennis!", "gym!", "hike!"};
  static const int8_t TILT[8] = {0, 5, 9, 5, 0, -5, -9, -5};
  bool ex = s.view == V_EXERCISE;
  meadow(ex && moving && (int)floorf(T / .4f) % 2);
  dayRow(s);
  if (ex) cat(PIC_CAT_HAPPY, 115, 97 + 2 + hop(.55f, 11));
  else cat(PIC_CAT_HAPPY, 115, 97, TILT[moving ? (int)floorf(T / .16f) % 8 : 0], true);
  panel(42, 142, 156, 36);
  if (ex) icon(*EX_PIC[s.act], 63, 160, 1.9f, EX_COL[s.act][0], EX_COL[s.act][1]);
  else icon(PIC_FRIENDS, 63, 160, 1.8f, PINK, GREEN);
  Text o = fit(110); o.left = true; text(ex ? name[s.act] : "friends!", 82, 166, 18, o);
  panel(70, 182, 100, 30, PINK); text("undo", 100, 202, 17, fit(42, true));
  for (int i = 0; i < 4; i++) { R(129 + i * 7, 192, 5, 10, INK); if (i >= s.left) R(130 + i * 7, 193, 3, 8, PINK); }
}
static void drawQuestion() {
  meadow(); panel(38, 44, 164, 92, btnc(PAPER));
  raw = true; icon(PIC_STAR, 120, 74, 3.4f, YELLOW, GREEN); raw = false;
  text("project finished?", 120, 122, 14.5f, fit(146, true));
  panel(46, 146, 72, 46, YELLOW); text("YES!", 82, 176, 22, fit(52, true));
  panel(122, 146, 72, 46, btnc(PAPER)); text("not yet", 158, 175, 14.5f, fit(54, true));
}
static void drawPower(const Scene &s) {
  if (!angles && (angles = (float *)bigAlloc(3600 * sizeof(float))))
    for (int y = 0; y < 60; y++) for (int x = 0; x < 60; x++) angles[y * 60 + x] = atan2f(y - 29.5f, x - 29.5f) * 180 / (float)M_PI + 720;
  float spin = moving ? fmodf(T * 24, 360) : 0;
  uint32_t A = N ? 0x4B3C94 : YELLOW, B = N ? 0x8A3F72 : PINK;
  raw = true;
  if (angles) for (int y = 0; y < 60; y++) for (int x = 0; x < 60; x++)
    R(x * 4, y * 4, 4, 4, (int)floorf(fmodf(angles[y * 60 + x] - spin, 360) / 15) % 2 ? A : B);
  raw = false;
  rim(N);
  for (int i = 0; i < 12; i++) { float x, y; polar(-90 + i * 30 - (moving ? T * 30 : 0), 94, x, y); starDot(x, y, 3, N ? CREAM : PAPER); }
  cat(PIC_CAT_POWER, 115, 103 + hop(.8f, 5));
  panel(56, 164, 128, 38, INK);
  char b[16]; snprintf(b, sizeof b, "LEVEL %d", s.level);
  Text o = fit(114); o.c = YELLOW; text(b, 120, 192, 26, o);
}
static void drawWeek(const Scene &s) {
  meadow(); panel(34, 45, 172, 148); R(40, 51, 160, 26, YELLOW); R(40, 77, 160, 2.5f, PINK);
  text("this week", 120, 70, 19, fit(108, true));
  Text o; o.cap = 14;
  for (int i = 0; i < 7; i++) text(DAY[i], 82 + i * 17, 93, 15, o);
  const Pic *p[3] = {&PIC_STAR, &PIC_FRIENDS, &PIC_GYM}; const int kind[3] = {2, 1, 0};
  const uint32_t a[3] = {YELLOW, PINK, BLUE}, b[3] = {GREEN, GREEN, PAPER};
  for (int j = 0; j < 3; j++) {
    int y = 110 + j * 30; icon(*p[j], 56, y, j == 2 ? 1.7f : 1.9f, a[j], b[j]);
    for (int d = 0; d < 7; d++) {
      if (s.did[d][kind[j]]) starDot(82 + d * 17, y, 1.9f, a[j]);
      else pic(PIC_S5, 82 + d * 17, y, 2.1f, {NONE, 0xCFD6F5, NONE, NONE});
    }
  }
  if (s.status[0]) text(s.status, 120, 210, 10, fit(130));
}
static void drawYear(const Scene &s) {
  meadow(); panel(36, 46, 168, 150); R(42, 52, 156, 34, YELLOW); R(42, 86, 156, 2.5f, PINK);
  text("2027", 120, 80, 26, fit(100, true));
  for (int i = 0; i < 52; i++) {
    float x = 48 + i % 13 * 12, y = 105 + i / 13 * 18.5f;
    uint32_t c = s.week[i] == W_MET ? 0x4DAA17 : s.week[i] == W_MISSED ? 0xE03A3A : s.week[i] == W_OPEN ? 0xAEB6E6 : 0xCFD6F5;
    if (s.weekStar[i]) pic(PIC_S5, x, y, 1.9f, {NONE, c, NONE, NONE});
    else pic(PIC_DOT, x, y, 2.2f, {NONE, c, NONE, NONE});
    if (i == s.weekNow) {
      uint32_t k = N ? CREAM : INK;
      R(x - 7, y - 7, 14, 2, k); R(x - 7, y + 5, 14, 2, k); R(x - 7, y - 7, 2, 14, k); R(x + 5, y - 7, 2, 14, k);
    }
  }
  char b[24]; if (s.weekNow >= 0) snprintf(b, sizeof b, "week %d of 52", s.weekNow + 1); else snprintf(b, sizeof b, "starts Jan 4");
  text(b, 120, 184, 14, fit(120));
}

// seconds: how long this screen has been open. Pass move = false for a still picture.
static void drawPet(uint16_t *picture, const Scene &s, float seconds, bool move = true) {
  fb = picture; T = move ? seconds : 0; moving = move; N = s.night; raw = false;
  switch (s.view) {
    case V_HOME: case V_NIGHT: drawHome(s); break;
    case V_LONELY: drawSad(s, "see a friend?", 112); break;
    case V_RESTLESS: drawSad(s, "no gym?", 112); break;
    case V_WORRIED: drawSad(s, "you're gna fail.", 113); break;
    case V_PICKER: drawPicker(); break;
    case V_EXERCISE: case V_FRIENDS: drawLogged(s); break;
    case V_QUESTION: drawQuestion(); break;
    case V_POWER: drawPower(s); break;
    case V_WEEK: drawWeek(s); break;
    case V_YEAR: drawYear(s); break;
  }
}
