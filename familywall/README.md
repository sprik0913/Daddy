# 🏡 Family Wall

A touchscreen family calendar for the wall. It's free: no subscription, no ads, no account.

![Family Wall on a 1080p touchscreen](screenshot.png)

- **📅 Calendar:** the next 7 days at a glance, plus a month view. It can also show your Google, iPhone and Outlook calendars.
- **⭐ Chores:** each kid gets a checklist with big tap targets, stars, streaks and confetti, plus rewards to cash stars in for.
- **🍽️ Meals:** plan dinners for the week. Saved meals add their ingredients to the grocery list in one tap.
- **🛒 Lists:** groceries, to-dos and any other list you want.
- **📱 Phones:** open the same page on any phone on your Wi-Fi. Changes show up on the wall right away.
- **🌙 Night mode:** the screen goes dark with a dim clock at bedtime. A tap wakes it.
- **🔒 Parent PIN:** kids can check off chores, but only grown-ups can change chores, rewards and settings.

Everything runs on the Raspberry Pi behind the screen, and your family's data stays in your house.

---

## 1. Shopping list (about $250–450)

| Part | Notes |
|---|---|
| **Raspberry Pi 5 (4 GB)** | A Pi 4 also works. |
| **Official Raspberry Pi 27W USB-C power supply** | Cheap phone chargers cause problems. |
| **32 GB+ microSD card** | SanDisk or Samsung. |
| **Pi case** | Get one with VESA holes, or use strong velcro to stick the Pi to the back of the monitor. |
| **21.5"–24" touchscreen monitor, 1920×1080, with USB touch** | Search for "USB touchscreen monitor 22 inch". It must say **plug and play** or **driverless (HID)** for touch. |
| **Micro-HDMI to HDMI cable** | ⚠️ The Pi 4 and Pi 5 have **micro**-HDMI ports, so a normal HDMI cable won't fit. |
| **USB cable for the touch signal** | Usually included with the monitor (USB-A to USB-B or USB-C). |
| **Slim VESA wall mount** | Match the monitor's VESA size (usually 75×75 or 100×100). |
| *(Optional)* **In-wall power/cable kit** | Hides the cords for a clean look. |

## 2. Set up the Raspberry Pi (one time, about 20 minutes)

1. On your computer, install **Raspberry Pi Imager** from raspberrypi.com/software.
2. Choose your Pi model, then **Raspberry Pi OS (64-bit)**, the normal desktop version, and pick your microSD card.
3. Click **Edit settings** and set:
   - **Hostname:** `familywall`
   - **Username and password** (write them down)
   - **Wi-Fi name and password**
   - **Time zone** (important for the clock and calendar)
4. Write the card, put it in the Pi, connect the monitor (HDMI **and** the USB touch cable) and plug in power.
5. When the desktop appears, open **Terminal** (the black icon at the top) and type:

```bash
git clone https://github.com/sprik0913/Daddy.git
cd Daddy/familywall
./pi/install.sh
sudo reboot
```

> No Terminal? You can also download the repo as a ZIP (green **Code** button → Download ZIP), unzip it on the Pi
> and run `./pi/install.sh` from inside the `familywall` folder.

After the reboot, **Family Wall opens full-screen by itself.** 🎉

## 3. Make it yours (from your phone)

1. On your phone (on home Wi-Fi), open **http://familywall.local**.
   - If that doesn't load, use the Pi's IP address, which the installer printed at the end (like `http://192.168.1.50`).
2. Add it to your home screen so it works like an app:
   - **iPhone:** tap Share → **Add to Home Screen**
   - **Android:** tap ⋮ → **Add to Home screen**
3. Tap **⚙️ Settings** and:
   - **Family:** rename "Kid 1" and "Kid 2", pick their pictures and colors, and add or remove people.
   - **Parent PIN:** set one so kids can't change chores or rewards.
   - **Weather location:** type your town or ZIP code.
   - **Linked calendars:** paste Google or iPhone calendar links (Settings explains where to find them).
4. Tap **⭐ Chores** to set each kid's chores, which days they happen and how many stars they're worth.
5. Tap **🍽️ Meals** to plan dinners, and save your regular meals with their ingredients.

## Using it

- **Kids:** tap a chore to check it off. Finishing all of them sets off a big celebration.
- **Stars:** each kid's star total is in the corner of their card. To spend them, open **Chores → Rewards**, tap a reward, then tap the kid's name (asks for the PIN).
- **Add an event:** tap an empty spot in a day column, or use **Calendar → ＋ Event**.
- **Plan dinner:** tap the dinner slot at the bottom of any day.
- **The wall goes back to Home** after 3 minutes without a touch, and sleeps at night (set the times in Settings).

## Away from home?

Phones only reach the wall on your home Wi-Fi. To use it from anywhere, install the free
**Tailscale** app on the Pi and on your phones. That gives you a private link to the Pi with no port opening and no cost.

## Updating

```bash
cd ~/Daddy/familywall && git pull && ./pi/install.sh
```

Your family's data is kept in `/var/lib/familywall/family.json`, with a daily backup in
`/var/lib/familywall/backups/` (the last 14 days). Updating never touches it.

## Fixes for common problems

| Problem | Fix |
|---|---|
| Touch doesn't work | Make sure the **USB** cable from the monitor is plugged into the Pi, not only the HDMI. |
| Screen goes black during the day | Check the sleep and wake times in Settings. Tap the screen to wake it for 3 minutes. |
| Emoji show as boxes | Run `sudo apt install fonts-noto-color-emoji` and reboot. |
| Need to get out of full-screen | Plug in a keyboard and press **Alt+F4**. |
| Wall shows "Reconnecting…" | `sudo systemctl restart familywall` |
| See what's wrong | `journalctl -u familywall -n 50` |

## Running it on a computer (to try it out)

Needs Node.js 18 or newer:

```bash
cd familywall
node server.js          # then open http://localhost:8080 (add ?wall for the wall view)
```
