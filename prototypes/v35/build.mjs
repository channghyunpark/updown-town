import '../v34/build.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const shared=read('shared/v35Report.mjs').replace(/\bexport /g,'');
const bundle=`const V35Report=(()=>{${shared}\nreturn {buildParentReport,renderParentReport};})();\nconst V35_REPORT_CSS=${JSON.stringify(read('prototypes/v35/report.css'))};\n`+read('prototypes/v35/report.js');
const html=read('archive/legacy-html/public/up_down_town_ui_v34.html').replace('</head>',`<style>${read('prototypes/v35/report.css')}</style></head>`)
  .replace('</body>',`<script>${bundle.replace(/<\/script/gi,'<\\/script')}</script></body>`);
writeFileSync(new URL('archive/legacy-html/public/up_down_town_ui_v35.html',root),html);
console.log('Built v35: archive/legacy-html/public/up_down_town_ui_v35.html');
