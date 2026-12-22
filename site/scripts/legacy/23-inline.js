(function(){
  /* Infuse SMP S3 concept page — no tabs, just show the Infuse logo in the header */
  var pg=document.getElementById('page-concept'); if(!pg) return;
  var art=pg.querySelector('.phead-art');
  if(art) art.style.display='';
})();
