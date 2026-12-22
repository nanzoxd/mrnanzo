(function(){
/* static sitting player on a rank block for the leaderboard podium: gold #1, iron #2, copper #3, coal otherwise */
/* RQ_Sit: static sitting player on a rank block (pose from sitting.bbmodel). One shared GL canvas, output blitted to 2D canvases. */
(function(){
var G={Head:[[-0.294,28.184,12.29],[-5,22.5,0]],Body:[[0,27.826,12.992],[5,0,0]],RightArm:[[4.841,23.571,13.485],[-6.952,-7.243,20.124]],LeftArm:[[-5.1,23.288,14.522],[-2.613,9.656,-20.221]],RightLeg:[[3.367,17.784,6.976],[12.391,-2.498,2.502]],LeftLeg:[[-3.18,17.005,7.289],[1.673,12.485,-2.774]]};
/* [group,from,size,uvOffset,inflate,arm] */
var E=[
['Head',[-4.294,28.184,8.29],[8,8,8],[0,0],0],['Head',[-4.294,28.184,8.29],[8,8,8],[32,0],.5],
['Body',[-4,15.826,10.992],[8,12,4],[16,16],0],['Body',[-4,15.826,10.992],[8,12,4],[16,32],.25],
['RightArm',[3.841,13.571,11.485],[3,12,4],[40,16],0,1],['RightArm',[3.841,13.571,11.485],[3,12,4],[40,32],.25,1],
['LeftArm',[-7.1,13.288,12.522],[3,12,4],[32,48],0,2],['LeftArm',[-7.1,13.288,12.522],[3,12,4],[48,48],.25,2],
['RightLeg',[1.367,5.784,4.976],[4,12,4],[0,16],0],['RightLeg',[1.367,5.784,4.976],[4,12,4],[0,32],.25],
['LeftLeg',[-5.18,5.005,5.289],[4,12,4],[16,48],0],['LeftLeg',[-5.18,5.005,5.289],[4,12,4],[0,48],.25]];
function rot(r){var d=Math.PI/180,x=r[0]*d,y=r[1]*d,z=r[2]*d,cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
 /* three.js Euler ZYX: R=Rz*Ry*Rx */
 return[cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx, sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx, -sy,cy*sx,cy*cx]}
function face(buf,f,t,name,uv,tw,tr,o,R,nrm){
 var C={north:[[t[0],t[1],f[2]],[f[0],t[1],f[2]],[t[0],f[1],f[2]],[f[0],f[1],f[2]]],
 south:[[f[0],t[1],t[2]],[t[0],t[1],t[2]],[f[0],f[1],t[2]],[t[0],f[1],t[2]]],
 east:[[t[0],t[1],t[2]],[t[0],t[1],f[2]],[t[0],f[1],t[2]],[t[0],f[1],f[2]]],
 west:[[f[0],t[1],f[2]],[f[0],t[1],t[2]],[f[0],f[1],f[2]],[f[0],f[1],t[2]]],
 up:[[f[0],t[1],f[2]],[t[0],t[1],f[2]],[f[0],t[1],t[2]],[t[0],t[1],t[2]]],
 down:[[t[0],f[1],f[2]],[f[0],f[1],f[2]],[t[0],f[1],t[2]],[f[0],f[1],t[2]]]}[name];
 var U=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[0],uv[3]],[uv[2],uv[3]]],V=[];
 for(var i=0;i<4;i++){var p=C[i],x=p[0]-o[0],y=p[1]-o[1],z=p[2]-o[2];
  V.push([o[0]+R[0]*x+R[1]*y+R[2]*z,o[1]+R[3]*x+R[4]*y+R[5]*z,o[2]+R[6]*x+R[7]*y+R[8]*z])}
 var n=nrm[name],N=[R[0]*n[0]+R[1]*n[1]+R[2]*n[2],R[3]*n[0]+R[4]*n[1]+R[5]*n[2],R[6]*n[0]+R[7]*n[1]+R[8]*n[2]];
 [0,2,1,1,2,3].forEach(function(k){buf.push(V[k][0],V[k][1],V[k][2],U[k][0]/tw,U[k][1]/tr,N[0],N[1],N[2])})}
var NRM={north:[0,0,-1],south:[0,0,1],east:[1,0,0],west:[-1,0,0],up:[0,1,0],down:[0,-1,0]};
function cube(buf,from,size,uvo,infl,tw,th,slim,o,R){
 var w=size[0],h=size[1],d=size[2],u=uvo[0],v=uvo[1],f=[from[0]-infl,from[1]-infl,from[2]-infl],t=[from[0]+w+infl,from[1]+h+infl,from[2]+d+infl];
 var I={north:[u+d,v+d,u+d+w,v+d+h],east:[u,v+d,u+d,v+d+h],south:[u+d+w+d,v+d,u+d+w+d+w,v+d+h],west:[u+d+w,v+d,u+d+w+d,v+d+h],up:[u+d+w,v+d,u+d,v],down:[u+d+w+w,v,u+d+w,v+d]};
 for(var k in I)face(buf,f,t,k,I[k],tw,th,o,R,NRM)}
function build(slim){
 var b=[];E.forEach(function(e){var g=G[e[0]],from=e[1].slice(),size=e[2].slice();
  if(e[5]&&!slim){size[0]=4;if(e[5]===2)from[0]-=1}
  cube(b,from,size,e[3],e[4],64,64,slim,g[0],rot(g[1]))});
 var bb=[],c=[-8,0,8];cube(bb,c,[16,16,16],[0,0],0,64,64,0,[0,0,0],[1,0,0,0,1,0,0,0,1]);
 return{body:new Float32Array(b),block:new Float32Array(bb)}}
/* block textures 16x16 */
var PAL={gold:['#f9ec4e','#fde74a','#f4d03a','#fff59a','#e2a812','#f0c321'],iron:['#dcdcdc','#e9e9e9','#cfcfcf','#f7f7f7','#b8b8b8','#c4c4c4'],copper:['#c4693f','#d57a4b','#b8593a','#e08d5f','#9c4a32','#c15f3d'],coal:['#16161a','#1d1d22','#0f0f12','#34343b','#08080a','#25252b']};
var BT={};
var TEX={coal:'1f1e1eff1f1e1eff151515ff151515ff0d0d0dff151515ff151515ff050505ff050505ff151515ff151515ff0d0d0dff050505ff050505ff0d0d0dff151515ff151515ff151515ff151515ff0d0d0dff151515ff0d0d0dff050505ff050505ff050505ff151515ff0d0d0dff050505ff0d0d0dff151515ff1f1e1eff1f1e1eff151515ff0d0d0dff050505ff050505ff050505ff0d0d0dff151515ff151515ff050505ff050505ff050505ff050505ff151515ff151515ff151515ff151515ff0d0d0dff050505ff050505ff0d0d0dff151515ff292828ff1f1e1eff151515ff151515ff151515ff151515ff050505ff151515ff151515ff0d0d0dff050505ff050505ff050505ff0d0d0dff151515ff1f1e1eff1f1e1eff151515ff151515ff151515ff0d0d0dff050505ff050505ff151515ff0d0d0dff050505ff050505ff151515ff050505ff151515ff151515ff151515ff151515ff151515ff0d0d0dff050505ff050505ff050505ff050505ff050505ff0d0d0dff151515ff151515ff050505ff0d0d0dff1f1e1eff151515ff151515ff0d0d0dff0d0d0dff050505ff050505ff0d0d0dff0d0d0dff151515ff151515ff151515ff151515ff151515ff050505ff151515ff151515ff151515ff0d0d0dff050505ff0d0d0dff151515ff151515ff1f1e1eff292828ff1f1e1eff151515ff151515ff0d0d0dff050505ff050505ff151515ff0d0d0dff0d0d0dff050505ff0d0d0dff151515ff1f1e1eff1f1e1eff151515ff151515ff151515ff0d0d0dff050505ff050505ff050505ff050505ff050505ff0d0d0dff151515ff0d0d0dff151515ff1f1e1eff151515ff151515ff0d0d0dff0d0d0dff050505ff1f1e1eff151515ff050505ff050505ff151515ff0d0d0dff151515ff0d0d0dff151515ff151515ff151515ff0d0d0dff050505ff050505ff050505ff151515ff151515ff0d0d0dff0d0d0dff151515ff1f1e1eff151515ff0d0d0dff050505ff151515ff0d0d0dff0d0d0dff151515ff151515ff0d0d0dff050505ff050505ff0d0d0dff151515ff151515ff1f1e1eff050505ff050505ff050505ff151515ff0d0d0dff0d0d0dff1f1e1eff292828ff1f1e1eff151515ff0d0d0dff151515ff1f1e1eff1f1e1eff151515ff151515ff050505ff050505ff050505ff0d0d0dff151515ff1f1e1eff292828ff151515ff050505ff050505ff151515ff1f1e1eff151515ff151515ff0d0d0dff050505ff050505ff050505ff0d0d0dff151515ff1f1e1eff151515ff0d0d0dff050505ff050505ff0d0d0dff151515ff151515ff151515ff0d0d0dff050505ff050505ff0d0d0dff151515ff151515ff151515ff151515ff0d0d0dff151515ff151515ff0d0d0dff151515ff151515ff151515ff0d0d0dff050505ff050505ff050505ff',gold:'f5cc27fff5cc27fff5cc27fff5cc27fff9bd23fff9bd23fff5cc27fff5cc27fff5cc27fff9bd23fff9bd23fff9bd23fff9bd23fff5cc27fff5cc27ffd39632fff5cc27fffffd90fffeffbdfffeffbdffffec4fffffec4ffffffd90fffffd90fffffd90ffffec4fffffec4fffffd83effffd83efffffd90fffffd90ffd39632fff5cc27fffeffbdffffd83effffd83efffee048fffffd90ffffec4fffffec4fffffd83efff5cc27fff9bd23fff9bd23fff5cc27fffee048fffffd90ffd39632fff5cc27fffeffbdffffd83efffee048fffffd90ffffec4fffffec4ffffee048ffffd83efff5cc27fff5cc27fff5cc27fffee048fffee048ffffec4fffd39632fff9bd23ffffec4ffffee048ffffec4fffffec4fffffec4ffffee048ffffd83efff5cc27fff5cc27ffffd83efffee048fffee048ffffd83effffec4fffd39632fff9bd23ffffec4fffffec4fffffec4fffffec4ffffee048ffffd83efff5cc27fff5cc27ffffd83effffec4fffffec4fffffd83efff5cc27fff9bd23ffcc8e27fff5cc27fffffd90ffffec4fffffec4ffffee048fffee048fffee048ffffd83effffd83effffec4fffffec4fffffd83efff5cc27fff9bd23fff9bd23ffcc8e27fff5cc27fffffd90ffffec4ffffee048fffee048fffee048ffffd83effffd83efffee048fffee048ffffd83efff5cc27fff5cc27fff9bd23fff5cc27ffcc8e27fff9bd23ffffec4ffffee048fffee048fffee048ffffd83effffd83efffee048fffee048ffffd83effffd83efff5cc27fff5cc27fff5cc27ffffd83effd39632fff9bd23ffffec4ffffee048fffee048ffffd83effffd83efffee048fffee048ffffd83effffd83effffd83effffd83efff5cc27fffee048ffffd83effd39632fff9bd23ffffd83efffee048ffffd83effffd83effffec4fffffec4fffffd83effffd83effffd83effffd83effffd83effffec4ffffee048fff5cc27ffcc8e27fff9bd23fff5cc27ffffd83effffd83effffec4fffffec4fffffd83efff5cc27fff5cc27ffffd83efff5cc27ffffec4fffffec4fffffd83efff5cc27ffcc8e27fff9bd23fff5cc27ffffd83effffec4fffffec4fffffd83efff5cc27fff9bd23fff9bd23fff5cc27fffee048fffee048ffffd83efff5cc27ffffd83effd39632fff9bd23fff9bd23fffee048fffee048ffffd83efff5cc27fff9bd23fff9bd23fff5cc27ffffd83effffd83effffd83efff5cc27fff5cc27fffee048ffd39632fff9bd23fff5cc27fff9bd23fff5cc27fff5cc27fff9bd23fff9bd23fff5cc27ffffd83effffd83efff5cc27fff5cc27ffffd83efffee048ffffec4fffcc8e27ffd39632ffd39632ffcc8e27ffd39632ffd39632ffcc8e27ffcc8e27ffcc8e27ffd39632ffd39632ffcc8e27ffcc8e27ffd39632ffd39632ffcc8e27ffcc8e27ff',iron:'d1cfcfffc1c1c1ffc1c1c1ffd1cfcfffd1cfcfffd1cfcfffd1cfcfffd1cfcfffd1cfcfffd1cfcfffd1cfcfffc1c1c1ffc1c1c1ffc1c1c1ffc1c1c1ffd1cfcfffc1c1c1fff2f2f2fff2f2f2fff2f2f2fff2f2f2fff2f2f2ffecececffecececffecececffeaeaeaffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffc1c1c1ffc1c1c1ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffb1b0b0ffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffe0e0e0ffe0e0e0ffe0e0e0ffd6d6d6ffd6d6d6ffd6d6d6ffd6d6d6ffb1b0b0ffc1c1c1fff2f2f2fff2f2f2fff2f2f2fff2f2f2fff2f2f2fff2f2f2ffecececffecececffecececffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffc1c1c1ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffb1b0b0ffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffe0e0e0ffe0e0e0ffe0e0e0ffe0e0e0ffd6d6d6ffd6d6d6ffd6d6d6ffd6d6d6ffd6d6d6ffb1b0b0ffc1c1c1fff2f2f2fff2f2f2ffecececffecececffecececffecececffecececffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffc1c1c1ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffb1b0b0ffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffe0e0e0ffe0e0e0ffe0e0e0ffd6d6d6ffd6d6d6ffd6d6d6ffb1b0b0ffc1c1c1fff2f2f2fff2f2f2fff2f2f2fff2f2f2fff2f2f2fff2f2f2ffecececffecececffecececffecececffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffc1c1c1ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffb1b0b0ffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffdcdcdcffe0e0e0ffe0e0e0ffe0e0e0ffe0e0e0ffd6d6d6ffd6d6d6ffd6d6d6ffd6d6d6ffb1b0b0ffc1c1c1fff2f2f2fff2f2f2fff2f2f2fff2f2f2ffecececffecececffecececffecececffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffc1c1c1ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffe6e6e6ffb9b9b9ffc1c1c1ffc1c1c1ffc1c1c1ffc1c1c1ffc1c1c1ffc1c1c1ffc1c1c1ffb9b9b9ffb9b9b9ffc1c1c1ffb9b9b9ffb9b9b9ffb9b9b9ffb9b9b9ffb9b9b9ffb9b9b9ff',copper:'e3826cffe3826cffe3826cffd67b5bffe3826cffd67b5bffd67b5bffe3826cffe3826cffe3826cffe3826cffe3826cffd67b5bffc87456ffc26b4cffa75a40ffe3826cffc87456ffc87456ffc26b4cffc26b4cffc87456ffc87456ffd67b5bffe3826cffd67b5bffd67b5bffd67b5bffc26b4cffc26b4cffb26247ff9a5038ffe3826cffc87456ffe3826cffb26247ffc87456ffc87456ffd67b5bffe3826cffd67b5bffd67b5bffd67b5bffc26b4cffe3826cffb26247ffb26247ff9a5038ffe3826cffc26b4cffb26247ff9a5038ffc87456ffd67b5bffe3826cffd67b5bffc87456ffd67b5bffc26b4cffc26b4cffb26247ff9a5038ffb26247ff904931ffe3826cffc26b4cffc87456ffc87456ffd67b5bffd67b5bffd67b5bffc87456ffc87456ffc26b4cffc26b4cffa75a40ffa75a40ffb26247ffc26b4cff904931ffe3826cffc87456ffc87456ffd67b5bffd67b5bffd67b5bffc87456ffc87456ffc26b4cffc26b4cffa75a40ff9a5038ffa75a40ffc26b4cffb26247ff904931ffe3826cffc87456ffd67b5bffe3826cffd67b5bffc87456ffc87456ffc26b4cffc26b4cffa75a40ff9a5038ffa75a40ffc26b4cffb26247ffb26247ff904931ffe3826cffd67b5bffe3826cffd67b5bffc87456ffc87456ffc26b4cffc26b4cffa75a40ff9a5038ffa75a40ffc26b4cffc26b4cffb26247ffc87456ff904931ffe3826cffe3826cffd67b5bffc87456ffc87456ffc26b4cffb26247ffa75a40ff9a5038ffa75a40ffc26b4cffc26b4cffb26247ffc87456ffc87456ff904931ffe3826cffd67b5bffc87456ffc87456ffc26b4cffb26247ffb26247ffa75a40ffa75a40ffc26b4cffc26b4cffc26b4cffc87456ffc87456ffd67b5bff9a5038ffe3826cffc87456ffc87456ffc26b4cffb26247ffb26247ffa75a40ffb26247ffc26b4cffc26b4cffc26b4cffc87456ffc87456ffd67b5bffe3826cff9a5038ffe3826cffc87456ffc26b4cffb26247ffb26247ffb26247ffb26247ffc26b4cffc26b4cffb26247ffc87456ffc87456ffd67b5bffe3826cffd67b5bff9a5038ffe3826cffc26b4cffe3826cffb26247ffa75a40ffb26247ffc26b4cffc26b4cffb26247ffc87456ffc87456ffd67b5bffe3826cffb26247ffc87456ff904931ffe3826cffb26247ffb26247ff9a5038ffb26247ffc26b4cffb26247ffb26247ffc87456ffc87456ffd67b5bffd67b5bffb26247ff9a5038ffc26b4cff904931ffe3826cffa75a40ff9a5038ffb26247ffc26b4cffb26247ffb26247ffc87456ffc87456ffd67b5bffd67b5bffd67b5bffc87456ffc26b4cffc26b4cff9a5038ffd67b5bff9a5038ffa75a40ff9a5038ff9a5038ff904931ff9a5038ff904931ffa75a40ffa75a40ffa75a40ff9a5038ff9a5038ff904931ff9a5038ff9a5038ff',lapis:'2659abff20509cff2659abff2659abff2659abff2659abff20509cff2659abff376792ff31618bff20509cff1d4a95ff20509cff1d4a95ff20509cff1d4a95ff20509cff204a8aff20509cff31618bff204a8aff20509cff204a8aff1c3890ff1e4285ff204a8aff1c3890ff1c3890ff1e4285ff204a8aff204a8aff193584ff2659abff204a8aff31618bff20509cff20509cff1e4285ff204a8aff204a8aff1e4285ff204a8aff1e4285ff1b3588ff1c3890ff204a8aff1e4285ff1e407cff2659abff1e4285ff204a8aff20509cff204a8aff204a8aff1c3890ff204a8aff204a8aff20509cff1e4285ff1c3890ff1c3890ff1e4285ff1e4285ff1e407cff2659abff204a8aff1e4285ff20509cff204a8aff1e4285ff1e4285ff1e4285ff1c3890ff204a8aff20509cff2b568dff1e4285ff1c3890ff204a8aff1e407cff2659abff2b568dff204a8aff204a8aff204a8aff204a8aff1e4285ff1e4285ff1c3890ff1e4285ff2b568dff204a8aff204a8aff1c3890ff1e4285ff193584ff2659abff204a8aff2b568dff204a8aff1e4285ff204a8aff1e4285ff204a8aff1e4285ff1b3588ff1c3890ff1e4285ff204a8aff1e4285ff1c3890ff1e407cff2659abff1e4285ff204a8aff1e4285ff1c3890ff1e4285ff1e4285ff1e4285ff2b568dff1e4285ff1b3588ff1c3890ff1c3890ff1e4285ff1b3588ff1e407cff376792ff1e4285ff1c3890ff1e4285ff1e4285ff1c3890ff1e4285ff1c3890ff204a8aff1e4285ff1e4285ff1c3890ff1b3588ff204a8aff204a8aff1e407cff376792ff1e4285ff1c3890ff1c3890ff1e4285ff20509cff204a8aff1c3890ff1e4285ff1c3890ff1c3890ff1c3890ff1b3588ff1c3890ff204a8aff193584ff2659abff1e4285ff1c3890ff1b3588ff1c3890ff204a8aff20509cff204a8aff1c3890ff1e4285ff204a8aff1e4285ff1c3890ff1b3588ff204a8aff193584ff20509cff1e4285ff1e4285ff204a8aff1b3588ff1b3588ff1c3890ff1e4285ff1c3890ff1c3890ff20509cff204a8aff1e4285ff1c3890ff1e4285ff193584ff2659abff204a8aff1e4285ff1c3890ff204a8aff1b3588ff1b3588ff1c3890ff1c3890ff1b3588ff1e4285ff204a8aff204a8aff1e4285ff1c3890ff143271ff20509cff204a8aff204a8aff1e4285ff1c3890ff1c3890ff1c3890ff1c3890ff1b3588ff1c3890ff1c3890ff1e4285ff1e4285ff1e4285ff204a8aff193584ff1d4a95ff1c3890ff204a8aff1e4285ff1e4285ff1e4285ff1c3890ff1c3890ff1e4285ff1c3890ff1c3890ff1c3890ff1e4285ff204a8aff204a8aff143271ff20509cff193584ff193584ff193584ff193584ff193584ff193584ff1e4285ff193584ff143271ff1b3588ff1b3588ff143271ff143271ff143271ff143271ff'};
function blockTex(k){if(BT[k])return BT[k];if(TEX[k]){var tc=document.createElement('canvas');tc.width=tc.height=16;var tg=tc.getContext('2d'),id=tg.createImageData(16,16),h=TEX[k];for(var q=0;q<1024;q++)id.data[q]=parseInt(h.substr(q*2,2),16);tg.putImageData(id,0,0);return BT[k]=tc}var c=document.createElement('canvas');c.width=c.height=16;var g=c.getContext('2d'),p=PAL[k],s=k.length*977+7;
 function r(){s=(s*16807)%2147483647;return s/2147483647}
 for(var y=0;y<16;y++)for(var x=0;x<16;x++){var i=Math.floor(r()*3);
  if(k!=='coal'||r()<.55)i=Math.floor(r()*3);else i=3+Math.floor(r()*3);
  var col=p[i];if(k==='coal'&&r()<.12)col=p[3];
  {var e=Math.min(x,y,15-x,15-y);if(e===0)col=(x+y<15)?p[3]:p[4];else if(e===1&&r()<.5)col=(x+y<15)?p[1]:p[5]}
  g.fillStyle=col;g.fillRect(x,y,1,1)}
 return BT[k]=c}
var cv,gl,pr,loc,vb,texs=new Map(),geo={},ok=null;
function init(){if(ok!==null)return ok;try{cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl)return ok=false;
 cv.addEventListener('webglcontextlost',function(e){e.preventDefault();ok=null;texs=new Map()});
 function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
 pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec2 t;attribute vec3 n;uniform mat4 m;varying vec2 vt;varying vec3 vn;void main(){vt=t;vn=n;gl_Position=m*vec4(p,1.);}'));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D s;uniform float a;varying vec2 vt;varying vec3 vn;void main(){vec4 c=texture2D(s,vt);if(c.a<.5)discard;vec3 n=normalize(vn);float d=max(dot(n,normalize(vec3(-.45,.75,-.5))),0.);float sh=.62+.5*d+.06*n.y;vec3 col=c.rgb*sh;float al=1.;if(a<.99){float rim=1.-abs(dot(n,normalize(vec3(.35,.55,.75))));float g=rim*rim;float sp=step(.93,fract(sin(dot(floor(vt*16.),vec2(12.9898,78.233)))*43758.5453));col=mix(col,vec3(.7,.9,1.),.12)+vec3(.35,.7,1.)*g*.55+vec3(1.)*sp*.3;al=clamp(a+g*.2,0.,1.);}gl_FragColor=vec4(col*al,al);}'));
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return ok=false;gl.useProgram(pr);
 vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);loc={m:gl.getUniformLocation(pr,'m'),s:gl.getUniformLocation(pr,'s'),a:gl.getUniformLocation(pr,'a')};
 [['p',3,0],['t',2,12],['n',3,20]].forEach(function(a){var l=gl.getAttribLocation(pr,a[0]);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,a[1],gl.FLOAT,false,32,a[2])});
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.uniform1i(loc.s,0);
 return ok=true}catch(e){return ok=false}}
