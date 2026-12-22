(function(){
var root=document.getElementById('page-weapons');if(!root||window.RELIQUE_WEAPONS!==true)return;
main();
function main(){
var WP=[
{id:'weaving',n:'Weaving Sword',g:'s',c:'#A855F7',l:'Spin a web, then wait.',p:['Weaving while held'],a:[['Cobweb hit','30% chance to trap the target in cobwebs for 4s.','Unlocks at 2 kills. Level II at 4 kills: 20% shorter cooldowns.','ring']]},
{id:'resistance',n:'Resistance Sword',g:'s',c:'#9CA3AF',l:'Stand firm. Nothing breaks you.',p:['Resistance II while held'],a:[['Resistance IV','Gain Resistance IV for 4s and Absorption II for 8s.','','ring']]},
{id:'speed',n:'Speed Sword',g:'s',c:'#22D3EE',l:'Gone before the echo lands.',p:['Speed I while held'],a:[['Speed II','Gain Speed II for 15s.','','dash']]},
{id:'invisibility',n:'Invisible Sword',g:'s',c:'#E5E7EB',l:'You never saw it coming.',p:['Invisibility while held'],a:[['Blink','Teleport 5 blocks forward (2 if blocked) and turn invisible for 3s.','','dash']]},
{id:'regeneration',n:'Regen Sword',g:'s',c:'#FF3B3B',l:'Wounds close faster than they open.',p:['Regeneration I while held'],a:[['Heal','Heal 6 hearts and gain Regeneration III for 3s.','','rise']]},
{id:'saturation',n:'Food Sword',g:'s',c:'#FF8A1F',l:'A feast in every swing.',p:['Never go hungry while held'],a:[['Refill Food','Refill hunger and saturation, plus Regeneration I for 4s.','','rise']]},
{id:'strength',n:'Strength Sword',g:'s',c:'#EF4444',l:'Might is its own argument.',p:['Strength I while held'],a:[['Strength II','Gain Strength II for 15s.','Unlocks at 2 kills. Level II at 4 kills: 20% shorter cooldowns.','burst']]},
{id:'dash',n:'Dash Sword',g:'s',c:'#38BDF8',l:'Distance is a choice.',p:[],a:[['Dash','Teleport up to 6 blocks forward, even through thin walls.','','dash']]},
{id:'voidfang',n:'Void Sword',g:'s',c:'#A78BFA',l:'The void answers its master.',p:[],a:[['Void Slash','Slash the player you look at (up to 10 blocks) for 2.5 hearts.','','dash'],['Void Pull','Pull the player you look at (up to 10 blocks) to you.','','ring']]},
{id:'stormbreaker',n:'Storm Sword',g:'s',c:'#FACC15',l:'Thunder follows the blade.',p:[],a:[['Lightning','Call lightning where you look. Players near it take 3 hearts.','','bolt'],['Static Field','Slow every player within 5 blocks (Slowness II, 3s).','','ring']]},
{id:'freeze',n:'Frost Sword',g:'s',c:'#38E8E0',l:'Cold is the last thing they feel.',p:['Every 3rd hit on a player freezes them for 5s'],a:[['Frost Nova','Freeze players within 6 blocks for 10s and slow them.','','ring']]},
{id:'flightsword',n:'Flight Sword',g:'s',c:'#55FF55',l:'The sky is just another road.',p:[],a:[['Flight Dash','Dash forward at high speed.','','dash']]},
{id:'lightningsword',n:'Lightning Sword',g:'s',c:'#FFFF55',l:'Every strike calls the storm.',p:[],a:[['Storm Edge','Every hit has a 30% chance to call lightning on the target.','','bolt']]},
{id:'impact',n:'Impact Sword',g:'s',c:'#E11D48',l:'Nothing gets past the bubble.',p:['Take 20% less damage while holding it'],a:[['Impact Bubble','Wrap yourself in a bubble for 15s. Players who touch it are knocked back.','Unlocks after 2 kills in a row (dying resets it).','ring']]},
{id:'fortune',n:'Fortune Blade',g:'s',c:'#FBBF24',l:'',p:['2x XP while holding the blade','Endless Feast: food you eat is not consumed','Your hits gain random damage multipliers'],a:[]},
{id:'flame',n:'Flame Blade',g:'s',c:'#FF4D1F',l:'Born in the heart of the fire.',p:['Infinite Fire Resistance while held'],a:[['Flame Sweep','Sets enemies on fire and knocks them away.','','burst'],['Flame Explosion','Creates a powerful flame explosion.','','ring']]},
{id:'bloom',n:'Bloom Blade',g:'s',c:'#FF1FB4',l:'Life blooms where it cuts.',p:['Every 10th hit heals you the damage dealt'],a:[['Overgrowth','Bloom hearts: your max health grows as you fight, up to a cap.','','rise'],['Wilt','Cap nearby enemies\u2019 health temporarily.','','ring']]},
{id:'ancient',n:'Ancient Blade',g:'s',c:'#22B8CF',l:'Carried by the Legendaries of the Deep Dark.',p:['Speed boost while standing on Sculk','(2 kills) Permanent Speed I while held','(4 kills) Permanent Strength II while held'],a:[['Presence','Shriek, then hit a player within 5s to mark them: Darkness for 10s and no Absorption.','Unlocks at 3 kills.','ring'],['Unyielding Darkness','Launch up, then throw a Sculk Catalyst that spreads Sculk and splits into sonic booms.','Unlocks at 5 kills.','bolt']]},
{id:'dragonrend',n:'Dragonrend',g:'s',c:'#D946EF',l:'Forged from the Ender Dragon\u2019s heart.',p:['Looting III and Sweeping Edge III'],a:[['Hyperonic Slash','Swing at a player within 16 blocks to teleport to them and hit for 5 hearts. Chain slashes; the window halves each time.','','dash'],['Infinite Void','Place a Void Clock that heavily slows players within 6 blocks for 10s.','','ring']]},
{id:'wither',n:'Wither Symbiote',g:'s',c:'#7C3AED',l:'It is ready to latch on.',p:['Immune to the Wither effect while held'],a:[['Symbiote Infection','Your next hit infects the target (damage and Weakness when it ends). Press again to detonate early.','','burst'],['Symbiote Rampage','20s of +3 hearts, speed and lifesteal, but faster hunger. Afterwards you are Weak, Withered and 3 hearts down.','','rise']]},
{id:'haste',n:'Mining Pickaxe',g:'t',c:'#FFD21F',l:'Stone is only a suggestion.',p:['Efficiency VII: mines blocks very fast'],a:[['Mine Mode','Switch the pickaxe between Fortune III and Silk Touch.','','burst']]},
{id:'smelter',n:'Smelter Pickaxe',g:'t',c:'#FF7A1A',l:'Ore comes out finished.',p:['Ores drop smelted with Fortune III','Other blocks drop as if Silk Touch','Breaks 2 blocks at once'],a:[]},
{id:'lumberjack',n:'Lumberjack Axe',g:'t',c:'#8B5A2B',l:'One swing, the whole tree.',p:['Efficiency V: chops logs very fast','Chops a whole natural tree in one swing. Logs placed by players (houses, builds) are not affected'],a:[]},
{id:'cobwebaxe',n:'Web Axe',g:'t',c:'#FF55FF',l:'Nothing escapes the web.',p:['Enchanted axe'],a:[]},
{id:'gravityaxe',n:'Gravity Axe',g:'t',c:'#55FFFF',l:'Even the ground lets go.',p:[],a:[['Gravity Pulse','Lift players within 8 blocks for 5s and blind them for 3s.','','rise']]},
{id:'scythe',n:'Scythe',g:'o',c:'#C26A6A',l:'The harvest never ends.',p:['Fang Trap: every 5th hit traps the target in fangs for 3s'],a:[['Ravager Ride','Ride a ravager for 15s.','','burst']]},
{id:'fireshield',n:'Fire Shield',g:'o',c:'#F97316',l:'Strike me and burn.',p:[],a:[['Flame Rebuke','While blocking, attackers are launched back and set on fire for 4s.','','ring']]},
{id:'grapplebow',n:'Grapple Bow',g:'o',c:'#CC66CC',l:'Pulled to the target, always.',p:['Power and Infinity'],a:[['Grapple Launch','Fire a grapple and be pulled to wherever it lands.','','dash']]},
{id:'dashmace',n:'Dash Mace',g:'o',c:'#FF5555',l:'Impact is everything.',p:['Density and Wind Burst'],a:[['Dash','Dash forward at very high speed.','','dash']]},
{id:'tide',n:'Tidebreaker',g:'o',c:'#3B82F6',l:'The ocean lives within the wielder.',p:['Impaling and Channeling','Permanent Water Breathing while held'],a:[['Stormcall','Call a storm where you look. It hurts the 2 highest-HP targets within 6 blocks every 0.5s for 10s.','','bolt'],['Rising Tide','Look up: jet upward, then land with a shockwave. Look down: throw a wave that pulls players to you.','','ring']]},
{id:'omen',n:'Omen',g:'o',c:'#0EA5A4',l:'Imbued with the power of the Trial Chambers.',p:[],a:[['Vault Omen','Throw a Vault Omen for 7s that tethers players within 3 blocks.','','ring'],['Ominous Conjuring','An offensive Trial Chamber power that damages your enemies.','','burst']]},
{id:'crown',n:'Monarch Crown',g:'o',c:'#FFD700',l:'Heavy is the head, mighty the king.',p:['Deal 2x damage and gain Speed II while worn'],a:[['Royal Reveal','Every player within 30 blocks glows for 10s. Press F with both hands empty.','','ring']]}
];
var TABS=[['all','All'],['s','Swords'],['t','Tools &amp; axes'],['o','Other']];
function $(s){return root.querySelector(s)}
var N=WP.length,cur=0,filt='all',S=576,cv=$('#wp-cv'),cx=cv.getContext('2d'),fxc=$('#wp-fx'),fx=fxc.getContext('2d'),stage=$('#wp-stage'),
 yaw=.6,pitch=-.15,spin=.008,boost=0,pulse=0,drag=null,t0=0,list=[],P=[],R=[],B=[],cd={},reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
cv.width=cv.height=S;$('#wp-total').textContent=N;
/* hotbar + tabs */
var bar=$('#wp-bar'),slots=[];
WP.forEach(function(w,i){var b=document.createElement('button');b.type='button';b.className='wp-slot';b.setAttribute('role','option');b.setAttribute('aria-label',w.n);b.dataset.n=w.n;b.dataset.g=w.g;b.style.setProperty('--sc',w.c);
 var c=document.createElement('canvas');c.width=c.height=72;b.appendChild(c);b.onclick=function(){pick(i)};bar.appendChild(b);slots.push(b);w.th=c});
var tb=$('#wp-tabs');TABS.forEach(function(t,i){var b=document.createElement('button');b.type='button';b.className='lb-tab';b.setAttribute('role','tab');b.setAttribute('aria-selected',i==0);b.innerHTML=t[1];b.onclick=function(){filt=t[0];[].forEach.call(tb.children,function(x){x.setAttribute('aria-selected',x===b)});slots.forEach(function(s){s.hidden=filt!='all'&&s.dataset.g!=filt});if(WP[cur].g!=filt&&filt!='all'){var f=WP.findIndex(function(w){return w.g==filt});pick(f)}};tb.appendChild(b)});
/* thumbnails, drawn lazily as textures arrive */
(function thumbs(){var left=0;WP.forEach(function(w){if(w.done)return;var x=w.th.getContext('2d'),r=WPR.render(w.id,x,72,.6,w.id=='crown'?-.45:-.15,0,1);if(r.ready){x.putImageData(r.img,0,0);w.done=1}else left++});if(left)setTimeout(thumbs,120)})();
function key(a,i,n){return n>1?(i?'Shift + F':'F'):'F / Shift + F'}
function setBg(w){var B=$('#wp-bgt');B.innerHTML='<span></span>';var sp=B.firstChild;sp.textContent=w.n;
 function fit(){var cw=stage.clientWidth;if(!cw)return;var s=cw*.075;B.style.fontSize=s+'px';var max=cw*.9;if(sp.offsetWidth>max)s=s*max/sp.offsetWidth;B.style.fontSize=Math.floor(s)+'px'}
 fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);setTimeout(fit,60)}
if(window.ResizeObserver)new ResizeObserver(function(){setBg(WP[cur])}).observe(stage);
function short(t){t=(t||'').split(/(?<=[.!?])\s/)[0];if(t.length<=72)return t;t=t.slice(0,72);return t.slice(0,t.lastIndexOf(' '))+'\u2026'}
function detail(w){
 var L=$('#wp-left'),Rt=$('#wp-right');L.innerHTML='';Rt.innerHTML='';
 function blk(label,title,text,note,idx){var el=document.createElement(idx==null?'div':'button');el.className='wp-info'+(idx==null?'':' wi-ab');if(idx!=null){el.type='button';el.onclick=function(){cast(idx)}}
  var k=document.createElement('span');k.className='wi-k';k.textContent=label;el.appendChild(k);
  if(title){var t=document.createElement('b');t.className='wi-t';t.textContent=title;el.appendChild(t)}
  if(text){var p=document.createElement('p');p.textContent=text;el.appendChild(p)}
  if(note){var m=document.createElement('small');m.textContent=note;el.appendChild(m)}
  return el}
 var a=w.a,n=a.length;
 if(a[0])L.appendChild(blk(key(a[0],0,n),a[0][0],a[0][1],a[0][2],0));
 else if(w.p[0])L.appendChild(blk('Passive','Always on',w.p[0]));
 if(a[1])Rt.appendChild(blk(key(a[1],1,n),a[1][0],a[1][1],a[1][2],1));
 var rest=a[0]?w.p:w.p.slice(1);
 if(rest.length){var d=document.createElement('div');d.className='wp-info';d.innerHTML='<span class="wi-k">Passive</span>';var u=document.createElement('ul');rest.forEach(function(x){var li=document.createElement('li');li.textContent=x;u.appendChild(li)});d.appendChild(u);Rt.appendChild(d)}
 if(w.l){var q=document.createElement('div');q.className='wp-info wi-lore';q.textContent='“'+w.l+'”';Rt.appendChild(q)}
 L.hidden=!L.children.length;Rt.hidden=!Rt.children.length;
 setBg(w)}
function pick(i,noScroll){cur=(i+N)%N;var w=WP[cur];stage.style.setProperty('--cc',w.c);(function(hex){var r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),h=0,d=mx-mn;
  if(d){h=mx==r?((g-b)/d)%6:mx==g?(b-r)/d+2:(r-g)/d+4;h=Math.round(h*60);if(h<0)h+=360}
  var H=function(x,sa,li){return'hsl('+((x%360+360)%360)+','+sa+'%,'+li+'%)'};
  stage.style.setProperty('--p1',H(h-38,42,76));stage.style.setProperty('--p2',H(h+4,46,70));stage.style.setProperty('--p3',H(h+42,44,80));stage.style.setProperty('--pb',H(h+6,30,19))})(w.c);stage.style.setProperty('--tilt',w.id=='crown'?'0deg':'32deg');slots.forEach(function(s,k){s.classList.toggle('on',k==cur);s.setAttribute('aria-selected',k==cur)});
 pitch=w.id=='crown'?-.45:-.15;boost=.5;pulse=1;ab('');detail(w);P.length=R.length=B.length=0}
var abT=0;function ab(t,c){var e=$('#wp-ab');e.textContent=t;e.classList.toggle('on',!!t);clearTimeout(abT);if(t)abT=setTimeout(function(){e.classList.remove('on')},1800)}
/* cast effects */
function cast(i){var w=WP[cur],a=w.a[Math.min(i,w.a.length-1)];if(!a)return;var now=performance.now();if(cd[w.id+i]>now)return;cd[w.id+i]=now+450;
 ab(a[0]+' activated');boost=.45;pulse=1;var W=fxc.width,H=fxc.height,x=W/2,y=H*.46,col=w.c,type=a[3];
 if(reduce)return;
 if(type=='ring'||type=='burst'||type=='rise'||type=='bolt')R.push({x:x,y:y,r:10,a:1,c:col,m:W*.5});
 if(type=='dash'){for(var k=0;k<26;k++)P.push({x:x-W*.45,y:y+(Math.random()-.5)*H*.4,vx:16+Math.random()*16,vy:0,l:1,d:.035+Math.random()*.03,c:col,s:2+Math.random()*3,st:1})}
 if(type=='bolt'){for(var q=0;q<3;q++){var bx=x+(q-1)*W*.18+(Math.random()-.5)*30,pts=[[bx,0]],yy=0;while(yy<y){yy+=22+Math.random()*26;pts.push([bx+(Math.random()-.5)*46,Math.min(yy,y)])}B.push({p:pts,l:1,c:col})}}
 var n=type=='burst'?60:type=='rise'?40:28;for(var k2=0;k2<n;k2++){var an=Math.random()*6.283,sp=2+Math.random()*(type=='burst'?9:5);
  P.push({x:x,y:y,vx:Math.cos(an)*sp,vy:type=='rise'?-2-Math.random()*5:Math.sin(an)*sp,l:1,d:.012+Math.random()*.02,c:col,s:2+Math.random()*4,g:type=='rise'?-.02:.12})}}
function fxResize(){var r=stage.getBoundingClientRect();if(!r.width)return;var d=Math.min(2,devicePixelRatio||1);fxc.width=Math.round(r.width);fxc.height=Math.round(r.height)}
if(window.ResizeObserver)new ResizeObserver(fxResize).observe(stage);fxResize();
function fxFrame(){var W=fxc.width,H=fxc.height;fx.clearRect(0,0,W,H);fx.globalCompositeOperation='lighter';var col=WP[cur].c;
 /* ambient embers */
 if(!reduce&&Math.random()<.25)P.push({x:Math.random()*W,y:H*.9,vx:(Math.random()-.5)*.6,vy:-.6-Math.random()*.8,l:1,d:.006,c:col,s:1.5+Math.random()*2,g:0,amb:1});
 for(var i=P.length-1;i>=0;i--){var p=P[i];p.x+=p.vx;p.y+=p.vy;p.vy+=p.g||0;p.l-=p.d;if(p.l<=0){P.splice(i,1);continue}
  fx.globalAlpha=Math.max(0,p.l)*(p.amb?.55:1);fx.fillStyle=p.c;if(p.st)fx.fillRect(p.x,p.y,p.s*9,p.s*.7);else fx.fillRect(p.x|0,p.y|0,p.s,p.s)}
 R.forEach(function(r,i){r.r+=(r.m-r.r)*.09+2;r.a-=.03;if(r.a<=0){R.splice(i,1);return}fx.globalAlpha=r.a;fx.strokeStyle=r.c;fx.lineWidth=4;fx.beginPath();fx.arc(W/2,H*.46,r.r,0,6.283);fx.stroke()});
 B.forEach(function(b,i){b.l-=.06;if(b.l<=0){B.splice(i,1);return}fx.globalAlpha=b.l;fx.strokeStyle='#fff';fx.shadowColor=b.c;fx.shadowBlur=18;fx.lineWidth=3;fx.beginPath();b.p.forEach(function(q,k){k?fx.lineTo(q[0],q[1]):fx.moveTo(q[0],q[1])});fx.stroke();fx.shadowBlur=0});
 fx.globalAlpha=1;fx.globalCompositeOperation='source-over'}
/* main loop: only runs work while the page is open */
function loop(t){requestAnimationFrame(loop);if(!root.offsetParent)return;var w=WP[cur],dt=t-t0;t0=t;
 if(w.id=='lumberjack'){yaw=.55*Math.sin(t/900)+.2}else if(!drag&&!reduce){yaw+=spin+boost;boost*=.94}
 pulse*=.9;var r=WPR.render(w.id,cx,S,yaw,pitch,0,1+pulse*.1,t,0);if(r.ready)cx.putImageData(r.img,0,0);fxFrame()}
requestAnimationFrame(loop);
/* input */
stage.addEventListener('pointerdown',function(e){if(e.target.closest('.wp-key,.wp-info'))return;drag={x:e.clientX,y:e.clientY,yw:yaw,pt:pitch};stage.classList.add('drag');try{stage.setPointerCapture(e.pointerId)}catch(_){}});
stage.addEventListener('pointermove',function(e){if(!drag)return;yaw=drag.yw+(e.clientX-drag.x)/90;pitch=Math.max(-1.1,Math.min(1.1,drag.pt+(e.clientY-drag.y)/140))});
function up(){drag=null;stage.classList.remove('drag')}stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
addEventListener('keydown',function(e){if(!root.offsetParent||e.target.closest('input,textarea,select'))return;var k=e.key;
 if(k=='ArrowRight'){pick(cur+1)}else if(k=='ArrowLeft'){pick(cur-1)}else if(k=='f'||k=='F'){e.preventDefault();cast(e.shiftKey&&WP[cur].a.length>1?1:0)}});
pick(0);}
})();
