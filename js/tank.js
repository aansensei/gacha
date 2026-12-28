(function(){
  "use strict";
  var G=window.AnGacha,P=window.AnPowers,R=[0,1,2,4,10,30,60],host=null,timer=0;
  function capacity(s){return P.n("ur-manta-ray",0,s)||6;}
  function hours(s){var e=P.state(s);return (P.n("sea-monster",0,s)||12)+(window.AnTune?AnTune.leaveHours(e.tank,s):0);}
  function rate(ids,s){
    var rates=ids.map(function(id){return R[G.by[id].r]*(window.AnTune?AnTune.tankCardMult(id,s):1);}).sort(function(a,b){return a-b;});
    if(rates.length>1&&P.has("ur-guppy",s))rates[0]=rates[rates.length-2];
    var sum=rates.reduce(function(a,b){return a+b;},0);
    var tetra=1+Math.min(P.n("ur-tetra",2,s),Math.floor(Object.keys(s.own).length/20)*P.n("ur-tetra",0,s));
    return sum*tetra*(window.AnTune?AnTune.tankTeamMult(ids,s):1);
  }
  function accrual(s,now){
    var e=P.state(s),capH=hours(s),h=Math.max(0,Math.min(capH,(now-e.tankAt)/3600000)),effective=h;
    if(P.has("ur-moonfish",s))effective+=Math.max(0,h-P.n("ur-moonfish",0,s))*(P.n("ur-moonfish",1,s)-1);
    return {amount:Math.floor(rate(e.tank,s)*effective),h:h,full:h>=capH};
  }
  function bank(s,now){var e=P.state(s);if(now<e.tankAt)return;
    var powerIds=["sea-monster","ur-manta-ray","ur-tetra","ur-guppy","ur-moonfish"],temp=Object.assign({},s,{own:Object.assign({},s.own),earn:Object.assign({},e)}),full=e.tank.slice();
    powerIds.forEach(function(id){delete temp.own[id];});
    function estimate(){temp.earn.tank=full.slice(0,capacity(temp));return accrual(temp,now).amount;}
    var old=estimate();
    powerIds.forEach(function(id){if(!P.has(id,s))return;temp.own[id]=s.own[id];var next=estimate();P.attribute(id,next-old,s);old=next;});
    e.tankBank+=accrual(s,now).amount;e.tankAt=now;
  }
  function change(ids,s,now){var e=P.state(s);bank(s,now);e.tank=Array.from(new Set(ids)).filter(function(id){return G.by[id]&&s.own[id]>0;}).slice(0,capacity(s));}
  function best(s){return Object.keys(s.own).filter(function(id){return G.by[id]&&s.own[id]>0;}).sort(function(a,b){return R[G.by[b].r]*(window.AnTune?AnTune.tankCardMult(b,s):1)-R[G.by[a].r]*(window.AnTune?AnTune.tankCardMult(a,s):1)||G.by[b].r-G.by[a].r;}).slice(0,capacity(s));}
  function collect(s,now){bank(s,now);var e=P.state(s),v=e.tankBank;e.tankBank=0;var sal=window.AnTune?AnTune.claimSalary(s,P.day()):0;return P.income(v+sal,null,s);}
  function picture(c){return c.art?'<img draggable="false" src="'+G.artUrl(c.id,"")+'" alt="">':G.art(c);}
  function update(){
    if(!host||host.hidden||!host.closest("dialog").open||document.hidden)return;
    var s=G.state,e=P.state(s),a=accrual(s,Date.now()),sal=window.AnTune?AnTune.salaryPending(s,P.day()):0,water=host.querySelector(".earn-water");
    if(!water)return;
    water.style.transform="scaleY("+(.74+.26*a.h/hours(s))+")";
    host.querySelector(".earn-aquarium").classList.toggle("is-full",a.full);
    host.querySelector("[data-tank-balance]").textContent=G.num(e.tankBank+a.amount+sal);
    host.querySelector("[data-tank-clock]").textContent=a.h.toFixed(1)+" / "+hours(s)+" hours"+(sal?" | incl. "+G.num(sal)+" salary":"");
  }
  function stop(){clearInterval(timer);timer=0;if(host)host.innerHTML="";host=null;}
  function render(el){
    stop();host=el;var s=G.state,e=P.state(s),owned=G.pool.filter(function(c){return s.own[c.id]>0;}).sort(function(a,b){return b.r-a.r;});
    var slots=Array.from({length:capacity(s)},function(_,i){var id=e.tank[i];return '<label>Place '+(i+1)+'<select data-tank-slot="'+i+'"><option value="">Empty</option>'+owned.map(function(c){var ep=window.AnTune?AnTune.epoch(c.id,s):0;return '<option value="'+c.id+'"'+(id===c.id?" selected":"")+(e.tank.includes(c.id)&&id!==c.id?" disabled":"")+'>'+G.tier[c.r]+' | '+c.n+(ep?' (E'+ep+')':'')+'</option>';}).join("")+'</select></label>';}).join("");
    var swimmers=e.tank.map(function(id,i){var c=G.by[id],g=P.group(c),ep=window.AnTune?AnTune.epoch(id,s):0,st=ep&&window.AnTune?'<span class="earn-swimmer-stars">'+AnTune.starSvg(ep,10)+'</span>':"";return '<button class="earn-swimmer '+g.toLowerCase()+'" data-swim="'+i+'" style="--i:'+i+';--x:'+(8+(i*29)%72)+'%;--y:'+(28+(i*13)%43)+'%" aria-label="'+c.n+(ep?', epoch '+ep:'')+'">'+picture(c)+st+'</button>';}).join("");
    host.innerHTML='<section class="earn-tank mk-paper"><div class="earn-top"><div><h3>The tank</h3><p>They work while you sleep. Suspicious.</p></div><div class="earn-meter"><b data-tank-balance>0</b> Poseidonia<br><small data-tank-clock></small></div></div><div class="earn-aquarium"><div class="earn-water"></div><div class="earn-light"></div><div class="earn-sand"></div><div class="earn-weeds"></div>'+Array.from({length:9},function(_,i){return '<i class="earn-bubble" style="--i:'+i+'"></i>';}).join("")+swimmers+'</div><div class="earn-actions"><button class="mk-btn mk-btn-gold" data-tank="collect">Collect</button><button class="mk-btn" data-tank="best">Best cards</button><strong>'+rate(e.tank,s).toFixed(1)+' per hour</strong></div><div class="earn-slots">'+slots+'</div></section>';
    host.onclick=function(ev){var b=ev.target.closest("[data-tank]"),fish=ev.target.closest("[data-swim]");if(fish){fish.classList.toggle("faces-you");G.play("poke-"+(1+Math.floor(Math.random()*3)),0.6);return;}if(!b)return;G.play(b.dataset.tank==="collect"?"coins":"land",0.75);if(b.dataset.tank==="collect")collect(s,Date.now());else change(best(s),s,Date.now());G.save();G.paint();if(window.AnExchange)AnExchange.refresh();render(el);};
    host.onchange=function(ev){if(!ev.target.matches("[data-tank-slot]"))return;var ids=e.tank.slice(),i=+ev.target.dataset.tankSlot;ids[i]=ev.target.value;G.play("land",0.6);change(ids,s,Date.now());G.save();render(el);};
    update();timer=setInterval(update,1000);
  }
  document.addEventListener("visibilitychange",function(){if(!host)return;host.classList.toggle("earn-paused",document.hidden);if(document.hidden){clearInterval(timer);timer=0;}else{update();if(!timer)timer=setInterval(update,1000);}});
  window.AnTank={render:render,stop:stop,hours:hours,rate:rate,accrual:accrual,bank:bank,change:change,best:best,collect:collect};
})();
