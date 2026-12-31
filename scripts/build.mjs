// Builds the site into _site/ from translations/*.json and the English text in Manager's Strings.cs
// (see english.mjs). No dependencies.
//
//   /                 every language with how much of it is translated
//   /<code>/          every label of one language beside the English
//   /<code>.json      the language file itself: what Manager downloads
//   /en.json          the English text in the same form, generated from Strings.cs
//   /index.json       list of the languages, with a hash of each file so unchanged ones can be skipped
//
// Run "node scripts/check.mjs" first (npm run build does): this script assumes the files are sound.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { english as fetchEnglish, stringsPage } from './english.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'translations');
const out = path.join(root, '_site');

const site = {
    name: 'Manager.io Translations',
    url: 'https://translations.manager.io',
    main: 'https://www.manager.io',
    forum: 'https://forum.manager.io',
    guides: 'https://guides.manager.io',
    repository: 'https://github.com/managerhq/translations.manager.io',
    branch: 'main',
    strings: stringsPage,
};

const escape = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const write = (file, content) => {
    const target = path.join(out, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
};

// ---------- Read ----------

const english = { englishName: 'English', nativeName: 'English', direction: 'ltr', strings: await fetchEnglish() };
const keys = Object.keys(english.strings);

const files = fs.readdirSync(source).filter(x => x.endsWith('.json')).map(file => [file.slice(0, -5), JSON.parse(fs.readFileSync(path.join(source, file), 'utf8'))]);

// English is listed with the translations so that it gets a page and a file of its own.
const languages = [['en', english], ...files].map(([code, language]) => {
    // Published in one fixed form, so the hash does not depend on the line endings of the checkout.
    const json = JSON.stringify(language, null, 2) + '\n';
    const translated = keys.filter(key => typeof language.strings[key] === 'string').length;
    return {
        code,
        englishName: language.englishName,
        nativeName: language.nativeName,
        direction: language.direction,
        strings: language.strings,
        json,
        sha256: crypto.createHash('sha256').update(json).digest('hex'),
        translated,
        missing: keys.length - translated,
        percent: Math.floor(translated / keys.length * 100),
    };
}).sort((a, b) => a.englishName.localeCompare(b.englishName, 'en'));

// ---------- Pages ----------

const logo = `<svg height="32" width="32" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="redGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#FF7F7F"/><stop offset="100%" style="stop-color:#8B0000"/></linearGradient></defs><rect x="0" y="0" width="200" height="200" fill="url(#redGradient)" rx="40" ry="40"/><text x="100" y="50%" dy="0.35em" font-family="Arial" font-size="150" fill="white" text-anchor="middle">M</text></svg>`;

function layout({ title, description, url, noindex, content }) {
    const pageTitle = title ? `${title} | ${site.name}` : site.name;
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escape(pageTitle)}</title>
    <meta name="description" content="${escape(description)}">
    ${noindex ? '<meta name="robots" content="noindex, follow">' : `<link rel="canonical" href="${site.url}${url}">`}
    <link rel="shortcut icon" type="image/x-icon" href="/favicon.ico">
    <link rel="stylesheet" href="/style.css">
    <script src="/site.js" defer></script>
</head>
<body>
    <header class="site-header">
        <div class="wrap">
            <a href="/" class="brand">${logo}<span>MANAGER <span class="brand-light">TRANSLATIONS</span></span></a>
            <nav>
                <a href="${site.guides}">Guides</a>
                <a href="${site.forum}">Forum</a>
                <a href="${site.repository}">GitHub</a>
            </nav>
        </div>
    </header>
    <main class="wrap">
${content}
    </main>
    <footer class="site-footer">
        <div class="wrap">
            <a href="${site.main}">Manager.io</a>
            <a href="${site.guides}">Guides</a>
            <a href="${site.forum}">Forum</a>
            <a href="${site.repository}">GitHub</a>
            <a href="/index.json">index.json</a>
        </div>
    </footer>
</body>
</html>
`;
}

const bar = language => `<span class="bar${language.missing === 0 ? ' bar-done' : ''}" role="img" aria-label="${language.percent}% translated"><span style="width:${language.translated / keys.length * 100}%"></span></span>`;

function home() {
    const translations = languages.filter(x => x.code !== 'en');
    const rows = translations.map(language => `                <tr data-row>
                    <td><a href="/${language.code}/">${escape(language.englishName)}</a></td>
                    <td lang="${language.code}" dir="${language.direction}">${escape(language.nativeName)}</td>
                    <td><code>${language.code}</code></td>
                    <td class="progress">${bar(language)}<span class="num">${language.percent}%</span></td>
                    <td class="num">${language.missing || ''}</td>
                </tr>`).join('\n');

    return layout({
        description: `Translations of Manager.io accounting software into ${translations.length} languages. See what is translated, what is missing, and how to improve it.`,
        url: '/',
        content: `        <h1>Translations of Manager.io</h1>
        <p class="lead">Manager is translated into ${translations.length} languages by its users. Each language has ${keys.length.toLocaleString('en')} labels. Pick a language to see what it says and what is still missing; a label without a translation is shown in English.</p>
        <p>To correct or add a translation, open the language and choose <strong>Edit on GitHub</strong>. <a href="${site.repository}#translating">How translating works</a></p>
        <p>The English text is not translated here: it comes from Manager's source code, <a href="${site.strings}"><code>Strings.cs</code></a>, which is the authority on what each label says. <a href="/en/">English labels</a></p>

        <div class="toolbar">
            <input type="search" id="filter" placeholder="Find a language" aria-label="Find a language" autocomplete="off">
        </div>
        <div class="table-wrap">
            <table>
                <thead><tr><th>Language</th><th>Native name</th><th>Code</th><th>Translated</th><th class="num">Missing</th></tr></thead>
                <tbody>
${rows}
                </tbody>
            </table>
        </div>
        <p id="no-results" hidden>Nothing found.</p>`,
    });
}

function languagePage(language) {
    const isEnglish = language.code === 'en';
    const sameName = language.nativeName === language.englishName;
    const rows = keys.map(key => {
        const value = language.strings[key];
        const missing = typeof value !== 'string';
        return `                <tr data-row id="${escape(key)}"${missing ? ' data-missing' : ''}>
                    <td class="key"><a href="#${escape(key)}">${escape(key)}</a></td>
                    <td>${escape(english.strings[key])}</td>${isEnglish ? '' : `
                    <td lang="${language.code}" dir="${language.direction}">${missing ? '<span class="missing" lang="en" dir="ltr">Missing</span>' : escape(value)}</td>`}
                </tr>`;
    }).join('\n');

    const status = isEnglish
        ? `${keys.length.toLocaleString('en')} labels. English is the language every other language is translated from.`
        : language.missing === 0
            ? `All ${keys.length.toLocaleString('en')} labels are translated.`
            : `${language.translated.toLocaleString('en')} of ${keys.length.toLocaleString('en')} labels are translated (${language.percent}%). ${language.missing.toLocaleString('en')} missing, shown in English in Manager.`;

    return layout({
        title: sameName ? language.englishName : `${language.englishName} (${language.nativeName})`,
        description: `${language.englishName} translation of Manager.io accounting software. ${status}`,
        url: `/${language.code}/`,
        content: `        <p class="crumbs"><a href="/">All languages</a></p>
        <h1>${escape(language.englishName)}${sameName ? '' : ` <span class="native" lang="${language.code}" dir="${language.direction}">${escape(language.nativeName)}</span>`}</h1>
        <p class="lead">${status}</p>
        ${isEnglish
            ? `<p>The authoritative English text is in Manager's source code, in <a href="${site.strings}"><code>Strings.cs</code></a>. This page and <a href="/en.json"><code>en.json</code></a> are generated from it on every build; there is no English file to edit here. To change English wording or add a label, change <code>Strings.cs</code>.</p>`
            : `<p>${bar(language)}</p>`}
        <p class="actions">
            ${isEnglish
                ? `<a class="btn btn-primary" href="${site.strings}">Strings.cs on GitHub</a>`
                : `<a class="btn btn-primary" href="${site.repository}/edit/${site.branch}/translations/${language.code}.json">Edit on GitHub</a>`}
            <a class="btn" href="/${language.code}.json">${language.code}.json</a>
            <a class="btn" href="${site.repository}/commits/${site.branch}/translations/${language.code}.json">History</a>
        </p>

        <div class="toolbar">
            <input type="search" id="filter" placeholder="Find a label" aria-label="Find a label" autocomplete="off">
            ${isEnglish || language.missing === 0 ? '' : '<label><input type="checkbox" id="only-missing"> Only missing</label>'}
        </div>
        <div class="table-wrap">
            <table class="labels">
                <thead><tr><th>Key</th><th>English</th>${isEnglish ? '' : `<th>${escape(language.englishName)}</th>`}</tr></thead>
                <tbody>
${rows}
                </tbody>
            </table>
        </div>
        <p id="no-results" hidden>Nothing found.</p>`,
    });
}

// ---------- Write ----------

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), out, { recursive: true });

write('index.html', home());
write('404.html', layout({
    title: 'Page not found',
    description: 'Page not found.',
    noindex: true,
    content: `        <h1>Page not found</h1>
        <p class="lead">There is nothing at this address. <a href="/">See all languages</a>.</p>`,
}));

for (const language of languages) {
    write(`${language.code}/index.html`, languagePage(language));
    write(`${language.code}.json`, language.json);
}

write('index.json', JSON.stringify({
    labels: keys.length,
    english: site.strings,
    languages: languages.filter(x => x.code !== 'en').map(x => ({
        code: x.code,
        englishName: x.englishName,
        nativeName: x.nativeName,
        direction: x.direction,
        translated: x.translated,
        url: `${site.url}/${x.code}.json`,
        sha256: x.sha256,
    })),
}, null, 2) + '\n');

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...languages.map(x => `/${x.code}/`)].map(url => `    <url><loc>${site.url}${url}</loc></url>`).join('\n')}
</urlset>
`);

console.log(`Built ${languages.length} languages, ${keys.length} labels each, into _site/`);
