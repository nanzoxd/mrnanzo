(function(){
var root=document.getElementById('page-weapons'),bar=root&&root.querySelector('#wp-bar');if(!bar)return;
var stage=root.querySelector('#wp-stage'),slots=[].slice.call(bar.querySelectorAll('.wp-slot'));if(!slots.length)return;
var wrap=document.createElement('div');wrap.className='wp-dockwrap';bar.parentNode.insertBefore(wrap,bar);wrap.appendChild(bar);
var now=document.createElement('div');now.className='wp-now';now.innerHTML='<span class="n"></span><b></b><em></em>';wrap.appendChild(now);
var spot=document.createElement('i');spot.className='wp-spot';var beam=document.createElement('i');beam.className='wp-beam';bar.appendChild(beam);bar.appendChild(spot);
var G={s:'Sword',t:'Tool',o:'Special'};
slots.forEach(function(b,i){b.dataset.i=('0'+(i+1)).slice(-2)});
var mx=null,raf=0;
function sel(){return bar.querySelector('.wp-slot.on')||slots[0]}
function center(b){return b.offsetLeft+b.offsetWidth/2}
function layout(){var b=sel(),c=getComputedStyle(b).getPropertyValue('--sc').trim()||'#fff';
 bar.style.setProperty('--sc',c);root.style.setProperty('--wp-cc',c);
 spot.style.transform='translateX('+(center(b)-65)+'px)';beam.style.transform='translateX('+(center(b)-42)+'px)';
 now.querySelector('.n').textContent=b.dataset.i+' / '+('0'+slots.length).slice(-2);now.querySelector('b').textContent=b.dataset.n;now.querySelector('em').textContent=G[b.dataset.g]||'';
 fish()}
function fish(){raf=0;var r=bar.getBoundingClientRect(),b=sel(),fx=mx==null?(b.getBoundingClientRect().left+b.offsetWidth/2):mx;
 slots.forEach(function(s){if(s.hidden)return;var q=s.getBoundingClientRect(),w=q.width/(1+(parseFloat(s.style.getPropertyValue('--k'))||0)*.32),cx=q.left+q.width/2,d=Math.abs(cx-fx)/120,k=Math.max(0,1-d);k=k*k*(3-2*k);
  if(mx==null&&s===b)k=1;s.style.setProperty('--k',k.toFixed(3))})}
function req(){if(!raf)raf=requestAnimationFrame(fish)}
bar.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;mx=e.clientX;req()});
bar.addEventListener('pointerleave',function(){mx=null;req()});
bar.addEventListener('scroll',req,{passive:true});
bar.addEventListener('wheel',function(e){if(bar.scrollWidth<=bar.clientWidth)return;if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){bar.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
function focus(){var b=sel();bar.scrollTo({left:center(b)-bar.clientWidth/2,behavior:'smooth'})}
new MutationObserver(function(m){if(m.some(function(x){return x.target.classList&&x.target.classList.contains('wp-slot')})){layout();focus()}}).observe(bar,{attributes:true,subtree:true,attributeFilter:['class']});
slots.forEach(function(b){new MutationObserver(function(){layout()}).observe(b,{attributes:true,attributeFilter:['hidden']})});
addEventListener('resize',layout);layout();setTimeout(function(){layout();focus()},200);
})();
