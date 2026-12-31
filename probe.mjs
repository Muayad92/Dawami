const U=['https://shafaq.com/ar?rss=1','https://shafaq.com/ar/'+encodeURIComponent('مجتـمع')+'?rss=1','https://www.non14.net/feed','https://www.non14.net/services/rss','https://www.lnaiq.com/feed/','https://www.lnaiq.com/?s='+encodeURIComponent('تعطيل الدوام')+'&feed=rss2','http://karbala.gov.iq/news']
for(const u of U)try{const r=await fetch(u,{signal:AbortSignal.timeout(30000)});const t=await r.text()
const items=t.match(/<item[\s>][\s\S]*?<\/item>/g)||[]
console.log('P|##',decodeURI(u),r.status,r.headers.get('content-type'),t.length,'items',items.length,(t.match(/<pubDate>[^<]*/g)||[]).filter((_,i,a)=>i==0||i==a.length-1).join(' '))
const h=items.filter(i=>/تعطيل الدوام|عطلة/.test(i))
for(const i of h.slice(0,3))console.log('P|',i.replace(/\s+/g,' ').slice(0,900))
if(!h.length&&items[0])console.log('P| first',items[0].replace(/\s+/g,' ').slice(0,500))
if(!items.length){const k=t.search(/تعطيل الدوام/);console.log('P| html',t.slice(Math.max(0,k-900),k+900).replace(/\s+/g,' '))}
}catch(e){console.log('P|##',u,'ERR',e.message,e.cause?.code)}
