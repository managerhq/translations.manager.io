// Local preview: builds the site, serves _site/ on http://localhost:8080 and rebuilds when a
// translation, review note, script or public file changes. Reload the page to see the change.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '_site');
const port = Number(process.env.PORT) || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon', '.png': 'image/png' };

function build() {
    // Defects are reported but do not stop the preview.
    spawnSync(process.execPath, ['scripts/check.mjs'], { cwd: root, stdio: 'inherit' });
    spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'inherit' });
}

build();

let timer;
for (const folder of ['translations', 'review', 'scripts', 'public']) {
    if (!fs.existsSync(path.join(root, folder))) continue;
    fs.watch(path.join(root, folder), () => {
        clearTimeout(timer);
        timer = setTimeout(build, 200);
    });
}

http.createServer((request, response) => {
    let file = path.join(out, decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    if (!file.startsWith(out)) file = out;
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const found = fs.existsSync(file);
    if (!found) file = path.join(out, '404.html');
    response.writeHead(found ? 200 : 404, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
}).listen(port, () => console.log(`http://localhost:${port}`));
