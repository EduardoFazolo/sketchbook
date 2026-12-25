// Two pears in north light. Each point is in drawing units on the page.
type Pt = [number, number]
type Move = (x: number, y: number) => Pt
const strokes: { d: string, color: string, width: number }[] = []
let seed = 15803
function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
const vary = (a: number) => (2*rnd() - 1)*a
const cap = (x: number) => Math.max(0, Math.min(1, x))
const pt = ([x,y]: Pt) => x.toFixed(2)+' '+y.toFixed(2)
function draw(color: string, width: number, d: string) { strokes.push({d,color:'#'+color,width}) }
function dash(color: string, width: number, a: Pt, b: Pt, bend=0) {
  const dx=b[0]-a[0],dy=b[1]-a[1], k=bend/Math.max(1,Math.hypot(dx,dy))
  draw(color,width,'M'+pt(a)+' Q'+pt([a[0]+dx/2-k*dy,a[1]+dy/2+k*dx])+' '+pt(b))
}
function blend(a:string,b:string,t:number){
  return [0,2,4].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-cap(t))+parseInt(b.slice(i,i+2),16)*cap(t)).toString(16).padStart(2,'0')).join('')
}
function ramp(t:number,...colors:string[]){
  const p=cap(t)*(colors.length-1), i=Math.min(colors.length-2,Math.floor(p))
  return blend(colors[i],colors[i+1],p-i)
}

// Scumbled shadow trails. The tips of the strokes run past the tabletop contact.
function shadow(cx:number,cy:number,rx:number,ry:number,color:string,n:number){
  for(let i=0;i<n;i++){
    const y=vary(1), reach=rx*Math.sqrt(1-y*y), x=vary(reach)
    const length=(.15+.39*rnd())*rx
    const a=Math.max(-reach,x-length)+vary(17), b=Math.min(reach,x+length)+vary(12)
    const shade=blend('ffffff',color,(1-.56*(x*x/rx/rx+y*y))*(.7+rnd()*.55))
    dash(shade,.8+rnd()*3,[cx+a,cy+y*ry-.055*a],[cx+b,cy+y*ry-.055*b+vary(6)],vary(4))
  }
}
shadow(473,538,340,43,'8893be',390)
shadow(623,573,249,48,'8c89b1',410)
shadow(398,551,164,21,'37355a',230)
shadow(632,633,191,36,'9488ae',210)
shadow(592,651,114,21,'3c3553',240)
shadow(555,595,116,23,'3c3553',205)

// Heights and each side of the silhouette, relative to the fruit's axis.
const profile = [
  [0,20,22],[5,-7,48],[19,-34,69],[43,-48,79],[91,-65,90],
  [134,-84,108],[181,-120,135],[216,-142,149],[262,-154,157],
  [302,-150,153],[340,-135,142],[369,-105,120],[389,-63,88],
  [397,-33,55],[400,6,10],
]
function edge(y:number,side:number){
  const j=Math.max(1,profile.findIndex(p=>p[0]>=Math.min(400,y)))
  const a=profile[j-1],b=profile[j],c=profile[Math.max(0,j-2)],d=profile[Math.min(j+1,profile.length-1)]
  const h=b[0]-a[0],t=cap((y-a[0])/h)
  return a[side]+(b[side]-a[side])*t*t*(3-2*t)+h*t*(1-t)*((1-t)*(b[side]-c[side])/(b[0]-c[0])-t*(d[side]-a[side])/(d[0]-a[0]))
}
const left=(y:number)=>edge(y,1), right=(y:number)=>edge(y,2)
const pear: Move=(x,y)=>[343+x,158+y]
const face: Move=(x,y)=>[759-.81*y+.52*x,323+.64*y+.67*x]
const spot=(x:number,y:number,w:number,h:number)=>Math.exp(-(x*x/w/w+y*y/h/h))

function skin(x:number,y:number){
  const u=2*(x-left(y))/(right(y)-left(y))-1
  const bottom=cap((y-266)/130)
  const light=.38+.49*u+.21*u*u+.52*bottom**1.7-.13*spot(x,y-75,110,70)+.07*Math.sin(y*.031+x*.014)
  let c=ramp(light,'fff8a2','ffd949','ecaa22','ac9321','6e792b','343e30')
  const blush=spot(x+95,y-252,95,97)*1.57+.66*spot(x+31,y-108,41,76)
  c=blend(c,ramp(.47+u*.36+bottom*.44,'ffb647','ff7529','e1291b','9e1730','60253c'),(blush-.27)*1.12+vary(.095))
  c=blend(c,'f6a442',.58*spot(x-133,y-347,25,82)+.35*spot(x+68,y-385,40,23))
  c=blend(c,'fffee0',.82*spot(x+53,y-199,34,44)+.76*spot(x+12,y-50,23,37))
  return blend(c,'623524',.7*spot(x-20,y-10,18,11))
}

