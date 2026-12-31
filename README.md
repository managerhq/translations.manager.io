# translations.manager.io

Translations of [Manager.io](https://www.manager.io) accounting software: one JSON file per language in
`translations/`, and a small static site that shows them and serves them. Deployed to Netlify on every push
to `main`. This repository is where translations are changed; Manager takes them from the site.

| Address | What it is |
| --- | --- |
| `/` | every language, with how much of it is translated |
| `/<code>/` | every label of one language beside the English, with the missing ones marked |
| `/<code>.json` | the language file itself, as Manager reads it |
| `/index.json` | list of the languages, with a SHA-256 hash of each file so unchanged ones can be skipped |

## Translating

Each language is one file, `translations/<code>.json`:

```json
{
  "englishName": "German",
  "nativeName": "Deutsch",
  "direction": "ltr",
  "strings": {
    "Accepted": "Angenommen",
    "AccessToken": "Zugriffstoken"
  }
}
```

To correct or add a translation, open the language on the site and choose **Edit on GitHub** (or edit the
file here), change the text on the right of the colon, and propose the change. Once it is merged the site
is rebuilt.

- **`en.json` is the source.** Its keys are the labels Manager has; a key that is not in `en.json` is an error.
- **Never change a key** (the text on the left). Only the value is translated.
- **A missing label is shown in English.** To add one, copy its line from `en.json` and translate the value.
  If you are unsure of a translation, leave the key out rather than guess.
- **Keep placeholders.** `{0}`, `{1}` stand for values Manager fills in. The translation must have the same
  ones as the English, in whatever order suits the language.
- **No wrapping quotation marks, no leading or trailing spaces, no English repeated in front** of the
  translation. `npm run fix` repairs these.

## Commands

Node.js 22 or later; there is nothing to install.

```
npm start        # build, then preview on http://localhost:8080, rebuilding on change
npm run build    # check the translations, then build into _site/
npm test         # check the translations only
npm run fix      # repair the defects that have only one possible repair
```

`scripts/check.mjs` finds mechanical defects only: invalid JSON, unknown keys, empty values, broken
placeholders, stray whitespace, invisible or lost characters. It does not judge wording. A defect fails the
build, so a broken file is never deployed and the site keeps serving the last good one.

## Adding a language

Add `translations/<code>.json` with `englishName`, `nativeName`, `direction` (`ltr` or `rtl`) and `strings`.
The code is lower case, as Manager uses it: `de`, `gsw`, `zh-tw`. Nothing else needs changing.

## Adding or changing a label

Labels come from Manager. A new one is added to `en.json` first; each language shows it in English until it
is translated. When the English wording of a label changes its meaning, delete that key from the other
languages so they fall back to English instead of saying the old thing.

## Layout

```
translations/     the language files: the only thing translators change
scripts/check.mjs the checks
scripts/build.mjs writes _site/
scripts/serve.mjs local preview
public/           style sheet, script and icons, copied as they are
netlify.toml      Netlify build settings
```
