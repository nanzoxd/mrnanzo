(function(){
  var t1=document.getElementById('ann-tab-news'),t2=document.getElementById('ann-tab-events');
  var p1=document.getElementById('ann-pane-news'),p2=document.getElementById('ann-pane-events');
  if(!t1||!t2)return;
  function show(which){
    var news=which==='news';
    t1.setAttribute('aria-selected',news);t2.setAttribute('aria-selected',!news);
    p1.hidden=!news;p2.hidden=news;
  }
  t1.addEventListener('click',function(){show('news')});
  t2.addEventListener('click',function(){show('events')});
})();
