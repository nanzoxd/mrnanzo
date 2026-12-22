(function(){
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[data-goto]'); if(!a) return;
    var id=a.dataset.goto;
    setTimeout(function(){
      var t=document.getElementById(id); if(!t) return;
      var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
      t.scrollIntoView({behavior:still?'auto':'smooth',block:'start'});
    },250);
  });
})();
