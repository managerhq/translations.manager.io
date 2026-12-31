// Checks translations/*.json for mechanical defects: the kind that can be decided
// without knowing the language. Wording is deliberately out of scope.
//
//   node scripts/check.mjs          report defects, exit 1 if there are any   (npm test)
//   node scripts/check.mjs --fix    repair the ones that have only one possible repair   (npm run fix)
//
// The build runs the first form, so a defect stops the deploy and the site keeps serving the
// last good files. A defect that cannot be repaired mechanically is fixed by correcting the value
// by hand, or by deleting the key so the label falls back to English.
//
// The review notes in review/*.json (see review.mjs) are checked for form only. A note whose
// translation has since changed is not a defect, or correcting a translation would break the
// build: it is ignored, and --fix removes it. review/en.json holds notes on the English wording
// itself and is checked the same way against Strings.cs.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { english as fetchEnglish } from './english.mjs';
import { reviewDir, applies, formatReview } from './review.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'translations');
const fix = process.argv.includes('--fix');

// Scripts written without spaces between words, where a zero-width space is a legitimate
// line-breaking hint rather than a paste artefact.
const zeroWidthSpaceAllowed = new Set(['km', 'lo', 'my', 'th']);

const read = file => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
// English comes from Manager's Strings.cs, not from a file here (see english.mjs).
const english = await fetchEnglish();
const placeholders = text => (text.match(/\{\d+\}/g) || []).sort().join(' ');
const hasQuote = text => /["“”„«»]/.test(text);

// Whitespace at either end, including whitespace hidden behind left-to-right / right-to-left marks.
// The marks themselves are kept: translators place them on purpose.
function trim(value) {
    return value
        .replace(/^[\s\u200e\u200f]+/, edge => edge.replace(/\s/g, ''))
        .replace(/[\s\u200e\u200f]+$/, edge => edge.replace(/\s/g, ''));
}

// Each repair returns the value unchanged when it does not apply.
const repairs = [
    ['has leading or trailing whitespace', (value) => trim(value)],
    ['is wrapped in quotation marks', (value, en) => {
        if (value.length < 3 || hasQuote(en)) return value;
        if (!/^["“”„«]/.test(value) || !/["“”»]$/.test(value)) return value;
        const inner = value.slice(1, -1);
        return hasQuote(inner) ? value : inner;
    }],
    ['repeats the English text in front of the translation', (value, en) => {
        const prefix = en.toLowerCase() + ' = ';
        if (!value.toLowerCase().startsWith(prefix)) return value;
        return value.slice(prefix.length) || value;
    }],
    ['contains a double space', (value, en) => en.includes('  ') ? value : value.replace(/ {2,}/g, ' ')],
    ['contains invisible characters', (value, en, code) => {
        value = value.replace(/[\u2060\ufeff\u00ad]/g, '');
        return zeroWidthSpaceAllowed.has(code) ? value : value.replace(/\u200b/g, '');
    }],
];

// Defects with no single correct repair.
const errors = [
    ['is empty', (value) => value.trim() === ''],
    ['contains control characters', (value) => /[\u0000-\u001f]/.test(trim(value))],
    ['contains the Unicode replacement character, so text was lost', (value) => value.includes('\ufffd')],
    ['does not use the same {0} placeholders as English', (value, en) => placeholders(value) !== placeholders(en)],
];

function repair(value, en, code) {
    const applied = [];
    for (let pass = 0; pass < 5; pass++) {
        let changed = false;
        for (const [message, apply] of repairs) {
            const result = apply(value, en, code);
            if (result === value) continue;
            value = result;
            changed = true;
            if (!applied.includes(message)) applied.push(message);
        }
        if (!changed) break;
    }
    return { value, applied };
}

let defects = 0;
let repaired = 0;
let cleared = 0;

// The review notes of one language: malformed ones are defects, outdated ones are removed by --fix.
function checkReview(code, strings) {
    const file = path.join(reviewDir, code + '.json');
    if (!fs.existsSync(file)) return;
    const relative = path.join('review', code + '.json');
    const raw = fs.readFileSync(file, 'utf8');
    const lines = raw.split('\n');
    const report = (key, message) => {
        const line = key == null ? 1 : lines.findIndex(x => x.trimStart().startsWith(JSON.stringify(key) + ':')) + 1;
        console.log(`${relative}(${line || 1}): error REVIEW: ${key == null ? '' : key + ' '}${message}`);
        defects++;
    };

    let entries;
    try {
        entries = JSON.parse(raw);
    } catch (e) {
        report(null, 'is not valid JSON: ' + e.message);
        return;
    }
    if (entries == null || typeof entries !== 'object' || Array.isArray(entries)) {
        report(null, 'must be an object of { key: { "value": ..., "note": ... } }');
        return;
    }
    if (strings == null) {
        report(null, `has no language to belong to: there is no translations/${code}.json`);
        return;
    }

    let dirty = false;
    for (const [key, entry] of Object.entries(entries)) {
        if (entry == null || typeof entry.value !== 'string' || typeof entry.note !== 'string' || entry.note.trim() === '') {
            report(key, 'needs "value" (the translation the note is about) and "note"');
            continue;
        }
        if (fix && !applies(entry, strings[key])) {
            delete entries[key];
            dirty = true;
            cleared++;
        }
    }
    if (!dirty) return;
    if (Object.keys(entries).length === 0) fs.rmSync(file);
    else fs.writeFileSync(file, formatReview(entries).replace(/\n/g, raw.includes('\r\n') ? '\r\n' : '\n'));
}

for (const file of fs.readdirSync(dir).filter(x => x.endsWith('.json')).sort()) {
    const code = file.slice(0, -5);
    const relative = path.join('translations', file);
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    const lines = raw.split('\n');

    // Reported in the format MSBuild and Visual Studio recognise, so defects land in the error list.
    const report = (key, message) => {
        const line = key == null ? 1 : lines.findIndex(x => x.trimStart().startsWith(JSON.stringify(key) + ':')) + 1;
        console.log(`${relative}(${line || 1}): error TRANSLATION: ${key == null ? '' : key + ' '}${message}`);
        defects++;
    };

    let language;
    try {
        language = JSON.parse(raw);
    } catch (e) {
        report(null, 'is not valid JSON: ' + e.message);
        continue;
    }

    if (typeof language.englishName !== 'string' || typeof language.nativeName !== 'string') report(null, 'needs englishName and nativeName');
    if (language.direction !== 'ltr' && language.direction !== 'rtl') report(null, 'needs direction: "ltr" or "rtl"');
    if (!/^[a-z]{2,3}(-[a-z]{2})?$/.test(code)) report(null, 'file name must be a lower-case language code, such as "de.json" or "zh-tw.json"');
    if (language.strings == null || typeof language.strings !== 'object') {
        report(null, 'needs strings');
        continue;
    }
    if (code === 'en') {
        report(null, 'does not belong here: English comes from Strings.cs in Manager (see README.md, "English")');
        continue;
    }

    let dirty = false;
    for (const [key, original] of Object.entries(language.strings)) {
        const en = english[key];
        if (en === undefined) {
            report(key, 'is not a label in Manager (Strings.cs): delete the key');
            continue;
        }
        if (typeof original !== 'string') {
            report(key, 'is not a string');
            continue;
        }

        const { value, applied } = repair(original, en, code);
        if (applied.length > 0) {
            if (fix) {
                language.strings[key] = value;
                dirty = true;
                repaired++;
            } else {
                report(key, applied.join(', ') + ' (run: npm run fix)');
            }
        }

        for (const [message, test] of errors) {
            if (test(value, en)) report(key, message + ' (correct it, or delete the key to fall back to English)');
        }
    }

    // Written back with the line endings the file already had.
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    if (dirty) fs.writeFileSync(path.join(dir, file), JSON.stringify(language, null, 2).replace(/\n/g, eol) + eol);

    checkReview(code, language.strings);
}

// Notes left behind for a language that is not here.
if (fs.existsSync(reviewDir)) {
    for (const file of fs.readdirSync(reviewDir).filter(x => x.endsWith('.json')).sort()) {
        // English has notes but no translation file: its text is the wording in Strings.cs.
        if (file === 'en.json') checkReview('en', english);
        else if (!fs.existsSync(path.join(dir, file))) checkReview(file.slice(0, -5), null);
    }
}

if (fix) console.log(`Repaired ${repaired} translation(s).` + (cleared > 0 ? ` Removed ${cleared} review note(s) that no longer apply.` : ''));
if (defects > 0) {
    console.log(`${defects} defect(s).`);
    process.exit(1);
}
