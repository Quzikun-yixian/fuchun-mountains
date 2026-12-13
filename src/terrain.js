import * as T from 'three'

// gltfpack collects all the ink of one type along the river into a single mesh.
// Retain its vertex buffers but give sections separate bounds for frustum culling.
export function prepareTerrain(root,material){
 const point=new T.Vector3(),matrix=new T.Matrix4()
 const heights=new Map()
 const key=(x,z)=>Math.floor(x)*1024+Math.floor(z)
 const objects=[]
 root.updateMatrixWorld(true)
 root.traverse(o=>{if(o.isMesh)objects.push(o)})
 for(const obj of objects){
   const g=obj.geometry
   const id=obj.material.name
   obj.material=material(id)
   if(obj.isInstancedMesh){
     if(obj.count<7)continue
     // Sort trees by the world-space centre of the geometry. Their origins are quantised.
     if(!g.boundingSphere)g.computeBoundingSphere()
     const groups=new Map()
     for(let i=0;i<obj.count;i++){
       obj.getMatrixAt(i,matrix)
       point.copy(g.boundingSphere.center).applyMatrix4(matrix).applyMatrix4(obj.matrixWorld)
       const sector=Math.floor((point.x+57)/106)
       if(!groups.has(sector))groups.set(sector,[])
       groups.get(sector).push(matrix.clone())
     }
     let first=true
     for(const batch of groups.values()){
       const part=first?obj:new T.InstancedMesh(g,obj.material,batch.length)
       if(!first)obj.add(part)
       part.count=batch.length
       batch.forEach((m,i)=>part.setMatrixAt(i,m))
       part.instanceMatrix.needsUpdate=true
       part.computeBoundingSphere()
       first=false
     }
     continue
   }
   if(!g.index||g.index.count<24000)continue
   const pos=g.getAttribute('position')
   const indices=g.index.array
   const cells=new Map()
   const chunks=new Int32Array(pos.count)
   for(let i=0;i<pos.count;i++){
     point.fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld)
     chunks[i]=key(point.x/54,point.z/56)
     if(id==='Stone'||id==='Sheng'){
       const k=key(point.x,point.z)
       if(point.y>(heights.get(k)||0))heights.set(k,point.y)
     }
   }
   // Count first, then allocate one tightly sized typed array per region.
   for(let i=0;i<indices.length;i+=3){
     const cell=chunks[indices[i]]
     if(!cells.has(cell))cells.set(cell,{size:0,cursor:0,box:new T.Box3()})
     cells.get(cell).size+=3
   }
   for(const b of cells.values())b.indices=new indices.constructor(b.size)
   for(let i=0;i<indices.length;i+=3){
     const b=cells.get(chunks[indices[i]])
     for(let j=i;j<i+3;j++){
       b.indices[b.cursor++]=indices[j]
       b.box.expandByPoint(point.fromBufferAttribute(pos,indices[j]))
     }
   }
   let first=true
   for(const b of cells.values()){
     const piece=new T.BufferGeometry()
     for(const [k,v] of Object.entries(g.attributes))piece.setAttribute(k,v)
     piece.setIndex(new T.BufferAttribute(b.indices,1))
     piece.boundingBox=b.box
     piece.boundingSphere=b.box.getBoundingSphere(new T.Sphere())
     if(first)obj.geometry=piece
     else obj.add(new T.Mesh(piece,obj.material))
     first=false
   }
 }
 // Keep the camera above the actual terrain, including during low passes behind peaks.
 return (x,z)=>{
   let h=0
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
     h=Math.max(h,(heights.get(key(x+i,z+j))||0)-.55*(i*i+j*j))
   }
   return h
 }
}
