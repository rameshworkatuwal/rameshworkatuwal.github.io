/* Countdown — progress drawn around the card's edge, full of motion:
   flowing energy inside the filled part, a comet head with a tail and sparks,
   racing glints, and two comets orbiting the whole card. */
(function(){
  var scene=document.querySelector('.countdown-scene');
  if(!scene) return;
  var NS='http://www.w3.org/2000/svg';
  function el(n,a,parent){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(parent)parent.appendChild(e);return e;}
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small=window.matchMedia&&matchMedia('(max-width: 600px)').matches;

  var svg=el('svg',{'class':'cd-edge','aria-hidden':'true'});
  var defs=el('defs',{},svg);
  function grad(id,stops){var g=el('linearGradient',{id:id,gradientUnits:'userSpaceOnUse',x1:'0',y1:'0',x2:'100',y2:'0'},defs);
    stops.forEach(function(s){el('stop',{offset:s[0],'stop-color':s[1]},g);});return g;}
  var gMain=grad('cdEdgeGrad',[['0','#1888e6'],['.3','#38e1ff'],['.55','#9d6eff'],['.8','#e072ff'],['1','#38e1ff']]);
  var gGlow=grad('cdEdgeGlowGrad',[['0','#38e1ff'],['.5','#9d6eff'],['1','#e072ff']]);
  var mask=el('mask',{id:'cdEdgeMask',maskUnits:'userSpaceOnUse'},defs);
  var maskPath=el('path',{'class':'cd-edge-maskpath',pathLength:'100'},mask);

  var P={}; // all paths share the same "d"
  function path(name,parent){var p=el('path',{'class':'cd-edge-'+name,pathLength:'100'},parent||svg);P[name]=p;return p;}
  path('track'); path('trackpulse');
  path('glow'); path('arc');
  var flowG=el('g',{mask:'url(#cdEdgeMask)'},svg); path('flow',flowG); path('flow2',flowG);
  // comet tail behind the progress head: widest + brightest near the head
  var TAIL=[[9,'t4'],[5,'t3'],[2.6,'t2'],[1.2,'t1']];
  TAIL.forEach(function(t){path(t[1]);});
  // racing glints along the filled part
  var GL=['g1','g2','g3']; GL.forEach(function(n){path(n);});
  // two orbiting comets (opposite directions), each a halo + tail + head
  var ORB=[{n:'oa',dir:1,speed:100/4200,len:14,col:'#38e1ff'},{n:'ob',dir:-1,speed:100/6100,len:10,col:'#e072ff'}];
  ORB.forEach(function(o){o.halo=path(o.n+'h');o.tail=path(o.n);o.head=el('circle',{'class':'cd-edge-ohead',r:'3.2',fill:o.col},svg);
    o.halo.style.stroke=o.col; o.tail.style.stroke=o.col; o.head.style.fill=o.col;});
  var rings=[el('circle',{'class':'cd-edge-ring',r:'6'},svg),el('circle',{'class':'cd-edge-ring',r:'6'},svg)];
  var halo=el('circle',{'class':'cd-edge-halo',r:'14'},svg);
  var tip=el('circle',{'class':'cd-edge-tip',r:'6'},svg);
  var sparks=[],NSP=small?12:22;
  for(var i=0;i<NSP;i++) sparks.push({e:el('circle',{'class':'cd-edge-spark',r:'2'},svg),life:0});
  scene.appendChild(svg);

  var W=0,H=0,total=0,O=9;
  function build(){
    var w=scene.clientWidth,h=scene.clientHeight;
    if(!w||!h||(w===W&&h===H)) return;
    W=w;H=h;
    var o=O, r=Math.max(0,(parseFloat(getComputedStyle(scene).borderTopLeftRadius)||36)-o);
    r=Math.min(r,(w-2*o)/2,(h-2*o)/2);
    var d='M'+(w/2)+' '+o+' H'+(w-o-r)+' A'+r+' '+r+' 0 0 1 '+(w-o)+' '+(o+r)+' V'+(h-o-r)+' A'+r+' '+r+' 0 0 1 '+(w-o-r)+' '+(h-o)+
          ' H'+(o+r)+' A'+r+' '+r+' 0 0 1 '+o+' '+(h-o-r)+' V'+(o+r)+' A'+r+' '+r+' 0 0 1 '+(o+r)+' '+o+' Z';
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    for(var k in P) P[k].setAttribute('d',d);
    maskPath.setAttribute('d',d);
    [gMain,gGlow].forEach(function(g){g.setAttribute('x2',String(w));});
    total=P.arc.getTotalLength();
  }
  build();
  if(window.ResizeObserver) new ResizeObserver(build).observe(scene); else window.addEventListener('resize',build);

  // a dash of length len (in %) ending at position end (in %), wraps around the closed path
  function seg(p,len,end){ p.style.strokeDasharray=len+' '+(100-len); p.style.strokeDashoffset=String(-(end-len)); }
  function pt(at){ at=((at%100)+100)%100; return P.arc.getPointAtLength(total*at/100); }

  var lastT=0,spawnAcc=0;
  function frame(now){
    build();
    var dt=lastT?Math.min(64,now-lastT):16; lastT=now;
    var p=parseFloat(scene.style.getPropertyValue('--cd-progress'))||0;
    p=Math.max(0,Math.min(100,p));
    var dash=p.toFixed(5)+' 100';
    P.arc.style.strokeDasharray=dash; P.glow.style.strokeDasharray=dash; maskPath.style.strokeDasharray=dash;
    var on=p>0.05;
    svg.classList.toggle('is-empty',!on);
    var head=pt(p);
    tip.setAttribute('cx',head.x); tip.setAttribute('cy',head.y);
    halo.setAttribute('cx',head.x); halo.setAttribute('cy',head.y);

    if(!reduce && total){
      var s=now/1000;
      // gradient colours flow around the card
      var ang=(s*40)%360, cx=W/2, cy=H/2;
      gMain.setAttribute('gradientTransform','rotate('+ang.toFixed(2)+' '+cx+' '+cy+')');
      // energy streaming inside the filled part
      P.flow.style.strokeDashoffset=String(-(s*9)%100);
      P.flow2.style.strokeDashoffset=String((-(s*15)-0.7)%100);
      // comet tail behind the head, gently breathing
      var br=1+0.25*Math.sin(s*5);
      TAIL.forEach(function(t){ var L=Math.min(p,t[0]*br); seg(P[t[1]],L.toFixed(3),p); });
      // three glints racing from start to head, staggered
      GL.forEach(function(n,i){
        var t=((now+i*700)%2100)/2100, e=1-Math.pow(1-t,3);
        seg(P[n],2.5,Math.max(2.5,p*e).toFixed(3));
        P[n].style.opacity=(t<.08?t/.08:(t>.8?(1-t)/.2:1)).toFixed(3);
      });
      // shockwave rings from the head
      rings.forEach(function(r,i){ var t=((now+i*600)%1200)/1200;
        r.setAttribute('cx',head.x); r.setAttribute('cy',head.y);
        r.setAttribute('r',(6+t*22).toFixed(2)); r.style.opacity=(0.85*(1-t)).toFixed(3); });
      // orbiting comets around the whole card
      ORB.forEach(function(o){
        var h=(o.dir*now*o.speed)%100; if(h<0)h+=100;
        if(o.dir>0){ seg(o.tail,o.len,h); seg(o.halo,o.len*0.7,h); }
        else { seg(o.tail,o.len,h+o.len); seg(o.halo,o.len*0.7,h+o.len*0.7); }
        var q=pt(h); o.head.setAttribute('cx',q.x); o.head.setAttribute('cy',q.y);
      });
      // sparks thrown off the head
      if(on){
        spawnAcc+=dt;
        var back=pt(p-0.4), tx=head.x-back.x, ty=head.y-back.y, tl=Math.hypot(tx,ty)||1; tx/=tl; ty/=tl;
        while(spawnAcc>(small?55:32)){
          spawnAcc-=(small?55:32);
          for(var j=0;j<sparks.length;j++){ var sp=sparks[j]; if(sp.life<=0){
            var spread=(Math.random()-.5)*2.2, sp2=0.08+Math.random()*0.16;
            sp.x=head.x; sp.y=head.y;
            sp.vx=(-tx*Math.cos(spread)+ty*Math.sin(spread))*sp2; // mostly backwards + sideways
            sp.vy=(-ty*Math.cos(spread)-tx*Math.sin(spread))*sp2;
            sp.max=sp.life=500+Math.random()*500; sp.e.setAttribute('class','cd-edge-spark'+(Math.random()<.5?' alt':'')); break; } }
        }
      }
      sparks.forEach(function(sp){
        if(sp.life<=0){ sp.e.style.opacity='0'; return; }
        sp.life-=dt; sp.x+=sp.vx*dt; sp.y+=sp.vy*dt; sp.vx*=0.985; sp.vy*=0.985;
        var k=Math.max(0,sp.life/sp.max);
        sp.e.setAttribute('cx',sp.x.toFixed(1)); sp.e.setAttribute('cy',sp.y.toFixed(1));
        sp.e.setAttribute('r',(0.6+2.2*k).toFixed(2)); sp.e.style.opacity=k.toFixed(3);
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
