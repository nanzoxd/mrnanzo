(function(){
  var d=document;
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(still||!('IntersectionObserver' in window))return;
  function prep(sel,cls,stagger){
    var els=[].slice.call(d.querySelectorAll(sel));
    if(!els.length)return;
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting){e.target.classList.add('nr-in');io.unobserve(e.target)}
      });
    },{threshold:.08,rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(el,i){
      if(stagger)el.style.setProperty('--nd',(i%6)*0.05+'s');
      el.classList.add('nr-pre');
      io.observe(el);
    });
    // safety: never leave anything hidden
    setTimeout(function(){els.forEach(function(el){el.classList.add('nr-in')})},4000);
  }
  function init(){
    prep('.hx > *:not(.hx-hero)','nr-pre',false);
    prep('.hx-grid > *','nr-pre',true);
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init);else init();
})();
