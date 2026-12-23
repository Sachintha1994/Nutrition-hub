/**
 * Writes the public privacy policy page from the same text the app shows.
 * Run it after every change to src/data/privacyPolicy.json.
 */
const fs = require('fs');
const path = require('path');

const policy = require('../src/data/privacyPolicy.json');

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sections = policy.sections
  .map(({ title, body }) =>
    [`<h2>${escape(title)}</h2>`, ...body.map((text) => `<p>${escape(text)}</p>`)].join('\n')
  )
  .join('\n');

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(policy.title)}</title>
<style>
body { font: 17px/1.6 system-ui, sans-serif; max-width: 42rem; margin: 0 auto; padding: 2rem 1.25rem; color: #111726; background: #fff; }
h1 { line-height: 1.2; }
h2 { font-size: 1.15rem; margin-top: 2rem; }
a { color: #047857; }
</style>
</head>
<body>
<h1>${escape(policy.title)}</h1>
<p>Last updated: ${escape(policy.updated)}</p>
${sections}
<p><a href="${policy.contactUrl}">${escape(policy.contactUrl)}</a></p>
</body>
</html>
`;

const out = path.join(__dirname, '../docs/privacy.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, page);
