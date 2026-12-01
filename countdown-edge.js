/* Countdown — progress drawn around the card's edge.
   Calm, premium motion: a slowly flowing gradient, a soft light that glides
   along the filled part, and a glowing head that ripples once per real second. */
(function(){
  var scene=document.querySelector('.countdown-scene');
  if(!scene) return;
  var NS='http://www.w3.org/2000/svg';
  function el(n,a,parent){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(parent)parent.appendChild(e);return e;}
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  var svg=el('svg',{'class':'cd-edge','aria-hidden':'true'});
  var defs=el('defs',{},svg);
  var grad=el('linearGradient',{id:'cdEdgeGrad',gradientUnits:'userSpaceOnUse',x1:'0',y1:'0',x2:'100',y2:'0'},defs);
  [['0','#38e1ff'],['.5','#8f7bff'],['1','#38e1ff']].forEach(function(s){el('stop',{offset:s[0],'stop-color':s[1]},grad);});

  var P={};
  function path(name){var p=el('path',{'class':'cd-edge-'+name,pathLength:'100'},svg);P[name]=p;return p;}
  path('track'); path('glow'); path('arc');
  // a soft light gliding along the filled part: stacked segments give a smooth falloff
  var SWEEP=[['s1',1],['s2',.62],['s3',.3]]; SWEEP.forEach(function(s){path(s[0]);});
  var ripple=el('circle',{'class':'cd-edge-ripple',r:'5'},svg);
  var halo=el('circle',{'class':'cd-edge-halo',r:'11'},svg);
  var tip=el('circle',{'class':'cd-edge-tip',r:'4.5'},svg);
  scene.appendChild(svg);

  var W=0,H=0,total=0,O=7;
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
    grad.setAttribute('x2',String(w));
    total=P.arc.getTotalLength();
  }
  build();
  if(window.ResizeObserver) new ResizeObserver(build).observe(scene); else window.addEventListener('resize',build);

  function seg(p,len,end){ p.style.strokeDasharray=len+' '+(100-len); p.style.strokeDashoffset=String(-(end-len)); }
  function ease(t){ return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; }

  function frame(now){
    build();
    var p=parseFloat(scene.style.getPropertyValue('--cd-progress'))||0;
    p=Math.max(0,Math.min(100,p));
    var dash=p.toFixed(5)+' 100';
    P.arc.style.strokeDasharray=dash; P.glow.style.strokeDasharray=dash;
    svg.classList.toggle('is-empty',p<0.05);
    if(total){
      var head=P.arc.getPointAtLength(total*p/100);
      tip.setAttribute('cx',head.x); tip.setAttribute('cy',head.y);
      halo.setAttribute('cx',head.x); halo.setAttribute('cy',head.y);
      ripple.setAttribute('cx',head.x); ripple.setAttribute('cy',head.y);
    }
    if(!reduce){
      // gradient drifts slowly around the card (one turn every 18s)
      grad.setAttribute('gradientTransform','rotate('+((now/50)%360).toFixed(2)+' '+(W/2)+' '+(H/2)+')');
      // soft light glides from the start to the head every 3.2s, with a pause
      var c=(now%3600)/3600, t=Math.min(1,c/0.89), L=Math.min(10,p);
      var at=L+(p-L)*ease(t), fade=t<.12?t/.12:(t>.82?Math.max(0,(1-t)/.18):1);
      SWEEP.forEach(function(s){ var len=L*s[1]; seg(P[s[0]],len.toFixed(3),(at-(L-len)/2).toFixed(3)); P[s[0]].style.opacity=(fade*0.42).toFixed(3); });
      // one ripple per real second, in step with the seconds tile
      var ms=Date.now()%1000, rt=Math.min(1,ms/850);
      ripple.setAttribute('r',(5+rt*16).toFixed(2));
      ripple.style.opacity=((1-rt)*0.7).toFixed(3);
      halo.style.opacity=(0.55+0.45*Math.cos(ms/1000*Math.PI*2)*0.5+0.22).toFixed(3);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
