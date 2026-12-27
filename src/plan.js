import surveyData from '../assets/region.json' with {type:'json'}
// The generator and fallback share one chart payload in the offline file.
export const region=typeof __WORKER_CONTEXT__!=='undefined'&&__WORKER_CONTEXT__?self.region:surveyData
export const SIZE=8000, HALF=4000, STEP=SIZE/2048, N=2049, CHUNK=250, SIDE=32
// Seven major dividers occur at 122 + 127*i along both axes of the supplied image.
// Pixels describe cell centers. The outer edges have a narrow crop.
export const origin=503,spacing=127,unit=1000/spacing
export const metric=x=>(x-origin)*unit
export const coordPair=([x,y])=>[metric(x),metric(y)]
export const atlas=x=>x/unit+origin
export const uv=m=>(m+HALF)/SIZE
export const metres=u=>u*SIZE-HALF
export const gridName=(x,z)=>String.fromCharCode(65+Math.max(0,Math.min(7,Math.floor((x+HALF)/1000))))+(1+Math.max(0,Math.min(7,Math.floor((z+HALF)/1000))))
export const route={a:coordPair([487,930]),b:coordPair([419,55]),y:1500,speed:90}
export const coast=region.coast.map(loop=>loop.map(coordPair))
export const bridges=region.bridges.map(([x,z,u,v,...rest])=>[metric(x),metric(z),metric(u),metric(v),...rest])
export const towns=region.towns.map(([name,u,v,type,degrees,w,d])=>[name,metric(u),metric(v),w*unit,d*unit,degrees*Math.PI/180,type])
export const routes=region.roads.map(([width,...path])=>[width,...path.map(coordPair)])
export const houses=region.houses
export const runway=[Math.round(metric(547)),Math.round(metric(815)),914,40]
// Hills follow the shaded ridges in the chart. Heights are artistic estimates.
export const peaks=[
 [707,139,60,89,228,-.38],[616,162,42,92,103,.45],[760,195,31,76,96,.69],
 [650,80,39,32,109,-.25],[540,165,64,35,47,-.3],[786,298,39,57,66,-.28],
 [606,390,48,26,91,-.42],[755,404,69,42,83,-.47],[770,470,28,23,57,.56],
 [701,476,49,52,63,.14],[679,576,39,43,68,.33],[873,565,49,20,66,-.21],
 [521,512,46,73,100,-.59],[586,582,51,25,51,.03],[441,581,24,46,76,.4],
 [290,400,18,63,187,.98],[255,404,26,40,74,.46],[200,419,24,38,57,.4],
 [175,573,27,55,105,.2],[123,635,30,43,73,-.35],[210,643,31,30,69,-.14],
 [309,647,52,20,60,-.29],[287,220,44,47,121,-.73],[352,173,21,61,62,-.43],
 [148,214,19,39,74,-.56],[101,169,25,39,64,-.42],[229,152,21,34,82,-.31],
 [397,239,55,51,54,-.35],[533,265,61,33,43,.11],[433,421,34,39,43,-.02],
 [469,847,39,27,78,.47],[559,862,65,26,112,-.31],[659,781,27,44,189,.35],
 [619,740,26,36,76,-.48],[510,705,48,27,84,-.2],[417,808,41,33,83,-.54]
].map(([x,z,w,d,h,a])=>[metric(x),metric(z),w*unit,d*unit,h,a])
export const farmRegions=[
 [313,511,162,111,.131],[393,490,104,132,.52],[290,553,154,103,-.29],
 [227,503,84,96,.43],[488,592,125,98,-.38],[588,549,91,80,.21],
 [638,560,123,91,.23],[282,293,130,49,-.16],[408,302,115,71,.23],
 [266,622,80,60,-.44],[145,238,108,67,.12],[605,232,117,87,-.47],
 [462,258,78,65,-.23],[691,355,131,107,.19],[815,373,77,93,-.52],
 [730,541,75,83,-.33],[812,585,102,62,-.27],[371,649,71,73,-.45],
 [480,176,89,63,.2],[444,453,140,50,.22],[542,393,74,68,-.31]
].map(([x,z,w,d,a])=>[metric(x),metric(z),w*unit,d*unit,a])
export const lights=[
 ['Ferry Pier',389,692,0,0x8e442c,'utility'],['Novorepnoye',757,797,2.5,0x23565a,'brick'],
 ['Primorsk',223,772,-1.18,0x903f25,'cottage'],['North Point',749,49,0,0x455968,'ruin']
].map(([name,x,z,...v])=>[name,metric(x),metric(z),...v])
export const ports=[[252.5,338,-3.12],[747.5,743,-2.648]].map(([x,z,a])=>[metric(x),metric(z),a])
