# translations.manager.io

Translations of [Manager.io](https://www.manager.io) accounting software: one JSON file per language in
`translations/`, and a small static site that shows them and serves them. Deployed to Netlify on every push
to `main`. This repository is where translations are changed; Manager takes them from the site.

| Address | What it is |
| --- | --- |
| `/` | every language, with how much of it is translated |
| `/<code>/` | every label of one language beside the English, with the missing ones marked |
| `/<code>.json` | the language file itself, as Manager reads it |
| `/en/`, `/en.json` | the English text, generated from Manager's `Strings.cs` |
| `/review/` | the translations marked as doubtful, in every language, and the English labels marked as unclear |
| `/translations.zip` | every language file in one archive, for Manager's build to download |

## Downloading

Manager's build takes all the translations in one request:

```
https://translations.manager.io/translations.zip
```

The archive holds one file per language at its top level (`af.json`, `ar.json`, … `zh-tw.json`), in the form
Manager embeds them. There is no `en.json` in it: Manager has the English in `Strings.cs`. The same
translations always give the same bytes, so the archive changes only when a translation does.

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

- **English is not translated here.** The authoritative English text is in Manager's source code,
  [`Strings.cs`](https://github.com/managerhq/Manager/blob/main/ManagerServer/Globalization/Strings.cs).
  There is no `en.json` in this repository: the build reads the English from that file. See [English](#english).
- **A key that is not a label in `Strings.cs` is an error.** Delete it.
- **Never change a key** (the text on the left). Only the value is translated.
- **A missing label is shown in English.** To add one, take its key from the
  language's page on the site (or from [`/en.json`](https://translations.manager.io/en.json)) and add a line
  with the translation.
  If you are unsure of a translation, leave the key out rather than guess.
- **Keep placeholders.** `{0}`, `{1}` stand for values Manager fills in. The translation must have the same
  ones as the English, in whatever order suits the language.
- **No wrapping quotation marks, no leading or trailing spaces, no English repeated in front** of the
  translation. `npm run fix` repairs these.

## Review notes

A translation that looks wrong to someone who cannot correct it (they do not speak the language, or are
not sure of the term) gets a note in `review/<code>.json`:

```json
{
  "InventoryItems": {
    "value": "Асартымент",
    "note": "Means \"assortment\", not inventory items."
  }
}
```

`value` is the translation as it is now, copied exactly; `note` says in English what looks wrong. The site
shows the note beside the label on the language's page and lists every note on
[`/review/`](https://translations.manager.io/review/), so that a native speaker is prompted to look.

- **A note is a question, not a verdict.** Most were written without knowing the language.
- **If the translation is wrong, correct the translation.** Nothing else is needed: a note is shown only
  while the translation still equals its `value`, so it disappears with the next build.
  `npm run fix` removes such notes from the file.
- **If the translation is right, delete the note.**
- A note that is out of date never fails the build. A malformed one does.

### Notes on the English

When the same label is mistranslated in many languages, the cause is usually the English: a word that
can be read two ways, or a fragment that only makes sense beside what Manager puts after it. Such a label
gets a note in `review/en.json`, in the same form:

```json
{
  "Net": {
    "value": "Net",
    "note": "Payment terms prefix: shown before a number, with \"days\" after it (\"Net [30] days\"). Not net as opposed to gross."
  }
}
```

`value` is the English wording as it is now in `Strings.cs`; `note` says how the label is used. The site
shows the note beside the English on every language's page, so a translator has the context, and on
[`/en/`](https://translations.manager.io/en/). The note does not fix anything by itself: the remedy is
clearer wording in `Strings.cs`, and when the wording changes there the note goes out of date like any other.

## Commands

Node.js 22 or later; there is nothing to install.

```
npm start        # build, then preview on http://localhost:8080, rebuilding on change
npm run build    # check the translations, then build into _site/
npm test         # check the translations only
npm run fix      # repair the defects that have only one possible repair, and drop outdated review notes
```

`scripts/check.mjs` finds mechanical defects only: invalid JSON, keys Manager does not have, empty values, broken
placeholders, stray whitespace, invisible or lost characters. It does not judge wording. A defect fails the
build, so a broken file is never deployed and the site keeps serving the last good one.

## Adding a language

Add `translations/<code>.json` with `englishName`, `nativeName`, `direction` (`ltr` or `rtl`) and `strings`.
The code is lower case, as Manager uses it: `de`, `gsw`, `zh-tw`. Nothing else needs changing.

## English

The authoritative source of the English text is
[`ManagerServer/Globalization/Strings.cs`](https://github.com/managerhq/Manager/blob/main/ManagerServer/Globalization/Strings.cs)
in the Manager repository. Every label is a property there, named by its key, with the English wording as
its fallback:

```csharp
public static string AccessToken => Get(nameof(AccessToken)) ?? "Access Token";
```

Manager shows that English text whenever a language has no translation for the key, and for English itself,
so it needs no English file and this repository has none. `scripts/english.mjs` fetches `Strings.cs` from
GitHub whenever the translations are checked or the site is built, and the English on the site (`/en/`,
`/en.json`) is generated from it. If GitHub cannot be reached, the copy fetched last (`.cache/`) is used.

- **To change English wording or add a label,** change `Strings.cs` in Manager and push it. The site shows
  it from its next build; a push to Manager does not rebuild this site by itself.
- **To check against a `Strings.cs` that is not pushed yet,** set the environment variable `STRINGS_CS` to
  its path.
- **A new label** is shown in English in every language until it is translated.
- **When the English wording of a label changes its meaning,** delete that key from the other languages so
  they fall back to English instead of saying the old thing.

## Layout

```
translations/     the language files: the only thing translators change
review/           notes on translations that need a native speaker's eye; en.json: notes on unclear English
scripts/english.mjs reads the English text from Manager's Strings.cs
scripts/check.mjs the checks
scripts/review.mjs reads the review notes
scripts/build.mjs writes _site/
scripts/zip.mjs   writes translations.zip
scripts/serve.mjs local preview
public/           style sheet, script and icons, copied as they are
netlify.toml      Netlify build settings
```
