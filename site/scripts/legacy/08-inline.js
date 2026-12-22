/* Relique Weapons: tiny software 3D renderer for Minecraft block models (no libraries). */
(function(){
var D=window.WP_MODELS,imgs={},px={};
function tex(id,cb){if(px[id])return cb(px[id]);if(imgs[id]){imgs[id].push(cb);return}imgs[id]=[cb];
  var i=new Image();i.onload=function(){var c=document.createElement('canvas');c.width=i.width;c.height=i.height;var x=c.getContext('2d');x.drawImage(i,0,0);
    px[id]={w:i.width,h:i.height,d:x.getImageData(0,0,i.width,i.height).data};imgs[id].forEach(function(f){f(px[id])});imgs[id]=0};i.src=D.img[id]}
/* face corners TL,TR,BR,BL in model space (from F, to T) */
var FC={n:function(f,t){return[[t[0],t[1],f[2]],[f[0],t[1],f[2]],[f[0],f[1],f[2]],[t[0],f[1],f[2]]]},
 s:function(f,t){return[[f[0],t[1],t[2]],[t[0],t[1],t[2]],[t[0],f[1],t[2]],[f[0],f[1],t[2]]]},
 e:function(f,t){return[[t[0],t[1],t[2]],[t[0],t[1],f[2]],[t[0],f[1],f[2]],[t[0],f[1],t[2]]]},
 w:function(f,t){return[[f[0],t[1],f[2]],[f[0],t[1],t[2]],[f[0],f[1],t[2]],[f[0],f[1],f[2]]]},
 u:function(f,t){return[[f[0],t[1],f[2]],[t[0],t[1],f[2]],[t[0],t[1],t[2]],[f[0],t[1],t[2]]]},
 d:function(f,t){return[[f[0],f[1],t[2]],[t[0],f[1],t[2]],[t[0],f[1],f[2]],[f[0],f[1],f[2]]]}};
function rotPt(p,r){var a=r[0]*Math.PI/180;if(!a)return p;var o=r[2],x=p[0]-o[0],y=p[1]-o[1],z=p[2]-o[2],c=Math.cos(a),s=Math.sin(a),ax=r[1];
  if(ax=='x'){var Y=y*c-z*s,Z=y*s+z*c;y=Y;z=Z}else if(ax=='y'){var X=x*c+z*s,Z2=-x*s+z*c;x=X;z=Z2}else{var X2=x*c-y*s,Y2=x*s+y*c;x=X2;y=Y2}
  return[x+o[0],y+o[1],z+o[2]]}
/* build quads once per model: {v:[4 pts], uv:[4 [u,v]], t:texId} */
var built={};
function build(id){if(built[id])return built[id];var q=[],mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  (D.m[id]||[]).forEach(function(e){for(var k in e[3]){var f=e[3][k],tid=f[0],T=D.tex[tid],uv=f[1],rot=f[2]||0,W=T[0],fw=T[0];
    var v=FC[k](e[0],e[1]).map(function(p){return rotPt(p,e[2])});
    var c=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]],sh=(rot/90)|0,cc=[];for(var i=0;i<4;i++)cc[i]=c[((i-sh)%4+4)%4];
    cc=cc.map(function(p){return[p[0]/16*W,p[1]/16*W]});
    v.forEach(function(p){for(var i=0;i<3;i++){mn[i]=Math.min(mn[i],p[i]);mx[i]=Math.max(mx[i],p[i])}});
    var ub=[Math.min(cc[0][0],cc[2][0]),Math.min(cc[0][1],cc[2][1]),Math.max(cc[0][0],cc[2][0]),Math.max(cc[0][1],cc[2][1])];q.push({v:v,uv:cc,t:tid,k:k,ub:ub})}});
  var ctr=[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2],r=0;q.forEach(function(f){f.v.forEach(function(p){var d=Math.hypot(p[0]-ctr[0],p[1]-ctr[1],p[2]-ctr[2]);if(d>r)r=d})});
  return built[id]={q:q,c:ctr,r:r||8}}
