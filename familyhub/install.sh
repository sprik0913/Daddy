#!/usr/bin/env bash
# Sets up Family Hub on a Raspberry Pi running Raspberry Pi OS (64-bit, with desktop).
# Safe to run again: it updates the program and keeps everything the family saved.
set -euo pipefail

say() { printf '\n\033[1;32m%s\033[0m\n' "$*"; }
[ "$(id -u)" -ne 0 ] || { echo "Run this without sudo: ./install.sh"; exit 1; }
[ "$(uname -m)" = aarch64 ] || { echo "This needs the 64-bit version of Raspberry Pi OS (this one is $(uname -m))."; exit 1; }

HERE="$(cd "$(dirname "$0")" && pwd)"
DATA="$HOME/.familyhub"
MODELS="$DATA/models"
UNITS="$HOME/.config/systemd/user"

say "1 of 5: Installing system pieces"
sudo apt-get update
sudo apt-get install -y python3-venv alsa-utils unzip curl
command -v chromium >/dev/null || command -v chromium-browser >/dev/null || sudo apt-get install -y chromium || sudo apt-get install -y chromium-browser
BROWSER="$(command -v chromium || command -v chromium-browser)"

say "2 of 5: Installing the hub"
mkdir -p "$MODELS" "$UNITS" "$HOME/.config/autostart"
chmod 700 "$DATA"
python3 -m venv "$DATA/venv"
"$DATA/venv/bin/pip" install --upgrade -r "$HERE/requirements.txt"

say "3 of 5: Downloading the voice (about 110 MB, only the first time)"
if ! ls -d "$MODELS"/vosk-model* >/dev/null 2>&1; then
  tmp="$(mktemp -d)"
  curl -fL --retry 3 -o "$tmp/vosk.zip" https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip
  unzip -q "$tmp/vosk.zip" -d "$tmp"
  mv "$tmp/vosk-model-small-en-us-0.15" "$MODELS/"
  rm -r "$tmp"
fi
VOICE=https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/joe/medium/en_US-joe-medium.onnx
rm -f "$MODELS"/en_US-amy-medium.onnx*
if [ ! -f "$MODELS/en_US-joe-medium.onnx" ]; then
  curl -fL --retry 3 -o "$MODELS/en_US-joe-medium.onnx.json" "$VOICE.json"
  curl -fL --retry 3 -o "$MODELS/voice.part" "$VOICE"
  mv "$MODELS/voice.part" "$MODELS/en_US-joe-medium.onnx"
fi

say "4 of 5: Making it start by itself"
unit() { # name, module, description
  cat > "$UNITS/$1.service" <<UNIT
[Unit]
Description=$3
StartLimitIntervalSec=0

[Service]
WorkingDirectory=$HERE
ExecStart="$DATA/venv/bin/python" -m $2
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
UNIT
}
unit familyhub hub.server "Family Hub"
unit familyhub-voice hub.listen "Family Hub voice"
systemctl --user daemon-reload
systemctl --user enable familyhub familyhub-voice
systemctl --user restart familyhub familyhub-voice
sudo loginctl enable-linger "$USER"

cat > "$DATA/screen.sh" <<SCREEN
#!/bin/sh
# Opens the hub full screen, and opens it again if it ever closes.
until curl -sf -o /dev/null http://localhost:8080/; do sleep 1; done
while true; do
  "$BROWSER" --kiosk --noerrdialogs --no-first-run --disable-session-crashed-bubble --disable-pinch \\
    --overscroll-history-navigation=0 --autoplay-policy=no-user-gesture-required --password-store=basic \\
    --ozone-platform-hint=auto --user-data-dir="$DATA/browser" "http://localhost:8080/?kiosk=1"
  sleep 2
done
SCREEN
chmod +x "$DATA/screen.sh"
cat > "$HOME/.config/autostart/familyhub.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=Family Hub
Exec=$DATA/screen.sh
DESK

say "5 of 5: Keeping the screen on"
if command -v raspi-config >/dev/null; then
  sudo raspi-config nonint do_blanking 1 || true      # 1 means: never blank the screen
  sudo raspi-config nonint do_squeekboard S3 || true  # the hub has its own on-screen keyboard
  sudo raspi-config nonint do_boot_behaviour B4 || true # start straight to the desktop
fi

if ! arecord -l 2>/dev/null | grep -q '^card'; then
  echo; echo "No microphone found yet. Plug in a USB one and it will start listening by itself."
fi
say "All done! On your phones, open:  http://$(hostname).local:8080"
echo "Restart to see it on the big screen:  sudo reboot"
