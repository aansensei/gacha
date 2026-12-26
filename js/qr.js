// QR Model 2, byte mode, error correction L.
(function(){
  "use strict";
  var blocks=[[1,26,19],[1,44,34],[1,70,55],[1,100,80],[1,134,108],[2,86,68],[2,98,78],[2,121,97],[2,146,116],[2,86,68,2,87,69],[4,101,81],[2,116,92,2,117,93],[4,133,107],[3,145,115,1,146,116],[5,109,87,1,110,88],[5,122,98,1,123,99],[1,135,107,5,136,108],[5,150,120,1,151,121],[3,141,113,4,142,114],[3,135,107,5,136,108],[4,144,116,4,145,117],[2,139,111,7,140,112],[4,151,121,5,152,122],[6,147,117,4,148,118],[8,132,106,4,133,107],[10,142,114,2,143,115],[8,152,122,4,153,123],[3,147,117,10,148,118],[7,146,116,7,147,117],[5,145,115,10,146,116],[13,145,115,3,146,116],[17,145,115],[17,145,115,1,146,116],[13,145,115,6,146,116],[12,151,121,7,152,122],[6,151,121,14,152,122],[17,152,122,4,153,123],[4,152,122,18,153,123],[20,147,117,4,148,118],[19,148,118,6,149,119]], align=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]];
  function matrix(text){
    var source=new TextEncoder().encode(text),version=0,layout=[],capacity=0;
    for(var v=1;v<=40;v++){
      var row=blocks[v-1],total=0,parts=[];
      for(var i=0;i<row.length;i+=3)for(var j=0;j<row[i];j++){parts.push([row[i+1],row[i+2]]);total+=row[i+2];}
      if(source.length*8+4+(v<10?8:16)<=total*8){version=v;layout=parts;capacity=total;break;}
    }
    if(!version)throw Error("Link too big for QR");
    var bits=[];
    function append(x,n){while(n--)bits.push((x>>>n)&1);}
    append(4,4);append(source.length,version<10?8:16);for(var b of source)append(b,8);
    append(0,Math.min(4,capacity*8-bits.length));while(bits.length%8)bits.push(0);
    var data=[];for(var i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce(function(a,b){return a*2+b;},0));
    for(var i=0;data.length<capacity;i++)data.push(i%2?17:236);
    function times(a,b){var r=0;while(b){if(b&1)r^=a;b>>=1;a<<=1;if(a&256)a^=285;}return r;}
    function ecc(d,n){var poly=[1],a=1;for(var i=0;i<n;i++){var next=Array(poly.length+1).fill(0);poly.forEach(function(x,j){next[j]^=x;next[j+1]^=times(x,a);});poly=next;a=times(a,2);}var rem=d.concat(Array(n).fill(0));for(var i=0;i<d.length;i++){var f=rem[i];for(var j=0;j<poly.length;j++)rem[i+j]^=times(f,poly[j]);}return rem.slice(d.length);}
    var payload=[],parity=[],at=0;layout.forEach(function(l){var d=data.slice(at,at+l[1]);at+=l[1];payload.push(d);parity.push(ecc(d,l[0]-l[1]));});
    var stream=[];for(var part of [payload,parity])for(var i=0;i<Math.max.apply(null,part.map(function(x){return x.length;}));i++)for(var block of part)if(i<block.length)stream.push(block[i]);
    var size=version*4+17,m=Array.from({length:size},function(){return Array(size).fill(-1);});
    function put(x,y,b){if(x>=0&&x<size&&y>=0&&y<size)m[y][x]=+!!b;}
    function finder(cx,cy){for(var y=-4;y<=4;y++)for(var x=-4;x<=4;x++){var d=Math.max(Math.abs(x),Math.abs(y));put(cx+x,cy+y,d!==2&&d!==4);}}
    finder(3,3);finder(size-4,3);finder(3,size-4);
    var centers=align[version-1];for(var x of centers)for(var y of centers){if(m[y][x]!==-1)continue;for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)put(x+dx,y+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
    for(var i=8;i<size-8;i++){if(m[6][i]<0)put(i,6,i%2===0);if(m[i][6]<0)put(6,i,i%2===0);}
    function bch(value,poly){var r=value;function len(x){return 32-Math.clz32(x);}while(len(r)>=len(poly))r^=poly<<(len(r)-len(poly));return r;}
    if(version>=7){var ver=(version<<12)|bch(version<<12,0x1f25);for(var i=0;i<18;i++){var b=(ver>>>i)&1,x=size-11+i%3,y=Math.floor(i/3);put(x,y,b);put(y,x,b);}}
    // L, mask 0. Format bits are repeated on opposite edges.
    var format=((8<<10)|bch(8<<10,0x537))^0x5412;
    for(var i=0;i<15;i++){var b=(format>>>i)&1;put(8,i<6?i:i<8?i+1:size-15+i,b);put(i<8?size-i-1:i===8?7:14-i,8,b);}
    put(8,size-8,1);
    var bit=0,up=true;
    for(var right=size-1;right>0;right-=2){if(right===6)right--;for(var k=0;k<size;k++){var y=up?size-1-k:k;for(var x=right;x>=right-1;x--){if(m[y][x]!==-1)continue;var b=bit<stream.length*8?(stream[bit>>3]>>>(7-bit%8))&1:0;bit++;put(x,y,b^((x+y)%2===0));}}up=!up;}
    return m;
  }
  function svg(text){var m=matrix(text),d="",size=m.length+8;for(var y=0;y<m.length;y++)for(var x=0;x<m.length;x++)if(m[y][x])d+="M"+(x+4)+" "+(y+4)+"h1v1h-1z";return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" role="img" aria-label="QR code of your save link" shape-rendering="crispEdges"><rect width="'+size+'" height="'+size+'" fill="white"/><path fill="#102e50" d="'+d+'"/></svg>';}
  window.AnQR={svg:svg,matrix:matrix};
})();