function mkTex(src){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(p){gl.texParameteri(gl.TEXTURE_2D,p[0],p[1])});
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);return t}
function isSlim(c){try{var g=c.getContext('2d');return g.getImageData(55,24,1,1).data[3]===0&&g.getImageData(54,28,1,1).data[3]===0}catch(e){return false}}
/* 64x64 block UVs for the 16-cube use a 64x32 map; blockTex is 16x16 so remap uv: draw it tiled into a 64x64 sheet */
var sheets={};function sheet(k){if(sheets[k])return sheets[k];var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),b=blockTex(k);
 for(var y=0;y<4;y++)for(var x=0;x<4;x++)g.drawImage(b,x*16,y*16);return sheets[k]=c}
function persp(f,a,n,fa){return[f/a,0,0,0,0,f,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]}
function mul(a,b){var o=new Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
function look(e,t){var f=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],l=Math.hypot(f[0],f[1],f[2]);f=f.map(function(v){return v/l});
 var r=[f[1]*0-f[2]*1,f[2]*0-f[0]*0,f[0]*1-f[1]*0];/* f x up(0,1,0) */ r=[-f[2],0,f[0]];var rl=Math.hypot(r[0],r[2]);r=[r[0]/rl,0,r[2]/rl];
 var u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
 return[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*e[0]+r[1]*e[1]+r[2]*e[2]),-(u[0]*e[0]+u[1]*e[1]+u[2]*e[2]),(f[0]*e[0]+f[1]*e[1]+f[2]*e[2]),1]}
