# CLAUDE.md

Translations of Manager.io (accounting software). Read README.md first: it defines the file format,
the rules for keys and placeholders, and the commands. This file adds only what an agent needs beyond it.

## What you may change

- `translations/<code>.json` is the work. Change values, add missing keys, delete invalid keys.
- Never add `translations/en.json` or edit English here. English lives in Manager's `Strings.cs`; if
  the English is wrong or ambiguous, say so instead of working around it in a translation, and record
  it in `review/en.json` (README.md, "Notes on the English"): the key, the English wording as `value`,
  and a `note` saying how Manager uses the label. Check the use in Manager's source first.
- Do not rewrite an existing translation unless asked to, or unless it is plainly wrong (wrong meaning,
  wrong placeholders, left in English). Existing wording was chosen by native speakers; a different
  but equally valid phrasing is not an improvement.

## Finding the work

- `npm test` fetches the English into `.cache/Strings.cs`. For `{ key: English }` as an object, use
  `import { english } from './scripts/english.mjs'`.
- Missing labels of a language = keys in English that are absent from its `strings`.
- The key is context: `SalesInvoice` and `SalesInvoices` are the singular and plural of one screen name;
  keys with underscores (`Accounting_fees`) are default account names.

## Translating

- These are UI labels in accounting software. Use the term an accountant in that country uses, not a
  literal rendering ("Accounts Payable" is `Verbindlichkeiten` in German, not "zahlbare Konten").
- Before translating a term, search the same file for how it is already translated and stay consistent
  with it, including its inflected and plural forms.
- Follow the target language's capitalisation, not English Title Case. Match the English punctuation
  (a trailing colon or full stop stays; none is added).
- Keep labels about as short as the English: they sit on buttons, tabs and column headings.
- Keep every `{0}` placeholder, reordered as the grammar needs.
- When a label is ambiguous from its key and English alone (noun or verb? button, heading or
  message? what fills `{0}`?), first see whether `review/en.json` has a note on it; otherwise look at
  how it is used in Manager's source. Search for
  `Strings.<Key>` (it appears both directly and as `nameof(Strings.<Key>)`) to find the screen it
  belongs to. Use the local clone at `../Manager` if it exists; otherwise the repository is public:
  https://github.com/managerhq/Manager. Do this only for the labels that need it, not routinely.
- If you are still not confident, leave the key out. A missing key shows correct English; a guess
  shows wrong text that nobody is prompted to fix.
- When an existing translation looks wrong but you cannot correct it with confidence, add a review
  note (README.md, "Review notes"): `review/<code>.json`, the key, its current `value` copied exactly,
  and a short English `note` saying what looks wrong. Do the same for a label you translated with low
  confidence. Do not note mere differences of style.
- Regional variants (`es`/`es-es`, `pt`, `zh-cn`/`zh-hk`/`zh-tw`) are separate languages. Do not copy
  between them without adapting vocabulary and script.
- Leave left-to-right/right-to-left marks, and zero-width spaces in `km`, `lo`, `my`, `th`, as they are.

## Editing the files

- Keys in `strings` are sorted by ordinal comparison (`AccountCodes` before `Accountants`). Insert new
  keys in place.
- Format is exactly `JSON.stringify(file, null, 2)`, UTF-8 without BOM, with the line endings the file
  already has. Never reformat or reorder a file: the diff must show only the labels that changed.
- The files are large. Make targeted edits or use a small script; do not rewrite a whole file by hand.
- When the English of a label changed meaning, delete that key from every language rather than
  leaving the old translation. This repository keeps no record of earlier English, so you will only
  know which labels changed when told.

## Before finishing

- Run `npm run fix`, then `npm test`. It must pass: a defect fails the Netlify build.
- The checks are mechanical only and do not judge wording. Passing does not mean the translation is good.
- Report what you translated, what you left out and why.
- A note in `review/` goes away by itself when its translation changes (`npm run fix` removes it), so
  never edit a note to match a corrected translation. Delete a note only when the translation it
  doubts turns out to be right.
- A push to `main` deploys; do not push unless asked.

## Scripts

`scripts/` has no dependencies and must stay that way (Node 22, nothing to install).
`translations.zip` must stay byte-identical for identical translations.
