(function(){
  var root=document.getElementById('page-health'); if(!root) return;
  var CACHE='relique-health-cache';
  var st={hours:1,paused:false,data:null,online:null,lastOk:0,offset:0,mcUp:null,metric:'tps'};
  var $=function(id){return document.getElementById(id)};

  /* ---------- formatting ---------- */
  function fmtDur(s){s=Math.max(0,Math.round(s));var d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),x=s%60;
    if(d)return d+'d '+h+'h';if(h)return h+'h '+m+'m';if(m)return m+'m '+x+'s';return x+'s'}
  function tm(ms){return new Date(ms).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
  function dt(ms){return new Date(ms).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}
  function gb(mb){return (mb/1024).toFixed(mb>=10240?0:1)+' GB'}
  function niceMax(v){if(v<=0)return 1;var p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return (n<=1?1:n<=2?2:n<=5?5:10)*p}
  function active(){return location.hash==='#health'}
  function nowMs(){return Date.now()+(st.online?st.offset:0)}
  var GOOD='#5ee0a0',WARN='#E798FF',BAD='#ff6b6b';

  /* ---------- metrics (one definition drives gauges, tiles, chart and readouts) ---------- */
  function pct(c){return c.ram_max_mb?c.ram_used_mb/c.ram_max_mb*100:0}
  var M={
    tps:{name:'Tick speed',short:'TPS',unit:'TPS',dec:2,color:'#5ee0a0',val:function(p){return p.tps},cur:function(c){return c.tps},stat:'tps',
      tag:function(c){return c.tps>=19.5?['Smooth',GOOD]:c.tps>=17?['Hiccups',WARN]:['Struggling',BAD]},
      range:function(lo,hi){return [Math.min(18,Math.floor(lo)),Math.max(20,Math.ceil(hi))]},line:{v:20,t:'20 TPS = perfect'},
      about:'Ticks per second. 20 is perfect, lower means the world is lagging.'},
    mspt:{name:'Tick time',short:'MSPT',unit:'ms',dec:1,color:'#E798FF',val:function(p){return p.mspt},cur:function(c){return c.mspt},stat:'mspt',
      tag:function(c){return c.mspt<=40?['Comfortable',GOOD]:c.mspt<=50?['Tight',WARN]:['Overloaded',BAD]},
      range:function(lo,hi){return [0,niceMax(Math.max(20,hi*1.15))]},line:{v:50,t:'50 ms limit'},
      about:'Milliseconds the server needs per tick. It must stay under 50 ms.'},
    ram:{name:'Memory',short:'RAM',unit:'MB',dec:0,color:'#7dbdf0',val:function(p){return p.ram},cur:function(c){return c.ram_used_mb},stat:'ram_mb',
      fmt:function(v){return gb(v)},axis:function(v){return gb(v)},
      tag:function(c){var p=pct(c);return p<75?['Roomy',GOOD]:p<90?['Filling up',WARN]:['Nearly full',BAD]},
      range:function(lo,hi,d){return [0,(d.current&&d.current.ram_max_mb)||niceMax(hi*1.1)]},
      about:'Java memory in use out of what the server is allowed to use.'},
    cpu:{name:'Processor',short:'CPU',unit:'%',dec:1,color:'#b79cff',val:function(p){return p.cpu},cur:function(c){return c.cpu_process},stat:'cpu',
      fmt:function(v){return v.toFixed(1)+'%'},axis:function(v){return v+'%'},
      tag:function(c){return c.cpu_process<70?['Light',GOOD]:c.cpu_process<90?['Busy',WARN]:['Maxed out',BAD]},
      range:function(){return [0,100]},about:'How much processor power the server is using.'},
    online:{name:'Players',short:'Players',unit:'players',dec:0,color:'#ff6b8b',val:function(p){return p.online},cur:function(c){return c.online},stat:'online',
      tag:function(c){return c.max_players?[Math.round(c.online/c.max_players*100)+'% full',GOOD]:['',GOOD]},
      range:function(lo,hi){return [0,niceMax(Math.max(5,hi*1.2))]},about:'Players online at each moment.'},
    entities:{name:'World load',short:'Entities',unit:'entities',dec:0,color:'#4fd1c5',val:function(p){return p.entities},cur:function(c){return c.entities},
      tag:function(c){return [c.chunks!=null?c.chunks.toLocaleString()+' chunks':'',GOOD]},
      range:function(lo,hi){return [0,niceMax(Math.max(10,hi*1.2))]},about:'Mobs, items and other entities loaded in the worlds.'}
  };
  var ORDER=['tps','mspt','ram','cpu','online','entities'];
  function fv(m,v){return v==null?'\u2014':(m.fmt?m.fmt(v):Number(v).toFixed(m.dec))}
  function localStats(pts,fn){var s=0,n=0,lo=Infinity,hi=-Infinity;pts.forEach(function(p){var v=fn(p);if(v==null)return;s+=v;n++;if(v<lo)lo=v;if(v>hi)hi=v});
    return n?{avg:s/n,min:lo,max:hi}:{avg:null,min:null,max:null}}
  function statsOf(m,d){return (m.stat&&d.stats&&d.stats[m.stat])||localStats(d.samples,m.val)}

  /* ---------- data ---------- */
  function get(h){
    var o={cache:'no-store',headers:{Accept:'application/json'}},k=window.RQ_API_KEY||'';
    if(k)o.headers['X-Api-Key']=k;
    var ctl=window.AbortController?new AbortController():null,t=setTimeout(function(){if(ctl)ctl.abort()},8000);
    if(ctl)o.signal=ctl.signal;
    return fetch((window.RQ_API_URL||'/relique')+'/api/health?hours='+h+'&points=240&_='+Date.now(),o)
      .then(function(r){clearTimeout(t);if(!r.ok)throw 0;return r.json()},function(e){clearTimeout(t);throw e});
  }
  function load(){
    var h=st.hours;
    get(h).then(function(d){
      if(h!==st.hours)return;
      if(!d||!d.available)throw 0;
      st.data=d;st.online=true;st.mcUp=null;st.lastOk=Date.now();st.offset=d.now-Date.now();
      try{localStorage.setItem(CACHE,JSON.stringify({t:Date.now(),hours:h,data:d}))}catch(e){}
      render();
    }).catch(function(){offline()});
  }
  function offline(){
    var c=null;try{c=JSON.parse(localStorage.getItem(CACHE)||'null')}catch(e){}
    if(!st.data&&c&&c.data)st.data=c.data;
    if(!st.lastOk&&c)st.lastOk=c.t;
    st.online=false;render();
    // is the Minecraft server itself still answering? (/api/status asks it from the server side)
    fetch('/api/status',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(s){
      st.mcUp=s?!!s.online:null;renderHero();setLive();
    }).catch(function(){});
  }

  /* ---------- live badge ---------- */
  function setLive(){
    var dot=$('pl-dot'),t=$('pl-livetxt');
    if(st.online===null){dot.className='pl-dot wait';t.textContent='Connecting\u2026';return}
    if(st.paused){dot.className='pl-dot frz';t.textContent='Frozen';return}
    if(st.online){dot.className='pl-dot';t.textContent='Live';return}
    var warn=st.mcUp===true;dot.className='pl-dot '+(warn?'frz':'off');t.textContent=warn?'No health data':'Server offline';
  }

  function clockText(){var d=st.data;
    if(st.online&&d)return fmtDur((nowMs()-d.server.started_at)/1000);
    if(!st.online&&st.mcUp!==true&&st.lastOk)return fmtDur((Date.now()-st.lastOk)/1000);
    return '\u2014'}

  /* ---------- hero: status orb + gauges + player meter ---------- */
  function gauge(frac,color,text,label,sub){
    var r=46,C=2*Math.PI*r,arc=0.75*C,f=Math.max(0,Math.min(1,frac));
    return '<div class="pl-gauge"><svg viewBox="0 0 120 120" role="img" aria-label="'+label+' '+text+'">'
      +'<circle class="tr" cx="60" cy="60" r="'+r+'" stroke-dasharray="'+arc.toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(135 60 60)"/>'
      +'<circle class="fg" cx="60" cy="60" r="'+r+'" stroke="'+color+'" stroke-dasharray="'+(arc*f).toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(135 60 60)"/>'
      +'<text x="60" y="66" text-anchor="middle" font-size="20">'+text+'</text></svg><b>'+label+'</b><small>'+sub+'</small></div>';
  }
  var ICON_ON='<svg viewBox="0 0 24 24"><path d="M3 12h4l2.5-6 4 12 2.5-6H21"/></svg>';
  var ICON_OFF='<svg viewBox="0 0 24 24"><path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg>';
  function renderHero(){
    var d=st.data,el=$('pl-hero'),on=st.online,warn=!on&&st.mcUp===true,c=(d&&d.current)||null;
    if(on===null){return}
    var col=on?GOOD:warn?WARN:BAD,state=on?'Online':warn?'Online, no data':'Offline',clock='',sub='';
    if(on&&d){clock=clockText();sub='since the last restart on '+dt(d.server.started_at)}
    else if(warn){clock='\u2014';sub='The server answers, but the health plugin is not responding. Showing the last saved data.'}
    else if(st.lastOk){clock=clockText();sub='offline since about '+dt(st.lastOk)+(d&&d.server?' \u00b7 last restart was '+dt(d.server.started_at):'')}
    else{clock='\u2014';sub='Not reachable, and this browser has no saved data yet.'}
    var left='<div class="pl-orbbox" style="--orb:'+col+'"><div class="pl-orb'+(on?'':' still')+'">'+(on?ICON_ON:ICON_OFF)+'</div>'
      +'<div class="pl-state">'+state+'</div><div class="pl-clock">'+clock+'</div><div class="pl-sub">'+sub+'</div></div>';
    var right='';
    if(c){
      var tg=M.tps.tag(c),tm2=M.mspt.tag(c),rm=M.ram.tag(c),cp=M.cpu.tag(c);
      right+='<div class="pl-gauges">'
        +gauge(c.tps/20,tg[1],c.tps.toFixed(1),'Tick speed',tg[0])
        +gauge(c.mspt==null?0:c.mspt/50,c.mspt==null?GOOD:tm2[1],c.mspt==null?'\u2014':c.mspt.toFixed(1),'Tick time (ms)',c.mspt==null?'':tm2[0])
        +gauge(pct(c)/100,rm[1],Math.round(pct(c))+'%','Memory',gb(c.ram_used_mb)+' of '+gb(c.ram_max_mb))
        +gauge(c.cpu_process==null?0:c.cpu_process/100,c.cpu_process==null?GOOD:cp[1],c.cpu_process==null?'\u2014':Math.round(c.cpu_process)+'%','Processor',c.cpu_process==null?'':cp[0])
        +'</div>';
      var pk=d.peak||{},slots=c.max_players||1;
      right+='<div class="pl-slots"><div class="pl-slots-h"><span><b>'+c.online+'</b> of '+(c.max_players||'?')+' player slots in use</span><span>peak this session <b>'+(pk.session||0)+'</b> \u00b7 all-time <b>'+(pk.all_time||0)+'</b></span></div>'
        +'<div class="pl-meter"><i style="width:'+Math.min(100,c.online/slots*100)+'%"></i>'+(pk.session?'<u style="left:'+Math.min(99.5,pk.session/slots*100)+'%" title="Peak this session"></u>':'')+'</div></div>';
    }else right='<div class="pl-none">'+(on?'Collecting the first samples, this fills in within a minute.':'No saved readings yet.')+'</div>';
    el.innerHTML=left+'<div class="pl-side">'+right+'</div>';
  }

  /* ---------- availability ribbon ---------- */
  function renderRibbon(){
    var d=st.data,el=$('pl-ribbon');
    if(!d||!d.history){el.hidden=true;return}
    var end=st.online?nowMs():Date.now(),start=end-st.hours*3600e3,hist=d.history.oldest||start,segs=[],offMs=0,noDataMs=0;
    var from=Math.max(start,Math.min(hist,end));
    if(hist>start){noDataMs=from-start;segs.push(['nod',start,from,'No data recorded yet'])}
    (d.downtimes||[]).forEach(function(x){
      var a=Math.max(x.from,from),b=Math.min(x.to,end);
      if(b>a){offMs+=b-a;segs.push(['off',a,b,'Offline '+fmtDur((b-a)/1000)+' ('+dt(x.from)+' \u2192 '+dt(x.to)+')'])}
      if(x.to>=from&&x.to<=end)segs.push(['rs',x.to,x.to,'Server started '+dt(x.to)])});
    if(!st.online&&st.lastOk){var a2=Math.max(st.lastOk,from);if(end>a2){offMs+=end-a2;segs.push(['off',a2,end,'Offline right now'])}}
    var span=end-start,tot=Math.max(1,end-from),avail=Math.max(0,Math.min(100,(1-offMs/tot)*100));
    var h='<div class="pl-rh"><span>Availability, last <b>'+(st.hours>=24?(st.hours/24)+' day'+(st.hours>24?'s':''):st.hours+' hour'+(st.hours>1?'s':''))+'</b></span><span><b>'+avail.toFixed(avail>=99.95||avail<=0?0:2)+'%</b> online'+(offMs?' \u00b7 '+fmtDur(offMs/1000)+' down':'')+'</span></div><div class="pl-rib">';
    segs.forEach(function(s){var l=(s[1]-start)/span*100,w=Math.max(0,(s[2]-s[1])/span*100);
      h+='<span class="'+s[0]+'" style="left:'+l.toFixed(2)+'%;'+(s[0]==='rs'?'':'width:'+w.toFixed(2)+'%')+'" title="'+s[3]+'"></span>'});
    h+='</div><div class="pl-rl"><span>'+dt(start)+'</span><span>green = online \u00b7 red = offline \u00b7 white line = restart</span><span>now</span></div>';
    el.innerHTML=h;el.hidden=false;
  }

  /* ---------- big chart ---------- */
  function chartSVG(m,pts,d,W,H,pad){
    var L=pad.l,R=pad.r,T=pad.t,B=pad.b,vals=pts.map(m.val).filter(function(v){return v!=null});
    var lo=vals.length?Math.min.apply(null,vals):0,hi=vals.length?Math.max.apply(null,vals):1;
    var r=m.range(lo,hi,d),y0=r[0],y1=r[1];if(y1<=y0)y1=y0+1;
    var t0=pts.length?pts[0].t:0,t1=pts.length?pts[pts.length-1].t:1;if(t1<=t0)t1=t0+1;
    var X=function(t){return L+(t-t0)/(t1-t0)*(W-L-R)},Y=function(v){return T+(1-(Math.min(Math.max(v,y0),y1)-y0)/(y1-y0))*(H-T-B)};
    var dts=[];for(var i=1;i<pts.length;i++)dts.push(pts[i].t-pts[i-1].t);dts.sort(function(a,b){return a-b});
    var med=dts.length?dts[Math.floor(dts.length/2)]:0,gap=Math.max(med*3,90000),g='';
    for(var k=0;k<=4;k++){var v=y0+(y1-y0)*k/4,yy=Y(v);
      g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+yy+'" y2="'+yy+'" stroke="rgba(126,203,255,.10)" stroke-dasharray="2 5"/><text x="'+(L-8)+'" y="'+(yy+3.5)+'" text-anchor="end">'+(m.axis?m.axis(v):(y1-y0>=8?Math.round(v):v.toFixed(1).replace(/\.0$/,'')))+'</text>'}
    if(m.line&&m.line.v>=y0&&m.line.v<=y1){var ly=Y(m.line.v);
      g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+ly+'" y2="'+ly+'" stroke="'+m.color+'" stroke-opacity=".5" stroke-dasharray="6 5"/><text x="'+(W-R)+'" y="'+(ly-5)+'" text-anchor="end" style="fill:'+m.color+';fill-opacity:.85">'+m.line.t+'</text>'}
    var segs=[],cur=[];
    pts.forEach(function(p,i){var v=m.val(p);
      if(i>0&&p.t-pts[i-1].t>gap){if(cur.length)segs.push(cur);cur=[];
        g+='<rect x="'+X(pts[i-1].t)+'" y="'+T+'" width="'+(X(p.t)-X(pts[i-1].t))+'" height="'+(H-T-B)+'" fill="rgba(255,93,93,.12)"/>'}
      if(v==null){if(cur.length)segs.push(cur);cur=[];return}
      cur.push([X(p.t),Y(v)])});
    if(cur.length)segs.push(cur);
    var gid='plg-'+m.short;
    g='<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+m.color+'" stop-opacity=".30"/><stop offset="1" stop-color="'+m.color+'" stop-opacity="0"/></linearGradient></defs>'+g;
    segs.forEach(function(s){
      if(s.length===1){g+='<circle cx="'+s[0][0]+'" cy="'+s[0][1]+'" r="3" fill="'+m.color+'"/>';return}
      var line=s.map(function(q,i){return (i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)}).join(' ');
      g+='<path d="'+line+' L'+s[s.length-1][0].toFixed(1)+' '+(H-B)+' L'+s[0][0].toFixed(1)+' '+(H-B)+' Z" fill="url(#'+gid+')"/>';
      g+='<path class="ln" d="'+line+'" fill="none" stroke="'+m.color+'" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>'});
    var span=t1-t0,fx=span>20*3600e3?dt:tm;
    g+='<text x="'+L+'" y="'+(H-6)+'">'+fx(t0)+'</text><text x="'+((L+W-R)/2)+'" y="'+(H-6)+'" text-anchor="middle">'+fx(t0+span/2)+'</text><text x="'+(W-R)+'" y="'+(H-6)+'" text-anchor="end">'+fx(t1)+'</text>';
    g+='<line class="pl-vl" y1="'+T+'" y2="'+(H-B)+'" stroke="rgba(255,255,255,.4)" style="display:none"/><circle class="pl-pt" r="5" fill="'+m.color+'" stroke="#030814" stroke-width="2.5" style="display:none"/>';
    return {svg:'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+m.name+' over time" style="--glow:'+m.color+'88">'+g+'</svg>',X:X,Y:Y,W:W}
  }
  function hover(plot,m,pts,geom){
    var tip=plot.querySelector('.pl-tip'),vl=plot.querySelector('.pl-vl'),pt=plot.querySelector('.pl-pt'),idx=-1;
    function show(i){
      var p=pts[i];if(!p)return;var v=m.val(p);if(v==null)return;idx=i;var x=geom.X(p.t),y=geom.Y(v);
      vl.setAttribute('x1',x);vl.setAttribute('x2',x);vl.style.display='';pt.setAttribute('cx',x);pt.setAttribute('cy',y);pt.style.display='';
      tip.innerHTML=fv(m,v)+(m.fmt?'':' '+m.unit)+'<small>'+dt(p.t)+'</small>';tip.style.display='block';tip.style.left=Math.min(Math.max(x/geom.W*100,12),88)+'%'}
    function hide(){tip.style.display='none';vl.style.display='none';pt.style.display='none'}
    function near(ev){var r=plot.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*geom.W,best=-1,bd=1e18;
      for(var i=0;i<pts.length;i++){if(m.val(pts[i])==null)continue;var dd=Math.abs(geom.X(pts[i].t)-x);if(dd<bd){bd=dd;best=i}}
      if(best>=0)show(best)}
    plot.addEventListener('pointermove',near);plot.addEventListener('pointerdown',near);plot.addEventListener('pointerleave',hide);
    plot.addEventListener('keydown',function(e){
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();
      var dir=e.key==='ArrowRight'?1:-1,i=idx<0?pts.length-1:idx+dir;
      while(i>=0&&i<pts.length&&m.val(pts[i])==null)i+=dir;
      if(i>=0&&i<pts.length)show(i)});
  }
  function spark(m,pts){
    var vals=pts.map(m.val),ok=vals.filter(function(v){return v!=null});
    if(ok.length<2)return '<svg viewBox="0 0 100 34"></svg>';
    var lo=Math.min.apply(null,ok),hi=Math.max.apply(null,ok);if(hi-lo<1e-9){lo-=1;hi+=1}
    var n=vals.length,path='',started=false;
    vals.forEach(function(v,i){if(v==null){started=false;return}var x=i/(n-1)*100,y=30-(v-lo)/(hi-lo)*26;path+=(started?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)+' ';started=true});
    return '<svg viewBox="0 0 100 34" preserveAspectRatio="none"><path d="'+path+'" fill="none" stroke="'+m.color+'" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  }

  function renderStage(){
    var d=st.data,c=d&&d.current;
    var chips=$('pl-chips'),tiles=$('pl-tiles');
    if(!d||!d.samples||!c){chips.innerHTML='';tiles.innerHTML='';$('pl-plot').innerHTML='<div class="pl-none">No readings to chart yet.</div>';$('pl-read').innerHTML='';$('pl-mt').textContent='';$('pl-ms').textContent='';return}
    var pts=d.samples;
    chips.innerHTML=ORDER.map(function(k){return '<button type="button" class="pl-chip" data-m="'+k+'" aria-pressed="'+(k===st.metric)+'">'+M[k].short+'</button>'}).join('');
    tiles.innerHTML=ORDER.map(function(k){var m=M[k],cv=m.cur(c),tg=m.tag(c);
      return '<button type="button" class="pl-tile" data-m="'+k+'" aria-pressed="'+(k===st.metric)+'" style="--tc:'+m.color+'"><small>'+m.name+'</small>'
        +'<b>'+(cv==null?'\u2014':(m.fmt?m.fmt(cv):Number(cv).toFixed(m.dec)))+(m.fmt?'':'<em>'+m.unit+'</em>')+'</b>'+spark(m,pts)+'<i style="color:'+tg[1]+'">'+tg[0]+'</i></button>'}).join('');
    var m=M[st.metric],g=chartSVG(m,pts,d,680,280,{l:50,r:12,t:12,b:26}),plot=$('pl-plot'),s=statsOf(m,d),cv=m.cur(c);
    $('pl-mt').textContent=m.name;$('pl-ms').textContent=m.about;
    plot.innerHTML=g.svg+'<div class="pl-tip"></div>';hover(plot,m,pts,g);
    $('pl-read').innerHTML=[['Right now',cv],['Typical',s.avg],['Floor',s.min],['Ceiling',s.max]].map(function(x){return '<div><span>'+x[0]+'</span><b>'+fv(m,x[1])+'</b></div>'}).join('');
  }

  /* ---------- records + outage timeline ---------- */
  function renderLower(){
    var d=st.data,rec=$('pl-records'),log=$('pl-log');
    if(!d||!d.current){rec.innerHTML='';log.innerHTML='';return}
    var pk=d.peak||{},sT=d.stats&&d.stats.tps,sM=d.stats&&d.stats.mspt,sR=d.stats&&d.stats.ram_mb;
    rec.innerHTML='<h3>Records</h3><div class="pl-rec">'
      +'<div><span>Most players ever</span><b>'+(pk.all_time||0)+'</b><small>'+(pk.all_time_at?dt(pk.all_time_at):'not recorded yet')+'</small></div>'
      +'<div><span>Most this session</span><b>'+(pk.session||0)+'</b><small>'+(pk.session_at?dt(pk.session_at):'since the last restart')+'</small></div>'
      +'<div><span>Slowest tick</span><b>'+(sM&&sM.max!=null?sM.max.toFixed(1)+' ms':'\u2014')+'</b><small>in this window</small></div>'
      +'<div><span>Lowest TPS</span><b>'+(sT&&sT.min!=null?sT.min.toFixed(2):'\u2014')+'</b><small>in this window</small></div>'
      +'</div>';
    var items=[];
    items.push('<li style="--dc:'+GOOD+'"><b>Server started</b>'+dt(d.server.started_at)+' \u00b7 running '+fmtDur((nowMs()-d.server.started_at)/1000)+'</li>');
    if(!st.online&&st.lastOk)items.unshift('<li style="--dc:'+BAD+'"><b>Offline now</b>since about '+dt(st.lastOk)+' \u00b7 '+fmtDur((Date.now()-st.lastOk)/1000)+' so far</li>');
    (d.downtimes||[]).slice(0,8).forEach(function(x){
      items.push('<li style="--dc:'+(x.clean?'#7dbdf0':BAD)+'"><b>'+(x.clean?'Restart':'Outage')+' \u00b7 '+fmtDur(x.seconds)+' down</b>'+dt(x.from)+' \u2192 '+dt(x.to)+(x.clean?'':' \u00b7 crash or power loss, time approximate')+'</li>')});
    log.innerHTML='<h3>Restarts and outages</h3><ul class="pl-tl">'+items.join('')+'</ul>'+((d.downtimes||[]).length?'':'<p class="pl-none" style="margin:12px 0 0">No outages recorded yet.</p>');
  }

  function render(){
    setLive();renderHero();renderRibbon();renderStage();renderLower();
    var d=st.data,tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){}
    $('pl-foot').textContent='Tap or hover a chart to read it, and use the arrow keys to step along it. '
      +(d&&d.history?d.history.samples+' readings in this window, one every '+d.interval_seconds+' seconds. ':'')
      +'A Minecraft server has no graphics card, so processor load is shown instead. Times are in '+(tz||'your time zone')+'.'+(st.online?'':' Showing the last saved data.');
  }

  /* ---------- controls ---------- */
  $('pl-range').addEventListener('click',function(e){var b=e.target.closest('[data-hr]');if(!b)return;
    st.hours=+b.dataset.hr;root.querySelectorAll('[data-hr]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});load()});
  function pick(e){var b=e.target.closest('[data-m]');if(!b)return;st.metric=b.dataset.m;renderStage()}
  $('pl-chips').addEventListener('click',pick);$('pl-tiles').addEventListener('click',pick);
  $('pl-refresh').addEventListener('click',load);
  $('pl-freeze').addEventListener('click',function(){st.paused=!st.paused;this.textContent=st.paused?'Unfreeze':'Freeze';setLive()});
  $('pl-csv').addEventListener('click',function(){
    var d=st.data;if(!d||!d.samples)return;
    var rows=['time,tps,mspt,ram_mb,cpu_percent,online,chunks,entities'];
    d.samples.forEach(function(p){rows.push([new Date(p.t).toISOString(),p.tps,p.mspt==null?'':p.mspt,p.ram,p.cpu==null?'':p.cpu,p.online,p.chunks,p.entities].join(','))});
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
    a.download='relique-pulse-'+st.hours+'h.csv';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)});

  setInterval(function(){if(active()&&!st.paused&&!document.hidden)load()},15000);
  setInterval(function(){if(!active()||!st.data)return;var c=root.querySelector('.pl-clock');if(c)c.textContent=clockText()},1000); // keeps the uptime / offline clock ticking
  window.addEventListener('hashchange',function(){if(active())load()});
  document.addEventListener('visibilitychange',function(){if(active()&&!document.hidden&&!st.paused)load()});
  if(active())load();
})();
