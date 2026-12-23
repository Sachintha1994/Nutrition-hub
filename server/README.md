# KemaLog scan server

A small Cloudflare Worker. The app sends it a food photo, it asks the AI what is on the plate, and it returns the foods with their weight, calories and macros. It exists so the AI key never ships inside the app, and so a day's AI bill has a ceiling.

## Choose a model first

1. Put 20 or so JPEG photos of meals in `server/photos` (git ignores it). Where you know the real calories, add them to the name: `kottu_850.jpg`.
2. Create an Anthropic API key in the [Claude Console](https://platform.claude.com) and set it as `ANTHROPIC_API_KEY` in your terminal.
3. Run it. Every photo is one paid request per model.

```bash
npm install
npm run try-photos
```

Set `MODEL` in `wrangler.jsonc` to the one you pick.

## Put it online

```bash
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY
npm run deploy
```

Then give the app the address that `deploy` prints, with `/scan` at the end, as `EXPO_PUBLIC_SCAN_URL`: in a `.env.local` file for `expo start`, and under `env` of each build profile in `eas.json` for builds. Without it the app hides the scan button.

## Cost

`DAILY_LIMIT` in `wrangler.jsonc` caps the scans for everyone together in one UTC day, and `DAILY_LIMIT_PER_ADDRESS` caps one internet address. There are no accounts, so anyone who finds the address can use up that day's scans, but not more. Set a monthly spend limit in the Claude Console as well.

## Check it

```bash
npm run check
npm test
```

The tests run the real server on your computer against a stand-in for the AI, so they need no key and cost nothing.
