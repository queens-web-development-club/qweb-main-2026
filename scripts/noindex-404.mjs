#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'node:fs';

const path = 'dist/404.html';
const tag = '<meta name="robots" content="noindex" />';

let html;
try {
  html = readFileSync(path, 'utf8');
} catch (error) {
  console.error(`Could not read ${path}. Copy dist/index.html to dist/404.html first.`);
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

if (/<meta\s+name=["']robots["']/i.test(html)) {
  console.log(`${path} already has a robots meta tag.`);
  process.exit(0);
}

if (!html.includes('</head>')) {
  console.error(`${path} has no </head>; cannot add noindex.`);
  process.exit(1);
}

writeFileSync(path, html.replace(/\n([ \t]*)<\/head>/, `\n    ${tag}\n$1</head>`));
console.log(`Added noindex to ${path}.`);
