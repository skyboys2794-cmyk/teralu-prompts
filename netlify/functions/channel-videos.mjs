const handle = "https://www.youtube.com/@teraluoriginals";
let cached, expires = 0;
const decode = s => s.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'");
async function get(url) {
 const r = await fetch(url,{signal:AbortSignal.timeout(6000),headers:{"User-Agent":"TeraluOriginalsFeed/1.0"}});
 if(!r.ok) throw Error("Feed unavailable"); return r.text();
}
export default async function () {
 try {
  if(!cached || Date.now()>expires) {
   const page=await get(handle);
   const id=page.match(/<meta[^>]+itemprop="channelId"[^>]+content="(UC[\w-]{22})"/)?.[1] || page.match(/"externalId":"(UC[\w-]{22})"/)?.[1];
   if(!id) throw Error("Channel ID unavailable");
   const xml=await get("https://www.youtube.com/feeds/videos.xml?channel_id="+id);
   const videos=[...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m=>{
    const v=m[1]; return {id:v.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1],title:decode(v.match(/<title>([\s\S]*?)<\/title>/)?.[1]||""),published:v.match(/<published>(.*?)<\/published>/)?.[1]};
   }).filter(v=>v.id&&v.title).slice(0,12);
   cached=videos;expires=Date.now()+3600000;
  }
  return Response.json({videos:cached},{headers:{"Cache-Control":"public, max-age=900, s-maxage=3600"}});
 } catch {return Response.json({videos:cached||[],unavailable:true},{headers:{"Cache-Control":"public, max-age=60"}});}
}
