import {achievementCatalog,achievementImage,achievementPath,ACHIEVEMENT_IMAGE_WIDTH,ACHIEVEMENT_IMAGE_HEIGHT} from '../src/achievementCatalog.js';

const escapeHtml=text=>text.replace(/[&<>"']/g,character=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[character]);

export function achievementResponse(request,url){
  const id=url.pathname.slice('/achievements/'.length);
  if(!Object.hasOwn(achievementCatalog,id))return new Response(null,{status:404});
  const {title,caption}=achievementCatalog[id];
  const heading=escapeHtml(title);
  const description=escapeHtml(caption+' Play Plantigochi and grow your own garden.');
  const link=escapeHtml(new URL(achievementPath(id),url.origin).href);
  const image=escapeHtml(new URL(achievementImage(id),url.origin).href);
  const html=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${heading} · Plantigochi</title>
<link rel="canonical" href="${link}">
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Plantigochi">
<meta property="og:url" content="${link}">
<meta property="og:title" content="${heading} · Plantigochi">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="${ACHIEVEMENT_IMAGE_WIDTH}">
<meta property="og:image:height" content="${ACHIEVEMENT_IMAGE_HEIGHT}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:alt" content="${heading} · Plantigochi achievement card">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${heading} · Plantigochi">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<link rel="icon" href="/icons/icon-192.png">
<style>
*{box-sizing:border-box}body{margin:0;padding:24px;min-height:100vh;display:grid;place-items:center;background:#243e34;color:#24392f;font-family:system-ui,sans-serif}
main{width:min(100%,760px);display:grid;justify-items:center;background:#f8f1da;border:1px solid #e6cd85;border-radius:20px;padding:16px}
main img{display:block;width:auto;height:auto;max-width:100%;max-height:62svh;border-radius:12px}section{padding:20px 8px 8px}h1{margin:0;font-size:clamp(1.45rem,4vw,2.2rem)}p{line-height:1.5}
a{display:inline-block;border-radius:12px;background:#2e5842;color:#fffdf1;padding:.75rem 1rem;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #795317;outline-offset:3px}
@media(min-width:680px){main{grid-template-columns:1fr 1fr;align-items:center;gap:18px;padding:24px}}
</style>
</head><body><main>
<img src="${image}" width="${ACHIEVEMENT_IMAGE_WIDTH}" height="${ACHIEVEMENT_IMAGE_HEIGHT}" alt="">
<section><h1>${heading}</h1><p>${escapeHtml(caption)}</p><a href="/">Play Plantigochi</a></section>
</main></body></html>`;
  return new Response(request.method==='HEAD'?null:html,{
    headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public,max-age=3600','X-Content-Type-Options':'nosniff'},
  });
}
