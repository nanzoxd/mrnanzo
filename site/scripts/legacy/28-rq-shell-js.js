(function(){
  'use strict';
  var d=document,root=d.documentElement;
  var PAGES=['rules','recipes','leaderboard','announcements','player'];if(window.RELIQUE_INFUSE===true)PAGES.push('concept');if(window.RELIQUE_RANKED===true)PAGES.push('ranked');if(window.RELIQUE_STRENGTH===true)PAGES.push('strength');if(window.RELIQUE_CARDS===true)PAGES.push('cards');if(window.RELIQUE_WEAPONS===true)PAGES.push('weapons');if(window.RELIQUE_BIZARRE===true)PAGES.push('bizarre');

  /* Home flag: sidebar shows on Home only */
  function syncHome(){
    var h=(location.hash||'').replace('#','').split('/')[0];
    root.classList.toggle('rq-home',PAGES.indexOf(h)<0);
    spy();
  }

  /* No half-animated states while the window is resized (fixes the flash when switching mobile <-> desktop) */
  var rzT;
  window.addEventListener('resize',function(){
    root.classList.add('rq-resizing');clearTimeout(rzT);
    rzT=setTimeout(function(){root.classList.remove('rq-resizing')},250);
  },{passive:true});

  /* Sidebar: smooth-scroll to Home sections + highlight the one in view */
  var rail=d.getElementById('rqRnav');
  var items=rail?[].slice.call(rail.querySelectorAll('a[data-scroll]')):[];
  function spy(){
    if(!items.length||!root.classList.contains('rq-home'))return;
    var line=window.innerHeight*.38,cur=items[0];
    items.forEach(function(a){
      var el=d.getElementById(a.getAttribute('data-scroll'));
      if(el&&el.getClientRects().length&&el.getBoundingClientRect().top<=line)cur=a;
    });
    var vis=items.filter(function(a){return !a.hidden});
    if(window.innerHeight+window.scrollY>=d.documentElement.scrollHeight-4)cur=vis[vis.length-1]||cur;
    items.forEach(function(a){
      var on=a===cur;a.classList.toggle('active',on);
      if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
    });
  }
  var tick=false;
  window.addEventListener('scroll',function(){if(tick)return;tick=true;requestAnimationFrame(function(){tick=false;spy()})},{passive:true});
  window.addEventListener('resize',spy,{passive:true});
  if(rail)rail.addEventListener('click',function(e){
    var a=e.target.closest('a[data-scroll]');if(!a)return;
    e.preventDefault();
    var el=d.getElementById(a.getAttribute('data-scroll'));if(!el)return;
    var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    var y=a.getAttribute('data-scroll')==='hero'?0:el.getBoundingClientRect().top+window.scrollY-96;
    window.scrollTo({top:y,behavior:reduce?'auto':'smooth'});
  });
  window.addEventListener('hashchange',syncHome);
  window.addEventListener('load',spy);
  syncHome();

  /* every [data-rq-ip] shows the one server address set at the top (window.RQ_IP) */
  Array.prototype.forEach.call(d.querySelectorAll('[data-rq-ip]'),function(e){if(window.RQ_IP)e.textContent=window.RQ_IP});
  
  /* Sidebar: copy server IP */
  var tile=d.getElementById('side-ip');
  if(tile){
    var IP=window.RQ_IP;
    tile.addEventListener('click',function(){
      var done=function(ok){
        tile.classList.add('copied');tile.setAttribute('data-tip',ok?'Copied!':'Press and hold the IP to copy');
        setTimeout(function(){tile.classList.remove('copied');tile.setAttribute('data-tip','Copy server IP')},1500);
      };
      if(window.RQ_copy)window.RQ_copy(IP,done);
      else if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(IP).then(function(){done(true)},function(){done(false)});
      else done(false);
    });
  }
})();
