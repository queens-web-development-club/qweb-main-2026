#!/usr/bin/env node
// Fetches upcoming term_events from Supabase, builds Event JSON-LD using
// src/lib/eventJsonLd.ts, and injects it into dist/index.html.
// Skips cleanly if credentials are missing, the fetch fails, or no events are upcoming.

import { readFileSync, writeFileSync } from 'node:fs';
import { createServer, loadEnv } from 'vite';

const htmlPath = 'dist/index.html';
const markerStart = '<!-- event-json-ld -->';
const markerEnd = '<!-- /event-json-ld -->';

function skip(reason) {
  console.log(`Skipping event JSON-LD: ${reason}`);
}

function envValue(loaded, name) {
  return process.env[name] || loaded[name] || '';
}

async function loadMapper() {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });
  try {
    return await server.ssrLoadModule('/src/lib/eventJsonLd.ts');
  } finally {
    await server.close();
  }
}

async function fetchTermEvents(url, key) {
  const endpoint = new URL('/rest/v1/term_events', url);
  endpoint.searchParams.set('select', 'id,event_name,description,event_date,event_time,event_location');
  endpoint.searchParams.set('order', 'event_date.asc');

  const response = await fetch(endpoint, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  });

  if (!response.ok) {
    throw new Error(`term_events request failed with HTTP ${response.status}`);
  }

  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('term_events response was not a list');
  return rows;
}

function inject(html, graph) {
  const json = JSON.stringify(graph).replace(/</g, '\\u003c');
  const block = `${markerStart}\n    <script type="application/ld+json">${json}</script>\n    ${markerEnd}`;
  const stripped = html.replace(new RegExp(`\\s*${markerStart}[\\s\\S]*?${markerEnd}`), '');
  if (!stripped.includes('</head>')) {
    throw new Error(`${htmlPath} has no </head>; cannot inject event JSON-LD.`);
  }
  return stripped.replace(/\n([ \t]*)<\/head>/, `\n    ${block}\n$1</head>`);
}

const loaded = loadEnv('production', process.cwd(), '');
const url = envValue(loaded, 'VITE_SUPABASE_URL');
const key = envValue(loaded, 'VITE_SUPABASE_ANON_KEY');

if (!url || !key) {
  skip('VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set.');
  process.exit(0);
}

let html;
try {
  html = readFileSync(htmlPath, 'utf8');
} catch (error) {
  console.error(`Could not read ${htmlPath}. Run vite build first.`);
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

try {
  const [{ eventJsonLdGraph }, events] = await Promise.all([
    loadMapper(),
    fetchTermEvents(url, key),
  ]);
  const graph = eventJsonLdGraph(events);
  if (!graph) {
    skip('no upcoming term_events rows with a location.');
    process.exit(0);
  }
  writeFileSync(htmlPath, inject(html, graph));
  console.log(`Injected JSON-LD for ${graph['@graph'].length} upcoming event(s) into ${htmlPath}.`);
} catch (error) {
  skip(error instanceof Error ? error.message : String(error));
  process.exit(0);
}
