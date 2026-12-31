// The bare skin of a gamecock's head, sculpted as one piece: long skull, heavy brow, sunk eye, pea comb, lobes, wattles and throat.
// It is a distance field turned into a mesh once, then tinted for each bird. x points along the beak, y up. Metres.
import * as T from 'three'
const {sin,cos,PI,min,max,abs,sqrt,hypot,floor}=Math
const ell=(x,y,z,cx,cy,cz,a,b,c)=>{const p=(x-cx)/a,q=(y-cy)/b,r=(z-cz)/c,k0=hypot(p,q,r),k1=hypot(p/a,q/b,r/c);return k1<1e-6?-min(a,b,c):k0*(k0-1)/k1}
const cap=(x,y,z,ax,ay,az,bx,by,bz,ra,rb)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=max(0,min(1,((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz)));return hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t)-ra-(rb-ra)*t}
const su=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
const h3=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-floor(s)},f3=t=>t*t*(3-2*t)
const vn=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z),u=f3(x-i),v=f3(y-j),w=f3(z-k),L=(a,b,t)=>a+(b-a)*t;return L(L(L(h3(i,j,k),h3(i+1,j,k),u),L(h3(i,j+1,k),h3(i+1,j+1,k),u),v),L(L(h3(i,j,k+1),h3(i+1,j,k+1),u),L(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v),w)}
export const EYE=[.0120,.0050,.0158]
// Comb: three low rows of soft knobs, the middle one tallest.
const KNOB=[];for(const row of[0,1])for(let k=0;k<(row?7:9);k++){const t=k/(row?6:8);KNOB.push([(row?.026:.031)-(row?.036:.047)*t,.0150+.0125*sin(PI*(.10+.70*t))+(row?-.0030:.0022),row*.0064+(row?.0008*sin(k*5):0),(row?.0036:.0043)*(.86+.28*h3(k,row,3)),(row?.0036:.0056)*(.8+.4*h3(k,row,9))])}
let comb=9,soft=9
function field(x,y,zz){const z=abs(zz)
 let d=ell(x,y,z,-.007,.003,0,.029,.0225,.0182);d=su(d,ell(x,y,z,.013,.000,0,.023,.0165,.0128),.010);d=su(d,ell(x,y,z,.027,.0005,0,.0105,.0125,.0088),.006)
 d=su(d,cap(x,y,z,-.004,.0128,.0150,.024,.0098,.0100,.0036,.0024),.006) // brow
 d=su(d,ell(x,y,z,.003,-.0085,.0118,.015,.0085,.0068),.007) // cheek
 d=su(d,cap(x,y,z,-.006,-.008,0,-.031,-.017,0,.0165,.0195),.012) // throat, running under the hackle
 d=su(d,cap(x,y,z,.014,-.012,0,-.016,-.020,0,.0065,.0085),.010)
 // eye socket and its fleshy rim
 d=-su(-d,hypot(x-EYE[0],y-EYE[1],z-.0212)-.0076,.0035)
 {const r=hypot(x-EYE[0],(y-EYE[1])*1.12)-.0070;d=su(d,hypot(r,z-.0152)-.00135,.0022)}
 const lobe=ell(x,y,z,-.0135,-.0095,.0172,.0052,.0088,.0034),wat=cap(x,y,z,.018,-.0125,.0068,.0145,-.0255,.0078,.0036,.0056)
 soft=min(lobe,wat);d=su(d,lobe,.004);d=su(d,wat,.006)
 comb=9;for(const k of KNOB)comb=su(comb,ell(x,y,z,k[0],k[1],k[2],k[3],k[4],k[3]*.92),.0022);comb=su(comb,cap(x,y,z,.030,.0135,0,-.012,.0215,0,.0045,.0060),.003);d=su(d,comb,.0045)
 if(abs(d)<.004)d+=(vn(x*260,y*260,z*260)-.5)*.0011+(vn(x*620,y*620,z*620)-.5)*.0005-.0009*max(0,sin(vn(x*70,y*70,z*70)*9+y*420))*(comb>.003?.55:.1)
 return d}
