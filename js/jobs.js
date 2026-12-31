(function(){
  "use strict";
  var G=window.AnGacha,P=window.AnPowers,M=window.AnMarket.math,host=null;
  var names=["Captain Coat Cat","Hedgie Fund","Eight-Paddle Gus","Chippy the Gull","Peer Reviewer\u00a0#2","The Intern Clam","Sardine Broker","Grandma Turtle","Auction Lobster","The Quiet Whale"];
  var lines=["The coat has pockets.","Diversify my lunch.","Eight hands. No bags.","Not for eating. Probably.","Minor revisions required.","My manager said so.","It is for the other two.","No receipt, no gossip.","Sell me something legal.","No questions, please."];
  var tiers=["","N","HN","R","SR","SSR","UR"],eligible=P.groups.filter(function(g){return G.pool.some(function(c){return c.r<=2&&P.group(c)===g;});});
  function make(d,i,swap){
    var x=P.random(d,"order"+i+":"+swap),g=eligible[Math.floor(P.random(d,"group"+i+":"+swap)*eligible.length)],buyer=Math.floor(P.random(d,"buyer"+i+":"+swap)*10),needs;
    if(i===0)needs=[{min:1,max:2,g:g,q:4+Math.floor(x*3)}];
    else if(i===1)needs=x<.5?[{min:3,max:3,q:3}]:[{min:3,max:3,q:2},{min:1,max:2,g:g,q:2}];
    else needs=x<.6?[{min:4,max:4,q:2+Math.floor(x*5)%2}]:[{min:5,max:5,q:1},{min:1,max:3,g:g,q:3}];
    if(swap&&buyer===make(d,i,0).buyer)buyer=(buyer+1)%10;return {i:i,buyer:buyer,needs:needs};
  }
  function pick(order,s,snap){
    var own=s.own,reserved={},picked={},price=0;
    if(s.market&&s.market.round)s.market.round.crate.forEach(function(it){reserved[it.id]=it.qty;});
    var candidates=G.pool.filter(function(c){return own[c.id]>1&&order.needs.some(function(n){return c.r>=n.min&&c.r<=n.max&&(!n.g||P.group(c)===n.g);});}).map(function(c){return {c:c,p:M.unitPrice(c,snap.day,snap.factors,snap.wanted.idx)};}).sort(function(a,b){return a.p-b.p||a.c.id.localeCompare(b.c.id);});
    for(var n of order.needs){var left=n.q;for(var it of candidates){var c=it.c;if(c.r<n.min||c.r>n.max||n.g&&P.group(c)!==n.g)continue;var take=Math.min(left,Math.max(0,own[c.id]-1-(reserved[c.id]||0)-(picked[c.id]||0)));if(take){picked[c.id]=(picked[c.id]||0)+take;price+=take*it.p;left-=take;}if(!left)break;}if(left)return null;}
    return {cards:picked,base:price};
  }
  function pay(o,p,s,d){var e=P.state(s),amount=p.base*2,extra={};
    if(P.random(e.seed,"order"+d+":"+o.i)<P.n("ur-lionfish",0,s))extra["ur-lionfish"]=amount*(P.n("ur-lionfish",1,s)-1);
    if(P.has("ur-mackerel",s)&&(e.orders+1)%P.n("ur-mackerel",1,s)===0)extra["ur-mackerel"]=P.n("ur-mackerel",0,s);
    if((e.jobs|(1<<o.i))===7&&P.has("ur-snapper",s))extra["ur-snapper"]=P.n("ur-snapper",0,s);
    return {amount:amount+Object.values(extra).reduce(function(a,b){return a+b;},0),extra:extra};
  }
  function dayJobs(s,d){var e=P.state(s);if(e.jobDay<d){e.jobDay=d;e.jobs=0;e.swap=0;}return e;}
  function settle(s,d){
    var e=P.state(s),p=e.pending;if(!p||p.d>=d)return false;
    p.o=Number(M.priceFactor(p.g,p.d+1)>M.priceFactor(p.g,p.d));P.income(score(p.p,p.o),null,s);e.guesses.push(p);e.guesses=e.guesses.slice(-100);e.pending=null;return true;
  }
  function score(p,o){return Math.floor(900*(1-Math.pow(p/100-o,2))+1e-8);}
  function forecastGroup(d){return P.groups[Math.floor(P.random(d,"forecast")*4)];}
  function desc(n){return n.q+" "+tiers[n.min]+(n.min!==n.max?" or "+tiers[n.max]:"")+(n.g?" "+n.g:"");}
  function calibration(e){
    if(e.guesses.length<10)return "<p>"+e.guesses.length+" / 10 answers for your calibration chart.</p>";
    var buckets=Array.from({length:5},function(_,i){return e.guesses.filter(function(p){return Math.min(4,Math.floor(p.p/20))===i;});}),dots=buckets.filter(function(b){return b.length;}).map(function(b){var x=b.reduce(function(a,v){return a+v.p;},0)/b.length,y=b.reduce(function(a,v){return a+v.o;},0)/b.length;return '<circle cx="'+(30+x*2.3)+'" cy="'+(145-y*115)+'" r="5"><title>'+x.toFixed(0)+'% prediction, '+Math.round(y*100)+'% happened</title></circle>';}).join("");
    return '<svg class="earn-calibration" viewBox="0 0 290 170" role="img" aria-label="Calibration of predicted probabilities and observed frequencies"><path d="M30 30V145H260M30 145L260 30" fill="none" stroke="#7396ad"/><g fill="#14385c">'+dots+'</g><text x="30" y="160">0%</text><text x="223" y="160">100%</text><text x="32" y="22">Happened</text><text x="125" y="160">Predicted</text></svg>';
  }
  function render(el){
    host=el;var s=G.state,d=M.localDay(),e=dayJobs(s,d),snap=M.daySnapshot(d),previews={};
    if(Number(settle(s,d))|Number(P.daily(s))){G.save();G.paint();}
    var cards=[0,1,2].map(function(i){var o=make(d,i,e.swap===i+1?1:0),p=pick(o,s,snap),done=e.jobs&(1<<i),amount=p?pay(o,p,s,d).amount:0;
      return '<article class="earn-order"><div class="earn-customer">'+AnMarket.buyerSvg(o.buyer,"calm")+'<div><h4>'+names[o.buyer]+'</h4><p>'+lines[o.buyer]+'</p></div></div><strong>'+["Easy","Middle","Hard"][i]+' | '+o.needs.map(desc).join(" + ")+'</strong><p>'+ (done?"Order finished.":p?"Ready. Pays "+G.num(amount)+" Poseidonia.":"Not enough spares.")+'</p><button class="mk-btn mk-btn-gold" data-order="'+i+'"'+(!p||done?" disabled":"")+'>'+(done?"Done":"Review order")+'</button>'+(P.has("ur-goldfish")&&!e.swap&&!done?'<button class="mk-btn" data-swap="'+i+'">Swap order</button>':"")+'<div data-preview="'+i+'"></div></article>';
    }).join("");
    var last=e.guesses[e.guesses.length-1],g=forecastGroup(d),pending=e.pending&&e.pending.d===d;
    el.innerHTML='<section class="mk-paper earn-jobs"><h3>Jobs</h3><p>Three customers. No interview.</p><div class="earn-orders">'+cards+'</div><section class="earn-forecast"><h3>The forecaster</h3><p>Will '+({JOKE:"Jokes",JUNK:"Junk",FISH:"Fish",CHAR:"Characters"}[g])+' be more expensive tomorrow?</p><p>Say exactly what you believe: an honest probability earns the most on average.</p>'+(last?'<p>Last answer: '+(last.o?"Yes":"No")+'. You earned '+score(last.p,last.o)+' Poseidonia.</p>':"")+(pending?'<strong>Signed: '+e.pending.p+'%. Back tomorrow.</strong>':'<label>Probability <output id="earnProb">50%</output><input id="earnRange" type="range" min="5" max="95" value="50" step="1"></label><button class="mk-btn mk-btn-gold" data-forecast>Sign forecast</button>')+calibration(e)+'</section></section>';
    el.oninput=function(ev){if(ev.target.id==="earnRange")el.querySelector("#earnProb").textContent=ev.target.value+"%";};
    el.onclick=function(ev){var b=ev.target.closest("button");if(!b)return;if(M.localDay()!==d){render(el);return;}
      if(b.hasAttribute("data-forecast")){if(!e.pending)e.pending={d:d,p:+el.querySelector("#earnRange").value,g:g};G.play("approve",0.7);}
      else if(b.hasAttribute("data-swap")){if(!e.swap){e.swap=+b.dataset.swap+1;}G.play("turn",0.7);}
      else if(b.hasAttribute("data-order")){var i=+b.dataset.order,o=make(d,i,e.swap===i+1?1:0),p=pick(o,s,snap);if(!p||e.jobs&(1<<i))return;previews[i]=JSON.stringify(p.cards);G.play("paper-in",0.7);el.querySelector('[data-preview="'+i+'"]').innerHTML='<p>'+Object.entries(p.cards).map(function(it){return it[1]+' x '+G.by[it[0]].n;}).join(", ")+'</p><button class="mk-btn" data-accept="'+i+'">Hand over spares</button>';return;}
      else if(b.hasAttribute("data-accept")){var i=+b.dataset.accept,o=make(d,i,e.swap===i+1?1:0),p=pick(o,s,snap);if(!p||e.jobs&(1<<i))return;if(previews[i]!==JSON.stringify(p.cards)){render(el);return;}var q=pay(o,p,s,d);Object.entries(p.cards).forEach(function(it){s.own[it[0]]-=it[1];});e.jobs|=1<<i;e.orders++;G.play("coins",0.8);P.income(q.amount,null,s);Object.entries(q.extra).forEach(function(it){P.attribute(it[0],it[1],s);});}
      else return;
      G.save();G.paint();if(window.AnExchange)AnExchange.refresh();render(el);
    };
  }
  function settleDay(){P.state();if(Number(settle(G.state,M.localDay()))|Number(P.daily(G.state))){G.save();G.paint();if(window.AnExchange)AnExchange.refresh();}}
  // The day's income is recomputed on any device, so arriving must not count as unsynced progress.
  function visit(){if(document.hidden)return;if(window.AnStorage)AnStorage.quietly(settleDay);else settleDay();}
  visit();G.save();document.addEventListener("visibilitychange",visit);if(window.addEventListener)window.addEventListener("focus",visit);
  window.AnJobs={render:render,make:make,pick:pick,pay:pay,score:score,settle:settle};
})();
