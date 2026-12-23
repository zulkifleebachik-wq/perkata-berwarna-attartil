/* Bacaan qari (kotak audio dilipat; ▶ membukanya): ▶ Dengar setiap ayat + Main berterusan + Mod Hafazan (1, 1–2, 1–2–3 …).
   Tanpa JS, butang ▶ ialah pautan terus ke fail MP3; kawalan Hafazan hanya muncul bila JS hidup. */
(function(){
  var d=document; d.documentElement.classList.add('qr-js');
  var au=new Audio(); au.preload='none';
  var cur=null, plan=null, step=0, gapT=null;
  var links=[].slice.call(d.querySelectorAll('section.ay a.qr-link'));
  function sec(a){return a.closest('section.ay');}
  function lang(){var e=d.getElementById('lg-en');return e&&e.checked?'en':'ms';}
  function mark(a,on){ if(!a)return; a.classList.toggle('qr-on',on); var s=sec(a); if(s) s.classList.toggle('qr-now',on); }
  function stopAll(){ d.documentElement.classList.remove('qr-focus'); clearTimeout(gapT); au.pause(); mark(cur,false); cur=null; plan=null; status(''); }
  function play(a,scroll){
    mark(cur,false); cur=a; mark(a,true);
    if(scroll){ try{ sec(a).scrollIntoView({behavior:'smooth',block:'start'}); }catch(x){} }
    au.src=a.href; var p=au.play(); if(p&&p.catch) p.catch(function(){ stopAll(); });
  }
  /* ---- kawalan Hafazan (dibina oleh JS) ---- */
  var bar=d.querySelector('.qr-bar'), hf, rep, st;
  if(bar){
    var css=d.createElement('style');
    css.textContent='.qr-hf{display:inline-flex;align-items:center;gap:6px;color:var(--ink);font-weight:600;cursor:pointer;min-height:32px}'+
      '.qr-hf input{width:20px;height:20px;accent-color:var(--gold)}.qr-rep{font:inherit;font-size:14px;color:var(--ink);background:transparent;border:1px solid var(--line);border-radius:8px;padding:3px 6px;min-height:32px}'+
      '.qr-js .num .qr-link.qr-on{color:var(--bg)}html.qr-focus section.ay:not(.qr-now){opacity:.35;transition:opacity .3s}html.qr-focus section.ay.qr-now .ms{font-size:1.18em;font-weight:700}html.qr-focus section.ay.qr-now .tr{font-size:1.08em}.qr-st{flex-basis:100%;font-weight:700;color:var(--gold)}.qr-st:empty{display:none}.qr-stop{font:inherit;font-size:14px;font-weight:700;color:var(--bg);background:var(--gold);border:0;border-radius:999px;padding:4px 12px;margin-left:8px;cursor:pointer;min-height:30px}';
    d.head.appendChild(css);
    var wrap=d.createElement('span'); wrap.style.cssText='display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px 10px';
    wrap.innerHTML='<label class="qr-hf"><input type="checkbox" id="qr-hf"> 🔁 <span class="lm">Hafazan &amp; faham makna</span><span class="le" lang="en">Memorise &amp; understand</span></label>'+
      '<select class="qr-rep" id="qr-rep" aria-label="Ulang setiap pusingan / Repeats per round">'+
      '<option value="1">1×</option><option value="2">2×</option><option value="3">3×</option><option value="5">5×</option></select>';
    var lab=bar.querySelector('.qr-auto'), box0=bar.querySelector('.qr-in')||bar; if(lab) lab.parentNode.insertBefore(wrap, lab.nextSibling); else box0.appendChild(wrap);
    st=d.createElement('span'); st.className='qr-st'; st.setAttribute('aria-live','polite');
    var sm=bar.querySelector('small'); if(sm) sm.parentNode.insertBefore(st, sm); else box0.appendChild(st);
    hf=d.getElementById('qr-hf'); rep=d.getElementById('qr-rep');
    try{ hf.checked=localStorage.getItem('pb-qr-hf')==='1'; rep.value=localStorage.getItem('pb-qr-rep')||'1';
      hf.addEventListener('change',function(){ try{localStorage.setItem('pb-qr-hf',hf.checked?'1':'0')}catch(x){} });
      rep.addEventListener('change',function(){ try{localStorage.setItem('pb-qr-rep',rep.value)}catch(x){} }); }catch(x){}
  }
  function num(a){ var m=/(\d{3})\.mp3$/.exec(a.href); return m?+m[1]:''; }
  function status(t){ if(!st) return; st.innerHTML=t; if(t){ var b=d.createElement('button'); b.type='button'; b.className='qr-stop';
      b.textContent=lang()==='en'?'■ Stop':'■ Berhenti'; b.onclick=stopAll; st.appendChild(b);} }
  function showRound(){
    var s=plan[step], en=lang()==='en';
    var r=(en?'Round ':'Pusingan ')+s.k+': '+(en?'verse':'ayat')+' '+num(links[s.from])+(s.k>1?'–'+num(links[s.from+s.k-1]):'')+
          (s.n>1?' · '+s.r+'/'+s.n:'');
    status('🔁 '+r);
  }
  function buildPlan(i){
    var n=+(rep&&rep.value||1), p=[];
    for(var k=1;i+k-1<links.length;k++) for(var r=1;r<=n;r++) p.push({from:i,k:k,r:r,n:n});
    return p;
  }
  var pos=0; // kedudukan dalam pusingan semasa
  function runStep(){ var s=plan[step]; showRound(); play(links[s.from+pos], pos===0 && s.r===1); }
  d.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a.qr-link'); if(!a) return;
    e.preventDefault();
    if(bar && 'open' in bar) bar.open=true;
    if(cur===a && !au.paused){ stopAll(); return; }
    stopAll();
    if(hf && hf.checked){ var i=links.indexOf(a); plan=buildPlan(i); step=0; pos=0; d.documentElement.classList.add('qr-focus'); runStep(); }
    else play(a,false);
  });
  au.addEventListener('ended',function(){
    if(plan){
      var s=plan[step]; pos++;
      if(pos<s.k){ play(links[s.from+pos], false); return; }
      pos=0; step++;
      if(step>=plan.length){ var en=lang()==='en'; stopAll(); status(''); return; }
      gapT=setTimeout(runStep, 900); return;
    }
    var a=cur, s2=a&&sec(a); mark(cur,false); cur=null;
    var box=d.getElementById('qr-auto'); if(!box||!box.checked||!s2) return;
    var j=links.indexOf(a); if(j>=0 && links[j+1]) play(links[j+1], true);
  });
  au.addEventListener('error',function(){ stopAll(); });
  try{ var k='pb-qr-auto', box=d.getElementById('qr-auto'); if(box){ box.checked=localStorage.getItem(k)==='1'; box.addEventListener('change',function(){ try{localStorage.setItem(k,box.checked?'1':'0')}catch(x){} }); } }catch(x){}
})();
