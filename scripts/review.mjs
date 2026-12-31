// Review notes: translations somebody doubts but could not correct, kept in review/<code>.json so
// that a native speaker is prompted to look at them.
//
//     { "InventoryItems": { "value": "Асартымент", "note": "Means \"assortment\", not inventory items." } }
//
// "value" is the translation as it was when the note was written. A note applies only while the
// translation still has that value: once the label is changed or deleted the note is out of date,
// the site stops showing it, and "npm run fix" removes it from the file. Nobody has to remember
// to clear a note after fixing a translation.
//
// review/en.json is the same thing for the English wording, which lives in Manager's Strings.cs:
// "value" is the English as it was, and the note says what is unclear about it for a translator
// (what fills the gap after it, noun or verb, which screen). The site shows it beside the English
// on every language's page. It goes out of date when the wording changes in Strings.cs.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const reviewDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'review');

// The notes of one language, { key: { value, note } }. A language without a file has none.
export function readReview(code) {
    const file = path.join(reviewDir, code + '.json');
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
}

// Whether a note still describes the translation in front of it.
export const applies = (entry, value) => entry != null && typeof entry.note === 'string' && typeof value === 'string' && entry.value === value;

// The notes that still apply, as { key: note }.
export function openReview(entries, strings) {
    return Object.fromEntries(Object.entries(entries).filter(([key, entry]) => applies(entry, strings[key])).map(([key, entry]) => [key, entry.note]));
}

// One fixed form, keys in the order the translations use.
export function formatReview(entries) {
    const sorted = Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
    return JSON.stringify(sorted, null, 2) + '\n';
}
