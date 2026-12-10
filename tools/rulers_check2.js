const fs=require('fs');new Function(fs.readFileSync('/home/claude/game/rulers.js','utf8')+';globalThis.R=RULERS;globalThis.ra=rulerAt')();
const rows=JSON.parse(fs.readFileSync('holders2.json'));
const M={Q796897:['SAR','G'],Q795477:['DNK','G'],Q58006791:['SAR','S'],Q332711:['SAR','S']};
const fy=d=>{const m=d.match(/^(-?\d+)-(\d\d)-(\d\d)/);return m?+m[1]+(+m[2]-1)/12+(+m[3]-1)/365:null};
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const tok=s=>norm(s).replace(/\(.*?\)/g,'').split(/[^a-z]+/).filter(w=>w.length>2&&!['king','queen','president','emperor','empress','lord','duke','earl','the','younger','elder','general','sultan','prime','minister','marquis','count','prince','regent','tsar','great'].includes(w));
const by={};for(const r of rows){const q=r.pos.split('/').pop();if(!M[q]||!r.s)continue;(by[q]=by[q]||[]).push([fy(r.s),r.e?fy(r.e):2030,r.pLabel])}
const bad={};
for(const q in by){const [c,k]=M[q];const L=R[c][k];
 for(let t=1700;t<=2025;t++){const ours=ra(L,t);if(!ours)continue;
  const during=by[q].filter(h=>h[0]<t+1&&h[1]>t);if(!during.length)continue;
  const ot=tok(ours);const ok=during.some(h=>tok(h[2]).some(w=>ot.includes(w)));
  if(!ok){const key=c+k+' '+ours;(bad[key]=bad[key]||[]).push(t+': '+during.map(h=>h[2]).join('/'))}}}
for(const k in bad)console.log(k,'→',bad[k].slice(0,3).join('; '),bad[k].length>3?'(+'+(bad[k].length-3)+')':'')
