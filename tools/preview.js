// Optional one-document preview for environments that open loopback URLs.
// The standalone game itself needs no server and makes no network requests.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
const page=readFileSync(new URL('../docs/game.html',import.meta.url))
let timer
const server=createServer((req,res)=>{
 if(req.url!=='/'||req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port){
  res.writeHead(404);res.end()
  return
 }
 res.writeHead(200,{
  'Content-Type':'text/html; charset=utf-8',
  'Content-Length':page.byteLength,
  'Cache-Control':'private, max-age=3600',
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
  'Referrer-Policy':'no-referrer'
 })
 res.end(page)
})
server.listen(0,'127.0.0.1',()=>{
 console.log('http://127.0.0.1:'+server.address().port+'/')
 timer=setTimeout(()=>server.close(),300000)
})
server.on('close',()=>clearTimeout(timer))
