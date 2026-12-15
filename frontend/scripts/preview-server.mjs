import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist-preview');
const assetsDir = path.join(distDir, 'assets');
const port = 4173;

fs.mkdirSync(assetsDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'main.jsx')],
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  outfile: path.join(assetsDir, 'main.js'),
  loader: {
    '.js': 'jsx',
    '.jsx': 'jsx',
    '.svg': 'dataurl',
    '.png': 'dataurl',
    '.jpg': 'dataurl',
  },
});

const rawHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const hasCss = fs.existsSync(path.join(assetsDir, 'main.css'));
let outHtml = rawHtml.replace('/src/main.jsx', '/assets/main.js');
if (hasCss) {
  outHtml = outHtml.replace('</head>', '  <link rel="stylesheet" href="/assets/main.css" />\n  </head>');
}
fs.writeFileSync(path.join(distDir, 'index.html'), outHtml, 'utf8');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, () => {
  console.log(`Preview server running at http://localhost:${port}`);
});
