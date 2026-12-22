(function(){
  'use strict';
  var d=document,root=d.documentElement;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id){return d.getElementById(id)}
  function raf(fn){return window.requestAnimationFrame?requestAnimationFrame(fn):setTimeout(fn,16)}

  /* ---------- navbar: shrink on scroll + sliding active indicator ---------- */
  var nav=$('nav'),links=$('navlinks'),toggle=$('navtoggle');
  if(nav){
    var ticking=false;
    var onScroll=function(){
      if(ticking)return;ticking=true;
      raf(function(){nav.classList.toggle('scrolled',(window.scrollY||root.scrollTop)>14);ticking=false});
    };
    window.addEventListener('scroll',onScroll,{passive:true});onScroll();
  }
  if(links){
    var ind=links.querySelector('.nav-ind');
    if(!ind){ind=d.createElement('span');ind.className='nav-ind';ind.setAttribute('aria-hidden','true');links.insertBefore(ind,links.firstChild)}
    var moveInd=function(){
      var a=links.querySelector('a.active');
      if(!a||!a.offsetWidth){links.style.setProperty('--io','0');return}
      links.style.setProperty('--ix',a.offsetLeft+'px');
      links.style.setProperty('--iw',a.offsetWidth+'px');
      links.style.setProperty('--io','1');
    };
    var queueInd=function(){raf(moveInd)};
    window.addEventListener('hashchange',queueInd);
    window.addEventListener('resize',queueInd);
    window.addEventListener('load',queueInd);
    if(d.fonts&&d.fonts.ready)d.fonts.ready.then(queueInd);
    if(window.MutationObserver)new MutationObserver(queueInd).observe(links,{subtree:true,attributes:true,attributeFilter:['class']});
    // first paint: place instantly, then allow the slide transition
    ind.style.transition='none';moveInd();raf(function(){raf(function(){ind.style.transition=''})});
  }
  // close the mobile menu after picking a link / tapping outside
  if(toggle&&links){
    d.addEventListener('click',function(e){
      if(!links.classList.contains('open'))return;
      if(nav.contains(e.target)&&!e.target.closest('a'))return;
      links.classList.remove('open');toggle.setAttribute('aria-expanded','false');
    });
    d.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&links.classList.contains('open')){links.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.focus()}
    });
  }

  /* ---------- hero: "Play now" opens the existing server-IP dialog ---------- */
  var play=$('hero-play'),logoBtn=$('logo-ip');
  if(play&&logoBtn)play.addEventListener('click',function(){logoBtn.click()});

  /* ---------- server status: capacity bar + copy feedback ---------- */
  var players=$('srv-players'),ipCopy=$('srv-ip-copy');
  if(players&&!players.parentNode.classList.contains('srv-pl')){
    var wrap=d.createElement('div');wrap.className='srv-pl';
    var bar=d.createElement('span');bar.className='srv-bar';bar.setAttribute('aria-hidden','true');bar.innerHTML='<i></i>';
    players.parentNode.insertBefore(wrap,players);wrap.appendChild(players);wrap.appendChild(bar);
    var card=$('srv-card');
    var sync=function(){
      var m=/(\d+)\s*\/\s*(\d+)/.exec(players.textContent||'');
      var f=m&&+m[2]>0?Math.min(1,+m[1]/+m[2]):0;
      if(card)card.style.setProperty('--fill',f.toFixed(3));
      bar.firstChild.style.setProperty('--fill',f.toFixed(3));
    };
    if(window.MutationObserver)new MutationObserver(sync).observe(players,{childList:true,characterData:true,subtree:true});
    sync();
  }
  function flash(el,cls,ms){el.classList.add(cls);clearTimeout(el._rqt);el._rqt=setTimeout(function(){el.classList.remove(cls)},ms)}
  if(ipCopy)ipCopy.addEventListener('click',function(){flash(ipCopy,'copied',1300)});
  var ipAddr=$('ip-addr'),ipAddr2=$('ip-addr2'),ipCopy2=$('ip-copy');
  [ipAddr,ipCopy2].forEach(function(b){if(b)b.addEventListener('click',function(){if(ipAddr)flash(ipAddr,'copied',1500)})});
  if(ipAddr2)ipAddr2.addEventListener('click',function(){flash(ipAddr2,'copied',1500)});

  /* ---------- rules / kit rules: table of contents as a mobile dropdown ---------- */
  d.querySelectorAll('.toc').forEach(function(toc){
    if(toc.querySelector('.toc-toggle'))return;
    var btn=d.createElement('button');btn.type='button';btn.className='toc-toggle';btn.setAttribute('aria-expanded','false');
    btn.innerHTML='<span>On this page</span><span class="cur"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    toc.insertBefore(btn,toc.firstChild);
    var cur=btn.querySelector('.cur');
    var label=function(){var on=toc.querySelector('a.on');cur.textContent=on?on.textContent:''};
    var setOpen=function(o){toc.classList.toggle('open',o);btn.setAttribute('aria-expanded',o)};
    btn.addEventListener('click',function(){setOpen(!toc.classList.contains('open'))});
    toc.addEventListener('click',function(e){if(e.target.closest('a[data-t]'))setOpen(false)});
    d.addEventListener('click',function(e){if(toc.classList.contains('open')&&!toc.contains(e.target))setOpen(false)});
    if(window.MutationObserver)new MutationObserver(label).observe(toc,{subtree:true,attributes:true,attributeFilter:['class']});
    label();
  });

  /* ---------- modals: lock page scroll while any dialog is open ---------- */
  var overlays=d.querySelectorAll('.ip-overlay');
  if(overlays.length&&window.MutationObserver){
    var lock=function(){
      var open=false;overlays.forEach(function(o){if(!o.hidden)open=true});
      root.classList.toggle('rq-lock',open);
    };
    overlays.forEach(function(o){new MutationObserver(lock).observe(o,{attributes:true,attributeFilter:['hidden']})});
  }

  /* ---------- lazy-load non-critical media ---------- */
  d.querySelectorAll('iframe:not([loading])').forEach(function(f){f.setAttribute('loading','lazy')});

  /* ---------- scroll reveal (one-shot; classes are removed afterwards) ---------- */
  if(!reduce&&'IntersectionObserver' in window){
    var sel='.srv-card,.tile,.join,.rsec,.meter,.step,.cls,.loop>div,.sh,.rc-toolbar';
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting)return;
        var el=en.target;io.unobserve(el);
        el.classList.add('in');
        setTimeout(function(){el.classList.remove('rv','in');el.style.removeProperty('--rd')},1100+(parseFloat(el.style.getPropertyValue('--rd'))||0)*1000);
      });
    },{threshold:.08,rootMargin:'0px 0px -6% 0px'});
    d.querySelectorAll(sel).forEach(function(el){
      // stagger siblings that live in the same grid/list
      var sibs=el.parentNode?Array.prototype.filter.call(el.parentNode.children,function(c){return c.matches(sel)}):[el];
      var i=Math.min(sibs.indexOf(el),5);
      el.style.setProperty('--rd',(i*0.06).toFixed(2)+'s');
      el.classList.add('rv');io.observe(el);
    });
  }
})();
