(function(){
  var pg=document.getElementById('page-concept'); if(!pg) return;
  function open(card){ if(window.openCharmRecipe) window.openCharmRecipe(card.dataset.charm); }
  pg.addEventListener('click',function(e){ var c=e.target.closest('.cls-link'); if(c) open(c); });
  pg.addEventListener('keydown',function(e){ if(e.key!=='Enter'&&e.key!==' ') return; var c=e.target.closest('.cls-link'); if(c&&e.target===c){ e.preventDefault(); open(c); } });
})();
