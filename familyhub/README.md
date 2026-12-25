# Family Hub

A touchscreen family calendar and voice helper for the kitchen, running on a Raspberry Pi 5. No subscription.
Everything the family saves stays on the Pi.

![The Today screen](../docs/familyhub-today.png)

| Page | What it does |
|---|---|
| **Today** | A family photo with the time, the day's Scripture, live radar, a card for each kid (chores left, homework, what's next), schedule, dinner, to-dos, countdowns, notes to each other, and the week ahead |
| **Each kid's page** | Tap a name: their photo, responsibilities, week, homework, weekly allowance and savings goals |
| **Faith** | The day's Scripture, a short devotional written for that verse, something to talk about, and prayer requests you can mark answered |
| **Weather** | Live radar, future radar for the next 12 hours, snow and rain totals, storm warnings, and the week ahead. **Change town** takes a town or a ZIP code |
| **Gather** | Family devotions, full screen: the verse, something to talk about, who you're praying for, and the Lord's prayer. It counts every time your family does it |
| **Calendar** | Month and week, a color per person, school, sports and church schedules, repeating events, holidays, plus your Google, Apple or Outlook calendars |
| **Chores** | Each person's responsibilities for the day. Any chore can pay extra on top of allowance. **Chores by age** fills in a good set for each child. **Pick** chooses one and says it out loud for kids who don't read yet, **Race** is a timed sprint with a family record, and a **Family goal** counts everyone's chores toward something you all get |
| **Meals** | Plan the week, fill in dinners with one tap, turn the week into a shopping list, cook step by step with timers |
| **Lists** | Shopping (sorted by aisle), to-do and homework with due dates. On phones, each shopping item links to Amazon |
| **Quiet screen** | After five minutes: your photos, or mountain photographs with the day's verse. A dim clock at night |

## What you need
- Raspberry Pi 5 with its power supply and microSD card, and the touchscreen
- **HDMI cable** (Pi's small HDMI port nearest the power plug, to the screen)
- **USB cable from the screen to the Pi**. This one carries touch; HDMI alone doesn't
- **USB microphone**, for the wake word
- **Speaker**: the screen's own if it has one, or a USB speaker. The Pi 5 has no headphone jack
- A keyboard and mouse for the first setup only

## Setup
1. Put the Pi together, with the active cooler on, and plug everything in. Power goes in last.
2. Follow the welcome screens: pick your country and time zone, join your Wi-Fi.
   (No welcome screen? The card needs Raspberry Pi OS, 64-bit, from https://www.raspberrypi.com/software/)
3. Open **Terminal** (the black icon at the top) and paste:
   ```
   git clone -b claude/confident-hamilton-boawp4 https://github.com/sprik0913/Daddy.git
   cd Daddy/familyhub && ./install.sh
   ```
4. When it finishes, type `sudo reboot`. The hub opens full screen and asks who lives in your house.
5. On your phones, open the address shown in **Settings** and add it to the home screen.

## Talking to it
Say **"Maverick"**, then ask. You can change the name in Settings.

- "Add milk and eggs to the shopping list"
- "Set a pasta timer for ten minutes"
- "What's for dinner tomorrow?" / "Let's have tacos for dinner"
- "How do I make pancakes?"
- "Add soccer practice Friday at four"
- "Lily fed the dog" / "What chores does Lily have?" / "How much money does Lily have?" / "What homework does Lily have?"
- "What's on the calendar today?" / "How many days until Christmas?"
- "Family time" / "Gather the family"
- "Say grace" / "Bedtime prayer" / "The Lord's prayer"
- "Pray for Grandpa" / "What are we praying for?"
- "Read the Bible verse" / "Tell me a joke" / "Do I need a coat?"
- "Good morning" / "Good night"

Those are free. For anything else (questions, bedtime stories, brand-new recipes), add a Claude API key from
https://platform.claude.com in Settings. Anthropic bills for what you use, so set a monthly limit there.
Those questions, along with names, the next two weeks of events, meals and the shopping list, are then sent to Claude.

It doesn't play music, control lights or place orders. Keep an Echo for those if you use them.

## Good to know
- The microphone's sound never leaves the Pi. Only the words of a question sent to Claude do.
- Anyone on your home Wi-Fi can open the hub and change things. Don't open port 8080 to the internet.
- Google and the others only send events in. Change those events in their own app. Google can take a few hours to pass on a change.
- A copy of your data is saved each day in `~/.familyhub/backups`, for the last seven days.
- **Updates** install themselves between 2 and 5 in the morning, and one that fails its tests is taken back out. To update right away, tap **Get the latest version** in Settings. If that ever fails: `cd ~/Daddy && git pull && cd familyhub && ./install.sh`
- **Leave full screen:** plug in a keyboard and press Alt+F4 (it reopens in two seconds). To stop it for good, delete `~/.config/autostart/familyhub.desktop` and restart.
- **Something wrong?** `journalctl --user -u familyhub -u familyhub-voice -n 50`
- **It can't hear you:** run `arecord -l` to see the microphones. To choose one, run `systemctl --user edit familyhub-voice`, add `[Service]` and `Environment=FAMILYHUB_MIC=plughw:2,0` (use your card number), then restart.

## For whoever works on it next
`hub/` is the Python server (standard library plus `requirements.txt`), `web/` is the page with no build step.
Run it anywhere with `python -m hub.server` and open http://localhost:8080. Tests: `python -m unittest discover tests`.

Verses are from the King James Version. Recipe search is by TheMealDB, weather by Open-Meteo, radar, warnings, snow and rain maps by the National Weather Service (maps cover the lower 48 states), future radar from its HRRR model by Iowa State University, the radar's map from US Census outlines (us-atlas), speech by Vosk and Piper.
Fonts: Inter and Newsreader (SIL Open Font License, in `web/fonts`).

The photographs in `web/img` are from the Library of Congress, which lists no known restrictions on publication.
Cropped, and converted to black and white:
- `holy-cross.jpg`: Mount of the Holy Cross in the clouds, Colorado. Detroit Photographic Co., [item 2008676335](https://www.loc.gov/pictures/item/2008676335/)
- `teton-*.jpg`: the Teton Range, Wyoming. Carol M. Highsmith, [Highsmith Archive](https://www.loc.gov/pictures/collection/highsm/), images 48167, 38176, 38180 and 48179
