// Only the conversation build uses this LOD. Keep the same bone weights,
// original normals and UV splits around the face, hands and clothes.
import {MeshoptSimplifier as mesh, MeshoptEncoder} from 'meshoptimizer'
import sharp from 'sharp'
export async function compact(input){
 await Promise.all([mesh.ready,MeshoptEncoder.ready])
 const array=(name,Ctor)=>{
  const b=Buffer.from(input[name],'base64')
  return new Ctor(b.buffer,b.byteOffset,b.byteLength/Ctor.BYTES_PER_ELEMENT)
 }
 const fields={POSITION:array('POSITION',Int16Array),NORMAL:array('NORMAL',Int8Array),
  TEXCOORD_0:array('TEXCOORD_0',Uint16Array),COLOR_0:array('COLOR_0',Uint8Array),
  WEIGHTS_0:array('WEIGHTS_0',Uint8Array),JOINTS_0:array('JOINTS_0',Uint8Array)}
 const verts=Float32Array.from(fields.POSITION,(x,i)=>input.offset[i%3]+x*input.scale/32767)
 const idx=new Uint32Array(array('index',Uint16Array))
 const count=verts.length/3
 const attributes=new Float32Array(count*8)
 for(let i=0;i<count;i++){
  for(let j=0;j<3;j++){
   attributes[i*8+j]=fields.NORMAL[i*3+j]/127
   attributes[i*8+j+5]=fields.COLOR_0[i*3+j]/255
  }
  attributes[i*8+3]=fields.TEXCOORD_0[i*2]/65535
  attributes[i*8+4]=fields.TEXCOORD_0[i*2+1]/65535
 }
 const [tri]=mesh.simplifyWithAttributes(idx,verts,3,attributes,8,[.014,.014,.014,.32,.32,.023,.023,.023],null,22140,.012,['Permissive'])
 const [remap,n]=MeshoptEncoder.reorderMesh(tri,true,true)
 const out={bones:input.bones,offset:input.offset,scale:input.scale}
 for(const [name,f] of Object.entries(fields)){
  const size=f.length/count,data=new f.constructor(n*size)
  for(let i=0;i<count;i++)if(remap[i]<n)
   data.set(f.subarray(i*size,i*size+size),remap[i]*size)
  out[name]=Buffer.from(data.buffer).toString('base64')
 }
 out.index=Buffer.from(new Uint16Array(tri).buffer).toString('base64')
 out.atlas=(await sharp(Buffer.from(input.atlas,'base64')).resize(568).webp({quality:82}).toBuffer()).toString('base64')
 console.log('Embedded explorer',n,'vertices',tri.length/3,'triangles')
 return out
}
