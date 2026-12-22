/* Feature switches: infuse.js / ranked.js / strength.js */
(function(){
  var d=document;
  function drop(n){if(n&&n.parentNode)n.parentNode.removeChild(n)}
  function off(sel){[].forEach.call(d.querySelectorAll(sel),drop)}
  if(window.RELIQUE_INFUSE!==true){
    off('#navlinks a[data-page="concept"]');
    [].forEach.call(d.querySelectorAll('#hx-concept .rqc-slide'),function(l){if(l.querySelector('a[data-goto="elo-about"]'))drop(l)});off('#page-concept');
    [].forEach.call(d.querySelectorAll('.rqc-slide a[href="#concept"]'),function(a){drop(a.closest('.rqc-slide'))});
    [].forEach.call(d.querySelectorAll('article.hx-tile'),function(a){if(/Infuse SMP S3/.test(a.textContent))drop(a)});
    var t=d.getElementById('rc-tab-charm'),p=d.getElementById('rc-pane-charm'),bar=d.querySelector('.rc-tabbar');
    if(t)t.style.display='none';if(p)p.style.display='none';if(bar)bar.style.display='none';
  }
  if(window.RELIQUE_RANKED!==true){[].forEach.call(d.querySelectorAll('.rqc-slide a[href="#ranked"]'),function(a){drop(a.closest('.rqc-slide'))});off('#page-ranked');off('a[data-page="ranked"]');off('a[data-flag-link="ranked"]')}
  if(window.RELIQUE_CARDS!==true){[].forEach.call(d.querySelectorAll('.rqc-slide a[href="#cards"]'),function(a){drop(a.closest('.rqc-slide'))});off('#page-cards');off('a[data-page="cards"]')}
  if(window.RELIQUE_WEAPONS!==true){[].forEach.call(d.querySelectorAll('.rqc-slide a[href="#weapons"]'),function(a){drop(a.closest('.rqc-slide'))});off('#page-weapons');off('a[data-page="weapons"]')}
  if(window.RELIQUE_STRENGTH!==true){[].forEach.call(d.querySelectorAll('.rqc-slide a[href="#strength"]'),function(a){drop(a.closest('.rqc-slide'))});off('#page-strength');off('a[data-page="strength"]');off('a[data-flag-link="strength"]')}
  if(window.RELIQUE_BIZARRE!==true){[].forEach.call(d.querySelectorAll('.rqc-slide a[href="#bizarre"]'),function(a){drop(a.closest('.rqc-slide'))});off('#page-bizarre');off('a[data-page="bizarre"]')}
  if(!d.querySelector('#hx-concept .rqc-slide')){off('#hx-concept');off('#rqRnav a[data-scroll="hx-concept"]')}
})();
