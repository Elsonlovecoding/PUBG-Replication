// The map can keep the renderer idle for many consecutive simulation frames.
// Cover previously dirty elements too, until Three consumes this update.
export function uploadSuffix(attribute,start,end){
 if(end<=start)return
 const pending=attribute.updateRanges[0]
 if(pending){
  start=Math.min(start,pending.start)
  end=Math.max(end,pending.start+pending.count)
 }
 attribute.clearUpdateRanges()
 attribute.addUpdateRange(start,end-start)
 attribute.needsUpdate=true
}
