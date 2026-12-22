(function(){
  /* LEADERBOARD SWITCH: set to true when the in-game leaderboard is ready */
  var SHOW_LEADERBOARD=true;
  var pages=['home','rules','recipes','announcements','health','player'];if(window.RELIQUE_INFUSE===true)pages.splice(2,0,'concept');if(window.RELIQUE_RANKED===true)pages.push('ranked');if(window.RELIQUE_STRENGTH===true)pages.push('strength');if(window.RELIQUE_CARDS===true)pages.push('cards');if(window.RELIQUE_WEAPONS===true)pages.push('weapons');if(window.RELIQUE_BIZARRE===true)pages.push('bizarre');
  if(SHOW_LEADERBOARD){ pages.splice(4,0,'leaderboard'); document.querySelectorAll('[data-lb]').forEach(function(e){e.hidden=false}); }
  var links=document.querySelectorAll('[data-nav] a[data-page]');
  var navlinks=document.getElementById('navlinks'), toggle=document.getElementById('navtoggle');
  

  // build "on this page" lists
  document.querySelectorAll('#page-rules .doc').forEach(function(pg){
    var toc=pg.querySelector('.toc'), html='';
    pg.querySelectorAll('.docbody > h2.grp, .docbody > .rsec').forEach(function(n){
      if(n.classList.contains('grp')) html+='<div class="tg">'+n.textContent+'</div>';
      else { var t=n.querySelector('h2').textContent; html+='<a href="#" data-t="'+n.id+'">'+t+'</a>'; }
    });
    toc.innerHTML=html;
    toc.addEventListener('click',function(e){
      var a=e.target.closest('a[data-t]'); if(!a) return; e.preventDefault();
      document.getElementById(a.dataset.t).scrollIntoView({behavior:'smooth',block:'start'});
    });
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){
        es.forEach(function(en){ if(en.isIntersecting){
          toc.querySelectorAll('a').forEach(function(a){a.classList.toggle('on',a.dataset.t===en.target.id)});
          var on=toc.querySelector('a.on'); if(on && window.innerWidth<=980) toc.scrollTo({left:on.offsetLeft-20,behavior:'smooth'});
        } });
      },{rootMargin:'-20% 0px -70% 0px'});
      pg.querySelectorAll('.rsec').forEach(function(s){io.observe(s)});
    }
  });

  var firstShow=true,snowEl=document.querySelector('.ice-snow'),snowT1,snowT2,noMotion=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function snowBurst(){
    if(!snowEl||noMotion)return;
    clearTimeout(snowT1);clearTimeout(snowT2);
    snowEl.classList.remove('idle');void snowEl.offsetWidth;snowEl.classList.add('on');
    snowT1=setTimeout(function(){snowEl.classList.remove('on');snowT2=setTimeout(function(){snowEl.classList.add('idle')},900)},4000);
  }
  function show(){
    var n=location.hash.replace('#','')||'home'; if(n.indexOf('player/')===0&&n.length>7) n='player'; if(pages.indexOf(n)<0) n='home';
    document.querySelectorAll('.page').forEach(function(p){p.style.display=p.id==='page-'+n?'block':'none'});
    links.forEach(function(a){var on=a.dataset.page===(n==='player'?'leaderboard':n);a.classList.toggle('active',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
    navlinks.classList.remove('open'); toggle.setAttribute('aria-expanded','false');
    window.scrollTo(0,0);
    if(!firstShow)snowBurst();firstShow=false;
  }
  window.addEventListener('hashchange',show); show();
  toggle.addEventListener('click',function(){var o=navlinks.classList.toggle('open');toggle.setAttribute('aria-expanded',o)});


  // server IP dialog (click the hero logo)
  var SERVER_IP=window.RQ_IP; // kept in sync with the live status widget's SRV address
  var ipModal=document.getElementById('ip-modal'), ipBtn=document.getElementById('logo-ip'), ipToast=document.getElementById('ip-toast');
  var SERVER_IP2=window.RQ_IP2; document.getElementById('ip-text').textContent=SERVER_IP; document.getElementById('ip-text2').textContent=SERVER_IP2;
  function ipOpen(){ipToast.textContent='';ipModal.hidden=false;document.getElementById('ip-copy').focus()}
  function ipClose(){ipModal.hidden=true;ipBtn.focus()}
  function ipCopy(v){v=(typeof v==="string")?v:SERVER_IP;
    var done=function(ok){ipToast.textContent=ok?'Copied '+v+' to your clipboard':'Press and hold the address to copy it'};
    if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(v).then(function(){done(true)},function(){fallback()})}else fallback();
    function fallback(){
      var t=document.createElement('textarea');t.value=v;t.setAttribute('readonly','');t.style.cssText='position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(t);t.select();t.setSelectionRange(0,999);var ok=false;try{ok=document.execCommand('copy')}catch(e){}
      document.body.removeChild(t);done(ok);
    }
  }
  if(ipBtn){
    ipBtn.addEventListener('click',ipOpen);
    document.getElementById('ip-close').addEventListener('click',ipClose);
    document.getElementById('ip-copy').addEventListener('click',function(){ipCopy(SERVER_IP)});
    document.getElementById('ip-addr').addEventListener('click',function(){ipCopy(SERVER_IP)});
    document.getElementById('ip-addr2').addEventListener('click',function(){ipCopy(SERVER_IP2)});
    ipModal.addEventListener('click',function(e){if(e.target===ipModal)ipClose()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!ipModal.hidden)ipClose()});
  }

  // hero parallax (pointer only) — rAF throttled
  var hero=document.getElementById('hero');
  if(hero && !matchMedia('(prefers-reduced-motion: reduce)').matches && matchMedia('(pointer:fine)').matches){
    var _prafId=0;
    hero.addEventListener('pointermove',function(e){
      if(_prafId)return;
      _prafId=requestAnimationFrame(function(){
        _prafId=0;
        var r=hero.getBoundingClientRect();
        hero.style.setProperty('--mx',((e.clientX-r.left)/r.width*2-1).toFixed(3));
        hero.style.setProperty('--my',((e.clientY-r.top)/r.height*2-1).toFixed(3));
      });
    });
    hero.addEventListener('pointerleave',function(){
      cancelAnimationFrame(_prafId);_prafId=0;
      hero.style.setProperty('--mx',0);hero.style.setProperty('--my',0);
    });
  }
})();
