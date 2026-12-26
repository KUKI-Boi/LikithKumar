import {generateSearchPages,studyPath} from './seo.mjs'
import {workshops,honors} from '../src/data/workshop.ts'
import {studyBody} from '../src/data/studies.ts'
import {readFileSync,writeFileSync,createWriteStream} from 'node:fs'
import PDFDocument from 'pdfkit'
import {profile as p} from '../src/data/profile.ts'
import {PROJECTS,CONTACT_LINKS} from '../src/data/portfolio.ts'
const [git,linkedin,email]=CONTACT_LINKS
const pdf=new PDFDocument({size:'A4',margin:40,info:{Title:p.name+' | Engineering résumé'}})
pdf.pipe(createWriteStream('public/Likith-Kumar-B-M.pdf'))
const ink='#113e42'
function line(text,size=10,bold=false,link){
 pdf.font(bold?'Helvetica-Bold':'Helvetica').fontSize(size).fillColor(link?'#05695f':ink)
 pdf.text(text,{link,underline:!!link,lineGap:2}).moveDown(.28)
}
function section(title){pdf.moveDown(.52);line(title.toUpperCase(),12,true)}
line(p.name,25,true)
line(p.location+'    /    '+email.tags[0],10,true,email.url)
line(git.url,10,false,git.url)
line(linkedin.url,10,false,linkedin.url)
line(p.about)
section('Experience')
for(const [date,title,copy] of p.roles){line(title+'   |   '+date,10,true);line(copy)}
section('Education')
line(p.education,10,true)
line(p.university)
section('Technical skills')
line(p.skills.join('   /   '))
section('Selected projects')
for(const item of PROJECTS.slice(0,5)){line(item.title,10,true,item.url);line(item.summary)}
if(pdf.y>800)throw Error('Check résumé length')
pdf.end()

const local=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const font=name=>{
 const data=readFileSync(new URL('../node_modules/@fontsource-variable/'+name+'/files/'+name+'-latin-wght-normal.woff2',import.meta.url)).toString('base64')
 return `@font-face{font-family:${name};font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${data}) format("woff2")}`
}
const logo=local('../public/tide-station.svg').replace('<svg ', '<svg aria-hidden="true" ')
writeFileSync('public/portfolio.html',`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#fffaf0"><title>${p.name} | Engineering portfolio</title>
<meta name="description" content="${p.about}">
<style>${font('manrope')}${font('fraunces')}${local('recruiter.css')}</style></head><body>
<nav aria-label="Portfolio"><div class="wrap"><a class="brand" href="#top">${logo}Tide Station</a>
<button type="button" aria-controls="routes" aria-expanded="false">Menu ☰</button>
<div id="routes"><a href="#projects">Projects</a><a href="#experience">Experience</a><a href="#education">Education</a><a href="#skills">Skills</a><a href="#honors">Honors</a><a href="#contact">Contact</a><a class="island" href="/">Explore island ↗</a></div></div></nav>
<header id="top"><div class="wrap hero"><div><small>${p.location} · Open to internships</small>
<h1>Likith<br>Kumar <em>B M</em></h1>
<b>Electrical engineering student</b>
<p>${p.about}</p><div class="links"><a class="primary" href="/Likith-Kumar-B-M.pdf" download>Download résumé ↓</a><a href="${email.url}">Get in touch ↗</a><a href="/?tour=1">Guided tour ↗</a></div>
<details style="margin-top:18px"><summary style="cursor:pointer;font-weight:700">Choose a recruiter tour</summary>
<div class="links"><a href="/?tour=electrical">Electrical engineering &nearr;</a><a href="/?tour=software">Software development &nearr;</a><a href="/?tour=embedded">Embedded systems &nearr;</a></div></details></div>
${local('coast.svg').replace('<svg ','<svg preserveAspectRatio="xMaxYMax meet" ')}
</div></header>
<main><section id="projects"><small>01 / Project Gallery</small><h2>Projects</h2><div class="grid">
${PROJECTS.map((item,i)=>`<article><small>0${i+1} · ${item.tags.join(' / ')}</small><h3><a style="font:inherit;letter-spacing:inherit;color:inherit" href="${studyPath(item)}">${item.title}</a></h3><p>${item.summary}</p><details><summary>Case study</summary>${studyBody(i)}<p><a href="${studyPath(item)}">Open full case study ↗</a></p></details><div><a href="/?project=${i+1}">3D demo ↗</a><a href="${item.url}">GitHub ↗</a>${p.demos[i]?`<a href="${p.demos[i]}">Live demo ↗</a>`:''}</div></article>`).join('')}</div></section><section id="experience"><small>02 / Field work</small><h2>Experience</h2>
${p.roles.map(([date,title,copy])=>`<div class="row"><time>${date}</time><div><h3>${title}</h3><p>${copy}</p></div></div>`).join('')}</section>
<section id="education"><small>03 / Background</small><h2>Education & skills</h2>
<h3>${p.education}</h3><p>${p.university}</p><p>${p.skills.map(skill=>'<span>'+skill+'</span>').join('')}</p></section>
<section id="skills"><small>04 / Research Lab</small><h2>Skills workshop</h2><div class="grid">
${workshops.map((w,i)=>`<article><small>0${i+1} / ${w.tools}</small><h3>${w.title}</h3><p>${w.task}</p><div><a href="/?skill=${i+1}">Try the bench ↗</a>${w.project?'<a href="/?project='+w.project+'">Related project ↗</a>':''}</div></article>`).join('')}</div></section>
<section id="honors"><small>05 / Signal House</small><h2>Awards & memberships</h2>
<p><a class="primary" href="/vault.html">Certificate vault · 15 credentials ↗</a></p><div class="grid">
${honors.map((h,i)=>`<article><small>${h.year} / ${h.category}</small><h3>${h.title}</h3><p>${h.detail}</p><a href="/?honor=${i+1}">View exhibit ↗</a></article>`).join('')}</div></section>
</main>
<footer id="contact"><div><h2>Get in touch</h2><p>Open to internships and engineering collaborations.</p>
<div class="links"><a href="${email.url}">${email.tags[0]}</a><a href="${git.url}">GitHub ↗</a><a href="${linkedin.url}">LinkedIn ↗</a><a href="/">Explore island ↗</a></div></div></footer>
<script>
const menu=document.querySelector('nav button')
function expand(active){
 menu.setAttribute('aria-expanded',String(active))
 menu.textContent=active?'Close ×':'Menu ☰'
}
menu.onclick=()=>expand(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(e.target!==menu)expand(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){expand(false);menu.focus()}
})
document.querySelector('nav').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))expand(false)
})
</script></body></html>`)


generateSearchPages()