var skinTex=new WeakMap();
/* render(skinCanvas|null, block, w, h) -> canvas */
function render(skin,block,w,h,out,mode){
 if(ok&&gl&&gl.isContextLost()){ok=null;texs=new Map()}
 if(!init())return null;
 var slim=skin?isSlim(skin):true,key=slim?'s':'c';geo[key]=geo[key]||build(slim);
 cv.width=w;cv.height=h;gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 var yaw=36*Math.PI/180,pit=15*Math.PI/180,dist=95,tg=[0,19,13];
 var eye=[tg[0]-Math.sin(yaw)*Math.cos(pit)*dist,tg[1]+Math.sin(pit)*dist,tg[2]-Math.cos(yaw)*Math.cos(pit)*dist];
 var fov=Math.atan(25/dist)*2;
 var M=mul(persp(1/Math.tan(fov/2),w/h,10,300),look(eye,tg));gl.uniformMatrix4fv(loc.m,false,new Float32Array(M));
 gl.activeTexture(gl.TEXTURE0);
 function draw(data,src,id,al){gl.uniform1f(loc.a,al==null?1:al);gl.depthMask(al==null||al>=.99);var t=texs.get(id);if(!t){t=mkTex(src);texs.set(id,t)}gl.bindTexture(gl.TEXTURE_2D,t);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/8)}
 function bodyDraw(){if(skin){var t=texs.get(skin);if(t){gl.deleteTexture(t)}t=mkTex(skin);texs.set(skin,t);gl.bindTexture(gl.TEXTURE_2D,t);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,geo[key].body,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,geo[key].body.length/8);gl.deleteTexture(t);texs.delete(skin)}}
 if(mode==='mask'){if(skin){gl.colorMask(false,false,false,false);bodyDraw();gl.colorMask(true,true,true,true)}draw(geo[key].block,sheet(block),'b'+block,1);gl.depthMask(true);gl.uniform1f(loc.a,1);}else{draw(geo[key].block,sheet(block),'b'+block,1);gl.depthMask(true);gl.uniform1f(loc.a,1);bodyDraw()}
 out=out||document.createElement('canvas');out.width=w;out.height=h;var g=out.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(cv,0,0);return out}
