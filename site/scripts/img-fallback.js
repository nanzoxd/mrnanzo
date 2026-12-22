/* No broken-image icons: swap a failed image for a local stand-in. Loaded in <head> so it sees every error. */
(function(){
  var ART='assets/backgrounds/city-night-still.png', ICON='assets/icons/favicon-192.png';
  function fix(img){
    var src=img.getAttribute('src')||'', step=+img.dataset.fb||0, next;
    if(/mc-heads\.net/.test(src)&&!step) next='https://minotar.net/helm/MHF_Steve/64';
    else if(/featured/.test(src)) next=ART;
    else if(/brand\/logo/.test(src)){                 /* logo missing: show the name instead */
      var t=document.createElement('span'); t.className='logo-text'; t.textContent='Relique SMP'; img.replaceWith(t); return;
    }
    else next=ICON;
    if(step>1){ img.style.visibility='hidden'; return; }
    img.dataset.fb=step+1;
    if(next===ICON) img.classList.add('img-fallback');
    img.src=next;
  }
  document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG')fix(t)},true);
})();
