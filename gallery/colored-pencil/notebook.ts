// Individual pencil marks, in page coordinates.
export function page(title,seed=33){
 const strokes=[]
 let z=seed
 function rand(){z=Math.imul(z,1664525)+1013904223|0;return (z>>>0)/4294967296}
 const j=(n=1)=>(rand()-.5)*n*2
 const pt=(x,y)=>x.toFixed(1)+' '+y.toFixed(1)
 const line=(color,width,d)=>{for(const path of width?d.split(/(?=M)/):[d])strokes.push({color,width,d:path.trim(),keep:true})}
 const fill=(c,d)=>line(c,0,d)
 function curve(a,t){
  const u=1-t
  return [0,1].map(k=>a[k]*u**3+3*a[k+2]*u*u*t+3*a[k+4]*t*t*u+a[k+6]*t**3)
 }
 // A patch between two cubic guides. Broken ends leave the paper showing.
 function patch(colors,n,w,a,b,noise=5,bow=0){
  if(typeof colors==='string')colors=[colors]
  for(let i=0;i<n;i++){
    let t=(i+rand())/n
    let [x,y]=curve(a,t),[u,v]=curve(b,t)
    x+=j(noise);y+=j(noise);u+=j(noise);v+=j(noise)
    let len=Math.hypot(u-x,v-y)||1
    let r=bow+j(len*.06)
    line(colors[Math.floor(rand()*colors.length)],w*(.5+rand()),'M'+pt(x,y)+' Q'+pt((x+u)/2-r*(v-y)/len,(y+v)/2+r*(u-x)/len)+' '+pt(u,v))
  }
 }
 function contour(color,w,a,rough=2){
  line(color,w,'M'+pt(...a)+' C'+pt(...a.slice(2))+' '+pt(...a.slice(4))+' '+pt(...a.slice(6)))
  if(rough)for(let i=0;i<3;i++){
    const t=rand()*.65, length=.12+rand()*.24
    let d=''
    for(let k=0;k<=6;k++){
      const [x,y]=curve(a,t+k/6*length)
      d+=(k?'L':'M')+pt(x+j(rough),y+j(rough))
    }
    line(color,w*.46,d)
  }
 }
 const oval=(c,w,x,y,a,b,r=0)=>line(c,w,'M'+pt(x-a,y)+'a'+pt(a,b)+' '+r+' 1 0 '+pt(2*a,0)+'a'+pt(a,b)+' '+r+' 1 0 '+pt(-2*a,0))
 return {study:{title,width:960,height:720,paper:'#ffffff',artStyle:'colored-pencil',strokes},patch,contour,line,oval,fill,rand,j,pt}
}
