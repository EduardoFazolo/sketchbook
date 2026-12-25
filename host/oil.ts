import type {Pen,Random} from './paint.ts';

// Paint opaque marks on a staggered grid, then return with smaller brushes
// where the design changes direction. Each mark carries several bristle tracks.
export function oil(g:Pen,random:Random){
  const {width:w,height:h}=g.canvas;
  const ref=g.getImageData(0,0,w,h).data;
  const index=(x:number,y:number)=>
    (Math.max(0,Math.min(h-1,y|0))*w+Math.max(0,Math.min(w-1,x|0)))*4;
  const tone=(x:number,y:number)=>{
    const p=index(x,y);
    return (ref[p]+ref[p+1]*2+ref[p+2])*.25;
  };
  const unit=Math.max(.55,w/1000);
  g.save();
  g.resetTransform();
  const marks=new Path2D('M-1 -.25 L-.79 -.45 -.37 -.4 .52 -.48 .9 -.34 .76 -.24 .99 -.15 .91 .08 1 .24 .66 .37 .34 .47 -.9 .39 -.72 .31 -1 .19Z');
  const hairs=new Path2D('M-.9 -.31L.9 -.36 .3 -.27Z M-.47 .17L1 .14 -.23 .21Z M-.95 -.2L-.2 -.18 -.9 -.13Z');
  for(const [size,threshold] of [[15,0],[6,14],[2.4,39],[1.2,115]]){
    const d=size*unit;
    for(let j=0;j<h+d;j+=d)for(let i=0;i<w+d;i+=d){
      const x=i+random()*d,y=j+random()*d;
      const gx=tone(x+d,y)-tone(x-d,y), gy=tone(x,y+d)-tone(x,y-d);
      const edge=Math.abs(gx)+Math.abs(gy);
      if(edge<threshold) continue;
      const p=index(x,y), slope=Math.sin(x*.011/unit+y*.009/unit)*.36;
      const angle=(edge<20?slope-.14:Math.atan2(gx,-gy))+(random()-.5)*.51;
      const c=Math.cos(angle),s=Math.sin(angle);
      const length=d*(1.05+random()*1.58), width=d*(1.25+random()*.77);
      g.setTransform(c*length,s*length,-s*width,c*width,x,y);
      const delta=(random()-.5)*19;
      const color=(z:number)=>'rgb('+Math.round(ref[p]+z)+' '+Math.round(ref[p+1]+z)+' '+Math.round(ref[p+2]+z)+')';
      g.fillStyle=color(delta);g.fill(marks);
      if(size>=6){
        g.fillStyle=color(delta+(random()-.27)*41);g.fill(hairs);
      }
    }
  }
  // Retain a little underdrawing along narrow high-contrast features.
  const painted=g.getImageData(0,0,w,h);
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    const p=(y*w+x)*4;
    const amount=Math.min(.41,(Math.abs(tone(x+1,y)-tone(x-1,y))+Math.abs(tone(x,y+1)-tone(x,y-1)))*.003);
    for(let i=p;i<p+3;i++) painted.data[i]+=(ref[i]-painted.data[i])*amount;
  }
  g.putImageData(painted,0,0);
  g.restore();
}
