import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const source = read('archive/legacy-html/prototypes/v34/source-v33.html');
const data = name => {
  const match = source.match(new RegExp(`const ${name} = ([\\s\\S]*?);\\n`));
  if (!match) throw new Error(`Missing v33 data: ${name}`);
  return vm.runInNewContext(`(${match[1]})`, {}, { timeout: 1000 });
};
const rules = Object.fromEntries(['COMPANIES', 'MOODS', 'ROUNDS', 'LEVELS', 'SURPRISES'].map(name => [name, data(name)]));
writeFileSync(new URL('shared/v34-rules.json', root), JSON.stringify(rules, null, 2)+'\n');
const shared = read('shared/v34Coach.mjs').replace(/\bexport /g, '');
const bundle = `const V34_DATA=${JSON.stringify(rules)};\nconst V34Rules=(()=>{${shared}\nreturn {validateCoachInput,coachFacts,preparedQuestion,validCoachReply};})();\n`+read('prototypes/v34/learning.js');
const escaped = bundle.replace(/<\/script/gi, '<\\/script');
const result = source.replace('</head>', `<style>${read('prototypes/v34/learning.css')}</style></head>`)
  .replace('</body>', `<script>${escaped}</script></body>`);
const output = new URL('archive/legacy-html/public/', root);
mkdirSync(output, { recursive: true });
writeFileSync(new URL('up_down_town_ui_v34.html', output), result);
console.log('Built v34: archive/legacy-html/public/up_down_town_ui_v34.html');
