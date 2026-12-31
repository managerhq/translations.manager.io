// Builds the site into _site/ from translations/*.json and the English text in Manager's Strings.cs
// (see english.mjs). No dependencies.
//
//   /                 every language with how much of it is translated
//   /<code>/          every label of one language beside the English
//   /<code>.json      the language file itself: what Manager downloads
//   /review/          the translations marked as doubtful, in every language, and the English labels
//                     marked as unclear (see review.mjs)
//   /en.json          the English text in the same form, generated from Strings.cs
//   /translations.zip every language file in one archive: what Manager's build downloads
//
// Run "node scripts/check.mjs" first (npm run build does): this script assumes the files are sound.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { english as fetchEnglish, stringsPage } from './english.mjs';
import { zip } from './zip.mjs';
import { readReview, openReview } from './review.mjs';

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
    // Published in one fixed form, so the files do not depend on the line endings of the checkout.
    const json = JSON.stringify(language, null, 2) + '\n';
    const translated = keys.filter(key => typeof language.strings[key] === 'string').length;
    return {
        code,
        englishName: language.englishName,
        nativeName: language.nativeName,
        direction: language.direction,
        strings: language.strings,
        // The review notes that still describe the text they were written about. For English that text
        // is the wording in Strings.cs, and the note says what is unclear about it.
        review: openReview(readReview(code), language.strings),
        json,
        translated,
        missing: keys.length - translated,
        percent: Math.floor(translated / keys.length * 100),
    };
}).sort((a, b) => a.englishName.localeCompare(b.englishName, 'en'));
for (const language of languages) language.toReview = Object.keys(language.review).length;
// English notes are counted apart: they are about the wording translators start from, not a translation.
const englishReview = languages.find(x => x.code === 'en').review;
const englishToReview = Object.keys(englishReview).length;
const toReview = languages.reduce((sum, x) => sum + x.toReview, 0) - englishToReview;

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
                <a href="/review/">Review</a>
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
            <a href="/review/">Review notes</a>
            <a href="/translations.zip">translations.zip</a>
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
                    <td class="num">${language.toReview ? `<a href="/${language.code}/?review">${language.toReview}</a>` : ''}</td>
                </tr>`).join('\n');

    return layout({
        description: `Translations of Manager.io accounting software into ${translations.length} languages. See what is translated, what is missing, and how to improve it.`,
        url: '/',
        content: `        <h1>Translations of Manager.io</h1>
        <p class="lead">Manager is translated into ${translations.length} languages by its users. Each language has ${keys.length.toLocaleString('en')} labels. Pick a language to see what it says and what is still missing; a label without a translation is shown in English.</p>
        <p>To correct or add a translation, open the language and choose <strong>Edit on GitHub</strong>. <a href="${site.repository}#translating">How translating works</a></p>
        <p>The English text is not translated here: it comes from Manager's source code, <a href="${site.strings}"><code>Strings.cs</code></a>, which is the authority on what each label says. <a href="/en/">English labels</a></p>
        <p>${toReview.toLocaleString('en')} translations are marked as doubtful and wait for someone who speaks the language. <a href="/review/">Translations to review</a></p>

        <div class="toolbar">
            <input type="search" id="filter" placeholder="Find a language" aria-label="Find a language" autocomplete="off">
        </div>
        <div class="table-wrap">
            <table>
                <thead><tr><th>Language</th><th>Native name</th><th>Code</th><th>Translated</th><th class="num">Missing</th><th class="num">To review</th></tr></thead>
                <tbody>
