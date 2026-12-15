import fs from 'node:fs';
const home='https://www.umcs.pl/', text=s=>s.replace(/<[^>]+>/g,' ').replace(/&nbsp;|\s+/g,' ').trim();
async function links(url){
 if(!url)return [];
 try{const res=await fetch(url,{signal:AbortSignal.timeout(9000),redirect:'follow'});if(!res.ok||!/(^|\.)umcs\.pl$/i.test(new URL(res.url).hostname))return [];
 const s=await res.text(),out=[];
 for(const m of s.matchAll(/<a\b[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
 try{const u=new URL(m[1].replaceAll('&amp;','&'),url),t=text(m[2]);if(t&&/^https?:$/.test(u.protocol)&&/(^|\.)umcs\.pl$/i.test(u.hostname)&&!u.port&&!u.username&&!u.password)out.push([t,u.href])}catch{}
 }return out}catch{return []}
}
const urls=[
  "https://www.umcs.pl/pl/",
  "https://www.umcs.pl/pl/wydzial-ekonomiczny-umcs-w-lublinie,43.htm",
  "https://www.umcs.pl/pl/wydzial-politologii-i-dziennikarstwa.htm",
  "https://www.umcs.pl/pl/wydzial-matematyki-fizyki-i-informatyki-umcs-w-lublinie,46.htm",
  "https://www.umcs.pl/pl/wydzial-pedagogiki-i-psychologii-umcs-w-lublinie,48.htm",
  "https://www.umcs.pl/pl/wydzial-artystyczny-umcs-w-lublinie,40.htm",
  "https://www.umcs.pl/pl/biologia-i-biotechnologia.htm",
  "https://www.umcs.pl/pl/wydzial-chemii-umcs-w-lublinie,42.htm",
  "https://www.umcs.pl/pl/filologiczny.htm",
  "https://www.umcs.pl/pl/wydzial-filozofii-i-socjologii-umcs-w-lublinie,44.htm",
  "https://www.umcs.pl/pl/ha.htm",
  "https://www.umcs.pl/pl/wydzial-nauk-o-ziemi-i-gospodarki-przestrzennej-umcs-w-lublinie,47.htm",
  "https://www.umcs.pl/pl/wydzial-prawa-i-administracji-umcs-w-lublinie,50.htm",
  "https://www.umcs.pl/pl/kursyjezykowe.htm",
  "https://www.umcs.pl/pl/uchwaly-zarzadzenia-pisma-okolne,2499.htm",
  "https://bip.umcs.pl/",
  "https://www.umcs.pl/pl/harmonogram-roku-akademickiego,120.htm"
];
const failed=[],news=[],seen=new Set();
async function scan(i){const url=urls[i];
 const page=await links(url);
 if(!page.length){failed.push(i);return}
 const feeds=[...new Set(page.filter(([t])=>/^(aktualności|tablica ogłoszeń|ogłoszenia|komunikaty|zarządzenia rektora)$/i.test(t)).map(x=>x[1]))].slice(0,4);
 if(!feeds.length&&i<14)failed.push(i);
 for(const feed of feeds){const a=await links(feed);if(!a.length&&!failed.includes(i))failed.push(i);page.push(...a)}
 for(const [t,u] of page)if(/(godzin|dni|dzień).{0,30}(rektorsk|dziekańsk|woln)|odwoł.{0,32}zaję|przenies.{0,32}zaję|zmian.{0,40}(zaję|planu|harmonogram)|organizacj.{0,15}roku akademick|zarządzenie nr/i.test(t)&&!seen.has(i+u)){seen.add(i+u);news.push([i,t,u])}
}
for(let i=0;i<urls.length;i+=3)await Promise.all(urls.slice(i,i+3).map((_,k)=>scan(i+k)));
console.log({failed,matches:news.length});
fs.writeFileSync('public/report.json',JSON.stringify({urls,failed,news,time:new Date()}));