(function(){var d=document,h=d.documentElement,done=0;h.classList.add('js');
function go(){if(done)return;done=1;requestAnimationFrame(function(){requestAnimationFrame(function(){h.classList.add('rdy')})})}
function fonts(){var f=d.fonts&&d.fonts.ready;return f?Promise.race([f,new Promise(function(r){setTimeout(r,900)})]):Promise.resolve()}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',function(){fonts().then(go)});else fonts().then(go);
setTimeout(go,3500)})();
