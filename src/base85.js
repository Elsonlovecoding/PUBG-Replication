// Leave tags, entity delimiters, quotes, backslashes, slash and backticks
// out of the compressed payload. Four bytes fit in five ASCII characters.
export const digits=Array.from({length:94},(_,i)=>String.fromCharCode(33+i))
 .filter(c=>!['<','>','&','"',"'",'\\','/','`'].includes(c)).slice(0,85).join('')

export function toText(bytes){
 const chunks=[]
 for(let p=0;p<bytes.length;p+=4){
  let x=bytes[p]*16777216+((bytes[p+1]<<16)|(bytes[p+2]<<8)|bytes[p+3]),g=''
  for(let j=0;j<5;j++){g=digits[x%85]+g;x=Math.floor(x/85)}
  chunks.push(g)
 }
 return chunks.join('')
}

// Standalone by design. The release script inlines this into the loader.
export function fromText(text,count,alphabet){
 if(text.length!==Math.ceil(count/4)*5||alphabet.length!==85)throw Error('Incomplete game data')
 const map=new Uint8Array(128).fill(255)
 for(let i=0;i<85;i++)map[alphabet.charCodeAt(i)]=i
 const out=new Uint8Array(count)
 for(let i=0,p=0;i<text.length;){
   let x=0
   for(let j=0;j<5;j++)x=x*85+map[text.charCodeAt(i++)]
   out[p++]=x>>>24;out[p++]=x>>>16;out[p++]=x>>>8;out[p++]=x
 }
 return out
}
