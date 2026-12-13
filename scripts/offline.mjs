import {build} from 'vite'
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs'
import {extname} from 'node:path'

const {output}=await build({
 base:'./',
 build:{write:false,rollupOptions:{output:{inlineDynamicImports:true}}}
})
const types={'.webp':'image/webp','.glb':'model/gltf-binary','.txt':'text/plain','.woff2':'font/woff2','.svg':'image/svg+xml'}
const files={}
for(const file of readdirSync('public',{recursive:true})){
 const type=types[extname(file)]
 if(type)files[file.replaceAll('\\','/')]='data:'+type+';base64,'+readFileSync('public/'+file).toString('base64')
}
const css=output.find(f=>f.fileName.endsWith('.css')).source
const js=output.find(f=>f.type==='chunk').code
let html=output.find(f=>f.fileName==='index.html').source
html=html.replace(/<script type="module"[^>]*><\/script>/,'')
 .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>')
 .replace(/\.\.\/(song\.woff2|art\/sheng[01]\.webp)/g,(_,name)=>files[name])
 .replace(/\.\/(song\.woff2|art\/sheng[01]\.webp|seal\.svg)/g,(_,name)=>files[name])
const init='const data='+JSON.stringify(files)+';globalThis.galleryFiles={};for(const [k,v] of Object.entries(data)){const bytes=Uint8Array.from(atob(v.split(",")[1]),c=>c.charCodeAt(0));galleryFiles[k]=URL.createObjectURL(new Blob([bytes],{type:v.split(";")[0].slice(5)}))}'
html=html.replace('</body>',()=>'<script>'+init+'</script><script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body>')
mkdirSync('offline',{recursive:true})
writeFileSync('offline/富春山居图.html',html)