${rows}
                </tbody>
            </table>
        </div>
        <p id="no-results" hidden>Nothing found.</p>`,
    });
}

// A note is English whatever the language of the cell it sits in.
const reviewNote = note => `<p class="review" lang="en" dir="ltr"><span class="tag">Review</span> ${escape(note)}</p>`;
// A note on the English wording. It is shown beside the English on every language's page, because what
// is unclear about the English is what a translator needs to know.
const englishNote = note => `<p class="review"><span class="tag tag-english">English</span> ${escape(note)}</p>`;

function languagePage(language) {
    const isEnglish = language.code === 'en';
    const sameName = language.nativeName === language.englishName;
    const rows = keys.map(key => {
        const value = language.strings[key];
        const missing = typeof value !== 'string';
        const note = language.review[key];
        const aboutEnglish = englishReview[key];
        return `                <tr data-row id="${escape(key)}"${missing ? ' data-missing' : ''}${note ? ' data-review' : ''}>
                    <td class="key"><a href="#${escape(key)}">${escape(key)}</a></td>
                    <td>${escape(english.strings[key])}${aboutEnglish ? englishNote(aboutEnglish) : ''}</td>${isEnglish ? '' : `
                    <td lang="${language.code}" dir="${language.direction}">${missing ? '<span class="missing" lang="en" dir="ltr">Missing</span>' : escape(value)}${note ? reviewNote(note) : ''}</td>`}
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
            ? `<p>The authoritative English text is in Manager's source code, in <a href="${site.strings}"><code>Strings.cs</code></a>. This page and <a href="/en.json"><code>en.json</code></a> are generated from it on every build; there is no English file to edit here. To change English wording or add a label, change <code>Strings.cs</code>.</p>${language.toReview === 0 ? '' : `
        <p>${language.toReview.toLocaleString('en')} ${language.toReview === 1 ? 'label is' : 'labels are'} marked <span class="tag tag-english">English</span>: the wording is unclear without context, and translators keep getting it wrong. The note says how the label is used. It is shown on every language's page and disappears when the wording changes in <code>Strings.cs</code>. <a href="/review/">About review notes</a></p>`}`
            : `<p>${bar(language)}</p>${language.toReview === 0 ? '' : `
        <p>${language.toReview.toLocaleString('en')} ${language.toReview === 1 ? 'translation is' : 'translations are'} marked <span class="tag">Review</span>: someone doubted the wording but could not settle it. If you speak ${escape(language.englishName)}, correct the translation and the note disappears. <a href="/review/">About review notes</a></p>`}`}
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
            ${language.toReview === 0 ? '' : '<label><input type="checkbox" id="only-review"> Only to review</label>'}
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

function reviewPage() {
    const marked = languages.filter(x => x.toReview > 0 && x.code !== 'en');
    const rows = languages.filter(x => x.toReview > 0).flatMap(language => Object.entries(language.review).map(([key, note]) => `                <tr data-row>
                    <td><a href="/${language.code}/?review">${escape(language.englishName)}</a></td>
                    <td><a class="key-link" href="/${language.code}/#${escape(key)}">${escape(key)}</a>${language.code === 'en' ? '' : `<br>${escape(english.strings[key])}`}</td>
                    <td lang="${language.code}" dir="${language.direction}">${escape(language.strings[key])}</td>
                    <td>${escape(note)}</td>
                </tr>`)).join('\n');

    return layout({
        title: 'Translations to review',
        description: `${toReview.toLocaleString('en')} translations of Manager.io that are marked as doubtful and wait for a native speaker to confirm or correct them.`,
        url: '/review/',
        content: `        <p class="crumbs"><a href="/">All languages</a></p>
        <h1>Translations to review</h1>
        <p class="lead">${toReview.toLocaleString('en')} translations in ${marked.length} languages are marked as doubtful. Each note says what looked wrong to someone who could not settle it. A note is a question for a native speaker, not a verdict.</p>
        <p><strong>If the translation is wrong,</strong> correct it: open the language, choose <strong>Edit on GitHub</strong> and change the text. The note stops being shown as soon as the translation is different, so there is nothing else to do.</p>
        <p><strong>If the translation is right,</strong> delete its note from <code>review/&lt;code&gt;.json</code>. <strong>If you doubt another translation</strong> and cannot correct it, add a note there. <a href="${site.repository}#review-notes">How review notes work</a></p>${englishToReview === 0 ? '' : `
        <p><strong>English</strong> has ${englishToReview.toLocaleString('en')} ${englishToReview === 1 ? 'note' : 'notes'} of another kind: the English wording itself is unclear without context, so many languages translate it wrongly. Such a note says how the label is used; it goes away when the wording changes in <a href="${site.strings}"><code>Strings.cs</code></a>. <a href="/en/?review">English labels to review</a></p>`}

        <div class="toolbar">
            <input type="search" id="filter" placeholder="Find a language, label or note" aria-label="Find a language, label or note" autocomplete="off">
        </div>
        <div class="table-wrap">
            <table class="labels review-list">
                <thead><tr><th>Language</th><th>Label</th><th>Translation</th><th>Note</th></tr></thead>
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

write('review/index.html', reviewPage());

for (const language of languages) {
    write(`${language.code}/index.html`, languagePage(language));
    write(`${language.code}.json`, language.json);
}

// Every translation in one archive, files at its top level, named as Manager embeds them.
// English is left out: Manager has it in Strings.cs.
const translations = languages.filter(x => x.code !== 'en');
const archive = zip(translations.map(x => ({ name: `${x.code}.json`, data: x.json })));
write('translations.zip', archive);

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/review/', ...languages.map(x => `/${x.code}/`)].map(url => `    <url><loc>${site.url}${url}</loc></url>`).join('\n')}
</urlset>
`);

console.log(`Built ${languages.length} languages, ${keys.length} labels each, ${toReview} to review, into _site/ (translations.zip: ${Math.round(archive.length / 1024)} KB)`);
