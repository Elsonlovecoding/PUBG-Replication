import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']});
try {
  const p=await browser.newPage({viewport:{width:960,height:540}});
  p.on('pageerror',e=>console.error(e));
  await p.setContent('<canvas width="960" height="540"></canvas>');
  const data=await p.evaluate(async()=>{
    const c=document.querySelector('canvas'),g=c.getContext("webgl2"),ext=g?.getExtension("WEBGL_debug_renderer_info")
    let out={gl:g?.getParameter(g.VERSION),renderer:ext&&g.getParameter(ext.UNMASKED_RENDERER_WEBGL),maxTexture:g?.getParameter(g.MAX_TEXTURE_SIZE),memory:performance.memory?.jsHeapSizeLimit,lock:!!c.requestPointerLock,fullscreen:document.fullscreenEnabled,worker:!!window.Worker,resize:!!window.ResizeObserver,images:!!window.createImageBitmap}
    if(g){
      let v=g.createShader(g.VERTEX_SHADER),f=g.createShader(g.FRAGMENT_SHADER),prog=g.createProgram()
      g.shaderSource(v,'#version 300 es\nvoid main(){gl_Position=vec4(vec2[3](vec2(-.5,-.5),vec2(.5,-.5),vec2(0.,.5))[gl_VertexID],.1,1.);}')
      g.shaderSource(f,'#version 300 es\nprecision highp float; out vec4 color;void main(){color=vec4(1.,.5,.1,1.);}')
      for(const s of [v,f]){g.compileShader(s);g.attachShader(prog,s)}
      g.linkProgram(prog);g.useProgram(prog);g.enable(g.DEPTH_TEST);g.drawArrays(g.TRIANGLES,0,3)
      const px=new Uint8Array(4);g.readPixels(480,270,1,1,g.RGBA,g.UNSIGNED_BYTE,px);out.center=Array.from(px);
    }
    document.onkeydown=e=>document.body.dataset.input=e.code
    return out;
  });
  await p.keyboard.press('f');await p.setViewportSize({width:840,height:480})
  Object.assign(data,{key:await p.getAttribute('body','data-input'),width:await p.evaluate(()=>innerWidth),engine:browser.version()})
  console.log(data);writeFileSync('reports/runtime.json',JSON.stringify(data,null,2))
}finally{await browser.close()}
