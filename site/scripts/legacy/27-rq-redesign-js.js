(function(){
  'use strict';
  var d=document,root=d.documentElement;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- concept cards reuse the concept-page logos ---------- */
  d.querySelectorAll('img[data-copy-src]').forEach(function(im){
    var src=d.getElementById(im.getAttribute('data-copy-src'));
    if(src&&src.getAttribute('src'))im.src=src.getAttribute('src');else im.remove();
  });

  /* ---------- "Kit rules" card opens the kit tab before scrolling ---------- */
  d.addEventListener('click',function(e){
    var a=e.target.closest('[data-rules-tab="kit"]');if(!a)return;
    setTimeout(function(){var b=d.getElementById('rules-tab-kit');if(b)b.click()},30);
  });

  /* ---------- carousel engine ---------- */
  function initCarousel(root){
    var vp=root.querySelector('.rqc-vp'),track=root.querySelector('.rqc-track'),
        prev=root.querySelector('.rqc-prev'),next=root.querySelector('.rqc-next'),dotsEl=root.querySelector('.rqc-dots');
    var apMs=+root.getAttribute('data-autoplay')||0;
    var slides=[],active=0,paused=false,inView=false,resumeT=0,raf=0,builtFor=-1,wasZero=true,started=false;

    function list(){return Array.prototype.filter.call(track.children,function(s){return !s.hidden})}
    function targetLeft(s){return Math.max(0,s.offsetLeft-2)}
    function buildDots(){
      slides=list();
      if(builtFor===slides.length)return;builtFor=slides.length;
      dotsEl.innerHTML='';
      slides.forEach(function(s,i){
        var b=d.createElement('button');b.type='button';b.className='rqc-dot';
        b.setAttribute('aria-label','Go to card '+(i+1)+' of '+slides.length);
        b.addEventListener('click',function(){interact();go(i)});
        dotsEl.appendChild(b);
      });
    }
    function setActive(i){
      active=i;
      slides.forEach(function(s,j){s.classList.toggle('is-active',j===i)});
      Array.prototype.forEach.call(dotsEl.children,function(b,j){if(j===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
      prev.setAttribute('aria-disabled',i<=0);next.setAttribute('aria-disabled',i>=slides.length-1);
    }
    function nearest(){
      var c=vp.scrollLeft,best=0,bd=1e9;
      slides.forEach(function(s,i){var dd=Math.abs(targetLeft(s)-c);if(dd<bd){bd=dd;best=i}});
      if(vp.scrollLeft>=vp.scrollWidth-vp.clientWidth-4)best=slides.length-1;
      return best;
    }
    function go(i,instant){
      slides=list();if(!slides.length)return;
      i=Math.max(0,Math.min(slides.length-1,i));
      vp.scrollTo({left:targetLeft(slides[i]),behavior:(instant||reduce)?'auto':'smooth'});
      setActive(i);
    }
    function onScroll(){
      if(raf)return;
      raf=requestAnimationFrame(function(){raf=0;if(!vp.clientWidth)return;var n=nearest();if(n!==active)setActive(n)});
    }
    vp.addEventListener('scroll',onScroll,{passive:true});
    prev.addEventListener('click',function(){interact();go(active-1)});
    next.addEventListener('click',function(){interact();go(active+1)});
    vp.addEventListener('keydown',function(e){
      if(e.key==='ArrowRight'){e.preventDefault();interact();go(active+1)}
      else if(e.key==='ArrowLeft'){e.preventDefault();interact();go(active-1)}
      else if(e.key==='Home'){e.preventDefault();go(0)}
      else if(e.key==='End'){e.preventDefault();go(slides.length-1)}
    });

    /* mouse drag (touch & pen use native scrolling + snapping) */
    var down=false,sx=0,sl=0,moved=0;
    vp.addEventListener('pointerdown',function(e){
      interact();
      if(e.pointerType!=='mouse'||e.button!==0)return;
      down=true;moved=0;sx=e.clientX;sl=vp.scrollLeft;
    });
    window.addEventListener('pointermove',function(e){
      if(!down)return;
      var dx=e.clientX-sx;
      if(!vp.classList.contains('drag')&&Math.abs(dx)>5){vp.classList.add('drag');try{vp.setPointerCapture(e.pointerId)}catch(_){}}
      if(vp.classList.contains('drag')){moved=Math.abs(dx);vp.scrollLeft=sl-dx}
    });
    function endDrag(){
      if(!down)return;down=false;
      if(vp.classList.contains('drag')){
        var n=nearest();
        // flick: nudge one card if the drag was long enough
        var dx=vp.scrollLeft-sl;if(Math.abs(dx)>40&&n===active)n=Math.max(0,Math.min(slides.length-1,active+(dx>0?1:-1)));
        vp.classList.remove('drag');
        go(n);
      }
    }
    window.addEventListener('pointerup',endDrag);
    window.addEventListener('pointercancel',endDrag);
    vp.addEventListener('click',function(e){if(moved>5){e.preventDefault();e.stopPropagation();moved=0}},true);
    vp.addEventListener('dragstart',function(e){e.preventDefault()});

    /* autoplay: pauses on any interaction, resumes when idle */
    function interact(){
      paused=true;clearTimeout(resumeT);
      resumeT=setTimeout(function(){if(!hover&&!focused)paused=false},9000);
    }
    var hover=false,focused=false;
    root.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){hover=true;paused=true}});
    root.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){hover=false;clearTimeout(resumeT);resumeT=setTimeout(function(){if(!focused)paused=false},1500)}});
    root.addEventListener('focusin',function(){focused=true;paused=true});
    root.addEventListener('focusout',function(){focused=false;clearTimeout(resumeT);resumeT=setTimeout(function(){if(!hover)paused=false},1500)});
    vp.addEventListener('wheel',function(){interact()},{passive:true});
    if(apMs&&!reduce){
      if('IntersectionObserver' in window)new IntersectionObserver(function(es){inView=es[0].isIntersecting},{threshold:.35}).observe(root);else inView=true;
      setInterval(function(){
        if(paused||!inView||d.hidden||!vp.clientWidth)return;
        go(active>=slides.length-1?0:active+1);
      },apMs);
    }

    /* layout: (re)build when visible / resized / slides toggled */
    function layout(){
      if(!vp.clientWidth){wasZero=true;return}
      buildDots();
      if(wasZero){
        wasZero=false;
        var start=0;
        if(!started){started=true}else start=active;
        go(Math.min(start,slides.length-1),true);
      }else go(active,true);
    }
    if(window.ResizeObserver)new ResizeObserver(layout).observe(vp);else window.addEventListener('resize',layout);
    if(window.MutationObserver)new MutationObserver(function(){builtFor=-1;layout()}).observe(track,{attributes:true,attributeFilter:['hidden'],subtree:true});
    layout();
  }
  d.querySelectorAll('.rqc').forEach(initCarousel);
})();
