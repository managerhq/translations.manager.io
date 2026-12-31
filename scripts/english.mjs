// The English text is not kept in this repository. Its authoritative source is Manager's own code,
// ManagerServer/Globalization/Strings.cs, where every label is a property named by its key with the
// English wording as its fallback:
//
//     public static string AccessToken => Get(nameof(AccessToken)) ?? "Access Token";
//
// english() fetches that file from GitHub and returns { key: "English wording" }, sorted by key.
// To read a local copy instead (for a change to Strings.cs that is not pushed yet), set STRINGS_CS
// to its path.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const stringsPage = 'https://github.com/managerhq/Manager/blob/main/ManagerServer/Globalization/Strings.cs';
const stringsRaw = 'https://raw.githubusercontent.com/managerhq/Manager/main/ManagerServer/Globalization/Strings.cs';

// The copy fetched last, used when GitHub cannot be reached. Not in git.
const cache = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.cache', 'Strings.cs');

async function source() {
    if (process.env.STRINGS_CS) return fs.readFileSync(process.env.STRINGS_CS, 'utf8');
    try {
        const response = await fetch(stringsRaw, { signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const text = await response.text();
        fs.mkdirSync(path.dirname(cache), { recursive: true });
        fs.writeFileSync(cache, text);
        return text;
    } catch (e) {
        // Offline, or GitHub is down: the English fetched earlier is better than no build.
        if (!fs.existsSync(cache)) throw new Error(`Could not fetch ${stringsRaw} (${e.message}) and there is no earlier copy.`);
        console.log(`Could not reach GitHub (${e.message}); using the Strings.cs fetched earlier.`);
        return fs.readFileSync(cache, 'utf8');
    }
}

export async function english() {
    const text = await source();
    const strings = {};
    const label = /public static string (\w+) => Get\(nameof\(\w+\)\) \?\? "((?:[^"\\]|\\.)*)";/g;
    // The key is the name of the property, which is how Manager itself lists its English text.
    for (const [, key, value] of text.matchAll(label)) {
        // C# and JSON escape the characters used here (\" \\ \n) the same way.
        strings[key] = JSON.parse('"' + value + '"');
    }

    // Every label must have been understood: one written in a form the pattern above does not
    // match would otherwise vanish silently and its translations be reported as unknown keys.
    const declared = (text.match(/public static string \w+ =>/g) || []).length;
    const found = Object.keys(strings).length;
    if (found === 0 || found !== declared) throw new Error(`Strings.cs: ${declared} labels declared but ${found} understood. Update scripts/english.mjs.`);

    return Object.fromEntries(Object.entries(strings).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}
