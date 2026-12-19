#!/usr/bin/env bash
# Opens Family Wall full-screen. Started automatically when the desktop starts.
URL="http://localhost/?wall"
BROWSER="$(command -v chromium || command -v chromium-browser)"

# Wait for the server (up to 60s).
for i in $(seq 60); do curl -s -o /dev/null http://localhost/ && break; sleep 1; done

# Clear any "Chromium didn't shut down correctly" bar after a power cut.
PREFS="$HOME/.config/chromium/Default/Preferences"
[ -f "$PREFS" ] && sed -i 's/"exited_cleanly":false/"exited_cleanly":true/; s/"exit_type":"[^"]*"/"exit_type":"Normal"/' "$PREFS"

exec "$BROWSER" --kiosk --noerrdialogs --disable-infobars --disable-session-crashed-bubble \
  --disable-pinch --overscroll-history-navigation=0 --check-for-update-interval=31536000 \
  --password-store=basic --autoplay-policy=no-user-gesture-required \
  --ozone-platform=wayland --enable-features=OverlayScrollbar "$URL"
