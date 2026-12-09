import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const htmlPath = 'archive/legacy-html/up_down_town_ui_v45.html';
const markers = /<!-- v45-voice:begin -->[\s\S]*?<!-- v45-voice:end -->/;
const html = read(htmlPath);
if (!markers.test(html)) throw new Error('Missing v45 voice script markers');

// The same answer logic runs in the Node API and in the standalone HTML.
const engine = read('server/portfolio-voice.mjs').replace(/^export /gm, '');
const voice = read('prototypes/v45/voice.js');
const inline = `(() => {\n${engine}\n${voice}\n})();`.replace(/<\/script/gi, '<\\/script');
const updated = html.replace(markers, () => `<!-- v45-voice:begin -->\n<script>\n${inline}\n</script>\n<!-- v45-voice:end -->`);
if (updated !== html) writeFileSync(new URL(htmlPath, root), updated);