function flesh(x:number,y:number){
  const u=Math.abs((2*x-left(y)-right(y))/(right(y)-left(y)))
  const v=cap((x+5)/145)
  const tone=.15+.25*v+.22*u**5+.2*spot(x-55,y-260,62,88)
  let c=ramp(tone,'ffffff','fff7cf','ffe494','f5be66')
  c=blend(c,'d69455',.46*spot(x-7,y-271,46,55)+.34*spot(x-14,y-73,8,84))
  return blend(c,x<0?'e97628':'a79520',cap((u-.92)*14)+cap((y-391)/7)+cap((7-y)/5))
}

// Sweep the pencil in short runs, turning it between passes.
function hatch(move:Move, color:(x:number,y:number)=>string, angle:number, spacing:number, width:number, length:number){
  const dx=Math.sin(angle),dy=Math.cos(angle)
  for(let u=-340;u<340;u+=spacing*(1+vary(.32))){
    const sx=u*dy,sy=200-u*dx
    const point=(v:number):Pt=>[sx+dx*v,sy+dy*v]
    const inside=([x,y]:Pt)=> y>0 && y<400 && x>left(y) && x<right(y)
    let v=-291+rnd()
    while(v<291){
      if(!inside(point(v))){v+=1.8;continue}
      const from=v, end=v+length*(1+vary(.55))
      while(inside(point(v))&&v<end) v+=2
      const a=point(from+vary(3)), b=point(v+vary(3))
      const [x,y]=point((from+v)*.5)
      const tint=color(x,y), pigment=blend(tint,rnd()>.58?'fffdb8':'5b2c31',rnd()*.13)
      dash(pigment,width*(1+vary(.38)),move(a[0]+vary(1),a[1]),move(b[0]+vary(1),b[1]),vary(1)+.001*(v-from)*x)
      v+=vary(1.75)
    }
  }
}
function outline(move:Move,color:(x:number,y:number)=>string){
  for(let side=1;side<=2;side++) for(let j=0;j<3;j++){
    for(let y=rnd()*7;y<397;){
      const end=Math.min(400,y+12+rnd()*46)
      const offset=(side==1?-1:1)*(j==0?4+vary(3):vary(2))
      let d=''
      for(let v=y;v<=end;v+=3) d+=(v===y?'M':'L')+pt(move(edge(v,side)+offset,v))
      draw(j===0?'ceb190':blend(color(edge(y,side),y),'542432',.25+rnd()*.54),j===0?1:1.3+rnd()*1.7,d)
      y=end+rnd()*8
    }
  }
}
draw('ccad81',1.1,'M191 401 Q186 558 350 564 Q450 555 484 478')
draw('d8b889',1.3,'M293 184 L249 314 Q205 361 183 438')
hatch(pear,skin,-.34,3.15,6.3,45)
hatch(pear,skin,.45,2.05,3.7,37)
hatch(pear,skin,-.62,1.62,2.35,27)
outline(pear,skin)
for(let i=0;i<1120;i++){
  const x=vary(156),y=rnd()*400
  if(x<left(y)||x>right(y)) continue
  const c=blend(skin(x,y),rnd()>.34?'591f21':'fffea2',rnd()*.72+.21)
  dash(c,1.2+rnd()*2,pear(x,y),pear(x+vary(1.5),y+1+rnd()*3))
}
for(let i=0;i<35;i++){
  const x=-56+vary(13),y=191+vary(18)
  dash('fffedd',2+rnd()*3,pear(x,y),pear(x-3,y+3+rnd()*10))
}
draw('724121',3,'M331 164 Q359 185 384 162')
draw('513226',5,'M351 170 L371 172')
// Bent stem and cut end.
draw('503328',0,'M358 172 Q361 122 412 73 L423 84 Q377 119 366 173 Z')
for(let j=0;j<17;j++){
  const a=rnd()
  draw(ramp(a,'261e2c','8e4a1f','d09037','5d2a23','39202b'),2.7,'M'+pt([356+11*a,173])+'Q'+pt([363+a*14+vary(4),120+vary(4)])+" "+pt([412+a*11,72+a*10]))
}
draw('291f2d',2.6,'M412 71 L424 82 L420 88')
draw('ffc279',2.5,'M413 75 L419 81')

