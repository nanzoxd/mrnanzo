(function(){
  // ---------- config ----------
  var CLASSES=['Sword','Axe','Trident','Shield','Bow','Crossbow','Mace','Spear','Armor'];
  // classification by Elo (adjust the thresholds any time)
  var LADDER=[['Rookie',700],['Combat Novice',950],['Combat Cadet',1200],['Combat Specialist',1450],['Combat Ace',1700],['Combat Master',1950],['Combat Grandmaster',1950]];
  var COLORS=['#b9c1c9','#ffb84d','#93dc5c','#4fe0cc','#8fcaf2','#c99cff','#ff5c7a'];
  // ---------- server link: URL of the Relique Online API plugin (see plugin config.yml port) ----------
  var API_URL='/relique'; // same-site path; vercel.json forwards it to the plugin
  var API_KEY='';window.RQ_API_URL=API_URL;window.RQ_API_KEY=API_KEY; // the Server Health page reads these // only if you set api-key in the plugin config
  var SITES=[
    {k:'mc',n:'MCTiers',u:'https://mctiers.com/rankings/overall',modes:['Sword','SMP','Axe','Mace','Pot','UHC','NethOP','Vanilla'],t:['HT','LT']},
    {k:'sub',n:'SubTiers',u:'https://subtiers.net/ranking/overall',optional:true}
  ];
  var TCLS=function(t){return t.charAt(0)==='R'?'rt':t.charAt(0)==='H'?'ht':t.charAt(0)==='M'?'mt':'lt'};

  // ---------- live data from the server plugin ----------
  var P=[];
  function rankIdx(name,elo){for(var i=0;i<LADDER.length;i++)if(LADDER[i][0]===name)return i;var k=0;for(var j=0;j<6;j++)if(elo>=LADDER[j][1])k=j;return k}
  function apiGet(path){
    var o={cache:'no-store',headers:{Accept:'application/json'}};if(API_KEY)o.headers['X-Api-Key']=API_KEY;
    var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},8000);
    if(ctl)o.signal=ctl.signal;
    return fetch(API_URL+path+(path.indexOf('?')<0?'?':'&')+'_='+Date.now(),o).then(function(r){clearTimeout(tm);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()},function(e){clearTimeout(tm);throw e});
  }
  var CACHE_KEY='relique-stats-cache',staleNote='',EVENTS=[],TEAMS={available:false,teams:[]},RANKED={available:false,players:[],ranks:[]};
  var JOINED_PAGE=1,JOINED_PER_PAGE=24;
  function ago(t){var m=Math.max(1,Math.round((Date.now()-t)/60000));if(m<60)return m+' min ago';var h=Math.round(m/60);return h<48?h+' h ago':Math.round(h/24)+' days ago'}
  function buildPlayers(list,on){
    P=(list||[]).map(function(x){
      var elo=Math.round(x.elo);
      return{n:x.name,uuid:x.uuid,elo:elo,k:x.kills||0,d:x.deaths||0,kd:x.kd!=null?x.kd:(x.deaths?x.kills/x.deaths:x.kills),h:(x.playtime_seconds||0)/3600,bm:x.blocks_mined||0,fj:x.first_joined||0,rk:rankIdx(x.rank,elo),on:!!on[x.name.toLowerCase()],tiers:{},f:[],raw:x};
    });
    P.sort(function(a,b){return b.elo-a.elo});
    P.forEach(function(p,i){p.pos=i+1});
    var byName={};P.forEach(function(p){byName[p.n.toLowerCase()]=p});
    (list||[]).forEach(function(x){if(x.skin)SKINS[String(x.name).toLowerCase()]=String(x.skin).replace(/^http:/,'https:')});
    (list||[]).forEach(function(x){
      var me=byName[String(x.name).toLowerCase()];if(!me)return;
      me.f=(x.recent_fights||[]).map(function(f){
        var d=new Date(f.time),o=byName[String(f.opponent).toLowerCase()],c=Math.round(f.elo_change||0);
        function z(n){return('0'+n).slice(-2)}
        return[f.opponent,o?o.elo:null,f.result==='win'?1:0,c?(c>0?'+'+c:String(c)):'',z(d.getDate())+'/'+z(d.getMonth()+1)+'/'+d.getFullYear(),z(d.getHours())+':'+z(d.getMinutes()),o?RN(o):'',f.time];
      });
    });
    document.getElementById('on-ct').textContent=P.filter(function(p){return p.on}).length;
    render();rkSync();if(window.RQ_ppRender)RQ_ppRender();
  }
  function timeAgo(t){var m=Math.round((Date.now()-t)/60000);if(m<1)return'just now';if(m<60)return m+' min ago';var h=Math.round(m/60);return h<48?h+' h ago':Math.round(h/24)+' days ago'}
  function evWho(name,chg,cls){
    var w=el('span','ev-who');w.append(av(name),el('b',null,name));
    if(chg)w.append(el('em',cls,(chg>0?'+':'\u2212')+Math.abs(chg)+' Elo'));
    return w;
  }
  function evRow(e){
    var r=el('div','ev-row '+(e.type==='pvp'?'pvp':'env')),line=el('div','ev-line');
    line.append(evWho(e.victim,e.type==='pvp'?e.victim_elo:0,'loss'));
    if(e.type==='pvp'&&e.killer){
      line.append(el('span','ev-txt','died '+e.cause+' by'),evWho(e.killer,e.killer_elo,'gain'));
    }else line.append(el('span','ev-txt',e.cause||'died'));
    r.append(line,el('span','ev-t',timeAgo(e.time)));
    return r;
  }
  function renderEvents(){
    var q=state.q,list=EVENTS.filter(function(e){return !q||String(e.victim).toLowerCase().indexOf(q)>-1||String(e.killer||'').toLowerCase().indexOf(q)>-1});
    metaEl.textContent=(list.length?'Recent events \u2014 latest '+list.length:'Recent events')+(staleNote?' \u00b7 '+staleNote:'');
    evEl.replaceChildren();
    if(!list.length){evEl.append(el('p','lv-hint',q?'No events for that player.':'No events yet. Kills and deaths will show up here.'));return}
    list.forEach(function(e){evEl.append(evRow(e))});
  }
  // ---------- Teams tab (live data from the Teams plugin, via /api/teams) ----------
  function rankWeight(r){return r==='OWNER'?2:r==='ADMIN'?1:0}
  var CROWN_IMG='data:image/png;base64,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',STAR_IMG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAPLUlEQVR42s2Za4xdV3XHf2vt87ivmbHH7zhPQgixq0AJCEIFCVAVcKGooo4qURXSfmgpH1KafmjVSuOhAqmoLSVILaUVVGlpU7sP8aE8EmhMoKTQmEeEHfLADnYcxzOex517597z2HuvfjjXjkkCJYkFHOno6p7HPnvt9f+v9V9rCxfwsDlU5okn/v33Pz7teNXSyXXv8h55mujQc+zKmz/wNhGJBiJgF+KbyYU0gCOImcnCP77zxdOZv6bwDlWhJwlFHaf2gdoFmvjZQy/kYHKAICIWqmJcjofRl6O6KsZ+NBrGMC5G86JefpoNOPXN27v333//xuBc6tVpGaKWdaVeK8UV7rOf/ZfZ22+/vSsX8JsXBEK2f6+Tmw6E6utf+ItLk0+93b3yV7v5lovZme50pmNc+T66y0uXuTs+9uDFa/JV4C0XigcXlAOpi1t6cbCpdi4krY3QnsV0hLg1/Ho/6VV+c1HFbSBcKCRdIAMONJ6oK1+G2gRvhIIYarAKQg2htrE380bNTwuEzEw4cJPCYbd//25YKUXNC6LNCouBgOBBPInLxGktZr/i2LcgtnursXd/FBH7iRgw+XBoziOc+NPrK29PoOUAs9CgxABqiDV+taQY4EUOhPNG+fF7wAwRwQ7/3W9cNiPDqwoLFgZrtV28e0dIS1z3IiHpgjTDR4tI6sW9yNMLzNrfvOMNZ77eZ/DwdfUV79z3LRHpm5k8F088Nw/su8HBF327Wn7XztbyvqX+iFit073uVjpXvBGzoUNALMEsgvfkvZHuuDkDbBetQ5/vZEK+NsvaoU//LvBhDu5zgP/xcqAufBHWYyyGvhyPkryqBDOxGBAVEA8WMCJGgLoi0sONQqx98H5tOZGFo1t/YiSOmiDtabXhSIlRxSaklTYiKYaAlBOkB0wECUMwUbSjsSy0OHm0BXDw4MEfvwFKBeMhhIBJAIkAhPLTYMcQaUMcIAwwekALZLEhUTKFSETKUfoT80C9PtAQF/CjklgNMB8Bwcp/RuOXEDOEgEgPEwdUiAXAMF9TLw4o0uHzM8D273UHDy88JZbdOPk9CNzIjcBBDp678+jlNyY2B6de8UZoF+RFi9S1yLa/GCgRiajkE7FQY5SAe3L4EEk3rtJ6q6HJcnr33A3J5Tya3D0HN3LD5MtfnDx8w+T7Tz9u3L3VnlcQNn/0Fhx/SZzx6GwCY8w8YfBbuPrzGAkqASOZxPsawTAzzInXDdMJ/tqPSvof737OHjj92Q/+QTI6fXUxXiMUa9LbvstwOfjKzAwBVNViCFgIiJipiPnxqFx/4L5XdC+9jKBRpZMgGEiCWNlMVhQs0GRmbTKzRUAx79TWB6wfPfy6Yx+4/jaXlpkvq5h2poNzaayLobNYi+QzdLa9MIxXTyehHGqWtUyzGSueKLUIbjmxpaO/NtspdpdxBeKQPK4AOVgJEXATmsSqSbjx7CQK6uoMsd4BbVFR10wWA8ZgNUIGCGJ1ww0SIgGVEjVTsYR0fXD1puCuVhsTqyEuDcTKY9W40fo2RE6t0rEmNEvIiOU6vSA8UWeDJJZrK8NyNRSjkXkS6V2zx9LedmKoJllempW1iIg2ickaGGh3Rl13RkVzMDtPFgimrQb35pGz1w1wFxPjCVCBWmGHGb9IwAyNCaQOwogmJE8yOSUsOrQUYjqSWETrn0zEyJYTr4kLXtVI6hpx+c5dSdra2eiXBrHIOQLGs+jH0Ca2EyYJdBKBzr5jFYhi0kNsDOIRIoQTIK3mejxNPh0l33Q6aUguoArmgAIkBXFgDp953CilTjoWi7Z5DWJklsTOJe/oj3oder4YZp3W+l//8ed62WjnpldplG7QdDugbSDH7AxY1QQXm5gnhpjHyJrMS0TDUUQcYh6kOo/1INREBLHYrLAZFI4oNonqA5AR/okII4FRDWVlZ+5DxgO33n7trjfnG6bPrGw8KcrW8VOikHDk3T/78HRncOWWPZjMlOouE9AERcBWQQxjIkLtrDcE8reCPwa2DNZHqBECEDHLQULDHe1hDFELREsaqU0Ho4m6WIJJiT8RkSVwgxSrE3vsHmG0Pt1/tPv2y/Z8ZH7tXBSam5vTfUeOCLt22W2vfGWqd74vz9sdIQsmEepjhnQh2wFIp3GzCVA1UQVDzLD0TdB5OTZ8L1rf02ThZlrnDAEj2gChwiyF7DXE5KUw/jjCCiQZ9akSOyOIptBqQTFGTMjTKH7jTPuK13R6dtvckANHZN/hXZbMz8/HfZOUM2cWqjs/8L1RTdarwmZiQGoaMSaGxIAJmHQQqxucQ3Ov+Ces/ioSjiCk5/GFZvUBxNCz71BBOAbSRSghOKIZVOBKD2kLcxmhKLBKKSQ7PewPVtYfPuZFPhrNkPmb+P5EZoZ85rYPZ5uT72zdOfzSN1symC3HYtk1s7JpzyrUY8wmSckKjNjQ1hpIGQriJiv+jKkPrG5gJxlQgiVI2qJaKLHTOWIlag4ZKs47O/kVpL+QxuXLd7/sa93dD/3eJY9VctOTBdHT2ip7brmljNNJP1ZWx1KClRb8aj+GNSOOJ30E84BOolOrIZ8kCIqYI9JuePEUfp2nYyc5Q7CYEsYRKUBGhtYtLAj10CjX2ljoxVBq8CPWb731Q2MOH7AfKuYM5HCRJKayccPUlBulFcl4CIfa1Ftz8l0V1AEsnfQVAmYliCAkGGHiFZlwBM45+jwbxAKoEPoV/mTAFQm6FqA9RaoDFr8RWX10zEw30alurquimT1D/fk0AwTs2zPTFaMdn1pJbKZqhaDx8W2bh3ZtzKOEVXGooh2FGDCZgvyNiP8yRn9C2noy26Z9EkWBFmrr2KQebaSFgqY4q5FoKJF6aZXaO0LhgsZgfZ9/u0zzpTImQwGzfcD8s6yoD/3ZL1z34uLwfdIpSLdG4mVCcm2C+CmiboDs1Uh5Jxofm0AnPulOkYmndBIyZQKiHJKILUI8bsgokFQJp+4TFu4PbJxNaLc7HG296OWvuu3uQ3Og898XGf6fesDmULhB4YvxW4wGj5dT/zq9Kd25aef69UwFE3NiFGh8HEb/ABowSZtIcBbfWPMfmowtch5QOw20siFxoyAuIw4h3VTbhitzGZbt/1nxreMq5bCZC8zPP0Nn5Nl1I971Gvxd98S1URCmHFY2IZCskRMywbtW5/D/pEJSYgS1xgsmCcgWsGUkqakXp7HHwQ0HwemUG1/x0td2rv7PLz2viuxs//Ke979pS+vhx19/8jNHrt/5+h7EUpA1BAUavWLmJ9hXQj/H6rrJ0WcNcTk6nWO2PCG8YXGl0VzmsFBAjMQo4uqa5Tsf/eV733XtRXHTtrt/7s/vWvhBvdQf2p0+sLe5L/3BldvC4h3uu+NbzLYBog0RrVlZHIYD7UAKfrEkHK+JJz3xBNhjOf7UCNUBkrqJvk0mAq8Ra6od0BaCKhHyhaX3XtL2d7Rb8sJmLnv1OdfEjhDHgUDdh7Dm5Fz7RgDfwEhb+BXDCtD1BC0FE4WkBdUAV0T80QxreZLtESydeLCJRjGOsegnRZAR2puDbb6U7obN/nnsD+wFoKyjxrE6X1QqUmGSNCs+QbeYAwnYqhGfSJFVQ9cEHRiyZsjQcKuK+46H70XIQBI/oXnA8Ih5hGQSWnPc1FY1lzqvTp4zB/buhbt33ZBc+YqZrB1qdMMKVhfNypmdE2gNwQPYDhJLsfDIJHcJ+EGj6QWQEvWO8G2BbiC92EH0mOyA9hUghyZjRmIcozpNpuZs/1534MBzaavsPRBfdxNm9p4V7CSsB6yUs7q3ifkWm2ZW2oLRoJHALoGcSemZTCozIwYaaD0SCdscdoWCb+oG833MhChTSAQ/GBLrzXjtDuSmvw/79+51z9hg/kFtcxGx//6r396aPXRsbvaa5Z0v2Nv/JYuVoHHSkLZmfs7jn5jCliK6OsIVyuKRwurV2My9SQVoC3b8jIq45r3YybCNbWy6JL00EtYTzO9CYomEgtHh2mSpbf216c/52Rs+efk7/+iTFuPTGsDPyIF9+/YJQO7i1PZW+J3Nmr4Np+CmMJltPJB00XQWzRPcUEhPVqRVQNsdyuUZWTuKDI+pDB8VGRwVGT+mgkuRJEGzhMRDcrLErSWQOLR3CbrlatymGndRQvuiQnrblmRDcfrN1bH/vf3Buz6xU0Rsbm5Of2QIjddrGw3HY1sdZNOSK7FGs8jw4ZzhNwJO+02H7rE1/BlD8px0apq1bvrro635A5k4Ja2pS7Fiprvp2L2n/q1lvuM1MZdmEouS9uXKbFDC7ALpJV+A2G2I7SH6lP64DjZYlPXD984AJ58ihZ7ZgLMPiR+JZGmSTG120YYGvoFMPyE85DHBEGF9USj7EZcG3ExkwZKvveFjDz54/pi333pr9yWn9lemrl2jpk7wowTNBbfTSWg7cBkxjJryNZuCFEhqh7roYx2eNYmne7PmOmMcnnB8FasNlwrJakRbkCQqRM+W3Vehne0ohmVtspB19u/9invBz1+ng8cP2eIRbHb2oV6ykibtvJKpTSJqkYhDc8fid5VWoUgRsTQSuxkMPCoOQbEYn2Nzd2YrutJHwwAZ95AaqD1Wm4l68yR1La1Cu9vUbdhB8CWadGh3L/E3HSDY/rcYHDIR7NMv3Rxtalu/lFVvWY2KqImaE5fFmjwtcklWxxJak1zgjaiCugyXtNBOR561ATktNO9hYYAOHYQcSZW4GqQzTOV4NvXB+gUv+UjhkixjOqwn0M432sq29nKzhzZ/buneXF26dOeG+mVbstToDYnBJyO3wW8dLb5teyz+Vlst6JxGvIc1B50UOimxk+CqKXqbdjx7D5RFQVaOjVbPYnAWy4G54CVYXBmn7ZFPNxx72W9+ZPFH2hCcn4/AwlOvP/An73hktbTjrZHvdupsNvrckJbETNCQWtKaQrPcytVVe/ZSoixpbdqapckWWfpmqouHMq3u78rSwswn7rrqD68aT+28wwyZm5tTM5Oz5w/bHHzqeWx69t5Pvfo9LzpzOnv/+Bu5LN6Xa/+BWel/bVqW/qulsuYka6Uuy6d+dC20b/JbtLp1Jfkjw1F9fFymxyt6x4a+e6K27umbb35dcf3ah0oRbH5+PoqInT1/8LYs9tRz+OUn/C179pRF7C6s+w0nSpt6ZFDoo6MqO16FzvcKaR8vk/bRWtNn3CD/PzVZQmRCoIpjAAAAAElFTkSuQmCC';
  var TEAM_SORT='online',TEAM_ICON_HEART='data:image/png;base64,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',TEAM_ICON_MEDAL='data:image/png;base64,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';
  function teamScore(t){
    var ks=['score','points','teamScore','team_score','teamPoints','team_points','pts','value','total'];
    for(var i=0;i<ks.length;i++){var v=t[ks[i]];if(v==null||v==='')continue;
      var n=typeof v==='number'?v:parseFloat(String(v).replace(/[^0-9.\-]/g,''));
      if(!isNaN(n))return n}
    return 0}
  function fmtPlay(sec){sec=+sec||0;var d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60);return d>0?d+'d '+h+'h':h>0?h+'h '+m+'m':m+'m'}
  /* Team Top: everything the Teams plugin measures a team by */
  function teamMeasures(t){
    var w=el('div','tm-measures');
    [['Score',teamScore(t).toLocaleString()],['Kills',(+t.kills||0).toLocaleString()],['Deaths',(+t.deaths||0).toLocaleString()],['K/D',(+t.kd||0).toFixed(2)],['Playtime',fmtPlay(t.playtime_seconds)]].forEach(function(p){
      var c=el('div','tm-m');c.append(el('b','tm-mv',p[1]),el('span','tm-ml',p[0]));w.append(c)});
    return w}
  function teamCard(t,rank){
    var members=(t.members||[]).slice().sort(function(a,b){return (b.online-a.online)||(rankWeight(b.rank)-rankWeight(a.rank))||String(a.name).localeCompare(b.name)});
    var online=members.filter(function(m){return m.online}).length;
    var card=el('div','tm-card');
    var head=el('div','tm-head');
    var left=el('div','tm-title');
    if(rank)left.append(el('span','tm-rank'+(rank<=3?' r'+rank:''),'#'+rank));
    left.append(el('h3','tm-name',t.name));
    if(t.tag)left.append(el('span','tm-tag','['+t.tag+']'));
    var lim=+t.limit||0;
    head.append(left,el('span','tm-ct',lim>0?members.length+'/'+lim:members.length+(members.length===1?' member':' members')));
    card.append(head);
    var stat=el('div','tm-stat');
    var on=el('span','tm-on');on.append(el('i','tm-sd'),document.createTextNode(online+' online'));
    var off=el('span','tm-off');off.append(el('i','tm-sd'),document.createTextNode((members.length-online)+' offline'));
    stat.append(on,off);
    if(!rank)stat.append(el('span','tm-score','Score '+teamScore(t).toLocaleString()));
    card.append(stat);
    if(rank)card.append(teamMeasures(t));
    var mem=el('div','tm-members');
    members.forEach(function(m){
      var chip=el('span','tm-chip'+(m.online?' on':''));
      chip.append(avw({n:m.name,on:m.online},true));
      var nm=el('span','tm-chip-n',m.name);
      if(m.rank==='OWNER'||m.rank==='ADMIN'){var bi=el('img','tm-badge-img');bi.src=m.rank==='OWNER'?CROWN_IMG:STAR_IMG;bi.alt=m.rank==='OWNER'?'Owner':'Admin';bi.title=bi.alt;bi.width=14;bi.height=14;nm.append(bi)}
      chip.append(nm);
      mem.append(chip);
    });
    card.append(mem);
    return card;
  }
  function renderTeams(){
    tmEl.replaceChildren();
    if(!TEAMS.available){
      metaEl.textContent='Teams';
      tmEl.append(el('p','lv-hint','Teams aren\u2019t available right now \u2014 the server needs the Teams plugin installed and enabled.'));
      return;
    }
    var top=TEAM_SORT==='top';
    var src=(TEAMS.teams||[]),ord=new Map();src.forEach(function(t,i){ord.set(t,i)});
    function tpos(t){var v=t.position!=null?t.position:t.top!=null?t.top:t.place;v=+v;return v>0?v:0}
    var teams=src.slice().sort(function(a,b){
      if(top){
        /* Team Top = same order as the Teams plugin /team top: server position if sent, else score, then kills, ties keep server order */
        var pa=tpos(a),pb=tpos(b);if(pa&&pb&&pa!==pb)return pa-pb;
        var d=teamScore(b)-teamScore(a);if(d)return d;var kd=(+b.kills||0)-(+a.kills||0);if(kd)return kd;
        return ord.get(a)-ord.get(b);
      }
      var ao=(a.members||[]).filter(function(m){return m.online}).length,bo=(b.members||[]).filter(function(m){return m.online}).length;
      return bo-ao||(b.members||[]).length-(a.members||[]).length||String(a.name).localeCompare(b.name);
    });
    metaEl.textContent=teams.length+(teams.length===1?' player team':' player teams')+(staleNote?' \u00b7 '+staleNote:'');
    var bar=el('div','tm-sort');
    [['online','Online team',TEAM_ICON_HEART],['top','Team Top',TEAM_ICON_MEDAL]].forEach(function(o){
      var b=el('button','tm-sort-b'+(TEAM_SORT===o[0]?' on':''));b.type='button';
      var ic=el('img','tm-sort-ic');ic.src=o[2];ic.alt='';ic.width=18;ic.height=18;
      b.append(ic,document.createTextNode(o[1]));
      b.addEventListener('click',function(){TEAM_SORT=o[0];renderTeams()});
      bar.append(b);
    });
    tmEl.append(bar);
    if(!teams.length){tmEl.append(el('p','lv-hint','No player teams yet.'));return}
    if(top&&!teams.some(function(t){return teamScore(t)>0}))tmEl.append(el('p','lv-hint','No team scores yet \u2014 teams appear here once they earn score.'));
    var grid=el('div','tm-grid');
    teams.forEach(function(t,i){grid.append(teamCard(t,top?i+1:0))});
    tmEl.append(grid);
  }

  // ---------- Joined tab (small player cards, newest join first, auto-paginated) ----------
  function joinedCard(p){
    var card=el('button','jn-card');card.type='button';
    card.append(av(p.n),el('b','jn-n',p.n));
    var st=el('div','jn-stats');
    st.append(el('span','jn-s',fmt(p.k)+' K'),el('span','jn-s',fmt(p.d)+' D'),el('span','jn-s jn-elo',fmt(p.elo)));
    card.append(st);
['pointerenter','pointerdown','focus'].forEach(function(ev){card.addEventListener(ev,function(){window.RQ_prefetchSkin&&RQ_prefetchSkin(p.n,ev==='pointerenter')})});    card.addEventListener('click',function(){openCard(p,card)});
    return card;
  }
  function renderJoined(){
    var list=P.slice().sort(function(a,b){return (b.fj||0)-(a.fj||0)});
    var total=list.length,pages=Math.max(1,Math.ceil(total/JOINED_PER_PAGE));
    if(JOINED_PAGE>pages)JOINED_PAGE=pages;if(JOINED_PAGE<1)JOINED_PAGE=1;
    metaEl.textContent=total+(total===1?' player has':' players have')+' joined the server'+(pages>1?' \u2014 page '+JOINED_PAGE+' of '+pages:'');
    jnEl.replaceChildren();
    if(!total){jnEl.append(el('p','lv-hint','No players yet.'));return}
    var start=(JOINED_PAGE-1)*JOINED_PER_PAGE;
    var grid=el('div','jn-grid');
    list.slice(start,start+JOINED_PER_PAGE).forEach(function(p){grid.append(joinedCard(p))});
    jnEl.append(grid);
    if(pages>1){
      var pager=el('div','jn-pager');
      var prev=el('button','jn-pg','\u2039 Prev');prev.type='button';prev.disabled=JOINED_PAGE<=1;
      prev.addEventListener('click',function(){JOINED_PAGE--;renderJoined()});
      var next=el('button','jn-pg','Next \u203a');next.type='button';next.disabled=JOINED_PAGE>=pages;
      next.addEventListener('click',function(){JOINED_PAGE++;renderJoined()});
      pager.append(prev,el('span','jn-pg-lbl','Page '+JOINED_PAGE+' of '+pages),next);
      jnEl.append(pager);
    }
  }

  var retryT=null;
  function readCache(){var c=null;try{c=JSON.parse(localStorage.getItem(CACHE_KEY)||'null')}catch(e){}return c}
  function loadLive(){
    if(!API_URL||API_URL.indexOf('YOUR-API-URL')>-1){metaEl.textContent='Leaderboard not connected: set API_URL in the site script.';return}
    var old=readCache();
    Promise.all([
      apiGet('/api/stats?sort=elo'),
      apiGet('/api/online').catch(function(){return{players:[]}}),
      apiGet('/api/events?limit=50').catch(function(){return null}),
      apiGet('/api/teams').catch(function(){return null}),
      apiGet('/api/ranked').catch(function(){return null})
    ]).then(function(res){
      // a server that just restarted can answer with an empty list: treat that as "not ready", not as real data
      if(!res[0]||!res[0].players||!res[0].players.length)throw new Error('stats not ready');
      var on={};(res[1].players||[]).forEach(function(x){on[x.name.toLowerCase()]=1});
      staleNote='';
      if(res[2]&&res[2].events)EVENTS=res[2].events;else if(!EVENTS.length)EVENTS=(old&&old.events)||[];
      if(res[3]&&typeof res[3]==='object')TEAMS=res[3];else if(!TEAMS.available)TEAMS=(old&&old.teams)||TEAMS;
      if(res[4]&&typeof res[4]==='object')RANKED=res[4];else if(!RANKED.available)RANKED=(old&&old.ranked)||RANKED;
      try{localStorage.setItem(CACHE_KEY,JSON.stringify({t:Date.now(),players:res[0].players,events:EVENTS,teams:TEAMS,ranked:RANKED}))}catch(e){}
      buildPlayers(res[0].players,on);
    }).catch(function(){
      // server/plugin is restarting or off: keep what is already on screen, else the last saved stats
      if(P.length){staleNote='server restarting \u2014 showing the last known stats';render();return}
      var c=readCache();
      if(c&&c.players&&c.players.length){staleNote='server offline \u2014 saved stats from '+ago(c.t);EVENTS=c.events||[];TEAMS=c.teams||{available:false,teams:[]};RANKED=c.ranked||RANKED;buildPlayers(c.players,{})}
      else metaEl.textContent='Server is restarting or offline and there are no saved stats yet. This page retries automatically.';
      clearTimeout(retryT);retryT=setTimeout(loadLive,8000); // keep trying until the server is back
    });
  }

  // ---------- helpers ----------
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  function hue(n){var h=0;for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))%360;return h}
  var SKINS=window.RQ_SKINS={}; // lower-case name -> skin texture URL from the server (works for cracked players with SkinsRestorer)
  function skinHead(url,name){
    var c=document.createElement('canvas');c.className='av';c.width=c.height=64;c.setAttribute('role','img');c.setAttribute('aria-label',name);
    var g=c.getContext('2d');g.imageSmoothingEnabled=false;
    var img=new Image();
    img.onload=function(){g.drawImage(img,8,8,8,8,0,0,64,64);g.drawImage(img,40,8,8,8,0,0,64,64)}; // face + hat layer
    img.onerror=function(){var f=new Image();f.onload=function(){g.drawImage(f,0,0,64,64)};f.src='https://mc-heads.net/avatar/'+encodeURIComponent(name)+'/64'};
    img.src=url;
    return c;
  }
  function av(name){
    var sk=SKINS[String(name).toLowerCase()];if(sk)return skinHead(sk,name);
    var i=new Image();i.className='av';i.alt='';i.loading='lazy';i.draggable=false;
    i.src='https://mc-heads.net/avatar/'+encodeURIComponent(name)+'/96';
    i.addEventListener('error',function(){
      var f=el('div','av fb',name.charAt(0).toUpperCase());f.style.background='hsl('+hue(name)+' 45% 38%)';
      if(i.parentNode)i.parentNode.replaceChild(f,i);
    },{once:true});
    return i;
  }
  function avw(p,dot){var w=el('span','avw');w.append(av(p.n));if(dot&&p.on)w.append(el('i','dot'));return w}
  var fmt=function(n){return n.toLocaleString('en-US')};
  var play=function(h){var m=Math.round(h*60);return Math.floor(m/60)+'h '+('0'+m%60).slice(-2)+'m'};
  var RN=function(p){return LADDER[p.rk][0]};

  // ---------- list / podium ----------
  var CATS=[
    {k:'elo',n:'Top Elo',sub:'Elo rating',val:function(p){return fmt(p.elo)},cmp:function(a,b){return b.elo-a.elo}},
    {k:'kills',n:'Top Kills',sub:'Kills',val:function(p){return fmt(p.k)},cmp:function(a,b){return b.k-a.k||b.elo-a.elo}},
    {k:'play',n:'Top Playtime',sub:'Playtime',val:function(p){return play(p.h)},cmp:function(a,b){return b.h-a.h||b.elo-a.elo}},
    {k:'blocks',n:'Top Blocks Mined',sub:'Blocks mined',val:function(p){return fmt(p.bm)},cmp:function(a,b){return b.bm-a.bm||b.elo-a.elo}}
  ];
  var state={tab:'top',q:'',cat:0};
  var catsEl=document.getElementById('lb-cats');
  CATS.forEach(function(c,i){var b=el('button','lb-tab',c.n);b.type='button';b.setAttribute('role','tab');b.addEventListener('click',function(){state.cat=i;render()});catsEl.append(b)});
  var podEl=document.getElementById('lb-podium'),rowsEl=document.getElementById('lb-rows'),emptyEl=document.getElementById('lb-empty'),metaEl=document.getElementById('lb-meta'),headEl=document.querySelector('#lb-table .lb-head');
  var tabTop=document.getElementById('tab-top'),tabOn=document.getElementById('tab-on'),tabEv=document.getElementById('tab-ev'),evEl=document.getElementById('ev'),qEl=document.getElementById('lb-q');
  var tabTeams=document.getElementById('tab-teams'),tmEl=document.getElementById('tm'),tabJoined=document.getElementById('tab-joined'),jnEl=document.getElementById('jn');var tabPulse=document.getElementById('tab-pulse'),lbpEl=document.getElementById('lbp');
  document.getElementById('on-ct').textContent=P.filter(function(p){return p.on}).length;


  var MEDALS={1:'data:image/png;base64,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',2:'data:image/png;base64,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',3:'data:image/png;base64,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'};
  window.RK_MEDALS=MEDALS;
  function sitReady(cb,t){t=t||0;if(window.RQ_Sit&&RQ_Sit.skin)return cb(!!RQ_Sit.ok());if(t>150)return cb(false);setTimeout(function(){sitReady(cb,t+1)},100)}
  var SITC=new Map(),SITM=new Map();
  function addShine(c,key){var wr=c.parentNode,mk=SITM.get(key);if(!mk||!wr||!wr.classList||!wr.classList.contains('sitw')||wr.classList.contains('shine'))return;wr.style.setProperty('--blk',mk);wr.style.setProperty('--sd','-'+(Math.random()*3.6).toFixed(2)+'s');wr.classList.add('shine')}
  function sitCanvas(p,block){
    var W=192,H=224,c=document.createElement('canvas');c.className='sit';c.width=W;c.height=H;c.setAttribute('role','img');c.setAttribute('aria-label',p.n);
    var key=p.n.toLowerCase()+'|'+block,hit=SITC.get(key);
    if(hit){c.getContext('2d').drawImage(hit,0,0);c.classList.add('on');return c}
    function fb(){if(c.parentNode){var a=av(p.n);a.classList.add('sit-fb');c.parentNode.replaceChild(a,c)}}
    function start(){sitReady(function(k){if(!k)return fb();RQ_Sit.skin(p.n,function(sk){
      if(!RQ_Sit.render(sk,block,W,H,c))return fb();
      var s=document.createElement('canvas');s.width=W;s.height=H;s.getContext('2d').drawImage(c,0,0);SITC.set(key,s);if(SITC.size>80)SITC.delete(SITC.keys().next().value);c.classList.add('on');if(block==='coal'){try{var mc=RQ_Sit.render(sk,block,W,H,null,'mask');if(mc)SITM.set(key,'url('+mc.toDataURL()+')');addShine(c,key)}catch(e){}}})})}
    if(window.IntersectionObserver){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();start()}},{rootMargin:'250px'});io.observe(c)}else start();
    return c}
  function sitWrap(p){var w=el('span','sitw');var sc=sitCanvas(p,'coal');w.append(sc);if(sc.classList.contains('on'))addShine(sc,p.n.toLowerCase()+'|coal');if(p.on)w.append(el('i','dot'));return w}
  function podRk(n){var r=el('span','rk');var i=el('img','rk-medal');i.src=MEDALS[n]||MEDALS[3];i.alt='';i.setAttribute('aria-hidden','true');r.append(i,document.createTextNode((n===1?'1ST':n===2?'2ND':'3RD')+' PLACE'));return r}
  var hofSig='';
  function countUp(node,txt){
    if(!/^[\d,]+$/.test(txt)||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){node.textContent=txt;return}
    var to=parseInt(txt.replace(/,/g,''),10),t0=0,dl=900;node.textContent='0';
    setTimeout(function(){requestAnimationFrame(function f(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/1100),e=1-Math.pow(1-k,4);node.textContent=fmt(Math.round(to*e));if(k<1)requestAnimationFrame(f)})},dl)}
  function podium(top3){
    var C=CATS[state.cat],sig=C.k+'|'+top3.map(function(p){return p.n+':'+C.val(p)+':'+(p.on?1:0)}).join(',');
    if(sig===hofSig&&podEl.firstChild)return;hofSig=sig;
    podEl.replaceChildren();
    var bg=el('div','hof-bg');bg.append(el('i','hof-floor'));
    for(var i=0;i<9;i++){var sp=el('i','hof-sp');sp.style.left=(34+Math.random()*32)+'%';sp.style.top=(12+Math.random()*50)+'%';sp.style.animationDelay=(1.2+Math.random()*4)+'s';sp.style.animationDuration=(3.5+Math.random()*3)+'s';bg.append(sp)}
    var row=el('div','hof-row');
    [1,0,2].forEach(function(idx){
      var p=top3[idx];if(!p){row.append(el('div'));return}
      var b=el('button','hof-s p'+p.vp);b.type='button';b.setAttribute('aria-label',p.n+', rank '+p.vp+', '+C.sub+' '+C.val(p));
      var m=el('div','hof-m');
      var cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.width=360;cv.height=420;
      var fallback=function(){if(cv.parentNode===m)m.replaceChild(av(p.n),cv)};
      sitReady(function(k){if(!k)return fallback();RQ_Sit.skin(p.n,function(sk){if(!RQ_Sit.render(sk,RQ_Sit.blockFor(p.vp),360,420,cv))fallback()})});
      m.append(cv);
      var pl=el('div','hof-pl'),v=el('span','hof-v');
      pl.append(podRk(p.vp),el('b','hof-n',p.n),rkSm(p),el('span','hof-l',C.sub),v);
      countUp(v,C.val(p));
      b.append(m,pl);
      b.addEventListener('click',function(){openCard(p,b)});['pointerenter','pointerdown','focus'].forEach(function(ev){b.addEventListener(ev,function(){window.RQ_prefetchSkin&&RQ_prefetchSkin(p.n,ev==='pointerenter')})});
      row.append(b);
    });
    podEl.append(bg,el('div','hof-title','Hall of Fame \u00b7 '+C.n),row);
  }
  function row(p){
    var r=el('button','lb-row');r.type='button';r.setAttribute('role','row');
    var who=el('span','who'),nm=el('span','nm');nm.append(el('b',null,p.n),rkSm(p));who.append(sitWrap(p),nm);
    r.append(el('span','pos',p.vp),who,el('span','n c-k',fmt(p.k)),el('span','n c-d',fmt(p.d)),el('span','n kd',p.kd.toFixed(2)),el('span','n c-p',play(p.h)),el('span','elo',fmt(p.elo)));
['pointerenter','pointerdown','focus'].forEach(function(ev){r.addEventListener(ev,function(){window.RQ_prefetchSkin&&RQ_prefetchSkin(p.n,ev==='pointerenter')})});    r.addEventListener('click',function(){openCard(p,r)});return r;
  }
  var tableEl=document.getElementById('lb-table'),searchEl=document.querySelector('.lb-search');
  function render(){
    var isTop=state.tab==='top';
    var V=P.slice().sort((isTop?CATS[state.cat]:CATS[0]).cmp);V.forEach(function(p,i){p.vp=i+1});
    var evs=state.tab==='events';
    var teamsTab=state.tab==='teams';
    var joinedTab=state.tab==='joined';
    var pulseTab=state.tab==='pulse';
    closeSug();
    catsEl.hidden=!isTop;Array.prototype.forEach.call(catsEl.children,function(b,i){b.setAttribute('aria-selected',i===state.cat)});
    tabTop.setAttribute('aria-selected',state.tab==='top');tabOn.setAttribute('aria-selected',state.tab==='on');
    tabEv.setAttribute('aria-selected',evs);tabTeams.setAttribute('aria-selected',teamsTab);tabJoined.setAttribute('aria-selected',joinedTab);tabPulse.setAttribute('aria-selected',pulseTab);
    tableEl.hidden=evs||teamsTab||joinedTab||pulseTab;evEl.hidden=!evs;tmEl.hidden=!teamsTab;jnEl.hidden=!joinedTab;lbpEl.hidden=!pulseTab;
    if(pulseTab){podEl.hidden=true;metaEl.textContent='';return}
    if(evs){podEl.hidden=true;renderEvents();return}
    if(teamsTab){podEl.hidden=true;renderTeams();return}
    if(joinedTab){podEl.hidden=true;renderJoined();return}
    var list,pod=false,meta;
    if(isTop){
      pod=P.length>=1;list=V.slice(3,20);meta=P.length?CATS[state.cat].n+' \u2014 top '+Math.min(20,P.length)+' of '+P.length+' players':'Loading server stats\u2026';
    }else{
      list=V.filter(function(p){return p.on});
      meta=list.length+(list.length===1?' player':' players')+' online now';
    }
    metaEl.textContent=meta+(staleNote?' \u00b7 '+staleNote:'');
    podEl.hidden=!pod;if(pod)podium(V.slice(0,3));
    rowsEl.replaceChildren();list.forEach(function(p){rowsEl.append(row(p))});
    var none=!list.length&&!pod;emptyEl.hidden=!none;headEl.hidden=none;tableEl.hidden=!list.length&&pod;
    if(none){
      emptyEl.replaceChildren(document.createTextNode(state.tab==='on'?'Nobody is online right now.':'No players found.'));
    }
  }
  tabEv.addEventListener('click',function(){state.tab='events';state.q=qEl.value.trim().toLowerCase();render()});
  tabTop.addEventListener('click',function(){state.tab='top';state.q=qEl.value.trim().toLowerCase();render()});
  tabOn.addEventListener('click',function(){state.tab='on';state.q=qEl.value.trim().toLowerCase();render()});
  tabTeams.addEventListener('click',function(){state.tab='teams';render()});
  tabJoined.addEventListener('click',function(){state.tab='joined';JOINED_PAGE=1;render()});
  tabPulse.addEventListener('click',function(){state.tab='pulse';render()});
  // ---------- search suggestions (type a few letters, pick a player, their card opens) ----------
  var sugEl=document.getElementById('lb-sug'),sugItems=[],sugIdx=-1;
  function closeSug(){sugEl.hidden=true;sugEl.replaceChildren();sugItems=[];sugIdx=-1;qEl.setAttribute('aria-expanded','false')}
  function hlSug(i){
    if(!sugItems.length)return;
    sugIdx=(i+sugItems.length)%sugItems.length;
    sugItems.forEach(function(it,j){it.b.classList.toggle('on',j===sugIdx);it.b.setAttribute('aria-selected',j===sugIdx)});
    sugItems[sugIdx].b.scrollIntoView({block:'nearest'});
  }
  function addSug(b,fn){b.type='button';b.setAttribute('role','option');b.addEventListener('mousedown',function(e){e.preventDefault()});b.addEventListener('click',fn);sugEl.append(b);sugItems.push({b:b,fn:fn})}
  function showSug(){
    var raw=qEl.value.trim(),q=raw.toLowerCase();
    if(!q){closeSug();return}
    var starts=[],has=[],byElo=function(a,b){return b.elo-a.elo};
    P.forEach(function(p){var n=p.n.toLowerCase(),i=n.indexOf(q);if(i===0)starts.push(p);else if(i>-1)has.push(p)});
    var list=starts.sort(byElo).concat(has.sort(byElo)).slice(0,7);
    sugEl.replaceChildren();sugItems=[];sugIdx=-1;
    list.forEach(function(p){
      var b=el('button','sug-i');
      b.append(avw(p,true),el('span','sug-n',p.n),rkSm(p));
      addSug(b,function(){closeSug();qEl.blur();openCard(p,qEl)});
    });
    if(!list.length){
      sugEl.append(el('div','sug-none','No players found'));
    }
    sugEl.hidden=false;qEl.setAttribute('aria-expanded','true');
  }
  qEl.addEventListener('input',function(){state.q=qEl.value.trim().toLowerCase();showSug()});
  qEl.addEventListener('focus',showSug);
  qEl.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){if(sugEl.hidden)showSug();else hlSug(sugIdx+1);e.preventDefault()}
    else if(e.key==='ArrowUp'){if(!sugEl.hidden){hlSug(sugIdx<0?-1:sugIdx-1);e.preventDefault()}}
    else if(e.key==='Enter'){if(sugItems.length){e.preventDefault();sugItems[sugIdx<0?0:sugIdx].fn()}}
    else if(e.key==='Escape'){closeSug()}
  });
  document.addEventListener('click',function(e){if(!searchEl.contains(e.target))closeSug()});
  render();
  loadLive();
  setInterval(function(){if(!document.hidden)loadLive()},15000); // live: refresh every 15s while the page is open
  document.addEventListener('visibilitychange',function(){if(!document.hidden)loadLive()});
  window.addEventListener('focus',loadLive);

  // ---------- Ranked SMP: every ranked player (page #ranked) + the extra block on the player card ----------
  var RK={view:'info',f:'all',q:'',list:[]},RK_KEY='relique-rank-track';
  var rkOv=document.getElementById('rk-overview'),rkPl=document.getElementById('rk-players'),
      rkRowsEl=document.getElementById('rk-rows'),rkEmpty=document.getElementById('rk-empty'),rkMeta=document.getElementById('rk-meta'),
      rkTabInfo=document.getElementById('rk-tab-info'),rkTabPl=document.getElementById('rk-tab-players'),rkCt=document.getElementById('rk-ct'),
      rkQ=document.getElementById('rk-q'),rkF={all:document.getElementById('rk-f-all'),on:document.getElementById('rk-f-on'),risk:document.getElementById('rk-f-risk')};
  function rkDur(ms){ms=Math.max(0,ms);var m=Math.floor(ms/60000),h=Math.floor(m/60),d=Math.floor(h/24);if(d>=1)return d+'d '+(h%24)+'h';if(h>=1)return h+'h '+(m%60)+'m';return Math.max(1,m)+'m'}
  function rkInfo(n){var a=RANKED.ranks||[];for(var i=0;i<a.length;i++)if(a[i].rank===n)return a[i];return null}
  // The API only says who holds a rank now. If the plugin sends prev_rank we use it; otherwise the change is
  // tracked from what this browser last saw (kept in localStorage), so up/down shows after the next change.
  function rkTrack(list){
    var s={};try{s=JSON.parse(localStorage.getItem(RK_KEY)||'{}')||{}}catch(e){}
    list.forEach(function(x){
      if(x.prev_rank>0){x.delta=x.prev_rank-x.rank;x.from=x.prev_rank;return}
      var k=String(x.uuid||x.name).toLowerCase(),o=s[k];
      if(!o)o=s[k]={r:x.rank,d:0,f:0,t:0};
      else if(o.r!==x.rank){o.d=o.r-x.rank;o.f=o.r;o.r=x.rank;o.t=Date.now()}
      x.delta=o.d;x.from=o.f;
    });
    try{localStorage.setItem(RK_KEY,JSON.stringify(s))}catch(e){}
  }
  // inactivity state of one holder: text for the table, class for the colour, f = how much of the limit is used
  function rkInact(x){
    var I=RANKED.inactivity||{},after=I.after_ms||RANKED.inactive_after_ms||0,ls=x.last_seen||0;
    if(x.online)return{t:'Online',c:'ok',f:0,after:after};
    if(x.exempt)return{t:'Exempt',c:'ex',f:0,after:after};
    if(!ls)return{t:'Unknown',c:'na',f:0,after:after};
    var off=Date.now()-ls,left=after-off;
    if(after&&left<=0)return{t:'Inactive',c:'bad',f:1,off:off,left:0,after:after};
    return{t:after?rkDur(left)+' left':rkDur(off)+' away',c:after&&left<after*.25?'warn':'ok',f:after?Math.min(1,off/after):0,off:off,left:left,after:after};
  }
  function rkTrend(x){
    var s=el('span','rk-tr');
    if(x.delta>0){s.className+=' up';s.textContent='\u25b2 '+x.delta;s.title='Moved up from #'+x.from}
    else if(x.delta<0){s.className+=' dn';s.textContent='\u25bc '+(-x.delta);s.title='Moved down from #'+x.from}
    else{s.className+=' eq';s.textContent='\u2014';s.title='No rank change seen yet'}
    return s;
  }
  function rkPerkCell(n){
    var r=rkInfo(n),c=el('span','n c-perk');
    if(!r){c.textContent='\u2014';return c}
    c.append(el('span','pk',(+r.hearts)+' \u2665 \u00b7 XP '+(+r.xp).toFixed(2)+'\u00d7'),el('span','pk s',(+r.potion).toFixed(2)+'\u00d7 potion'+(r.slots!=null?' \u00b7 '+r.slots+' slots':'')));
    return c;
  }
  function rkRow(p){
    var x=p.rsmp,r=el('button','lb-row rk-row');r.type='button';r.setAttribute('role','row');
    var who=el('span','who'),nm=el('span','nm'),inc=rkInact(x);
    nm.append(el('b',null,p.n),p.stub?el('small','rkn',x.online?'Online now':'Offline'):rkSm(p),el('small','rk-ms '+inc.c,inc.t));
    who.append(sitWrap(p),nm);
    r.append(el('span','pos',x.rank),who,rkPerkCell(x.rank),el('span','n c-p',p.stub?'N/A':play(p.h)),el('span','rk-in c-in '+inc.c,inc.t),rkTrend(x));
    ['pointerenter','pointerdown','focus'].forEach(function(ev){r.addEventListener(ev,function(){window.RQ_prefetchSkin&&RQ_prefetchSkin(p.n,ev==='pointerenter')})});
    r.addEventListener('click',function(){openCard(p,r)});
    return r;
  }
  function rkRender(){
    if(!rkPl)return;
    var ok=!!(RANKED&&RANKED.available),all=RK.list,on=all.filter(function(p){return p.rsmp.online}).length;
    rkCt.textContent=ok?all.length:0;
    var risk=function(p){var i=rkInact(p.rsmp);return i.c==='warn'||i.c==='bad'};
    var list=all.filter(function(p){
      if(RK.f==='on'&&!p.rsmp.online)return false;
      if(RK.f==='risk'&&!risk(p))return false;
      return !RK.q||p.n.toLowerCase().indexOf(RK.q)>-1||('#'+p.rsmp.rank)===RK.q||String(p.rsmp.rank)===RK.q;
    });
    Object.keys(rkF).forEach(function(k){rkF[k].setAttribute('aria-selected',k===RK.f)});
    var I=RANKED.inactivity||{};
    rkMeta.textContent=(ok?all.length+(all.length===1?' ranked player':' ranked players')+' \u00b7 '+on+' online'+(I.enabled&&I.after_ms?' \u00b7 a rank is lost after '+rkDur(I.after_ms)+' offline':''):'Ranked SMP')+(staleNote?' \u00b7 '+staleNote:'');
    rkRowsEl.replaceChildren();
    var empty=!list.length;
    document.querySelector('#rk-table .lb-head').hidden=empty;
    rkEmpty.hidden=!empty;
    if(empty){
      rkEmpty.textContent=!ok?'Ranked data isn\u2019t available right now. The server needs RankedSMPX running with the ranked option on.':
        !all.length?'No ranked players yet.':RK.f==='on'?'No ranked player is online right now.':RK.f==='risk'?'Nobody is close to losing a rank.':'No ranked players found.';
      return;
    }
    list.forEach(function(p){rkRowsEl.append(rkRow(p))});
  }
  function rkSync(){
    var R=RANKED;
    if(!R||!R.available){RK.list=[];rkRender();return}
    var byU={},byN={};
    P.forEach(function(p){p.rsmp=null;if(p.uuid)byU[String(p.uuid).toLowerCase()]=p;byN[p.n.toLowerCase()]=p});
    var players=(R.players||[]).filter(function(x){return x&&x.rank>0});
    rkTrack(players);
    RK.list=players.sort(function(a,b){return a.rank-b.rank}).map(function(x){
      var p=byU[String(x.uuid).toLowerCase()]||byN[String(x.name).toLowerCase()];
      if(!p)p={n:x.name,uuid:x.uuid,elo:0,k:0,d:0,kd:0,h:0,bm:0,fj:0,rk:0,on:!!x.online,tiers:{},f:[],pos:'\u2013',stub:true};
      p.rsmp=x;return p;
    });
    rkRender();
  }
  function rkView(v){
    RK.view=v;
    if(rkOv)rkOv.hidden=v!=='info';
    if(rkPl)rkPl.hidden=v!=='players';
    if(rkTabInfo)rkTabInfo.setAttribute('aria-selected',v==='info');
    if(rkTabPl)rkTabPl.setAttribute('aria-selected',v==='players');
    if(v==='players')rkRender();
  }
  if(rkPl&&rkTabInfo&&rkTabPl){
    rkTabInfo.addEventListener('click',function(){rkView('info')});
    rkTabPl.addEventListener('click',function(){rkView('players')});
    Object.keys(rkF).forEach(function(k){rkF[k].addEventListener('click',function(){RK.f=k;rkRender()})});
    rkQ.addEventListener('input',function(){RK.q=rkQ.value.trim().toLowerCase().replace(/^#/,'');rkRender()});
  }
  // ---------- vanilla item icons (textures/atlas.png, built from the texture pack) ----------
  var TIERIMG=["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAZCAYAAADe1WXtAAABMElEQVR42mNU4mX/z4AEVJNdGRlIBLfn7kYxg4mBBoAR5tISex0GBgYGhp6DVxjwufz23F3eDAyMW5DF0PXSxKUs6AIwW2GgccbW/9ysbHC+shAfQ6CuPF5D6eNSGNAQ5mFgYGBgWB5ux8DAwMBw4+0XBgYGBgZedhYGaR4OFDGyXfr333/KXYoLfP75h+HGzy8DGKZvP31nYGBgYBDm42RgYGBguPr6M4pCZibcGQ2ml6D38RlCcpiiuxhnuDEyMLz++H0QpNNfv//g1cjMzEy6oZ+//ybgnt8DlKTef/iAIiEoIEBQM7oe2hbS7gU+KFVCgKIwyYZsuP8WpUCnbZjCbNmAVomFqYgy/Pr7D87/9J+ZYd+DV3irHPokfnRbV6G5/P///1vVUtx86F70AQDPCl2MLeIzLAAAAABJRU5ErkJggg==", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAZCAYAAADe1WXtAAABJklEQVR42s2VMWqEQBiFn7JiIdio2HkFm6TIthYpsthMnZwh4hXsPYQ3GBKxsV6QPYiihdaCk2qWjLK6S1Y3r9FB3+fz/4f5JcMwGH7p6f1Fwo06JUeBIWMF7fhNEAQAgDiOZ5OfkuMbgC++HoYBYRhy7wZJx4m5oihimqad147jgBAyC90mKZfnecI1z3MAgGmacF0XqqoiTdN/kPSSmqY5p35MTauqAgDYtg0AyLJMeFFRlIsQ7p1AZVm+GjL53ZF3UtO6rgEAlmUtgsYJH9P9vu/vD23b9u9QSRKPUcbYonnsmUC7rhMe6Lq+CBx7Vm2U9Pp5EEaC7/s3QyilwoG+7pbiX6EJFTpECBG2V1mWKIoCcyNn3ZpeO34ZY9/PH/vD5kffD0L4X5wJDoV3AAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAZCAYAAADe1WXtAAABL0lEQVR42mPUlGD4z4AE5CJ8GBlIBI9WbEExg4mBBoAR5tKdfWwMDAwMDO5Fvxjwufz5mi3ev/8wbIHx//5lYNgzEVUvTVzKgi4AczEMWGVu+c/LieCbaTIyNKey4jWUPi6FAVnLVgYGBgaGxxcg/MfHqxkYGBgYOAXVGUQ04hgYuPkYHu/JHQQuxQW+v78Jd/XAhOmT25A0JqMKif1HR8pQEzQz7hh/fv8Xw98/WAxlRgsIfIZgA8j6WbDZysDAwCCpyIbfEGYGhid3fg2C2P/5jZH6hr57+ZNyQ5nRAuLvPyIih4mAoW8eoUoIyhA2EF0PbQtp9wIflCqhP5B0QwrXoxbotHUprkpsThgDw+ffCP7lNwwM8w4z4K1y6ONSQtXv//8MW+UjfXzoXvQBAGmyWrCQNhTGAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAZCAYAAADe1WXtAAABPklEQVR42mNk0HL6z4AE3N24GBlIBDt3fUMxg4mBBoAFxvA5PJ2BgYGBYYttJl6X79z1zZuBgWELXODffwafozNgeungUnQXw8AWw9j/DDw8cL6ImQ6DRW82XkPp41IYCOfnh9D3NjEwMDAwrPz4kYGBgYFBkpWVwY6Li4GbiZ1h3vtX1HXp138/SXcpLvD892+4qwcmTN9egiRPYT1Islz8BtU1bKy4DXl76T8DMwsWQ5nRAgKfIegAXS9GmH64BnGxgBb+IoCRhZHh/aV/gyCd/vpNQOfv/6Qb+u32f8pdysjCjCLx/89fgprR9WAY+vroCxQJEXNRggai66FpRDG6F/igVAkaSY0kG3JjXj1KgU5bl+KqxHRyuxj+fP0O5395fIvhye6lDPiqHPq4lFD1y/D//1Z3d24fuhd9AHgXZCXIO/QMAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAZCAYAAADe1WXtAAABKElEQVR42mNkMBH5z4AE3G0sGBlIBDuPnEAxg4mBBoAFxjA8/QZiq+kJvC7feeSENwMDwxZkMZje86YidHApuq1wlymf/M8ghHA8t8VvBrXJH/EaSh+XwkANQx2EcRdCtTA0MTAwMDCoMKgwRDDkM/AycDOUM5QPApfiAncY7sBdTdcwZYTnqCl/IbFv/p6BgYGB4TuaQk48hpw/KQhh5DCjeZ/lH9GGYAYiTC8z9jA9f5Yf4mLjjwQj4zRU7cDG/sdPLNQ39N5tbioYihZRDH+YSIggXIae1UeV0b9M2EB0PQw3aJj43Qt8UKuETA3STZl+A6VAp22SgtmyczpqdcJQqM3A8OMvgv/wCwPDticM+Koc+iR+jIquH83l/xm2utta+NC96AMAcS9S/fj0pA8AAAAASUVORK5CYII=", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAZCAYAAADe1WXtAAABOElEQVR42s2VPUvDUBSGnzQ2pQHnCpm617WUjHUQbEH0P4hr8C/oLBncnAUH6SRuDi5SOgnNUoroqFMFoaD9iENza+8tSYg10XcJJ8l575NzyDmaRd1nQRXH1Egozx1KHjlSkCZID7gF4Jwtosg9d9gArkU8Zcwhd1JuKqRr6g1BLHTmVv0C6/PYwmaH40jTbEiF9o+CKx0AWqezeKMM9h4UTbg4+Q+kYXp5+qb+m5p2g9ptUgXgUqExIky6dPhkFP/5RkI6g3y4qUocJh14CN79tZrqP+n+uz6Id54kNH2e9Ffvfm6h0LPpM4pNVnOWTB+5kh6U2Y01VHNWblSeQviQ3naa0kooUUt8wCttaaCn+5uKUzy3LS0xC5sx03n8wYA3epErJ5vRt7zo7n2lDTcVx2xkPvq+AHN2Snm7o/wXAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAZCAYAAADe1WXtAAAAxUlEQVR42u2TPQ6CQBSEv4fKzyk8AZZeAKMNjSew1XgVW6OlnkCNlHgBS70LSgLBYpUICWqi0OA0Q97O7H7ZLPBXfSWOTfI8aDquAEQHL3lXLspqZZA2Hx/+UXmvq071TznQqyhvuNDaq2xHkmy3CtI8caFiD2J5mS2ZdLVUPhkrDwTkeX7PDYAtYALLXMcukTR9p8OzkVmYBiEIzCwdC0nn7X6Mu4vAhLlkOxs7rIB0Pfl+s9HiB3d60Y3P/v1fSOOv+uoGht80G6qHGbwAAAAASUVORK5CYII="],TIERCOL=['#b9c1c9','#ffb84d','#93dc5c','#4fe0cc','#8fcaf2','#c99cff','#ffd23a'];
  function rkSm(p){var q=document.createElement('small');q.className='rkn k'+p.rk;q.append(tIc(p.rk,.7),document.createTextNode(RN(p)));return q}
  var RUNES=['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAACbElEQVR4nO2dPY7iQBBGl587gMQFZgJCuAESRmKuSDon4AITQMZfYDIShASMGE4w7A2qVmpZb4P30k92234qqbpxm9YfmOl0+orydrvd6PjL5bLV6AAJzd6dpCgARgEwCoBRAIwCYBQA0y09QVVVYR+fMZ/Pw/z1ik+f5Rmv5AStVjxNKJ1HWAEwCoBRAIwCYBQAowAYBcCk84Csz5/NZuHxWR89Ho+zSwg5n89Fx1dVFebf399hfjqdwudT13X4AKwAGAXAKABGATAKgFEAjAJgin8PyPr80WgU5uv1OsxL1/szvr6+wvz9/b3R8a0AGAXAKABGATAKgFEAjAJgWtn7+R8fH+EJsvX81WoV5r+/v2G+WCzCPJuHZO8dZccfDocwHw6HYf75+RnmVgCMAmAUAKMAGAXAKABGATDdbB9uth6f9fFZn126D7jX6xUdn91fdv2lWAEwCoBRAIwCYBQAowAYBcCk7wVdr9eiAW63W5hnfXg2Tyjt0x+PR5jf7/cwfz6fReNbATAKgFEAjAJgFACjABgFwKTzgKzPLt2n2zTZPt9OpxPm2f1fLpcw73bjR2wFwCgARgEwCoBRAIwCYBQAky6mZ98LyvYB13Ud5vR7PdvtNswHg0GY73a7MD8ej34v6H9GATAKgFEAjAJgFACjAJj094Csz/75+Qnzfr8f5pvNJsyb/h+xrM9vGisARgEwCoBRAIwCYBQAowCY4k2wb29vRR/2nEwmYV66PyFjv98XHZ+t92dYATAKgFEAjAJgFACjABgFwDT7MZx/oHQeUUppH1+KFQCjABgFwCgARgEwCoBRAMxf+TqF2PagwesAAAAASUVORK5CYII=','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAADU0lEQVR4nO2du2sUURyF57UPxUd0k0Vhi7BgiI0GI9iHCFEQXFFBQcTCwtgFRIL4aI2FhTaChaRYjCha+sBWiwg2gegSOwlilH1nYzYz1//g/IolHIXztWfnzux8c+G+5o7vkXl6creDP0jw8aGLjR8EMD7zqurjAjYXfHVi05EAMhJARgLISAAZCSAjAWSiXguYLeVhOz4bd+Hxx0sHYR77uJkeGblrdGB+vjIPr/9Pgm/Riy+dnvoRqgFkJICMBJCRADISQEYCyEgAGbMNWz4xANvJ4yNpeHxmaB/Mkxi3s8NwA+er6zg3+iGJl4F5e6UC8yvlJsyff8X9BNUAMhJARgLISAAZCSAjAWQkgIw5H+CMdngQhDBvf1uEeS5fhPmG0VW5+vAjzGdO52EeGs9gtYn7CemgBnML1QAyEkBGAshIABkJICMBZCSATPTsVA6O90+URmABnaUFfAKHx+ObP5dgPjW3AvPCri0wD3z8jDXwcL4XJrgfcufoAC4grsH7qxpARgLISAAZCSAjAWQkgIwEkIl8D6+r8T38Gm+2eADmU3ffwRyf3fOKue0wdz7uZzx4X4P5hcN4vqB/dBDmmbZx/97+hrlqABkJICMBZCSAjASQkQAyEkAmChxeGpRp4nZuZxteN3Nvehzm9x/Nwzz28H5AzlzahDccevL5O8yvHxrExTtjuyMf56oBZCSAjASQkQAyEkBGAshIAJmoG+N1L3Vj3c4OrwDz9a19ML92eRTmM48/wNyPcT/h0pE9MC8M4dy18HzDcgX3I+IEvz+hGkBGAshIABkJICMBZCSAjASQMfcLujichQPaN4/thcf37cTzCY0aPv/spx8wnxwz1udb8wkOP4PNFs5vvP4F87nFrvYL+peRADISQEYCyEgAGQkgIwFkzP2CVn08nm0VUa3jdTkp4/2DybEczFv1FMyTwHjGXBbGsfH/E9fG5Xt4PkE1gIwEkJEAMhJARgLISAAZCSDT87d0z+2PYEM+ZYy335roh7nvGe1wo51uLN/3br9ZhvlajK//ZWVN3xH7n5EAMhJARgLISAAZCSAjAWR67gf0ytnhDGypp0PrGcF/ITG+N1xeaFPvgWoAGQkgIwFkJICMBJCRADISQOYvjvWvMbsOOvAAAAAASUVORK5CYII=','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAADT0lEQVR4nO2dS2sTURiG50wuEiFCveCljaZRkErAqiAFETcWiv6BUtxJKkGNq+rCX6AggoIWBZcu3At1oRasuHOhLoTU2MaCIVbEC8SkM3P8B+8nRHkV3mf7Zs6Z5MmB882cM+MCMuXpDR7lMPwNwhC38Hr2u+uzi74ImZ0LCaAjAWQkgIwEkJEAMhJAJt1vA/tPb4IT7XhdBI+vTR3BHRizdGsSb+Wz0Qt4/j3jL/rqzpe+6giNADISQEYCyEgAGQkgIwFkJICMWQccqGyG8+Qzpw7D40uDZdxBaE2jrf9IAtOlj29gvvdEEebOxTD/2uzA32d57if8ghoBZCSAjASQkQAyEkBGAshIABmzDojDLsx3FUZhvnPjPpgnDs/jP7Tfwty64D+8A9ch3uMGnq82jP7x+VtoBJCRADISQEYCyEgAGQkgIwFk0uXqALyeXZvE63YyRp0QhSmcr+H1+9UL12HujB0Et27UcP8eX+8f21LA/VcyMJ8P6vAENQLISAAZCSAjAWQkgIwEkJEAMukgwPNgZyhabOJ1N9Nnr8HcJ+tx7tdgHqZwnVE5dxPmQaoD48uXTsLcG+uGInx6GgFsJICMBJCRADISQEYCyEgAmXSU4OvZQYL3+e4eOgjzmYu4/atXHuH+jXU/+QJuPzb2D5yfOg7z+c/vYZ4x7ndkcZmgEcBGAshIABkJICMBZCSAjASQSWeN6+0+nYV5o4XvB5QGR2CepOZgPjCE+0+MQiGMcR3gMngenwlw3mqswjzuGucHU/HXkQAyEkBGAshIABkJICMBZMxnXo5U83B9+6HxEjz+6Ha8vj6J8PX82/dxnRAY64Kqk8dgvvBpCebe4f0HC3cXYd582NPzgv5lJICMBJCRADISQEYCyEgAGfN5Qbku/shKowXzB+/aMN+6Jw/z0fFhmI9tw/mzNp6nt+s/YO48rgOyHby/IQh6MNUIICMBZCSAjASQkQAyEkBGAsiYdcDLe/g9WcWJHJ4oO3zLITZuSUQp/Dwi5/FXCF0O5vWnK7j9xHg/wZOO3iP2PyMBZCSAjASQkQAyEkBGAsj0NYf9ExQn8LqjIDQ22hp4437G8uNv1N9AI4CMBJCRADISQEYCyEgAGQkg8wsVN6Xc207qvQAAAABJRU5ErkJggg==','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAADX0lEQVR4nO2dz0sUYRzG550fG7UuCqZUsJsGFWtGIER29FJR0SEMT0FaRAdBo3uduhZ0Dso6dKjwEqHQqYLSoCiotYMV5BK1KIqF7q7vvP0Hz3tYlqfg+Vyffeed2c+88J13Zt4xAZmW4XMO/sBl8QbCOs7rNRj/vn/X4A00l5DZuZAAOhJARgLISAAZCSAjAWTiRjew5exFWMfHnh56L5yEebGQh3nicAcujGD+IMzA/TfBOmy/MnGvoesIjQAyEkBGAshIABkJICMBZCSAjLeGzXrq/L5LJ2D7WoSn+0ODz4GwnsK82LUL5mlahfnn8i/cv92A+ezl6zCvvpmF/7FGABkJICMBZCSAjASQkQAyEkDGez9gU8ZzqRDj/MAOPJ8/0LET5gnuPXhWKcPcGc8hRnj/P754j9vjyxQvGgFkJICMBJCRADISQEYCyEgAmTh3fhhO2A9dG4UbqEe4EP5U/grzo+3dMDfG4v5T/Px/qfID5h+e4zq/rbsD9z90HOZh4uD/qxFARgLISAAZCSAjAWQkgIwEkIltkIM/cAY/15PgMj0Y2z8A8+nFeZhPnBmHeS3Az//nr5yG+dZCO8wX55dhHkT4jkVqMjDXCCAjAWQkgIwEkJEAMhJARgLIxKFdgT+4c/UWzI2nDr9dKsF8+xiu063nFYbNvXtgvpHi9stT72AeOHy/Y21uDuZx4Hk/Avcumo0EkJEAMhJARgLISAAZCSAThxbX8X2jp2BuLa5zF8r7YP795iOYxyk+R5z11PlP38I86sHvGRuH+28tFmC+NvkE5hoBZCSAjASQkQAyEkBGAshIABnvekG5kRFY6HceOQTb2xivu1n3zJf/vDEJ82TvbphHPbhOb813wnx1oQLz2sNpmK/PvNR6Qf8yEkBGAshIABkJICMBZCSAjHe9IOOZb1/6tgTz1OB1N9u6cB2+bXwQ5s7g/QtDfI6tfsF1fmJx+2qAj8+HRgAZCSAjAWQkgIwEkJEAMhJApuFv6WYO98MJfZfi545aBo/hDlL8Hq71fE84cfgQ/zyegrnz1PnVmdf6jtj/jASQkQAyEkBGAshIABkJINPwdUCjZPsPwusI61n/3xr8Hm+Il+0Mqq/wd76ajUYAGQkgIwFkJICMBJCRADISQOYvXK+stn3IvM0AAAAASUVORK5CYII=','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAADYElEQVR4nO2dT2sTQRyGd3Y3qWLVEJvYaG2w4kXwIpVCQRDFgyI9itBUBT3poRpLm/oHFAVBQSjqQRC0l178AoLQLxCVXsSCCLUltUJjBCFKsjvrN3jnEMqr8D7XNzMb8uzA/HZ2JsYjkx08ncAPGBz7Pu4/sTHM69U3BvewsTi+vthoJICMBJCRADISQEYCyEgAmbDTDvKHj8GJurEp2H6sMo0vELVhvLfYD3PraH+vfAV+f+vhMmG9+rajOkIjgIwEkJEAMhJARgLISAAZCSDjnMP2HjoB58lnJ27D9mE6wBeIIhgXC70wDxK8XjC0fxdu77gFq5/XYD5eGoF5c3kR/sYaAWQkgIwEkJEAMhJARgLISAAZ53pA5Jgodxk8z49ix/P8vt0wD2I8z4983L9x3GK2jd8big0ulZLUJnwBBxoBZCSAjASQkQAyEkBGAshIABnTM3QSTrQvTt2AHUQt7PDZ9FWYP375CuaTF0owtxbXCQ/n5nD/Y6O4/exrmNdWl2H+pHIZ5hoBZCSAjASQkQAyEkBGAshIAJnQNY+eX1yF+ZEB/H5+Kmk5vgK+B9oGP6/fXujD3bfx/oQt+QLMl9ZqMDf+ZpjbBC+5aASQkQAyEkBGAshIABkJICMBZEJjsYOdmRzMP67/gnm6gOuEO5NlmG/N7YF5bC3M71auwbzt2MfsR473gnxc5yQ+3v+gEUBGAshIABkJICMBZCSAjASQCQMfrwf8qNdhvi3bA/Nz5QrMU/FvmM9MOeqEPN5fMHDqDMxHjw/DfOnbCsxDi+uElmN/g0YAGQkgIwFkJICMBJCRADISQMZ5XlBmEO8fGD5/Hba3Ht7HOz9zC+bdOXzej4nxeoDrPKF9I3j/QeLhfdDvXjyAefR1QecF/ctIABkJICMBZCSAjASQkQAyzvOCUgF+7+Vn4zvMuzN4veDo+H2Yf5h9CvPEx3VAaQLXGcZx3lGQ/IH5QoRz/FaQRgAdCSAjAWQkgIwEkJEAMhJApuP/0k33H4AP3IMEOz546SbMd2QzMG80GjD3QrzP+P3zRzBPWbye0Vz5pP8R+5+RADISQEYCyEgAGQkgIwFkOq4DOqWriOsIz/G83jO4edDC+w+atS/U30AjgIwEkJEAMhJARgLISAAZCSDzF/bXsSmgeKshAAAAAElFTkSuQmCC','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAADV0lEQVR4nO2dvWtTURjG71faONdFUmzSJhrbyUXq4KDxa3CQRikKItJBRAU1iKiDo7hYMgiKUlyUimj8AxTEQaWKi1ptI34sFiGtk9A0uff4HzzvcCmPwvNbn9x7k/s7B8577rknvkemUjziUJ4Ne+DxLunCvJ1pw/zZ7LQPP7DKBMyLCwmgIwFkJICMBJCRADISQCZKe4KdGw/DcXyvC+Hxp09exheIYxi7KIH5QH49zM+dz8Lvv+xW4PHP5++nqiPUA8hIABkJICMBZCSAjASQkQAyZh2wt4Tn68+cuIRP4OP5+MDH4+z+Uj/M1w72wvxu/QHMd2yrwDw02mir9R3enw9LL2GdoB5ARgLISAAZCSAjAWQkgIwEkLGfBxjz+XGEx/lRjC+xuVKA+UJzGeZ3Jqdh/mPuF8x943lDfngA5mnbsHoAGQkgIwFkJICMBJCRADISQMbfNXQUzmdfOHURnmBkN1534/t4/f7ilw7Mxyf2wzww6owtw9vx8c5ogwG8Pd6GMq5jphq38Onx1cVqIwFkJICMBJCRADISQEYCyETZKAM/0AnwfH8mwe/xJsY4+tCxfTD3PLz+3xl1xuuPT2E+WrbWBeHnIV2Hnyf4HdzG1QPISAAZCSAjAWQkgIwEkJEAMpFzeJxeMN6z/fm1BfMkwOPkwDP2A3J4nB8Z378b4utXDx6AeeNRA+ZpUQ8gIwFkJICMBJCRADISQEYCyESxh8fZcYLn4xe+LcE8P4jf8zUeF3jjYxMwb841YT7z/gXMY2Pf0Wp1DObvZmdgbqEeQEYCyEgAGQkgIwFkJICMBJAx97zcswnvF1Q7buz7GeJxdi63Dub1+g18/hi3IWfUMWGE3y8YKudgPvXwJsw//X6l/YL+ZSSAjASQkQAyEkBGAshIABlzv6CVBO/r6TxjQh+XAV4Q4K9Qq52F+fVrdZj7AW5jhSIe53eMOsNa92ShHkBGAshIABkJICMBZCSAjASQSf1fusN9o7AQ6EnWwOOvXpmEebFYgvmTBl6/H/t4nH7v8W2Yt433pOdbb/Q/Yv8zEkBGAshIABkJICMBZCSATOo6IC0jfVthHRF6eD+jpIN/QjfzB+afF99S74F6ABkJICMBZCSAjASQkQAyEkDmL+N9r1jx05WgAAAAAElFTkSuQmCC','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAADK0lEQVR4nO2dPW/TUBiFfW23aYRIW6KSNkWVWJgYGVDpb2FGFTABYUKVEEgIkKALTPycDlVBVIgRWkRISxM+8tnEjn35B+cdPBwqnWc9sq/jx1e633EBmTsLix7lUcH7T3Kcv+n9cQWLKETILFxIAB0JICMBZCSAjASQkQAycdEb3Jqfh+34slFEo1aDeehxQ96H+BvKjfLPBR4+/8Dh6992O4X6EaoBZCSAjASQkQAyEkBGAshIABmzH3C3gtv59+sruACPR/RL1Sp+gAg3s31gDPgH+Pp7PoH5YZLCfHfSh+/nw3gCH0A1gIwEkJEAMhJARgLISAAZCSBj9gPC0GjHZ/j6Z0ffYO5bTZhv3diAeTrs4+s/7cO8O+zB/PnlqzCPoynMLVQDyEgAGQkgIwFkJICMBJCRADJuc+ECHM9+tFqHN5itVmD++ONn4wnweH0W4/xkOIY5/HGBPZ/wcHkJ5rk/D/PN9iHMVQPISAAZCSAjAWQkgIwEkJEAMnEZL48PfIrXxTiPHW5trMM87+F2/JP99zD3DpffWMb7D+olPCWSOTwfstf5DfPY6ImoBpCRADISQEYCyEgAGQkgIwFkYmM4Pggj48Qeh9u50xFetzPp/IJ5Ghr7hI1+jDPG+38mE5hPPV74lGXW/gSMagAZCSAjAWQkgIwEkJEAMhJAJjbXzWS4Hdw8aMH8XfcY5t8zY7w8m4F5bnxCT49w+T7H8x03Kxdhnln9JAPVADISQEYCyEgAGQkgIwFkJIBM/PIvPj9/6vCA+4OlVVjAcRu3syPjXM7tNXwekcvxhMbt5leYx8Y+6NQ4l/T1oA3znVGi84L+ZySAjASQkQAyEkBGAshIABnzvKAkx+P1p7P4+hdrV2B+kuB1Qy3j3M5auQTzxgre53wwwPdPAzwfMs61LuhMIwFkJICMBJCRADISQEYCyBT+L91rc3Owo+A8LmL7Ep5PmMnx+n1nfENfRjAOXvV/wHya447O7nik/xE7y0gAGQkgIwFkJICMBJCRADKF+wFFuW70IyysfcJRiKc8dk6H1HegGkBGAshIABkJICMBZCSAjASQ+QfjoryO0ujKigAAAABJRU5ErkJggg=='];
  function tIc(i,k){var m=document.createElement('img'),r=RUNES[i];m.className='tic';m.alt='';m.src=r||TIERIMG[i];m.style.width=((r?24:21)*(k||1))+'px';m.style.height=((r?24:25)*(k||1))+'px';return m}
  var AT=null,TIER_ICON=['wooden_sword','stone_sword','iron_sword','diamond_sword','netherite_sword','mace','dragon_head'];
  function mcPaint(s){
    if(!AT||!s.dataset.id)return;
    var pos=AT.icons[s.dataset.id];if(!pos)return;
    var z=+s.dataset.z||32;
    s.style.backgroundImage='url(assets/textures/atlas.png)';
    s.style.backgroundSize=(AT.cols*z)+'px '+(AT.rows*z)+'px';
    s.style.backgroundPosition='-'+(pos[0]*z)+'px -'+(pos[1]*z)+'px';
    s.classList.add('on');
  }
  function mci(id,z){var s=el('span','mci');z=z||32;s.dataset.id=id;s.dataset.z=z;s.style.width=s.style.height=z+'px';s.setAttribute('aria-hidden','true');mcPaint(s);return s}
  fetch('assets/textures/index.json').then(function(r){return r.ok?r.json():null}).then(function(j){if(j){AT=j;Array.prototype.forEach.call(document.querySelectorAll('.mci'),mcPaint)}}).catch(function(){});

  // ---------- helpers for the profile views (everything shown comes from the plugin's /api/stats) ----------
  var PF_RED=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pfCount(b,to,dec){
    if(PF_RED||!(to>0)||!window.requestAnimationFrame)return;
    var t0=0,d=700;b.textContent=dec?(0).toFixed(dec):'0';
    requestAnimationFrame(function f(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3),v=to*e;
      b.textContent=dec?v.toFixed(dec):fmt(Math.round(v));if(k<1)requestAnimationFrame(f)})}
  function ppHref(n){return '#player/'+encodeURIComponent(n)}
  function tierInfo(p){ // progress towards the next classification
    var nx=p.rk<5?LADDER[p.rk+1]:null,from=LADDER[p.rk][1];
    var pct=nx?Math.max(0,Math.min(1,(p.elo-from)/(nx[1]-from))):1;
    var text=nx?fmt(Math.max(0,nx[1]-p.elo))+' Elo to '+nx[0]:p.rk===5?'Top 2 players earn Combat Grandmaster':'Highest classification reached';
    return{nx:nx,pct:pct,text:text};
  }
  function formDots(f,n){
    var d=el('div','pf-dots');(f||[]).slice(0,n).forEach(function(x){var i=el('i',x[2]?'w':'l');i.title=(x[2]?'Win':'Loss')+' vs '+x[0];d.append(i)});return d}

  // ---------- quick card (opens from the leaderboard; "View full stats" goes to the player's own page) ----------
  var M=document.getElementById('pf-modal'),last=null;
  function pfCard(p){
    var col=COLORS[p.rk],ti=tierInfo(p);
    var tr=document.getElementById('pf-tier');tr.replaceChildren();tr.style.setProperty('--c',col);
    var bd=el('span','pf-tb');bd.append(tIc(p.rk,.8),document.createTextNode(RN(p)));
    var top=el('div','pf-trow');top.append(bd,el('span','pf-tn',ti.nx?'Next \u00b7 '+ti.nx[0]:p.rk===5?'Next \u00b7 Combat Grandmaster':'Top tier'));
    var bar=el('div','pf-tbar'),fill=el('i');bar.append(fill);
    var cap=el('div','pf-tcap');cap.append(el('span',null,ti.text),el('b',null,fmt(p.elo)+(ti.nx?' / '+fmt(ti.nx[1]):'')));
    tr.append(top,bar,cap);
    if(PF_RED)fill.style.width=Math.round(ti.pct*100)+'%';else{fill.style.width='0';requestAnimationFrame(function(){requestAnimationFrame(function(){fill.style.width=Math.round(ti.pct*100)+'%'})})}
    var es=document.getElementById('pf-ess');es.replaceChildren();
    function tile(label,val,icon){var c=el('div','pfc');c.append(el('span','pfl',label),mci(icon,24),el('b',null,val));return c}
    es.append(tile('Playtime',play(p.h),'clock'),tile('Blocks mined',fmt(p.bm),'diamond_pickaxe'));
    var rec=(p.f||[]).slice(0,5),w=rec.filter(function(f){return f[2]}).length;
    var fm=el('div','pfc pfc-form');fm.append(el('span','pfl','Recent form'),el('b',null,rec.length?w+'W \u00b7 '+(rec.length-w)+'L':'No fights'));
    if(rec.length)fm.append(formDots(rec,5));es.append(fm);
    document.getElementById('pf-full').href=ppHref(p.n);
  }
  function openCard(p,from){
    last=from;window.RQ_prefetchSkin&&RQ_prefetchSkin(p.n);
    document.getElementById('pf-av').replaceChildren(av(p.n));
    var tag=document.getElementById('pf-tag');tag.className='pf-tag k'+p.rk;tag.textContent='';tag.append(tIc(p.rk,.7),document.createTextNode(' '+RN(p)));
    document.getElementById('pf-name').textContent=p.n;
    var seen=document.getElementById('pf-seen');seen.replaceChildren();
    seen.append(el('i',p.on?'on':''),document.createTextNode(p.on?'Online now':'Offline'),el('span',null,'\u00b7 #'+p.pos+' on the leaderboard'));
    var st=document.getElementById('pf-stats');st.replaceChildren();
    [['Elo',p.elo,'gold',0],['K/D',p.kd,'',2],['Kills',p.k,'',0],['Deaths',p.d,'',0]].forEach(function(x){
      var c=el('div','pf-st '+x[2]),b=el('b',null,x[3]?(+x[1]).toFixed(x[3]):fmt(x[1]));pfCount(b,+x[1],x[3]);c.append(b,el('span',null,x[0]));st.append(c);
    });
    pfCard(p);
    M.hidden=false;document.body.style.overflow='hidden';
    document.getElementById('pf-full').focus({preventScroll:true});M.querySelector('.pf-card').scrollTop=0;
  }
  function closeCard(){M.hidden=true;document.body.style.overflow='';if(last&&last.offsetParent)last.focus()}
  document.getElementById('pf-x').addEventListener('click',closeCard);
  document.getElementById('pf-full').addEventListener('click',function(){document.body.style.overflow='';M.hidden=true});
  M.addEventListener('click',function(e){if(e.target===M)closeCard()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!M.hidden)closeCard()});
  window.addEventListener('hashchange',function(){if(!M.hidden){M.hidden=true;document.body.style.overflow=''}});

  // ---------- full player page: #player/<name> ----------
  var PP_SIG='',PP_TITLE=document.title;
  function ppName(){var h=location.hash;if(h.indexOf('#player/')!==0)return null;var n=h.slice(8);try{n=decodeURIComponent(n)}catch(e){}return n}
  function findP(n){n=String(n).toLowerCase();for(var i=0;i<P.length;i++)if(P[i].n.toLowerCase()===n)return P[i];return null}
  function dateLong(t){return t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'\u2014'}
  function rankOf(p,key){var n=1;P.forEach(function(x){if(x!==p&&x[key]>p[key])n++});return n}
  function ppStat(icon,label,val,sub){
    var c=el('div','pp-stat');c.append(mci(icon,32));
    var t=el('div','pp-stat-t');t.append(el('span','pp-stat-l',label),el('b',null,val));if(sub)t.append(el('small',null,sub));
    c.append(t);return c}
  function ppLadder(p){
    var ti=tierInfo(p),box=el('section','pp-sec glass pp-in');
    var h=el('div','pp-sec-h');h.append(el('h2',null,'Classification'),el('span','pp-muted',RN(p)));box.append(h);
    var pos=Math.min(LADDER.length-1,p.rk+(ti.nx?ti.pct:0));
    var lad=el('ol','pp-lad');lad.style.setProperty('--c',TIERCOL[p.rk]);
    LADDER.forEach(function(l,i){
      var li=el('li',i===p.rk?'now':i<p.rk?'done':'');li.style.setProperty('--c',TIERCOL[i]);
      var ib=el('span','ib');ib.append(tIc(i,2));
      li.append(ib,el('i','d'),el('span','nm',l[0].replace('Combat ','')));lad.append(li);
    });
    box.append(lad);
    var cap=el('div','pp-cap');cap.append(el('span',null,ti.text),el('b',null,fmt(p.elo)+(ti.nx?' / '+fmt(ti.nx[1]):'')+' Elo'));
    box.append(cap);
    requestAnimationFrame(function(){requestAnimationFrame(function(){lad.style.setProperty('--f',(pos/(LADDER.length-1)).toFixed(4))})});
    return box}
  function ppFights(p){
    var F=(p.f||[]).slice(0,20),box=el('section','pp-sec glass pp-in');
    var wins=F.filter(function(f){return f[2]}).length,losses=F.length-wins,net=0;
    F.forEach(function(f){net+=parseInt(f[3],10)||0});
    var h=el('div','pp-sec-h');h.append(el('h2',null,'Recent fights'),el('span','pp-muted',F.length?'Latest '+F.length+(F.length===1?' fight':' fights'):''));box.append(h);
    if(!F.length){
      var em=el('div','pp-empty');em.append(mci('iron_sword',48),el('b',null,'No PvP fights yet'),el('span',null,'Fights show up here after this player kills or dies to another player.'));
      box.append(em);return box}
    var sum=el('div','pp-sum');
    [['Wins',wins,'w'],['Losses',losses,'l'],['Win rate',Math.round(wins/F.length*100)+'%',''],['Net Elo',(net>0?'+':net<0?'\u2212':'')+Math.abs(net),net>0?'w':net<0?'l':'']].forEach(function(x){
      var c=el('div','pp-sum-c '+x[2]);c.append(el('b',null,x[1]),el('span',null,x[0]));sum.append(c)});
    box.append(sum);
    // Elo change per fight, oldest -> newest
    var max=1;F.forEach(function(f){max=Math.max(max,Math.abs(parseInt(f[3],10)||0))});
    var chart=el('div','pp-chart');chart.setAttribute('role','img');chart.setAttribute('aria-label','Elo change in each of the last '+F.length+' fights');
    F.slice().reverse().forEach(function(f){
      var v=parseInt(f[3],10)||0,col=el('div','pp-col'),t=el('div','pp-h t'),bt=el('div','pp-h b'),b=el('i',v>=0?'up':'dn');
      b.style.height=Math.max(8,Math.round(Math.abs(v)/max*100))+'%';(v>=0?t:bt).append(b);
      col.title=(f[2]?'Win':'Loss')+' vs '+f[0]+(f[3]?' ('+f[3]+' Elo)':'');col.append(t,bt);chart.append(col)});
    box.append(chart);
    var list=el('div','pp-fl');
    F.forEach(function(f,i){
      var o=findP(f[0]),r=el(o?'a':'div','pp-ft '+(f[2]?'win':'loss'));r.style.setProperty('--i',i);
      if(o)r.href=ppHref(o.n);
      var who=el('div','pp-ft-who'),t=el('div');
      t.append(el('b',null,f[0]),el('small',null,o?RN(o)+' \u00b7 '+fmt(o.elo)+' Elo':'Elo unknown'));
      who.append(av(f[0]),t);
      var res=el('div','pp-ft-res');res.append(el('em',null,f[2]?'WIN':'LOSS'));
      if(f[3])res.append(el('span',null,f[3].replace('-','\u2212')+' Elo'));
      var when=el('div','pp-ft-t',f[7]?timeAgo(f[7]):f[4]);when.title=f[4]+' '+f[5];
      r.append(who,res,when);list.append(r)});
    box.append(list);
    return box}
  function ppRender(){
    var n=ppName(),root=document.getElementById('pp-root');if(!root)return;
    if(n==null){PP_SIG='';document.title=PP_TITLE;return}
    var p=findP(n),sig=n.toLowerCase()+'|'+(p?[p.elo,p.k,p.d,p.bm,Math.floor(p.h*60),p.on?1:0,p.rk,(p.f||[]).length,(p.f&&p.f[0]&&p.f[0][7])||0,P.length].join(','):P.length?'none':'load');
    if(sig===PP_SIG)return;PP_SIG=sig;
    var page=el('div','pp');
    var back=el('a','pp-back');back.href='#leaderboard';back.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';back.append(el('span',null,'Activity'));
    page.append(back);
    if(!p){
      var box=el('div','pp-sec glass pp-empty pp-state');
      if(!P.length){box.append(mci('clock',48),el('b',null,'Loading player stats\u2026'),el('span',null,'Fetching the latest data from the server.'))}
      else{box.append(mci('barrier',48),el('b',null,'No player named \u201c'+n+'\u201d'),el('span',null,'The server has no stats for this name. Check the spelling or search for the player on the Activity page.'));
        var go=el('a','btn primary sm','Back to Activity');go.href='#leaderboard';box.append(go)}
      page.append(box);root.replaceChildren(page);document.title=(P.length?'Player not found':'Loading')+' \u00b7 Relique SMP';return}
    document.title=p.n+' \u00b7 Relique SMP';window.RQ_prefetchSkin&&RQ_prefetchSkin(p.n);
    var col=COLORS[p.rk];
    // hero
    var hero=el('header','pp-hero glass pp-in');hero.style.setProperty('--c',col);
    var face=el('div','pp-face');face.append(av(p.n));if(p.on)face.append(el('i','pp-dot'));
    var id=el('div','pp-id');id.append(el('h1',null,p.n));
    var chips=el('div','pp-chips');
    var cls=el('span','pp-chip pp-class');cls.append(tIc(p.rk,.8),document.createTextNode(RN(p)));
    var stt=el('span','pp-chip '+(p.on?'on':''));stt.append(el('i'),document.createTextNode(p.on?'Online now':'Offline'));
    chips.append(cls,stt);
    if(p.fj)chips.append(el('span','pp-chip','Joined '+dateLong(p.fj)));
    id.append(chips);
    var cp=el('button','pp-copy','Copy link');cp.type='button';
    cp.addEventListener('click',function(){
      var done=function(){cp.textContent='Link copied';setTimeout(function(){cp.textContent='Copy link'},1600)};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(location.href).then(done,done);else done()});
    id.append(cp);
    var elo=el('div','pp-elo');elo.append(mci('nether_star',44));
    var eb=el('b',null,fmt(p.elo));elo.append(eb,el('span',null,'Elo rating'),el('small',null,'#'+p.pos+' of '+P.length+' players'));
    pfCount(eb,p.elo,0);
    hero.append(face,id,elo);page.append(hero);
    // stats
    var g=el('div','pp-stats pp-in');
    g.append(
      ppStat('diamond_sword','Kills',fmt(p.k),'#'+rankOf(p,'k')+' in kills'),
      ppStat('bone','Deaths',fmt(p.d)),
      ppStat('totem_of_undying','K/D ratio',p.kd.toFixed(2),'#'+rankOf(p,'kd')+' in K/D'),
      ppStat('clock','Playtime',play(p.h),'#'+rankOf(p,'h')+' in playtime'),
      ppStat('diamond_pickaxe','Blocks mined',fmt(p.bm),'#'+rankOf(p,'bm')+' in blocks mined'),
      ppStat('recovery_compass','First joined',dateLong(p.fj),p.fj?timeAgo(p.fj):''));
    page.append(g,ppLadder(p),ppFights(p));
    root.replaceChildren(page);
    var lad=page.querySelector('.pp-lad'),nowT=lad&&lad.querySelector('.now');if(nowT)lad.scrollLeft=nowT.offsetLeft-(lad.clientWidth-nowT.offsetWidth)/2;
  }
  window.RQ_ppRender=ppRender;
  window.addEventListener('hashchange',function(){PP_SIG='';ppRender()});
  ppRender();
})();
