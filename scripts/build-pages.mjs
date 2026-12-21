import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

function copy(relative) {
  const source = path.join(root, relative);
  const target = path.join(dist, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(source, target, { recursive: true, errorOnExist: false });
}

for (const file of ['index.html', '404.html', '.nojekyll']) copy(file);
for (const directory of ['assets', 'config', 'project', 'weeks']) copy(directory);
for (const file of ['practice/index.html', 'practice/practice.css', 'practice/practice.js']) copy(file);
for (const file of ['study-guide/index.html', 'study-guide/study-guide.css', 'study-guide/study-guide.js']) copy(file);
copy('resources/CS0135_Study_Guide.docx');

const forbidden = [
  'practice/questions.json',
  'resources/CS0135_Practice_Question_Bank.docx',
];
for (const relative of forbidden) {
  if (fs.existsSync(path.join(dist, relative))) throw new Error(`Forbidden file entered Pages build: ${relative}`);
}

console.log(`Sanitized Pages build created at ${dist}`);
