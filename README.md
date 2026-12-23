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

## Build it

Builds run on Expo's servers, so no Android Studio or Xcode is needed. You need [Node.js](https://nodejs.org) 22 and an Expo account.

```bash
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

- `preview` makes an APK that installs directly on an Android phone. It needs no store account.
- `production` makes the build for the stores. The iPhone one needs an Apple Developer account.

The first build asks to create the Expo project and an Android keystore. Answer yes to both, then commit the project ID it adds to `app.json`. Expo keeps the keystore.

## Where things are

- `src/app`: the four tabs, Today, Add food, History and Settings
- `src/lib`: the rules for days, goals, weight and food search, with their tests
- `src/hooks/useAppState.ts`: saves and shares the app's data
- `src/constants/theme.ts` and `src/components/ui`: the colours, type and shared parts every screen is built from
- `src/constants/app.ts`: the app name, the health note and the food data credit
- `src/data/privacyPolicy.json`: the privacy policy. After a change, run `node scripts/build-privacy-page.js` to update `docs/privacy.html`
- `testing/phone-checklist.md`: what to try on real phones before a release
- `scripts/build-icons.js`: draws the icon, splash image and favicon
- `scripts/build-food-data.js`: builds the food table from the USDA files

Food values come from the USDA National Nutrient Database for Standard Reference, Release 28, which is in the public domain. Sri Lankan dishes (`src/data/sriLankanFoods.json`) come from [Opatha et al. (2025)](https://doi.org/10.1016/j.jfca.2025.107230), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Five dishes in that paper are left out because their printed numbers do not add up: prawn curry, devilled chicken, devilled fish, chicken meatball curry and sweet potato curry. The curry spoon size comes from [Jayawardena and Herath (2017)](https://doi.org/10.1186/s40795-017-0160-4), also CC BY 4.0.
