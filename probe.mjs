import {chromium} from 'playwright'
const U=['https://pmo.iq/','https://ina.iq/','https://ina.iq/ar/','https://ina.iq/rss','https://news.imn.iq/','https://news.imn.iq/rss.xml','https://964media.com/feed/','https://964media.com/','https://shafaq.com/ar','https://shafaq.com/ar/rss','http://karbala.gov.iq/news','https://www.non14.net/','https://www.alsumaria.tv/','https://www.lnaiq.com/feed/','https://hathalyoum.net/','https://www.iraq-businessnews.com/feed/']
const b=await chromium.launch()
await Promise.all(U.map(async u=>{const p=await b.newPage({locale:'ar-IQ'});try{
 const r=await p.goto(u,{waitUntil:'domcontentloaded',timeout:40000}).catch(async e=>{if(!/Download/.test(e.message))throw e;return null})
 if(!r){console.log('P|',u,'download');return}
 await p.waitForTimeout(6000);const raw=await r.text().catch(()=>''),h=await p.content()
 const all=raw+h
 console.log('P|',u,r.status(),r.headers()['content-type'],(await p.title()).slice(0,60),'len',all.length,'| hits',(all.match(/تعطيل الدوام|عطلة رسمية/g)||[]).length,'|',[...new Set(all.match(/(?:https?:\/\/)?t\.me\/[A-Za-z0-9_+]+|href="[^"]*(?:rss|feed)[^"]*"/g)||[])].slice(0,6).join(' '),'|',(await p.evaluate(()=>document.body?.innerText||'')).replace(/\s+/g,' ').slice(0,120))
}catch(e){console.log('P|',u,'ERR',e.message.split('\n')[0])}}))
await b.close()
