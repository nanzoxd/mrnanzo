(function(){
  // ---- "NEW" badge: any element with data-added="YYYY-MM-DD" gets a green NEW badge for 2 days ----
  var DAYS_VISIBLE=2;
  function applyNewBadges(){
    document.querySelectorAll('[data-added]').forEach(function(el){
      var added=new Date(el.getAttribute('data-added')+'T00:00:00');
      if(isNaN(added.getTime()))return;
      var ageMs=Date.now()-added.getTime();
      var show=ageMs>=0 && ageMs<=DAYS_VISIBLE*24*60*60*1000;
      var existing=el.querySelector(':scope > .badge-new');
      if(show && !existing){
        var b=document.createElement('span');
        b.className='badge-new';
        b.textContent='NEW';
        el.appendChild(b);
      } else if(!show && existing){
        existing.remove();
      }
    });
  }
  window.RQ_applyNewBadges=applyNewBadges;
  applyNewBadges();
})();