var LIGHT={u:1,n:.82,s:.82,e:.68,w:.68,d:.5};
/* render model id into ImageData-like buffer size S. yaw/pitch/roll in radians. returns true when all textures ready */
function render(id,ctx,S,yaw,pitch,roll,zoom,tms,outline){var m=build(id),ready=true,FRm=Math.floor((tms||0)/80);
  m.q.forEach(function(f){if(!px[f.t]){ready=false;tex(f.t,function(){})}});
  var img=ctx.createImageData(S,S),buf=img.data,zb=new Float32Array(S*S).fill(-1e9);
  if(ready){
  var cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll),sc=S/2/m.r*.86*(zoom||1);
  function T(p){var x=p[0]-m.c[0],y=p[1]-m.c[1],z=p[2]-m.c[2];var X=x*cz-y*sz,Y=x*sz+y*cz;x=X;y=Y;
    X=x*cy+z*sy;var Z=-x*sy+z*cy;x=X;z=Z;Y=y*cx-z*sx;Z=y*sx+z*cx;return[S/2+x*sc,S/2-Y*sc,Z]}
  m.q.forEach(function(f){var t=px[f.t],a=f.v.map(T),sh=LIGHT[f.k]||.8;
    tri(a[0],a[1],a[2],f.uv[0],f.uv[1],f.uv[2],t,sh,f.ub);tri(a[0],a[2],a[3],f.uv[0],f.uv[2],f.uv[3],t,sh,f.ub)});
  function tri(A,B,C,a,b,c,t,sh,ub){var x0=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0]))),x1=Math.min(S-1,Math.ceil(Math.max(A[0],B[0],C[0]))),
    y0=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1]))),y1=Math.min(S-1,Math.ceil(Math.max(A[1],B[1],C[1])));
    var d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(d)<1e-6)return;
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){var px_=x+.5,py=y+.5;
      var l1=((B[1]-C[1])*(px_-C[0])+(C[0]-B[0])*(py-C[1]))/d,l2=((C[1]-A[1])*(px_-C[0])+(A[0]-C[0])*(py-C[1]))/d,l3=1-l1-l2,e=-.02;
      if(l1<e||l2<e||l3<e)continue;var z=l1*A[2]+l2*B[2]+l3*C[2],i=y*S+x;if(z<=zb[i]-.0001)continue;
      var u=l1*a[0]+l2*b[0]+l3*c[0],v=l1*a[1]+l2*b[1]+l3*c[1];u=Math.min(ub[2]-.01,Math.max(ub[0]+.01,u));v=Math.min(ub[3]-.01,Math.max(ub[1]+.01,v));var fh=(t.h>t.w&&t.h%t.w==0)?t.w:t.h,tx=Math.min(t.w-1,Math.max(0,Math.floor(u))),ty=Math.min(fh-1,Math.max(0,Math.floor(v)))+(fh<t.h?(FRm%(t.h/fh))*fh:0),o=(ty*t.w+tx)*4;
      if(t.d[o+3]<128)continue;zb[i]=z;var p=i*4;buf[p]=t.d[o]*sh;buf[p+1]=t.d[o+1]*sh;buf[p+2]=t.d[o+2]*sh;buf[p+3]=255}}
  }
  if(ready&&outline){for(var ps=0;ps<2;ps++){var al=new Uint8Array(S*S);for(var k=0;k<S*S;k++)al[k]=buf[k*4+3]?1:0;
    for(var oy=1;oy<S-1;oy++)for(var ox=1;ox<S-1;ox++){var kk=oy*S+ox;if(!al[kk]&&(al[kk-1]||al[kk+1]||al[kk-S]||al[kk+S])){var q4=kk*4;buf[q4]=6;buf[q4+1]=8;buf[q4+2]=16;buf[q4+3]=255}}}}
  return{img:img,ready:ready}}
window.WPR={render:render,tex:tex,build:build,ids:function(){return Object.keys(D.m)}};
})();
