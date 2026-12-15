import fs from 'node:fs';
const home='https://www.umcs.pl/', text=s=>s.replace(/<[^>]+>/g,' ').replace(/&nbsp;|\s+/g,' ').trim();
async function links(url,body=false){
 if(!url)return [];
 try{const res=await fetch(url,{signal:AbortSignal.timeout(9000),redirect:'follow'});if(!res.ok||!/(^|\.)umcs\.pl$/i.test(new URL(res.url).hostname))return [];
 const s=await res.text(),out=[];
 if(body)return text(s.replace(/<(script|style|nav|footer)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<form\b[\s\S]*?<\/form>/gi,' ')).replace(/\s+/g,' ');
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
  "https://www.umcs.pl/pl/cnicjo.htm",
  "https://www.umcs.pl/pl/uchwaly-zarzadzenia-pisma-okolne,2499.htm",
  "https://bip.umcs.pl/",
  "https://www.umcs.pl/pl/harmonogram-roku-akademickiego,120.htm"
];
const failed=[],news=[],seen=new Set();
async function scan(i){const url=urls[i];
 const page=await links(url);
 if(i===0){const bip=page.find(([t,u])=>/^(bip|biuletyn informacji publicznej)$/i.test(t)&&u.startsWith('https:'));if(bip)urls[15]=bip[1]}
 if(!page.length&&i!==13){failed.push(i);return}
 const feeds=i===13?[home+"ogloszenia-cnicjo-umcs-w-lublinie,10496,1.lhtm",home+"wydarzenia,5521,1.lhtm"]:[...new Set(page.filter(([t])=>/^(aktualności|tablica ogłoszeń|ogłoszenia|komunikaty|zarządzenia rektora)$/i.test(t)).map(x=>x[1]))].slice(0,4);
 if(i===1){
 const [year,month]=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}).split('-');
 feeds.push(home+'aktualnosci,54,0,'+year+','+Number(month)+',1.lhtm');
 }
 if(i===15&&!page.some(([t])=>/zarządzen|aktualnoś|akty prawne/i.test(t)))failed.push(i);
 if(!feeds.length&&i<14)failed.push(i);
 for(const feed of feeds){const a=await links(feed);if(!a.length&&!failed.includes(i))failed.push(i);page.push(...a)}
 if(i<=13){
 const items=new Map();
 for(const [t,u] of page){
 const id=u.match(/(\d+)\.chtm(?:$|[?#])/i)?.[1];
 if(id&&/wigili|świątecz|zaproszenie|spotkanie|juwenali|inaugurac|uroczysto|dzień wydział|święto wydział|absolutorium|organizacj.{0,10}zaję/i.test(t)&&!items.has(id))items.set(id,[t,u]);
 }
 for(const [t,u] of [...items.values()].sort(([a],[b])=>Number(/wigili/i.test(b))-Number(/wigili/i.test(a))).slice(0,8)){
 const body=await links(u,true);
 if(!body.length){if(!failed.includes(i))failed.push(i);continue}
 const m=body.match(/godzin\w*\s+(?:dziekańsk|rektorsk)|(?:dzień|dni)\s+(?:dziekańsk|rektorsk|woln)|woln\w*\s+od zajęć/i);
 if(!m||seen.has(i+u))continue;
 const clause=body.slice(Math.max(0,m.index-105),m.index+90);
 const date=clause.match(/\b\d{1,2}\s+(?:stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)\b/i);
 const year=date&&body.match(new RegExp(date[0]+'\\s+(20\\d\\d)\\b'))?.[1];
 seen.add(i+u);news.push([i,(year?date[0]+' '+year+' · ':'')+t+' — '+clause,u]);
 }
 }
 for(const [t,u] of page)if(/(godzin|dni|dzień|dnia).{0,30}(rektorsk|dziekańsk|woln)|przerw.{0,18}(świątecz|zimow|wiosenn|międzysemestral|w zajęciach)|wakacje (zimowe|wiosenne)|zawiesze.{0,15}zaję|woln.{0,12}od zaję|odwoł.{0,32}zaję|przenies.{0,32}zaję|zmian.{0,40}(zaję|planu|harmonogram)|organizacj.{0,15}roku akademick|zarządzenie nr/i.test(t)&&!seen.has(i+u)){seen.add(i+u);news.push([i,t,u])}
}
for(let i=0;i<urls.length;i+=3)await Promise.all(urls.slice(i,i+3).map((_,k)=>scan(i+k)));
console.log({failed,matches:news.length,bip:urls[15]});
fs.writeFileSync('public/report.json',JSON.stringify({urls,failed,news,time:new Date()}));