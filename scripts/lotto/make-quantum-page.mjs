#!/usr/bin/env node
/**
 * 폰용 양자뽑기 화면 만들기 → docs/양자뽑기-폰.html
 * 당첨번호가 늘면 다시 돌려서 화면을 갱신한다:  node scripts/lotto/make-quantum-page.mjs
 * 계산식은 lotto-quantum.mjs 와 같다. 폰에서는 외부 접속이 안 되므로 점수표를 미리 넣어 둔다.
 */
import fs from 'node:fs';

const db = JSON.parse(fs.readFileSync('data/lotto/역대당첨번호.json', 'utf8'));
const draws = Object.keys(db.회차).map(Number).sort((a, b) => a - b).map((n) => ({ 회: n, 번호: db.회차[n].번호 }));
const 끝회 = draws[draws.length - 1].회;

const 빈도 = new Array(46).fill(0);
const 짝 = Array.from({ length: 46 }, () => new Array(46).fill(0));
let 총무게 = 0;
for (const d of draws) {
  const w = Math.pow(0.5, (끝회 - d.회) / 200);
  총무게 += w;
  for (const a of d.번호) { 빈도[a] += w; for (const b of d.번호) if (a !== b) 짝[a][b] += w; }
}
const α = 5, 짝기대 = 총무게 * 30 / (45 * 44), r4 = (x) => Math.round(x * 1e4) / 1e4;
const 번호점수 = 빈도.map((f, n) => (n ? r4(Math.log((f + α) / (총무게 * 6 / 45 + α))) : 0));
const 짝점수 = 짝.map((행) => 행.map((v) => r4(Math.log((v + α) / (짝기대 + α)))));
const 지난 = draws.map((d) => d.번호.join(','));

const html = `<!DOCTYPE html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>양자뽑기</title>
<meta name="claude:search" content="A phone-sized Korean Lotto 6/45 number picker. One button draws five lines of six colored balls using a quantum-inspired calculation. 로또 번호 뽑기.">
<style>
  :root{--bg:#f6f5fb;--card:#fff;--ink:#1a1830;--sub:#6b6885;--line:#e4e2f0;--go:#5b3fd6}
  @media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#100f1a;--card:#1a1929;--ink:#eeedf8;--sub:#a29fbd;--line:#2e2c44;--go:#9a82ff}}
  :root[data-theme="dark"]{--bg:#100f1a;--card:#1a1929;--ink:#eeedf8;--sub:#a29fbd;--line:#2e2c44;--go:#9a82ff}
  body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,"Malgun Gothic",sans-serif}
  main{max-width:420px;margin:0 auto;padding:28px 16px}
  h1{font-size:26px;margin:0 0 4px;text-align:center}
  p{color:var(--sub);font-size:13px;line-height:1.7;text-align:center;margin:0 0 20px}
  button{width:100%;border:0;border-radius:16px;padding:20px;font-size:20px;font-weight:700;background:var(--go);color:#fff;cursor:pointer}
  button:disabled{opacity:.6}
  button:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
  #out{display:flex;flex-direction:column;gap:10px;margin:20px 0}
  .row{display:flex;justify-content:space-between;align-items:center;gap:4px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 10px}
  .row b{color:var(--sub);font-size:13px;width:14px}
  .ball{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;font-size:15px;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #0007}
  @media (max-width:350px){.ball{width:32px;height:32px;font-size:13px}}
</style>
<main>
  <h1>⚛ 양자뽑기</h1>
  <p>양자 방식 계산식으로 5줄을 뽑습니다</p>
  <button id="go" type="button">번호 뽑기</button>
  <div id="out" aria-live="polite"></div>
  <p>자료: 1회~${끝회}회 · 난수: 폰 난수<br>당첨 확률을 올리지는 않아요. 잃어도 괜찮은 돈으로만.</p>
</main>
<script>
var A=${JSON.stringify(번호점수)},B=${JSON.stringify(짝점수)},PAST=new Set(${JSON.stringify(지난)});
function rnd(){var a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296;}
function score(g){var f=0,p=0,c=0;for(var i=0;i<6;i++){f+=A[g[i]];for(var j=i+1;j<6;j++)p+=B[g[i]][g[j]];if(i&&g[i]===g[i-1]+1)c++;}
  var h=g.filter(function(n){return n>31}).length;return f/6+p/15+0.05*Math.min(h,3)-0.05*Math.max(0,c-1);}
function observe(p){var w=p.slice(),out=[];for(var k=0;k<6;k++){var s=0,n;for(n=1;n<=45;n++)s+=w[n];var r=rnd()*s;n=1;while(n<45&&(r-=w[n])>=0)n++;while(!w[n])n--;out.push(n);w[n]=0;}
  return out.sort(function(a,b){return a-b});}
function sin2(t,n){return n?Math.sin(t)*Math.sin(t):0;}
function evolve(){var t0=Math.asin(Math.sqrt(6/45)),d=0.01*Math.PI,lo=Math.asin(Math.sqrt(0.02)),hi=Math.asin(Math.sqrt(0.98));
  var pop=[],i,best=null,bs=-1e9;for(i=0;i<20;i++)pop.push(new Array(46).fill(t0));
  for(var gen=0;gen<60;gen++){var seen=pop.map(function(q){return observe(q.map(sin2))});
    seen.forEach(function(g){var s=score(g);if(s>bs){bs=s;best=g;}});
    pop.forEach(function(q,k){for(var n=1;n<=45;n++){var want=best.indexOf(n)>=0,has=seen[k].indexOf(n)>=0;
      if(want!==has)q[n]=Math.min(hi,Math.max(lo,q[n]+(want?d:-d)));}});}
  return new Array(46).fill(0).map(function(_,n){return n?pop.reduce(function(s,q){return s+sin2(q[n],n)},0)/20:0});}
function pick(){var st=new Array(46).fill(0);for(var i=0;i<8;i++)evolve().forEach(function(v,n){st[n]+=v/8});
  var lines=[];for(var t=0;t<5000&&lines.length<5;t++){var g=observe(st);if(PAST.has(g.join(',')))continue;
    if(lines.some(function(x){return x.filter(function(n){return g.indexOf(n)>=0}).length>=3}))continue;lines.push(g);}
  return lines;}
var COL=['#d99a00','#2b8fc9','#d64545','#77777f','#6a9a18'];
var btn=document.getElementById('go'),out=document.getElementById('out');
btn.addEventListener('click',function(){btn.disabled=true;btn.textContent='계산 중…';
  setTimeout(function(){var lines=pick();out.textContent='';
    lines.forEach(function(g,i){var row=document.createElement('div');row.className='row';
      var lab=document.createElement('b');lab.textContent='ABCDE'[i];row.appendChild(lab);
      g.forEach(function(n){var s=document.createElement('span');s.className='ball';s.style.background=COL[Math.floor((n-1)/10)];s.textContent=n;row.appendChild(s);});
      out.appendChild(row);});
    btn.disabled=false;btn.textContent='다시 뽑기';},60);});
</script>
`;
fs.writeFileSync('docs/양자뽑기-폰.html', html);
console.log(`docs/양자뽑기-폰.html 생성 (자료 ${끝회}회, ${(html.length / 1024).toFixed(0)}KB)`);
