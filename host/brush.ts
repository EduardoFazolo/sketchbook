import type {Pen,Random} from './paint.ts';
export type Point = [number,number];

// A loaded flat brush leaves a tapered footprint and a few loose bristles.
export function brush(g:Pen, rand:Random) {
  function shape(col:string, pts:Point[]) {
    g.fillStyle=col; g.beginPath();
    for(const [x,y] of pts) g.lineTo(x,y);
    g.closePath();g.fill();
  }
  function drag(col:string,x:number,y:number,u:number,v:number,r:number) {
    const length=Math.hypot(u-x,v-y)||1;
    const a=(v-y)/length*r, b=(x-u)/length*r;
    const d=(t:number,z:number):Point=>[x+(u-x)*t+a*z,y+(v-y)*t+b*z];
    shape(col,[d(.03,0),d(.09,.42),d(.45,.52),d(.86,.29),d(1,0),d(.77,-.42),d(.16,-.45)]);
    const alpha=g.globalAlpha;
    for(let j=0;j<4;j++){
      const s=rand()-.5;
      g.globalAlpha=alpha*(.15+rand()*.55);
      shape(col,[d(rand()*.16,s),d(.25,s+.12),d(1.04-rand()*.3,s+rand()*.13),d(.6,s-.04)]);
    }
    g.globalAlpha=alpha;
  }
  // Midpoint displacement keeps both ends fixed, including vertical edges.
  function broken(p:Point,q:Point,amount:number,n=5):Point[]{
    if(n<=0) return [p];
    const [x,y]=p,[u,v]=q, f=(rand()-.5)*amount;
    const mid:Point=[(x+u)/2+(v-y)*f,(y+v)/2+(x-u)*f];
    return [...broken(p,mid,amount*.88,n-1),...broken(mid,q,amount*.88,n-1)];
  }
  return {shape,drag,broken};
}
