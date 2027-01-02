# Higgsfield studio

A private web app for making images and videos with the [Higgsfield API](https://docs.higgsfield.ai).
Type what you want, pick a model, optionally add a photo to animate, and generate.

Not made by or affiliated with Higgsfield. Generations are charged to your own Higgsfield API balance;
the app shows Higgsfield's price estimate under the Generate button.

## Run it on your computer
1. Install [Node.js](https://nodejs.org) 22 or newer.
2. Create an API key at [console.higgsfield.ai](https://console.higgsfield.ai) and add funds there.
3. Copy `.env.example` to `.env` and paste in the key ID and secret.
4. In this folder run `npm start`, then open http://localhost:4173.

There is nothing to install with npm. To use it from a phone on the same Wi-Fi, set `APP_PASSCODE`
in `.env`, restart, and open `http://<your computer's IP>:4173`.

## Put it online (Netlify)
Use this folder (`higgsfield`) as the site's base directory and set three environment variables:
`HF_API_KEY_ID`, `HF_API_KEY_SECRET` and `APP_PASSCODE`. Online, the app refuses to work without a
passcode, because anyone with the address could otherwise spend your balance. Make it long.

## Good to know
- Higgsfield deletes files about 7 days after they finish. Save the ones you want.
- The list of your work is kept in that browser only, not shared between devices.
- Failed, blocked and canceled generations are not charged, according to Higgsfield's docs.
- Photos are shrunk to 2048 px and lose their location data before upload.

## Files
- `api.mjs`: the server side; holds the key and talks to Higgsfield
- `models.mjs`: models and their settings, from Higgsfield's published schemas
- `public/`: the page
- `npm test`: tests against a stand-in API, so they cost nothing
