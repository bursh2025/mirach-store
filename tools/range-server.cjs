const http = require('node:http'), fs=require('node:fs'),path=require('node:path')
function serve(base, opts={}) {
 const root=path.resolve(base)
 return http.createServer((req,res)=>{
 let file=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
 if(file.endsWith('/'))file+='index.html'
 file=path.resolve(root,'.'+file)
 if(!file.startsWith(root+path.sep)|| !fs.existsSync(file)|| !fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 const ext=path.extname(file)
 const mime={'.html':'text/html; charset=utf-8','.webp':'image/webp','.mp4':'video/mp4','.woff2':'font/woff2','.js':'application/javascript','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}[ext]||'application/octet-stream'
 const size=fs.statSync(file).size
 const range=!opts.ignoreRange&&(req.headers.range||'').match(/^bytes=(\d+)-(\d*)$/)
 const start=range?Number(range[1]):0, end=range&&range[2]?Math.min(size-1,Number(range[2])):size-1
 const movie=ext==='.mp4'
 if(movie)opts.log?.push([req.url,req.headers.range||'full',end-start+1])
 if(movie&&opts.fail>0){opts.fail--;res.writeHead(503);res.end();return}
 res.setHeader('content-type',mime)
 res.setHeader('accept-ranges','bytes')
 res.setHeader('cache-control','no-store')
 if(start>end){res.writeHead(416,{'content-range':'bytes */'+size});res.end();return}
 res.setHeader('content-length',end-start+1)
 if(range)res.setHeader('content-range','bytes '+start+'-'+end+'/'+size)
 res.writeHead(range?206:200)
 if(req.method==='HEAD'){res.end();return}
 if(movie&&opts.slow){
   const b=fs.readFileSync(file).subarray(start,end+1)
   let i=0
   function next(){if(res.destroyed)return;res.write(b.subarray(i,i+16384));i+=16384;if(i>=b.length)res.end();else setTimeout(next,opts.slow)}
   setTimeout(next,opts.delay||0)
 } else {const stream=fs.createReadStream(file,{start,end});res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res)}
 })
}
module.exports=serve
if(require.main===module)serve(process.argv[2]||'dist').listen(+process.argv[3]||4392,'127.0.0.1',()=>console.log('READY'))
