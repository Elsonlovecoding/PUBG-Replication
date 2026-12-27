// Lossless interleaved differences. Signed 16 bit wrap keeps the delta on
// either side of a UV seam small. Zig-zag coding favours adjacent vertices.
export function packWords(words,stride){
 const out=[]
 for(let i=0;i<words.length;i++){
  const delta=(words[i]-(words[i-stride]||0))<<16>>16
  let n=(delta<<1)^(delta>>31)
  while(n>127){out.push(128|(n&127));n>>>=7}
  out.push(n)
 }
 return new Uint8Array(out)
}
export function unpackWords(bytes,stride,count){
 const out=new Uint16Array(count)
 let pos=0
 for(let i=0;i<count;i++){
  let x=0,b,shift=0
  do{
   if(shift>=21||pos>=bytes.length)throw Error('Invalid mesh stream')
   b=bytes[pos++];x|=(b&127)<<shift;shift+=7
  }while(b>=128)
  out[i]=(out[i-stride]||0)+((x>>>1)^-(x&1))
 }
 if(pos!==bytes.length)throw Error('Unexpected mesh data')
 return out
}
