(function(){
  var bar=document.querySelector('.lb-tabs[aria-label="Leaderboard view"]');
  if(!bar)return;
  function center(){
    var t=bar.querySelector('[aria-selected="true"]');
    if(t&&bar.scrollWidth>bar.clientWidth){
      var x=t.offsetLeft-(bar.clientWidth-t.offsetWidth)/2;
      bar.scrollTo({left:Math.max(0,x),behavior:'smooth'});
    }
  }
  bar.addEventListener('click',function(){setTimeout(center,0)});
})();
