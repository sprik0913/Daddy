#!/usr/bin/env bash
# Family Wall installer for Raspberry Pi OS (Desktop). Run from the familywall folder:
#   ./pi/install.sh
# Safe to run again any time (that's also how you update).
set -euo pipefail

HERE="$(cd "$(dirname "$0")/.." && pwd)"
APP=/opt/familywall
DATA=/var/lib/familywall
USER_NAME="${SUDO_USER:-$USER}"
USER_HOME="$(getent passwd "$USER_NAME" | cut -d: -f6)"

echo "==> Installing packages (Node.js, Chromium, emoji font)…"
sudo apt-get update -qq
sudo apt-get install -y -qq nodejs fonts-noto-color-emoji >/dev/null
if ! command -v chromium >/dev/null && ! command -v chromium-browser >/dev/null; then
  sudo apt-get install -y -qq chromium >/dev/null || sudo apt-get install -y -qq chromium-browser >/dev/null
fi
node -v

echo "==> Copying the app to $APP…"
sudo mkdir -p "$APP" "$DATA"
sudo cp -r "$HERE/server.js" "$HERE/public" "$APP/"
sudo cp "$HERE/pi/kiosk.sh" "$APP/kiosk.sh"
sudo chmod +x "$APP/kiosk.sh"
sudo chown -R "$USER_NAME": "$DATA"

echo "==> Starting the Family Wall server (starts on every boot)…"
sudo tee /etc/systemd/system/familywall.service >/dev/null <<UNIT
[Unit]
Description=Family Wall
After=network-online.target
Wants=network-online.target

[Service]
User=$USER_NAME
Environment=PORT=80
Environment=DATA_DIR=$DATA
ExecStart=$(command -v node) $APP/server.js
Restart=always
RestartSec=3
AmbientCapabilities=CAP_NET_BIND_SERVICE

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now familywall
sudo systemctl restart familywall

echo "==> Opening the wall screen full-screen when the Pi starts…"
# labwc (current Raspberry Pi OS)
mkdir -p "$USER_HOME/.config/labwc"
AUTOSTART="$USER_HOME/.config/labwc/autostart"
touch "$AUTOSTART"
grep -q familywall "$AUTOSTART" || echo "$APP/kiosk.sh &  # familywall" >> "$AUTOSTART"
# wayfire (older Bookworm images)
WF="$USER_HOME/.config/wayfire.ini"
if [ -f "$WF" ] && ! grep -q familywall "$WF"; then
  printf '\n[autostart]\nfamilywall = %s/kiosk.sh\n' "$APP" >> "$WF"
fi
chown -R "$USER_NAME": "$USER_HOME/.config"

echo "==> Keeping the screen on (Family Wall dims itself at night)…"
if command -v raspi-config >/dev/null; then sudo raspi-config nonint do_blanking 1 || true; fi

IP="$(hostname -I | awk '{print $1}')"
echo
echo "✅ Done! Restart the Pi (sudo reboot) and the wall screen opens by itself."
echo "   On phones (same Wi-Fi) open:  http://$(hostname).local   or   http://$IP"
