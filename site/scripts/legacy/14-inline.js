(function(){
  var SRV=window.RQ_IP;
  document.querySelectorAll('[data-ip]').forEach(function(n){n.textContent=SRV});
  var SRV2=window.RQ_IP2, ipBtn2=document.getElementById('srv-ip-copy2');
  document.querySelectorAll('[data-ip2]').forEach(function(n){n.textContent=SRV2});
  var pcEl=document.getElementById('srv-pcount'),pcBox=document.getElementById('srv-pc');
  var dot=document.getElementById('srv-dot'),motd=document.getElementById('srv-motd'),
      ipBtn=document.getElementById('srv-ip-copy'),icon=document.getElementById('srv-icon');
  if(!dot)return;
  function copyText(t,cb){
    function fb(){var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.appendChild(a);a.select();a.setSelectionRange(0,999);var ok=false;try{ok=document.execCommand('copy')}catch(e){}document.body.removeChild(a);cb&&cb(ok)}
    if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){cb&&cb(true)},fb)}else fb();
  }
  window.RQ_copy=copyText;
  if(ipBtn)ipBtn.addEventListener('click',function(){
    var code=ipBtn.querySelector('code'),old=code.textContent;
    copyText(SRV,function(ok){code.textContent=ok?'Copied!':old;setTimeout(function(){code.textContent=old},1300)});
  });
  if(ipBtn2)ipBtn2.addEventListener('click',function(){
    var code=ipBtn2.querySelector('code'),old=code.textContent;
    copyText(SRV2,function(ok){code.textContent=ok?'Copied!':old;setTimeout(function(){code.textContent=old},1300)});
  });
  document.querySelectorAll('.hx-ip[data-copy]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var code=btn.querySelector('code'),old=code.textContent;
      copyText(btn.getAttribute('data-copy'),function(ok){code.textContent=ok?'Copied!':old;setTimeout(function(){code.textContent=old},1300)});
    });
  });
  /* Live status: ask several sources and trust the first one that sees the server online. */
  function viaSrvStat(a){
    return fetch('https://api.mcsrvstat.us/3/'+a,{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
      return {online:!!d.online,
        motd:d.motd&&d.motd.clean?d.motd.clean.join(' ').trim():'',
        icon:d.icon||'',
        n:d.players&&d.players.online!=null?d.players.online:0};
    });
  }
  function viaMcStatus(a){
    return fetch('https://api.mcstatus.io/v2/status/java/'+a,{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
      return {online:!!d.online,
        motd:d.motd&&d.motd.clean?String(d.motd.clean).replace(/\s+/g,' ').trim():'',
        icon:d.icon||'',
        n:d.players&&d.players.online!=null?d.players.online:0};
    });
  }
  /* Best source: the site's own Relique plugin API (same /relique proxy the leaderboard uses).
     If it answers, the server is running, and it lists who is online. The server's private address stays on the proxy. */
  function viaPlugin(){
    var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){ctl&&ctl.abort()},6000);
    return fetch('/relique/api/online',{cache:'no-store',signal:ctl?ctl.signal:undefined}).then(function(r){clearTimeout(tm);if(!r.ok)throw 0;return r.json()}).then(function(d){
      if(!d||!Array.isArray(d.players))throw 0;
      return {online:true,motd:'',icon:'',n:d.players.length};
    });
  }
  /* Private path: /api/status (Vercel function, see api/status.js) asks the server for us, so visitors never see its address. */
  function viaFunction(){
    return fetch('/api/status',{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
      if(!d||typeof d.online!=='boolean')throw 0;
      return {online:d.online,
        motd:d.motd?String(d.motd).replace(/\s+/g,' ').trim():'',
        icon:d.icon||'',
        n:d.players&&d.players.online!=null?d.players.online:0,
        max:d.players&&d.players.max?d.players.max:0};
    });
  }
  /* Fallback that works with no backend. TRADE-OFF: the address below is readable in the page source.
     Once /api/status is deployed and working, set USE_DIRECT_FALLBACK=false (and delete DIRECT) to keep it private. */
  var USE_DIRECT_FALLBACK=false;
  var DIRECT='';
  var CHECKS=[[viaFunction,'']];
  if(USE_DIRECT_FALLBACK)CHECKS.push([viaMcStatus,DIRECT],[viaSrvStat,DIRECT]);
  CHECKS.push([viaPlugin,''],[viaSrvStat,SRV],[viaMcStatus,SRV]);
  function show(res){
    if(res&&res.online){
      dot.className='hx-dot on';
      motd.textContent=res.motd||'Online and ready to join.';
      if(res.icon&&icon){icon.src=res.icon;icon.hidden=false}
      if(pcEl){pcEl.textContent=res.n+'/'+(res.max||300);pcBox.classList.add('on')}
    }else if(res){
      dot.className='hx-dot off';
      motd.textContent='Server is currently offline.';
      if(pcEl){pcEl.textContent='0/100';pcBox.classList.remove('on')}
    }else{
      dot.className='hx-dot';
      motd.textContent='Status unavailable right now.';
      if(pcEl){pcEl.textContent='\u2014/100';pcBox.classList.remove('on')}
    }
  }
  var polling=false;
  function poll(){
    if(polling)return;polling=true;
    var seen=null,i=0;
    (function next(){
      if(i>=CHECKS.length){polling=false;show(seen);return}
      var c=CHECKS[i++];
      c[0](c[1]).then(function(r){
        if(r.online){polling=false;show(r)}
        else{seen=seen||r;next()}
      },function(){next()});
    })();
  }
  poll();
  setInterval(poll,60000);
})();
