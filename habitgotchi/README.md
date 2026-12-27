# Habitgotchi

A habit tracker Tamagotchi. This is the code for the Waveshare ESP32-S3-Touch-LCD-1.28.

**[Read the tutorial](https://www.feliciamtang.com/#guide)** for the parts, the print files, and how to put it together.

## Put it on your screen

1. Get all the files in this folder. (The [full download](https://www.feliciamtang.com/habitgotchi/habitgotchi-kit.zip) has them too, in `code/habitgotchi`.)
2. Make a copy of `secrets_example.h`, name it `secrets.h`, and type in your Wi-Fi. Keep that file to yourself!
3. Ask Claude Code to put it on the board, or do it yourself with [arduino-cli](https://arduino.github.io/arduino-cli/):

```
FQBN="esp32:esp32:esp32s3:FlashSize=16M,PSRAM=enabled,CDCOnBoot=default,PartitionScheme=app3M_fat9M_16MB"
arduino-cli compile --fqbn "$FQBN" habitgotchi
arduino-cli upload  --fqbn "$FQBN" -p <PORT> habitgotchi
```

It needs the `esp32:esp32` boards (made with 4.0.0) and the library "GFX Library for Arduino" by Moon On Our Nation (made with 1.7.0).

Your time zone, your goals, and `HAS_BUTTON` are near the top of `habitgotchi.ino`.
