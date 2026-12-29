// Run after Astro. The built documents are the single source of truth for
// canonical URLs, publication status, asset names and offline cache revisions.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, sep } from 'node:path'

const output='dist'
const names=(await readdir(output,{recursive:true,withFileTypes:true}))
 .filter(entry=>entry.isFile())
 .map(entry=>join(entry.parentPath,entry.name).split(sep).join('/').slice(output.length+1))
 // Keep the separate marketing workspace out of the storefront's offline download.
 .filter(name=>!name.startsWith('admin/') && name!=='sw.js' && /\.(?:html|woff2?|js|css|webmanifest|svg|png|webp|avif|jpe?g|mp4)$/.test(name))
 .sort()

const store=await readFile(new URL('../src/clip-store.js',import.meta.url),'utf8')
const worker=store+'\n'+await readFile(new URL('./store-worker.js',import.meta.url),'utf8')
const digest=createHash('sha256').update(worker)
const pages=new Set()
const paths=[], clips={}
for(const name of names){
  const contents=await readFile(join(output,name))
  digest.update(name).update(contents)
  if(name.endsWith('.mp4')){clips[name]=createHash('sha256').update(contents).digest('hex');continue}
  paths.push('./'+name.replace(/index\.html$/,''))
  if(!name.endsWith('.html'))continue
  const html=contents.toString('utf8')
  if(/<meta name="robots" content="[^"]*noindex/i.test(html))continue
  const url=html.match(/<link rel="canonical" href="(https:\/\/[^"]+)"/i)?.[1]
  if(url)pages.add(url)
}
if(!paths.includes('./'))throw Error('Missing built home page')
const revision=digest.digest('hex').slice(0,20)
await writeFile(join(output,'sw.js'),
  'const revision='+JSON.stringify(revision)+'\nconst assets='+JSON.stringify(paths)+'\nconst clips='+JSON.stringify(clips)+'\n'+worker)
console.log('Offline collection:',paths.length,'files')

// Keep preview builds out of the sitemap. Crawlers should see noindex in HTML.
let robots='User-agent: *\nAllow: /\n'
if(pages.size){
  const xml=['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
  for(const url of pages)xml.push('  <url><loc>'+url+'</loc></url>')
  xml.push('</urlset>')
  await writeFile(join(output,'sitemap.xml'),xml.join('\n')+'\n')
  robots+='Sitemap: '+new URL('sitemap.xml',Array.from(pages).sort((a,b)=>a.length-b.length)[0]).href+'\n'
  console.log('Sitemap:',pages.size,'pages')
}
await writeFile(join(output,'robots.txt'),robots)
