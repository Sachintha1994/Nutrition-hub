# KemaLog

A food and water diary for iPhone and Android, built with Expo. Everything a person logs stays on their phone: there is no account, no server and no tracking.

## Run it

```bash
npm install
npx expo start
```

## Check it

```bash
npm test
npx tsc --noEmit
```

## Where things are

- `src/app`: the four tabs, Hub, Add Food, History and Settings
- `src/lib`: the rules for days, goals and food search, with their tests
- `src/hooks/useAppState.ts`: saves and shares the app's data
- `src/constants/app.ts`: the app name, the health note and the food data credit
- `src/data/privacyPolicy.json`: the privacy policy. After a change, run `node scripts/build-privacy-page.js` to update `docs/privacy.html`
- `testing/phone-checklist.md`: what to try on real phones before a release
- `scripts/build-icons.js`: draws the icon, splash image and favicon
- `scripts/build-food-data.js`: builds the food table from the USDA files

Food values come from the USDA National Nutrient Database for Standard Reference, Release 28, which is in the public domain.