let base
// Surface nets: one vertex per crossed cell, placed at the mean of its edge crossings.
function sculpt(){const S=.00105,lo=[-.050,-.044,-.027],N=[Math.ceil(.094/S),Math.ceil(.084/S),Math.ceil(.054/S)],[X,Y,Z]=N,F=new Float32Array(X*Y*Z),id=(i,j,k)=>i+X*(j+Y*k)
 for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)F[id(i,j,k)]=field(lo[0]+i*S,lo[1]+j*S,lo[2]+k*S)
 const V=new Int32Array(X*Y*Z).fill(-1),P=[],I=[]
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let n=0,a=0,b=0,c=0,m=0;for(let q=0;q<8;q++)if(F[id(i+(q&1),j+(q>>1&1),k+(q>>2))]<0)m|=1<<q;if(!m||m===255)continue
  for(let q=0;q<8;q++)for(const e of[1,2,4])if(!(q&e)){const r=q|e;if((m>>q&1)===(m>>r&1))continue;const u=F[id(i+(q&1),j+(q>>1&1),k+(q>>2))],v=F[id(i+(r&1),j+(r>>1&1),k+(r>>2))],t=u/(u-v);a+=(q&1)+((r&1)-(q&1))*t;b+=(q>>1&1)+((r>>1&1)-(q>>1&1))*t;c+=(q>>2)+((r>>2)-(q>>2))*t;n++}
  V[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+a/n)*S,lo[1]+(j+b/n)*S,lo[2]+(k+c/n)*S)}
 const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)}
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const s=F[id(i,j,k)]<0
  if(s!==F[id(i+1,j,k)]<0)quad(V[id(i,j-1,k-1)],V[id(i,j,k-1)],V[id(i,j,k)],V[id(i,j-1,k)],s)
  if(s!==F[id(i,j+1,k)]<0)quad(V[id(i-1,j,k-1)],V[id(i-1,j,k)],V[id(i,j,k)],V[id(i,j,k-1)],s)
  if(s!==F[id(i,j,k+1)]<0)quad(V[id(i-1,j-1,k)],V[id(i,j-1,k)],V[id(i,j,k)],V[id(i-1,j,k)],s)}
 const n=P.length/3,nor=new Float32Array(n*3),part=new Float32Array(n*3),e=.0004
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],a=field(x+e,y,z)-field(x-e,y,z),b=field(x,y+e,z)-field(x,y-e,z),c=field(x,y,z+e)-field(x,y,z-e),l=hypot(a,b,c)||1;nor[i*3]=a/l;nor[i*3+1]=b/l;nor[i*3+2]=c/l;field(x,y,z)
  const K=(v,w)=>max(0,min(1,1-v/w)),eye=hypot(x-EYE[0],y-EYE[1])<.0088&&abs(z)>.010?1:0;part[i*3]=K(comb,.003);part[i*3+1]=K(soft,.003);part[i*3+2]=max(eye*.8,K(x+.030,.012)*.5)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setIndex(I);return{g,part}}
export function headSkin(red){base??=sculpt();const g=base.g.clone(),n=g.attributes.position.count,c=new Float32Array(n*3),C=new T.Color(red),A=[C.r,C.g,C.b],p=g.attributes.position
 for(let i=0;i<n;i++){const k=base.part[i*3],s=base.part[i*3+1],d=base.part[i*3+2],m=.80+.40*vn(p.getX(i)*130,p.getY(i)*130,p.getZ(i)*130),pale=(1-k)*(1-s)*.20*vn(p.getX(i)*60+9,p.getY(i)*60,p.getZ(i)*60)
  for(let q=0;q<3;q++)c[i*3+q]=max(0,(A[q]*(1-.18*k)+(q?pale*.30+.012:pale*.10))*(q?1:.84)*m*(1-.72*d))}
 g.setAttribute('color',new T.BufferAttribute(c,3));return g}