window.RQ_Sit={render:render,blockFor:function(r){return r===1?'gold':r===2?'iron':r===3?'copper':'coal'},ok:init};
})();

(function(){
var reduce=0;
/* ---- skin fetch (cached) ---- */
function skinUrls(n){var u=[],k=window.RQ_SKINS&&window.RQ_SKINS[n.toLowerCase()];if(k)u.push(k);u.push('https://mc-heads.net/skin/'+encodeURIComponent(n),'https://minotar.net/skin/'+encodeURIComponent(n));return u}
function load(n,cb){var us=skinUrls(n).concat(['https://mineskin.eu/skin/'+encodeURIComponent(n)]),done=false,fails=0,tms=[];
 function fin(im){if(done)return;done=true;tms.forEach(clearTimeout);cb(im)}
 us.forEach(function(u,i){tms.push(setTimeout(function(){if(done)return;var im=new Image(),to;im.crossOrigin='anonymous';
  im.onload=function(){clearTimeout(to);fin(im)};
  im.onerror=function(){clearTimeout(to);if(++fails>=us.length)fin(null)};
  to=setTimeout(function(){im.onload=im.onerror=null;if(++fails>=us.length)fin(null)},6500);im.src=u},i*700))})}
var ACT=0,QU=[];function qload(n,cb){QU.push({n:n,cb:cb});pump()}
function pump(){while(ACT<5&&QU.length){var j=QU.shift();ACT++;(function(j){load(j.n,function(im){ACT--;j.cb(im);pump()})})(j)}}
function placeholder(n){var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),h=0;for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))%360;
 g.fillStyle='#c68e6b';g.fillRect(0,0,32,16);g.fillRect(40,16,16,16);g.fillRect(32,48,16,16);
 g.fillStyle='#4a3424';g.fillRect(8,0,16,8);g.fillRect(0,8,32,3);
 g.fillStyle='hsl('+h+',45%,40%)';g.fillRect(16,16,24,16);
 g.fillStyle='#3b3f6b';g.fillRect(0,16,16,16);g.fillRect(16,48,16,16);return c}
function prep(img){var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(img,0,0);
 if(img.height<64){var mir=function(sx,sy,dx,dy){[[8,12],[4,4],[0,8],[12,0]].forEach(function(p){g.save();g.translate(dx+p[1]+4,dy);g.scale(-1,1);g.drawImage(img,sx+p[0],sy,4,16,0,0,4,16);g.restore()})};mir(0,16,16,48);mir(40,16,32,48)}
 return c}
var SK=new Map(),PEND={};
function fetchSkin(n,cb){var key=n.toLowerCase(),hit=SK.get(key);if(hit){SK.delete(key);SK.set(key,hit);return cb(hit)}
 if(PEND[key]){PEND[key].push(cb);return}PEND[key]=[cb];
 qload(n,function(img){var c=null;if(img){try{c=prep(img)}catch(e){c=null}}
  if(c){SK.set(key,c);if(SK.size>80)SK.delete(SK.keys().next().value)}
  var l=PEND[key];delete PEND[key];l.forEach(function(f){f(c||placeholder(n))})})}
window.RQ_Sit.skin=fetchSkin;
})();
})();
