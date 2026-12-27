import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'
import sharp from 'sharp'
import {writeFileSync} from 'node:fs'
await MeshoptDecoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
const doc=await io.read('assets/body.glb'),root=doc.getRoot(),skin=root.listSkins()[0]
const model=root.listMeshes()[0].listPrimitives()[0]
console.log(root.listNodes().map(o=>[o.getName(),o.getScale(),o.getTranslation()].flat().join(' ')))
for(let k of model.listSemantics()){
 let a=model.getAttribute(k)
 console.log(k,a.getCount(),a.getArray().constructor.name,a.getNormalized(),a.getElement(1,[]))
}
console.log(model.getIndices().getCount())
const texture=model.getMaterial().getBaseColorTexture().getImage()
await sharp(texture).resize(448).png().toFile('scratch/body.png')
console.log(skin.getInverseBindMatrices().getElement(0,[]))
console.log(model.getAttribute('POSITION').getMinNormalized([]),model.getAttribute('POSITION').getMaxNormalized([]))
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
const bones=skin.listJoints().map(b=>[b.getName(),skin.listJoints().indexOf(b.getParentNode()),...b.getTranslation()])
const pack={bones,offset:skin.getInverseBindMatrices().getElement(0,[]).slice(12,15).map((v,i)=>v+bones[0][i+2]),scale:skin.getInverseBindMatrices().getElement(0,[])[0]}
for(let s of model.listSemantics())pack[s]=b64(model.getAttribute(s).getArray())
pack.index=b64(Uint16Array.from(model.getIndices().getArray()))
pack.atlas=b64(await sharp(texture).resize(768).webp({quality:85}).toBuffer())
writeFileSync('assets/explorer.json',JSON.stringify(pack))
