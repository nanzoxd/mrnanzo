(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- theme (dark / AMOLED), persisted ---------- */
  var themeBtn=document.getElementById('themetoggle');
  var THEME_ORDER=['amoled','ice'], THEME_NAME={amoled:'Dark',ice:'Blue'};
  var savedTheme='ice'; // dark blue is the default; a visitor's own choice is remembered
  try{ savedTheme=localStorage.getItem('relique-theme')||'ice' }catch(e){}
  if(savedTheme==='dark') savedTheme='ice';
  if(THEME_ORDER.indexOf(savedTheme)<0) savedTheme='ice';
  function applyTheme(t){
    var h=document.documentElement;
    if(t==='ice'){ h.removeAttribute('data-theme'); h.removeAttribute('data-fx'); }
    else{
      h.setAttribute('data-theme','amoled'); h.removeAttribute('data-fx');
    }
    var next=THEME_ORDER[(THEME_ORDER.indexOf(t)+1)%THEME_ORDER.length];
    if(themeBtn){ themeBtn.title='Theme: '+THEME_NAME[t]+' (click for '+THEME_NAME[next]+')'; themeBtn.setAttribute('aria-label',themeBtn.title); }
    var m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content',t==='ice'?'#071522':'#000000');
  }
  applyTheme(savedTheme);
  if(themeBtn) themeBtn.addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme')==='amoled'?'amoled':'ice';
    var next=THEME_ORDER[(THEME_ORDER.indexOf(cur)+1)%THEME_ORDER.length];
    applyTheme(next);
    try{ localStorage.setItem('relique-theme', next==='ice'?'dark':next) }catch(e){}
  });

  /* ---------- back-to-top ---------- */
  var toTop=document.getElementById('backToTop');
  function onScroll(){
    var h=document.documentElement;
    if(toTop) toTop.classList.toggle('show', h.scrollTop>560);
  }
  if(toTop) toTop.hidden=false;
  window.addEventListener('scroll',onScroll,{passive:true});
  onScroll();
  if(toTop) toTop.addEventListener('click',function(){
    window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});
  });

  /* ---------- rules: tabs (Rules | Kit rules), collapsible groups, live search ---------- */
  (function(){
    var pg=document.getElementById('page-rules'); if(!pg) return;
    var tabs=[document.getElementById('rules-tab-rules'),document.getElementById('rules-tab-kit')];
    var panes=[document.getElementById('rules-pane-rules'),document.getElementById('rules-pane-kit')];
    var h1=pg.querySelector('.phead h1'), lede=pg.querySelector('.phead .lede');
    var artR=pg.querySelector('.art-rules'), artK=pg.querySelector('.art-kit');
    var cur=0;
    function setTab(i,focus){
      cur=i;
      tabs.forEach(function(t,j){t.setAttribute('aria-selected',j===i);t.tabIndex=j===i?0:-1});
      panes.forEach(function(p,j){p.hidden=j!==i});
      h1.textContent=tabs[i].dataset.title; lede.textContent=tabs[i].dataset.lede;
      if(artR) artR.hidden=i!==0;
      if(artK) artK.hidden=i!==1;
      if(focus) tabs[i].focus();
    }
    if(tabs[0]&&tabs[1]&&panes[0]&&panes[1]){
      tabs.forEach(function(t,i){
        t.addEventListener('click',function(){setTab(i)});
        t.addEventListener('keydown',function(e){
          if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setTab(i?0:1,true)}
        });
      });
      setTab(0);
    }
    pg.querySelectorAll('.docbody').forEach(function(db){
      db.addEventListener('click',function(e){
        var t=e.target.closest('.section-title'); if(!t) return;
        var sec=t.closest('.rsec'); if(sec) sec.classList.toggle('collapsed');
      });
    });
    var q=pg.querySelector('.rule-search-input'), count=pg.querySelector('.rs-count');
    if(!q) return;
    q.addEventListener('input',function(){
      var v=q.value.trim().toLowerCase(), per=[0,0];
      panes.forEach(function(p,pi){
        if(!p) return;
        p.querySelectorAll('.rsec').forEach(function(sec){
          var head=sec.querySelector('.section-title');
          var headMatch=!!v && !!head && head.textContent.toLowerCase().indexOf(v)>-1;
          var rows=sec.querySelectorAll('.rule-list > li, .kr-grid > .kr-row');
          if(!v){ sec.classList.remove('rs-hide'); rows.forEach(function(r){r.style.display=''}); return; }
          var any=false;
          rows.forEach(function(r){
            var m=r.textContent.toLowerCase().indexOf(v)>-1;
            r.style.display=m?'':'none'; if(m){any=true;per[pi]++}
          });
          if(!rows.length&&headMatch){any=true;per[pi]++}
          sec.classList.toggle('rs-hide',!any&&!headMatch);
          if(any||headMatch) sec.classList.remove('collapsed');
        });
      });
      if(v&&tabs[1]&&!per[cur]&&per[1-cur]) setTab(1-cur);
      var tot=per[0]+per[1];
      count.textContent=v?(tot+' match'+(tot===1?'':'es')):'';
    });
  })();
})();
