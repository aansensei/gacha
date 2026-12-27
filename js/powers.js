(function () {
  "use strict";
  var rows = [
    ["fish-ascended","Fish premium","Fish sell for 25% more.",.25],
    ["ground-truth","Positive noise","Negative noise counts as positive.",1],
    ["cold-start","First sale","First sale today pays 50% more.",.5],
    ["gradient-descent","Gentle descent","Prices below 1 move halfway to 1.",.5],
    ["hallucination","Double vision","One sale in 20 pays double.",.05,1],
    ["early-stopping","Call back","Recall the previous buyer once per round.",1],
    ["job-application","Rejection letter","A daily rejection pays 150 Poseidonia.",150],
    ["sea-monster","Overtime","The tank runs for 18 hours.",18],
    ["ur-carp","Buy the dip","Falling groups sell for 5% more.",.05],
    ["ur-salmon","Repeat business","Add 2% of the previous sale.",.02],
    ["ur-tuna","Regular customer","Your most sold group pays 8% more.",.08],
    ["ur-anchovy","Wanted premium","Wanted fish get x2 instead of x1.25, above the cap.",2],
    ["ur-cod","Common cause","N cards sell for 20% more.",.2],
    ["ur-eel","Yesterday's counter","Use yesterday's rate if higher.",1],
    ["ur-pufferfish","High tide","Groups above 1.30 pay 8% more.",.08,1.3],
    ["ur-shark","Debt collector","Payments remove 5% more debt.",.05],
    ["ur-hammerhead","Variety crate","At most 3 copies per card pays 6% more.",.06,3],
    ["ur-swordfish","Quick cut","Quick sale pays 95%.",.95],
    ["ur-stingray","Bulk deal","50 or more cards pay 5% more.",.05,50],
    ["ur-manta-ray","Extra seat","The tank has seven places.",7],
    ["ur-clownfish","Fish disguise","Junk gets the fish price when higher.",1],
    ["ur-anglerfish","Persuasion","Ask for more succeeds 60% of the time.",.6],
    ["ur-goldfish","Forgotten order","Swap one order per day.",1],
    ["ur-betta","Welcome bonus","New cards pay 20 Poseidonia.",20],
    ["ur-catfish","Spare invention","Invent a random owned SR spare daily.",1],
    ["ur-sardine","Packed tight","Every 32 cards add 60 Poseidonia.",60,32],
    ["ur-mackerel","Fifth order","Every fifth finished order pays 400 more.",400,5],
    ["ur-trout","Uncommon premium","HN cards sell for 15% more.",.15],
    ["ur-bass","Lucky sale","Half of sales pay 8% more.",.5,.08],
    ["ur-halibut","Calm waters","Groups moving less than 5% pay 8% more.",.08,.05],
    ["ur-flounder","Price floor","No group price goes below 0.80.",.8],
    ["ur-seahorse","Three's company","Three or more copies of a card pay 10% more.",.1,3],
    ["ur-koi","Species expert","Eight different fish of a species add 20%.",.2,8],
    ["ur-piranha","First bite","First buyer pays 10% more.",.1],
    ["ur-barracuda","Helpful mark","See whether to sell or wait.",1],
    ["ur-tetra","Collection interest","Tank earns 1% per 20 unique cards, up to 50%.",.01,20,.5],
    ["ur-guppy","Lift the little one","Weakest tank card earns like the second best.",1],
    ["ur-perch","Secret percentage","Sales earn a daily secret 1% to 9%.",.01,9],
    ["ur-pike","Junk protection","Junk ignores a price fall.",1],
    ["ur-sturgeon","Four groups","Crates with all four groups earn 6% more.",.06],
    ["ur-herring","Comic relief","Jokes sell for 15% more.",.15],
    ["ur-snapper","Full shift","Finish three daily orders for 300 more.",300],
    ["ur-moonfish","Night shift","Hours after eight count 1.5 times.",8,1.5],
    ["ur-sunfish","Experience premium","1% per 100 cards sold, up to 10%.",.01,100,.1],
    ["ur-blobfish","Specialist","Single group crates pay 8% more.",.08],
    ["ur-lionfish","Triple order","One in ten orders pays triple.",.1,3],
    ["ur-flying-fish","Fast counter","Rate moves over 5% add 5% to exchanges.",.05,.05],
    ["ur-coelacanth","Rare premium","SR cards sell for 25% more.",.25]
  ];
  var table = Object.fromEntries(rows.map(function(r){return [r[0],{id:r[0],name:r[1],line:r[2],n:r.slice(3)}];}));
  var group = function(c){return !c.k?"CHAR":c.k==="meme"?"JOKE":/^(broken|mossy|limited|haunted)$/.test(c.k)?"JUNK":"FISH";};
  var groups=["JOKE","JUNK","FISH","CHAR"], G=function(){return window.AnGacha;};
  function day(){var d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);}
  function int(v,max){return Number.isFinite(v)?Math.max(0,Math.min(max||Number.MAX_SAFE_INTEGER,Math.floor(v))):0;}
  function clean(raw,own,by){
    raw=raw&&typeof raw==="object"?raw:{}; own=own||{}; by=by||{};
    var e={seed:int(raw.seed,4294967295)||Math.floor(Math.random()*4294967295)+1, sales:int(raw.sales), last:int(raw.last), saleDay:int(raw.saleDay), giftDay:int(raw.giftDay), catDay:int(raw.catDay), jobDay:int(raw.jobDay), jobs:int(raw.jobs,7), swap:int(raw.swap,3), orders:int(raw.orders), steps:int(raw.steps,1023), start:int(raw.start)||day(), tankAt:int(raw.tankAt)||Date.now(), tankBank:int(raw.tankBank), tank:[], groups:[], income:{}, earned:{}, guesses:[], pending:null};
    e.tank=Array.isArray(raw.tank)?Array.from(new Set(raw.tank.filter(function(id){return typeof id==="string"&&Object.prototype.hasOwnProperty.call(by,id)&&own[id]>0;}))).slice(0,own["ur-manta-ray"]?7:6):[];
    e.groups=groups.map(function(_,i){return int(raw.groups&&raw.groups[i]);});
    Object.keys(raw.income||{}).forEach(function(k){if(/^\d+$/.test(k)&&+k>=day()-6&&+k<=day())e.income[k]=int(raw.income[k]);});
    rows.forEach(function(r){var n=int(raw.earned&&raw.earned[r[0]]);if(n)e.earned[r[0]]=n;});
    function guess(x){return x&&Number.isInteger(x.d)&&x.d>=0&&x.d<=day()&&Number.isInteger(x.p)&&x.p>=5&&x.p<=95&&groups.includes(x.g)?{d:x.d,p:x.p,g:x.g,o:x.o===1?1:0}:null;}
    if(Array.isArray(raw.guesses))e.guesses=raw.guesses.slice(-100).map(guess).filter(Boolean);
    e.pending=guess(raw.pending);return e;
  }
  function state(s){s=s||G().state;if(!s.earn)s.earn=clean(null,s.own,G()&&G().by);return s.earn;}
  function has(id,s){return !!((s||G().state).own||{})[id];}
  function n(id,i,s){return has(id,s)?table[id].n[i||0]:0;}
  function random(seed,tag){var x=(seed|0)^0x9e3779b9;for(var i=0;i<tag.length;i++)x=Math.imul(x^tag.charCodeAt(i),16777619);x=Math.imul(x^x>>>16,0x45d9f3b);return ((x^x>>>16)>>>0)/4294967296;}
  function attribute(id,amount,s){var e=state(s);if(amount>0)e.earned[id]=(e.earned[id]||0)+Math.round(amount);}
  function income(amount,id,s,d){s=s||G().state;var e=state(s);amount=Math.max(0,Math.floor(amount));s.pos=(s.pos||0)+amount;d=d||day();e.income[d]=(e.income[d]||0)+amount;Object.keys(e.income).forEach(function(k){if(+k<d-6)delete e.income[k];});if(id)attribute(id,amount,s);return amount;}
  function daily(s){s=s||G().state;var e=state(s),d=day(),changed=false;
    if(has("job-application",s)&&e.giftDay<d){e.giftDay=d;income(n("job-application",0,s),"job-application",s);changed=true;}
    if(has("ur-catfish",s)&&e.catDay<d){var cards=G().pool.filter(function(c){return c.r===4&&s.own[c.id]>0;});if(cards.length){var c=cards[Math.floor(random(e.seed,"cat"+d)*cards.length)];s.own[c.id]++;e.catDay=d;changed=true;}}
    return changed;
  }
  function price(items,snap,noise,base,s,mode,mult){
    s=s||G().state;var e=state(s),d=snap.day,owned=Object.keys(s.own),ur=rows.filter(function(r){return has(r[0],s);}),species={},count=0,seen={},raw=0;
    owned.forEach(function(id){var c=G().by[id];if(c&&group(c)==="FISH")species[c.s]=(species[c.s]||0)+1;});
    items.forEach(function(it){count+=it.qty;seen[group(it.c||G().by[it.id])]=1;raw+=it.qty*base(it.c||G().by[it.id]);});
    function calc(enabled,detail){
      function v(id,i){return enabled.has(id)?table[id].n[i||0]:0;}
      var total=0, top=Math.max.apply(null,e.groups), groupCount=Object.keys(seen).length;
      items.forEach(function(it){var c=it.c||G().by[it.id],g=group(c),f=snap.factors[g],m=snap.moves[g],b=0;
        if(g==="JUNK"&&v("ur-pike"))f=Math.max(f,snap.prevFactors[g]);
        if(f<1)f+=(1-f)*v("gradient-descent");
        f=Math.max(f,v("ur-flounder"));
        if(g==="JUNK"&&v("ur-clownfish")){var fish=snap.factors.FISH;if(fish<1)fish+=(1-fish)*v("gradient-descent");f=Math.max(f,fish,v("ur-flounder"));}
        if(g==="FISH"&&c.s===snap.wanted.idx)f=v("ur-anchovy")?f*v("ur-anchovy"):Math.min(2,f*1.25);
        var z=noise(c);if(v("ground-truth"))z=1+Math.abs(z-1);
        if(g==="FISH")b+=v("fish-ascended");
        if(m<0)b+=v("ur-carp");
        if(top>0&&e.groups[groups.indexOf(g)]===top)b+=v("ur-tuna");
        if(c.r===1)b+=v("ur-cod");if(c.r===2)b+=v("ur-trout");if(c.r===4)b+=v("ur-coelacanth");
        if(snap.factors[g]>v("ur-pufferfish",1)&&v("ur-pufferfish"))b+=v("ur-pufferfish");
        if(Math.abs(m)<v("ur-halibut",1))b+=v("ur-halibut");
        if(it.qty>=v("ur-seahorse",1)&&v("ur-seahorse"))b+=v("ur-seahorse");
        if(g==="FISH"&&species[c.s]>=v("ur-koi",1)&&v("ur-koi"))b+=v("ur-koi");
        if(g==="JOKE")b+=v("ur-herring");
        total+=it.qty*Math.max(1,Math.round(detail[c.r]*f*z))*(1+b);
      });
      var b=Math.min(.3,enabled.size*.02);
      if(e.saleDay!==d)b+=v("cold-start");
      if(random(e.seed,"hall"+e.sales)<v("hallucination"))b+=v("hallucination",1);
      if(random(e.seed,"bass"+e.sales)<v("ur-bass"))b+=v("ur-bass",1);
      if(items.every(function(it){return it.qty<=v("ur-hammerhead",1);}))b+=v("ur-hammerhead");
      if(count>=v("ur-stingray",1))b+=v("ur-stingray");
      if(groupCount===4)b+=v("ur-sturgeon");if(groupCount===1)b+=v("ur-blobfish");
      b+=v("ur-perch")*(1+Math.floor(random(e.seed,"perch"+d)*v("ur-perch",1)));
      b+=Math.min(v("ur-sunfish",2),Math.floor(((s.market||{}).sold||0)/100)*v("ur-sunfish"));
      if(mode==="first")b+=v("ur-piranha");
      var scale=mode==="quick"?(v("ur-swordfish")||.9):(mult||1);
      var baseline=raw*(mode==="quick"?.9:(mult||1)),fixed=Math.floor(count/32)*v("ur-sardine")+Math.round(e.last*v("ur-salmon"));
      return Math.round(Math.min(baseline*2,total*(1+b)*scale)+fixed);
    }
    var detail=window.AnMarket.math.BASE_PRICE, enabled=new Set(), prev=calc(enabled,detail), baseline=prev, lines=[];
    ur.forEach(function(r){enabled.add(r[0]);var value=calc(enabled,detail);if(value!==prev)lines.push({id:r[0],amount:value-prev});prev=value;});
    return {value:prev,baseline:baseline,lines:lines,count:count,hits:["hallucination","ur-bass"].filter(function(id){return has(id,s)&&random(e.seed,(id==="hallucination"?"hall":"bass")+e.sales)<n(id,0,s);})};
  }
  function sale(items,result,s,d){s=s||G().state;var e=state(s);income(result.value,null,s,d);e.last=result.value;e.sales++;e.saleDay=d;items.forEach(function(it){e.groups[groups.indexOf(group(it.c||G().by[it.id]))]+=it.qty;});result.lines.forEach(function(l){attribute(l.id,l.amount,s);});}
  function rate(d,fn,s){var r=fn(d),p=fn(d-1);if(has("ur-eel",s))r=Math.max(r,p);if(Math.abs(fn(d)/p-1)>n("ur-flying-fish",1,s))r*=1+n("ur-flying-fish",0,s);return r;}
  function pace(s,r){var e=state(s),owed=Math.max(0,s.taken-s.paid),sum=Object.entries(e.income).reduce(function(a,p){return a+(+p[0]>=day()-6&&+p[0]<=day()?p[1]:0);},0),days=Math.min(7,Math.max(1,day()-e.start+1));return !owed?"":!sum?"At this pace: never. The bank likes you.":"At this pace: free of debt in about "+Math.max(1,Math.round(owed/(sum/days*r)))+" days.";}
  window.AnPowers={table:table,rows:rows,group:group,groups:groups,clean:clean,state:state,has:has,n:n,day:day,random:random,income:income,attribute:attribute,daily:daily,price:price,sale:sale,rate:rate,pace:pace};
})();
