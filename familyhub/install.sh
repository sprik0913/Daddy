#!/usr/bin/env bash
# Sets up Family Hub on a Raspberry Pi running Raspberry Pi OS (64-bit, with desktop).
# Safe to run again: it updates the program and keeps everything the family saved.
set -euo pipefail

say() { printf '\n\033[1;32m%s\033[0m\n' "$*"; }
[ "$(id -u)" -ne 0 ] || { echo "Run this without sudo: ./install.sh"; exit 1; }
[ "$(uname -m)" = aarch64 ] || { echo "This needs the 64-bit version of Raspberry Pi OS (this one is $(uname -m))."; exit 1; }

HERE="$(cd "$(dirname "$0")" && pwd)"
DATA="$HOME/.familyhub"
UNITS="$HOME/.config/systemd/user"

say "1 of 4: Installing system pieces"
sudo apt-get update
sudo apt-get install -y python3-venv curl
command -v chromium >/dev/null || command -v chromium-browser >/dev/null || sudo apt-get install -y chromium || sudo apt-get install -y chromium-browser
BROWSER="$(command -v chromium || command -v chromium-browser)"

say "2 of 4: Installing the hub"
mkdir -p "$DATA" "$UNITS" "$HOME/.config/autostart"
chmod 700 "$DATA"
python3 -m venv "$DATA/venv"
"$DATA/venv/bin/pip" install --upgrade -r "$HERE/requirements.txt"

say "3 of 4: Making it start by itself"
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
systemctl --user disable --now familyhub-voice 2>/dev/null || true # older versions listened for a wake word
rm -f "$UNITS/familyhub-voice.service"
systemctl --user daemon-reload
systemctl --user enable familyhub
systemctl --user restart familyhub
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

say "4 of 4: Keeping the screen on"
if command -v raspi-config >/dev/null; then
  sudo raspi-config nonint do_blanking 1 || true      # 1 means: never blank the screen
  sudo raspi-config nonint do_squeekboard S3 || true  # the hub has its own on-screen keyboard
  sudo raspi-config nonint do_boot_behaviour B4 || true # start straight to the desktop
fi

say "All done! On your phones, open:  http://$(hostname).local:8080"
echo "Restart to see it on the big screen:  sudo reboot"