// Curl of leaf. Shade away from the pale central vein.
draw('674428',4,'M393 103 Q363 85 324 96')
function leaf(t:number,k:number):Pt{
  const w=Math.sin(t*Math.PI)
  return [347-218*t+k*21*w,94+60*t-29*w+20*Math.sin(5*t)*t+w*k*(k<0?47:42)]
}
for(const side of [-1,1]){
  for(let j=0;j<240;j++){
    const t=j/240,a=leaf(t,0),b=leaf(t+.12*Math.sin(Math.PI*t),side*(1+vary(.039)))
    const pigment=side>0?ramp(t+vary(.14),'253c3b','184c41','587328','a8a52a'):ramp(t+vary(.12),'778521','b7bc39','66852c','285c46')
    dash(pigment,2+rnd()*2,a,b,-6*side)
  }
  for(let j=1;j<10;j++){
    const t=j*.097+vary(.02)
    dash(side===1?'a9b947':'f0d950',1.25+rnd(),leaf(t,0),leaf(t+.13*Math.sin(Math.PI*t),side*.94),-9*side)
  }
}
draw('d8cb57',3,'M355 95 Q297 83 255 103 Q198 121 174 120 L128 136')
draw('38583b',2.2,'M322 83 Q277 50 224 52 Q172 59 131 134')

// Turn the cut pear on its side. Carry the skin around the raised cut plane.
for(let j=0;j<3;j++){
  for(let y=0;y<400;y+=.72+rnd()){
    const x=right(y)
    const [a,b]=face(x,y)
    const r=Math.sin(y*Math.PI/400)**.4
    const shade=ramp(y/400+vary(.048),'edd746','aeab32','678033','3a5134','883227','da5a21')
    dash(blend(shade,'482436',.16*j),3.3+rnd(),[a-4,b-4],[a+(37-10*j)*r,b+(42-14*j)*r],-13*r)
  }
}
draw('3e2a29',7,'M748 332 Q778 302 826 302 L846 296')
draw('b36e2c',3.4,'M757 322 Q788 299 822 300 L843 295')
draw('34202c',4,'M844 293 L849 300')
// Protect the pale flesh from the dark contour on the pear behind.
const rim: Pt[]=[]
for(let i=0;i<=400;i+=3) rim.push(face(left(i),i))
for(let i=400;i>=0;i-=3) rim.push(face(right(i),i))
draw('fffae8',0,'M'+rim.map(pt).join('L')+'Z')
hatch(face,flesh,.23,2.42,5.9,52)
hatch(face,flesh,-.68,2.1,3.7,43)
outline(face,flesh)
for(let i=0;i<42;i++){
  const x=10+vary(9)
  dash(rnd()>.45?'f7da91':'fffade',2+rnd()*2,face(x+10,26+rnd()*83),face(x-2,227+vary(22)),vary(5))
}
for(let i=0;i<56;i++){
  const a=rnd()*2*Math.PI,r=1+vary(.19)
  const p=(u:number)=>face(5+47*Math.cos(u)*r,267+61*Math.sin(u)*r)
  dash(rnd()>.45?'eabd72':'fff5b2',1+rnd()*2,p(a),p(a+.45),-1)
}
for(const s of [-1,1]){
  for(let j=0;j<60;j++){
    const t=j/60,y=247+t*42, w=Math.sin(t*Math.PI)**.65
    const x=s*(8+13*t)+6
    dash(ramp(t+vary(.16),'b56932','542722','291929','452426','b0652d'),3,face(x-w*10,y),face(x+w*10,y),-1)
  }
  dash('f2cb86',2.8,face(s*15,260),face(s*19,276),2)
}
for(let i=0;i<23;i++){
  const x=6+vary(5)
  dash(rnd()>.43?'a36935':'ffe6a4',1.7,face(x,316+rnd()*57),face(x,395),vary(7))
}
for(let i=0;i<18;i++){
  dash(rnd()>.5?'482232':'913f25',2.5,face(7+vary(4),392+vary(5)),face(7+vary(16),403+vary(7)))
}
export const study={title:'Pears in north light',width:960,height:720,paper:'#ffffff',artStyle:'colored-pencil',strokes}
