export const APP_NAME = 'KemaLog';

/** Both stores ask health apps to say this inside the app and in the listing. */
export const HEALTH_NOTE =
  'KemaLog is not a medical device and does not diagnose, treat, cure or prevent any medical condition. ' +
  'Talk to a doctor or dietitian before you change your diet, and before any medical decision, ' +
  'above all if you are pregnant, under 18, or have a health condition or an eating disorder.';

export const FOOD_DATA_NOTE =
  'Food values come from the USDA National Nutrient Database for Standard Reference, Release 28. ' +
  'They are averages, so the food on your plate can differ.';

/** The address of the scan server in /server. Photo scanning is hidden when it is not set. */
export const SCAN_URL = process.env.EXPO_PUBLIC_SCAN_URL ?? '';

export const PHOTO_NOTE =
  'The photo you scan goes to our server, which passes it to Anthropic, an AI company, to estimate the foods in it. ' +
  'We do not keep the photo. Your name, goals and diary are not sent.';
