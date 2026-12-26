import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {PROJECTS,CONTACT_LINKS} from '../src/data/portfolio.ts'
import {profile} from '../src/data/profile.ts'
import {studyBody} from '../src/data/studies.ts'

const site=new URL(process.env.SITE_URL || 'https://likith-kumar-b-m.vercel.app/')
if(!['https:','http:'].includes(site.protocol)||site.pathname!=='/'||site.search||site.hash||site.username||site.password)
 throw Error('SITE_URL must be the public origin, including https://')
const url=path=>site.origin+path
const esc=text=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const person={'@type':'Person','@id':url('/portfolio.html#likith'),name:profile.name,
 url:url('/portfolio.html'),sameAs:CONTACT_LINKS.slice(0,2).map(x=>x.url),knowsAbout:profile.skills}
const slug=item=>item.url.split('/').pop().toLowerCase()
export const studyPath=item=>'/projects/'+slug(item)+'.html'
const projectSchema=item=>({'@type':'CreativeWork',name:item.title,description:item.summary,
 url:url(studyPath(item)),image:url('/social/'+slug(item)+'.jpg'),author:{'@id':person['@id']},
 sameAs:item.url,keywords:item.tags})
function metadata(path,title,description,imageName,alt,entity){
 const image=url('/social/'+imageName+'.jpg')
 const fields={'og:type':path.startsWith('/projects/')?'article':'website','og:site_name':'Tide Station',
  'og:title':title,'og:description':description,'og:url':url(path),'og:image':image,'og:image:type':'image/jpeg',
  'og:image:width':'1200','og:image:height':'630','og:image:alt':alt,
  'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,
  'twitter:image':image,'twitter:image:alt':alt}
 const data={'@context':'https://schema.org','@graph':[person,{...entity,url:url(path),image,name:title,description}]}
 return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" type="image/png" sizes="512x512" href="/tide-station.png">
<link rel="icon" type="image/svg+xml" sizes="any" href="/tide-station.svg">
<link rel="apple-touch-icon" href="/tide-station.png">
<meta name="author" content="${esc(profile.name)}">
<link rel="canonical" href="${esc(url(path))}">
${Object.entries(fields).map(([key,value])=>`<meta ${key.startsWith('og:')?'property':'name'}="${key}" content="${esc(value)}">`).join('\n')}
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>`
}
export function islandHead(){
 return metadata('/',profile.name+' | Tide Station · Interactive 3D Portfolio',
  'Drive an orange pickup through Likith Kumar B M’s island and explore electric mobility, control systems and computer vision through interactive 3D projects.',
  'island','An orange pickup parked beside the LIKITH sign and wooden bridge at Tide Station.',
  {'@type':'WebSite',creator:{'@id':person['@id']}})
}
export function generateSearchPages(){
 const file='public/portfolio.html'
 const original=readFileSync(file,'utf8')
 const head=metadata('/portfolio.html',profile.name+' | Electrical Engineering Portfolio',
  'Explore engineering projects, experience and skills by Likith Kumar B M, an electrical engineering student in Bengaluru. Download the résumé or open a 3D demo.',
  'profile','Likith Kumar B M and the illustrated lighthouse on Tide Station.',
  {'@type':'ProfilePage',mainEntity:{'@id':person['@id']},hasPart:PROJECTS.map(projectSchema)})
 writeFileSync(file,original.replace(/<title>[^<]+<\/title>\s*<meta name="description"[^>]*>/,head))
 const style=original.match(/<style>[\s\S]*?<\/style>/)[0]
 mkdirSync('public/projects',{recursive:true})
 for(const [i,item] of PROJECTS.entries()){
  const path=studyPath(item)
  const head=metadata(path,item.title+' | '+profile.name,item.summary,slug(item),
   '3D demonstration of '+item.title+' by '+profile.name,projectSchema(item))
  writeFileSync('public'+path,`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${head}
${style}<style>h1{font-size:clamp(35px,5vw,65px)}main{max-width:850px}main img{width:100%;height:auto;border-radius:20px;margin-top:32px}main p{max-width:72ch}main h2{font-size:28px;margin:32px 0 8px}nav .wrap{gap:8px}</style></head>
<body><nav><div class="wrap"><a href="/portfolio.html#projects">← All projects</a><a href="/" class="island">Tide Station ↗</a></div></nav>
<main><section><small>Project 0${i+1} / ${esc(item.tags.join(' · '))}</small>
<h1>${esc(item.title)}</h1><p>By ${profile.name}</p><p>${esc(item.summary)}</p>
<div class="links"><a class="primary" href="/?project=${i+1}">Launch 3D demo ↗</a><a href="${item.url}">GitHub ↗</a>${profile.demos[i]?`<a href="${profile.demos[i]}">Live demo ↗</a>`:''}</div>
<img src="/social/${slug(item)}.jpg" width="1200" height="630" alt="3D model of ${esc(item.title)}">
${studyBody(i).replaceAll('h3>','h2>')}
<div class="links"><a href="${studyPath(PROJECTS[(i+1)%PROJECTS.length])}">Next project →</a><a href="/portfolio.html#contact">Contact Likith</a></div>
</section></main></body></html>`)
 }
 const paths=['/','/portfolio.html',...PROJECTS.map(studyPath)]
 writeFileSync('public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(path=>'<url><loc>'+esc(url(path))+'</loc></url>').join('\n')+'\n</urlset>\n')
 writeFileSync('public/robots.txt','User-agent: *\nAllow: /\nSitemap: '+url('/sitemap.xml')+'\n')
}
