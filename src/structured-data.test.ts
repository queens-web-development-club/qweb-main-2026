import { describe, expect, it } from 'vitest';
import html from '../index.html?raw';
import footer from './pages/Footer/SiteFooter.tsx?raw';

const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? '';

describe('structured data in index.html', () => {
  it('is valid JSON describing the club and its site', () => {
    const types = JSON.parse(block)['@graph'].map((node: { '@type': string }) => node['@type']);
    expect(types).toEqual(['Organization', 'WebSite']);
  });

  it('lists only profiles the footer links to', () => {
    const { sameAs } = JSON.parse(block)['@graph'][0];
    expect(sameAs.length).toBeGreaterThan(0);
    for (const url of sameAs) expect(footer).toContain(`href="${url}"`);
  });

  it('repeats the page description', () => {
    const meta = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
    expect(JSON.parse(block)['@graph'][0].description).toBe(meta);
  });
});
