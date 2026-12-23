/* Bacaan qari (prototaip): ▶ Dengar setiap ayat + Main berterusan. Tanpa JS, butang ialah pautan terus ke fail MP3. */
(function(){
  var d=document; d.documentElement.classList.add('qr-js');
  var au=new Audio(); au.preload='none'; var cur=null;
  function sec(a){return a.closest('section.ay');}
  function stop(){ if(cur){cur.classList.remove('qr-on'); var s=sec(cur); if(s) s.classList.remove('qr-now');} cur=null; }
  function play(a){
    stop(); cur=a; a.classList.add('qr-on'); var s=sec(a); if(s) s.classList.add('qr-now');
    au.src=a.href; var p=au.play(); if(p&&p.catch) p.catch(function(){ stop(); });
  }
  d.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a.qr-link'); if(!a) return;
    e.preventDefault();
    if(cur===a && !au.paused){ au.pause(); stop(); return; }
    play(a);
  });
  au.addEventListener('ended',function(){
    var a=cur, s=a&&sec(a); stop();
    var box=d.getElementById('qr-auto'); if(!box||!box.checked||!s) return;
    var n=s.nextElementSibling; while(n && !(n.matches&&n.matches('section.ay'))) n=n.nextElementSibling;
    var b=n&&n.querySelector('a.qr-link'); if(!b) return;
    try{ n.scrollIntoView({behavior:'smooth',block:'start'}); }catch(x){}
    play(b);
  });
  au.addEventListener('error',function(){ stop(); });
  try{ var k='pb-qr-auto', box=d.getElementById('qr-auto'); if(box){ box.checked=localStorage.getItem(k)==='1'; box.addEventListener('change',function(){ try{localStorage.setItem(k,box.checked?'1':'0')}catch(x){} }); } }catch(x){}
})();
