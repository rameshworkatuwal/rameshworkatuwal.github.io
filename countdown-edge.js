/* Countdown — progress drawn around the card's edge, with a comet tip and an orbiting light. */
(function(){
  var scene=document.querySelector('.countdown-scene');
  if(!scene) return;
  var NS='http://www.w3.org/2000/svg';
  function el(n,a){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);return e;}
  var svg=el('svg',{'class':'cd-edge','aria-hidden':'true'});
  var defs=el('defs',{});
  var g=el('linearGradient',{id:'cdEdgeGrad',gradientUnits:'userSpaceOnUse',x1:'0',y1:'0',x2:'100',y2:'0'});
  [['0','#1888e6'],['.45','#38e1ff'],['.8','#9d6eff'],['1','#e072ff']].forEach(function(s){g.appendChild(el('stop',{offset:s[0],'stop-color':s[1]}));});
  defs.appendChild(g); svg.appendChild(defs);
  var track=el('path',{'class':'cd-edge-track'});
  var orbit=el('path',{'class':'cd-edge-orbit',pathLength:'100'});
  var glow=el('path',{'class':'cd-edge-glow',pathLength:'100'});
  var arc=el('path',{'class':'cd-edge-arc',pathLength:'100'});
  var shine=el('path',{'class':'cd-edge-shine',pathLength:'100'});
  var halo=el('circle',{'class':'cd-edge-halo',r:'9'});
  var tip=el('circle',{'class':'cd-edge-tip',r:'4.5'});
  [track,orbit,glow,arc,shine,halo,tip].forEach(function(n){svg.appendChild(n);});
  scene.appendChild(svg);

  var W=0,H=0,total=0;
  function build(){
    var w=scene.clientWidth,h=scene.clientHeight;
    if(!w||!h||(w===W&&h===H)) return;
    W=w;H=h;
    var o=2; // inset so the stroke sits right on the border
    var r=Math.max(0,(parseFloat(getComputedStyle(scene).borderTopLeftRadius)||36)-o);
    r=Math.min(r,(w-2*o)/2,(h-2*o)/2);
    var d='M'+(w/2)+' '+o+' H'+(w-o-r)+' A'+r+' '+r+' 0 0 1 '+(w-o)+' '+(o+r)+' V'+(h-o-r)+' A'+r+' '+r+' 0 0 1 '+(w-o-r)+' '+(h-o)+
          ' H'+(o+r)+' A'+r+' '+r+' 0 0 1 '+o+' '+(h-o-r)+' V'+(o+r)+' A'+r+' '+r+' 0 0 1 '+(o+r)+' '+o+' Z';
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    [track,orbit,glow,arc,shine].forEach(function(p){p.setAttribute('d',d);});
    g.setAttribute('x2',String(w));
    total=arc.getTotalLength();
  }
  build();
  if(window.ResizeObserver) new ResizeObserver(build).observe(scene); else window.addEventListener('resize',build);

  var last=-1;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(){
    build();
    var p=parseFloat(scene.style.getPropertyValue('--cd-progress'))||0;
    p=Math.max(0,Math.min(100,p));
    if(Math.abs(p-last)>1e-5 && total){
      last=p;
      var dash=p.toFixed(5)+' 100';
      arc.style.strokeDasharray=dash; glow.style.strokeDasharray=dash;
      var pt=arc.getPointAtLength(total*p/100);
      tip.setAttribute('cx',pt.x); tip.setAttribute('cy',pt.y);
      halo.setAttribute('cx',pt.x); halo.setAttribute('cy',pt.y);
      svg.classList.toggle('is-empty',p<0.05);
    }
    // white glint races from the start of the edge up to the tip, every 2.6s
    if(!reduce){
      var t=(performance.now()%2600)/2600, e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
      shine.style.strokeDashoffset=(3-p*e).toFixed(3);
      shine.style.opacity=(t<.1?t/.1:(t>.85?(1-t)/.15:1)).toFixed(3);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
