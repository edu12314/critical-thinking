(function(){
  var C = window.COURSE || {chapters:[],quiz:[],sheet:[]};
  var root = document.getElementById('app');
  var barT = document.getElementById('barTitle');
  var barB = document.getElementById('barBack');
  /* ---------- svg icons (no emoji anywhere) ---------- */
  var ICO = {
    play:'<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6L19.5 12z"/></svg>',
    pause:'<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="7" y="5" width="3.6" height="14" rx="1.1"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.1"/></svg>',
    back:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 11.4A8 8 0 1 1 6 17.7"/><path d="M4 5.6v5.9h5.9"/></svg>',
    fwd:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.8 11.4A8 8 0 1 0 18 17.7"/><path d="M20 5.6v5.9h-5.9"/></svg>',
    vol:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>',
    volLow:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/></svg>',
    mute:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" fill="currentColor" stroke="none"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    full:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5V4h5.5M20 9.5V4h-5.5M4 14.5V20h5.5M20 14.5V20h-5.5"/></svg>',
    exitfull:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 4v5.5H4M14.5 4v5.5H20M9.5 20v-5.5H4M14.5 20v-5.5H20"/></svg>'
  };

  var drawer = document.getElementById('drawer');
  var scrim  = document.getElementById('scrim');
  var drNav  = document.getElementById('drNav');
  var esc = function(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
  var store = {
    get:function(k,d){ try{ var v=localStorage.getItem('ct_'+k); return v?JSON.parse(v):d; }catch(e){ return d; } },
    set:function(k,v){ try{ localStorage.setItem('ct_'+k, JSON.stringify(v)); }catch(e){} }
  };
  var isPaper = function(s){ return /^P\d$/.test(s||'') || s==='VOCAB'; };
  var fmt = function(t){
    t = Math.max(0, Math.floor(t||0));
    var h = Math.floor(t/3600), m = Math.floor((t%3600)/60), s = t%60;
    var mm = (h? String(m).padStart(2,'0') : String(m));
    return (h? h+':' : '') + mm + ':' + String(s).padStart(2,'0');
  };

  /* ---------- theme ---------- */
  var th = store.get('theme','dark');
  document.documentElement.setAttribute('data-theme', th);
  document.getElementById('themeBtn').addEventListener('click', function(){
    th = th==='dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', th);
    store.set('theme', th);
    var m = document.querySelector('meta[name=theme-color]');
    if(m) m.setAttribute('content', th==='dark' ? '#0c0e13' : '#f4f1ea');
  });

  /* ---------- drawer ---------- */
  var curView = 'home';
  function buildNav(active){
    curView = active;
    var read = store.get('read',{});
    var h = '<div class="dr-sec">المراجعة</div>';
    h += '<a class="dr-link'+(active==='home'?' on':'')+'" href="#/"><span class="n">&#9679;</span><span class="t">الرئيسية</span></a>';
    if (C.video && C.video.src)
      h += '<a class="dr-link'+(active==='video'?' on':'')+'" href="#/video"><span class="n">&#9654;</span><span class="t">فيديو الملخص</span></a>';
    h += '<a class="dr-link'+(active==='quiz'?' on':'')+'" href="#/quiz"><span class="n">&#10003;</span><span class="t">بنك الأسئلة</span></a>';
    h += '<a class="dr-link'+(active==='exam'?' on':'')+'" href="#/exam"><span class="n">&#9201;</span><span class="t">امتحان تجريبي</span></a>';
    h += '<a class="dr-link'+(active==='solve'?' on':'')+'" href="#/solve"><span class="n">&#9678;</span><span class="t">حل معايا</span></a>';
    h += '<a class="dr-link'+(active==='sheet'?' on':'')+'" href="#/sheet"><span class="n">&#9633;</span><span class="t">الورقة الأخيرة</span></a>';
    h += '<div class="dr-sec">الفصول</div>';
    C.chapters.forEach(function(c){
      var on = active==='ch'+c.id;
      h += '<a class="dr-link'+(on?' on':'')+'" href="#/ch/'+c.id+'">'+
           '<span class="n">'+c.id+'</span><span class="t">'+esc(c.ar)+'</span>'+
           (read[c.id]?'<span class="d">&#10003;</span>':'')+'</a>';
    });
    h += '<div class="dr-sec">التطبيق</div>';
    h += '<button type="button" class="dr-link dr-upd" id="drUpd"><span class="n">&#8595;</span>'+
         '<span class="t">حدّث التطبيق</span><span class="d" id="drUpdS"></span></button>';
    drNav.innerHTML = h;
  }

  /* ---------- app update ---------- */
  var updating = false;
  function updState(t){ var el=document.getElementById('drUpdS'); if(el) el.textContent = t||''; }
  function checkUpdate(manual){
    if(!('serviceWorker' in navigator)){ if(manual) updState('مش متاح هنا'); return; }
    var reg = null;
    if(manual) updState('...');
    navigator.serviceWorker.getRegistration().then(function(r){
      reg = r; if(!reg) return;
      return reg.update();
    }).then(function(){
      if(!reg) return;
      setTimeout(function(){
        if(reg.waiting || reg.installing){
          updState('جاري التحديث');
          if(reg.waiting) reg.waiting.postMessage({type:'SKIP_WAITING'});
        } else if(manual){
          updState('أنت على أحدث نسخة');
          setTimeout(function(){ updState(''); }, 4500);
        }
      }, 1400);
    }).catch(function(){ if(manual) updState(''); });
  }
  function openDrawer(v){
    drawer.classList.toggle('open', v);
    scrim.classList.toggle('on', v);
    drawer.setAttribute('aria-hidden', v ? 'false' : 'true');
    document.body.style.overflow = v ? 'hidden' : '';
  }
  /* ---------- swipe the drawer ---------- */
  (function(){
    var sx = 0, sy = 0, dx = 0, dir = null, dragging = false, t0 = 0, suppress = false, pid = null;
    function reset(){
      dragging = false; dx = 0; dir = null;
      drawer.style.transition = '';
      drawer.style.transform = '';
    }
    drawer.addEventListener('pointerdown', function(e){
      if(!drawer.classList.contains('open')) return;
      sx = e.clientX; sy = e.clientY; dx = 0; dir = null; t0 = Date.now();
      dragging = true; pid = e.pointerId;
      drawer.style.transition = 'none';
      try{ drawer.setPointerCapture(pid); }catch(err){}
    });
    drawer.addEventListener('pointermove', function(e){
      if(!dragging) return;
      var mx = e.clientX - sx, my = e.clientY - sy;
      if(!dir){
        if(Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        dir = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      }
      if(dir !== 'x') return;
      dx = Math.max(0, mx);
      if(dx > 6) suppress = true;
      drawer.style.transform = 'translateX(' + dx + 'px)';
    });
    function end(){
      if(!dragging) return;
      var w = drawer.offsetWidth || 300;
      var fast = (Date.now() - t0) < 320 && dx > 34;
      var shouldClose = dx > Math.min(96, w * 0.32) || fast;
      try{ drawer.releasePointerCapture(pid); }catch(err){}
      reset();
      if(shouldClose){ openDrawer(false); setTimeout(function(){ suppress = false; }, 350); }
      else setTimeout(function(){ suppress = false; }, 60);
    }
    drawer.addEventListener('pointerup', end);
    drawer.addEventListener('pointercancel', end);
    drawer.addEventListener('click', function(e){
      if(suppress){ suppress = false; e.preventDefault(); e.stopPropagation(); }
    }, true);

    /* pull in from the right edge */
    var ex = 0, ey = 0, edge = false;
    document.addEventListener('pointerdown', function(e){
      edge = false;
      if(drawer.classList.contains('open')) return;
      if(e.target.closest('#drawer') || e.target.closest('#menuBtn')) return;
      if(e.clientX < window.innerWidth - 28) return;
      edge = true; ex = e.clientX; ey = e.clientY;
    }, true);
    document.addEventListener('pointermove', function(e){
      if(!edge) return;
      var mx = e.clientX - ex, my = e.clientY - ey;
      if(mx < -48 && Math.abs(mx) > Math.abs(my) * 1.6){ edge = false; openDrawer(true); }
    }, true);
    document.addEventListener('pointerup', function(){ edge = false; }, true);
    document.addEventListener('pointercancel', function(){ edge = false; }, true);
  })();

  var drQ = document.getElementById('drQ');
  if(drQ){
    drQ.addEventListener('input', function(){ runSearch(drQ.value); });
    drQ.addEventListener('search', function(){ if(!drQ.value) buildNav(curView); });
  }
  document.getElementById('menuBtn').addEventListener('click', function(){ openDrawer(true); });
  scrim.addEventListener('click', function(){ openDrawer(false); });
  drNav.addEventListener('click', function(e){
    if(e.target.closest('#drUpd')){ e.preventDefault(); checkUpdate(true); return; }
    var a = e.target.closest('.dr-link');
    if(a && a.getAttribute('data-s')){ qSearch = a.getAttribute('data-s'); if(drQ){ drQ.value=''; } }
    if(a) openDrawer(false);
  });

  /* ---------- install ---------- */
  var deferred = null;
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  function syncInstall(){
    document.querySelectorAll('.js-install').forEach(function(el){ el.hidden = !!standalone; });
    document.querySelectorAll('.js-appbox').forEach(function(el){ el.hidden = !!standalone; });
  }
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault(); deferred = e; syncInstall();
  });
  window.addEventListener('appinstalled', function(){ deferred = null; syncInstall(); });
  document.addEventListener('click', function(e){
    var b = e.target.closest('.js-install'); if(!b) return;
    e.preventDefault();
    if (deferred){
      deferred.prompt();
      deferred.userChoice.then(function(){ deferred = null; syncInstall(); });
      return;
    }
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    alert(ios
      ? 'اضغط زر المشاركة تحت، وبعدين "إضافة إلى الشاشة الرئيسية".'
      : 'من قائمة المتصفح (النقط التلاتة) اختار "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".');
  });
  syncInstall();

  /* ---------- blocks ---------- */
  function blockHTML(b){
    switch(b.t){
      case 'h2':
        return '<div class="blk"><h2>'+esc(b.ar||'')+(b.en?'<span class="en-s">'+esc(b.en)+'</span>':'')+'</h2></div>';
      case 'def':
        return '<div class="def"><span class="term">'+esc(b.term)+'</span><div class="body">'+b.body+'</div></div>';
      case 'note':
        return '<div class="note">'+b.body+'</div>';
      case 'p':
        return '<p style="margin:0 0 14px;font-size:15.5px;line-height:1.75;color:var(--fg-2)">'+b.body+'</p>';
      case 'list':
        return '<ul class="lst">'+b.items.map(function(i){return '<li>'+i+'</li>';}).join('')+'</ul>';
      case 'numlist':
        return '<ul class="lst num">'+b.items.map(function(i){return '<li>'+i+'</li>';}).join('')+'</ul>';
      case 'table':
        return '<div class="tw"><table><thead><tr>'+b.head.map(function(h){return '<th>'+h+'</th>';}).join('')+'</tr></thead><tbody>'+
          b.rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>';}).join('')+'</tr>';}).join('')+
          '</tbody></table></div>';
      case 'split':
        return '<div class="split">'+b.cols.map(function(c){
          return '<div><h4>'+esc(c.h)+'</h4><ul>'+c.items.map(function(i){return '<li>'+i+'</li>';}).join('')+'</ul></div>';
        }).join('')+'</div>';
      case 'img':
        return '<figure class="fig"><div class="fig-in">'+b.svg+'</div>'+(b.cap?'<figcaption>'+b.cap+'</figcaption>':'')+'</figure>';
      default: return '';
    }
  }

  /* ---------- home ---------- */
  function home(){
    var read = store.get('read',{});
    var V = C.video;
    var done = C.chapters.filter(function(c){ return read[c.id]; }).length;
    var h = '<div class="hero">'+
      '<p class="eyebrow">Critical Thinking · Final</p>'+
      '<h1>كل المادة في مكان واحد</h1>'+
      '<div class="meta"><span class="pill">7 فصول</span><span class="pill">'+C.quiz.length+' سؤال</span>'+
      (V && V.src ? '<span class="pill">فيديو '+esc((V.len||'').replace(' دقيقة',''))+' د</span>' : '')+'</div>'+
    '</div>';

    h += '<div class="grid two" style="margin-bottom:12px">'+
      '<a class="card feat" href="#/quiz"><span class="n">QUESTION BANK</span><h3>بنك الأسئلة</h3><p class="sub">'+C.quiz.length+' questions · with answers</p></a>'+
      '<a class="card feat" href="#/sheet"><span class="n">LAST SHEET</span><h3>الورقة الأخيرة</h3><p class="sub">everything to memorise · one page</p></a>'+
    '</div>';
    h += '<a class="card feat wide" href="#/exam" style="margin-bottom:12px"><span class="n">MOCK EXAM</span>'+
         '<h3>امتحان تجريبي</h3><p class="sub">20 random questions · timed · score at the end</p></a>';
    if (V && V.src){
      h += '<a class="card feat wide" href="#/video"><span class="n">WATCH</span><h3>فيديو الملخص</h3>'+
        '<p class="sub">'+esc(V.len||'')+' · seven chapters</p></a>';
    }

    if(!standalone) h += '<div class="appbox js-appbox">'+
      '<div class="phone"><span class="notch"></span><img src="assets/app-shot.png" alt="الموقع زي ما بيبان على الموبايل"></div>'+
      '<div class="apptxt">'+
        '<p class="eyebrow">APP</p>'+
        '<h3>نزّله على شاشتك</h3>'+
        '<p class="sub">يفتح زي أي تطبيق من غير شريط المتصفح، ويفتح من غير نت بعد أول مرة.</p>'+
        '<button class="btn js-install">حمّل التطبيق</button>'+
      '</div>'+
    '</div>';

    h += '<div class="prog"><div class="prog-bar"><i style="width:'+(done/C.chapters.length*100)+'%"></i></div>'+
         '<span class="prog-n" dir="ltr">'+done+' / '+C.chapters.length+'</span></div>';

    h += '<p class="eyebrow" style="margin:22px 0 14px">Chapters</p><div class="grid">';
    C.chapters.forEach(function(c){
      h += '<a class="card" href="#/ch/'+c.id+'" data-read="'+(read[c.id]?1:0)+'">'+
        '<span class="done">&#10003;</span>'+
        '<span class="n">CHAPTER '+String(c.id).padStart(2,'0')+'</span>'+
        '<h3>'+esc(c.ar)+'</h3><p class="sub">'+esc(c.en)+'</p></a>';
    });
    h += '</div>';
    h += '<div class="credit"><span class="by">Made By Eto.Edu - Mohammed Saad</span><span class="cr">© 2026 جميع الحقوق محفوظة</span></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>التفكير النقدي</b>';
    barB.classList.add('hide');
    buildNav('home');
  }

  /* ---------- chapter ---------- */
  function chapter(id){
    var i = C.chapters.findIndex(function(c){return String(c.id)===String(id);});
    if(i<0){ root.innerHTML='<div class="center">الفصل مش موجود</div>'; return; }
    var c = C.chapters[i];
    var read = store.get('read',{});
    var h = '<div class="chead"><span class="kicker">Chapter '+String(c.id).padStart(2,'0')+'</span>'+
      '<h1>'+esc(c.ar)+'</h1><p class="en-t">'+esc(c.en)+'</p></div>';
    var F = (C.figs || {})[String(c.id)];
    if (F) h += '<figure class="fig"><div class="fig-in">'+F.svg+'</div><figcaption>'+esc(F.cap)+'</figcaption></figure>';
    h += c.blocks.map(blockHTML).join('');
    h += '<button class="readbtn" id="readBtn" data-on="'+(read[c.id]?1:0)+'">'+(read[c.id]?'&#10003; خلصت الفصل':'علّمه كمقروء')+'</button>';
    var qn = C.quiz.filter(function(q){ return String(q.ch)===String(c.id); }).length;
    if(qn) h += '<a class="qlink" href="#/quiz" data-ch="'+c.id+'">حل أسئلة الفصل ده <span dir="ltr">('+qn+')</span></a>';
    h += '<div class="pnav">';
    if(i>0) h += '<a href="#/ch/'+C.chapters[i-1].id+'"><span class="lbl">السابق</span><span class="tt">'+esc(C.chapters[i-1].ar)+'</span></a>';
    if(i<C.chapters.length-1) h += '<a class="next" href="#/ch/'+C.chapters[i+1].id+'"><span class="lbl">التالي</span><span class="tt">'+esc(C.chapters[i+1].ar)+'</span></a>';
    else h += '<a class="next" href="#/quiz"><span class="lbl">التالي</span><span class="tt">بنك الأسئلة</span></a>';
    h += '</div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>'+esc(c.ar)+'</b>';
    barB.classList.remove('hide');
    buildNav('ch'+c.id);
    var rb = document.getElementById('readBtn');
    rb.addEventListener('click', function(){
      var r = store.get('read',{});
      r[c.id] = !r[c.id];
      store.set('read', r);
      rb.setAttribute('data-on', r[c.id]?1:0);
      rb.innerHTML = r[c.id]?'&#10003; خلصت الفصل':'علّمه كمقروء';
      buildNav('ch'+c.id);
    });
  }

  /* ---------- quiz ---------- */
  var qCh = 'all', qGrp = 'all';
  function quiz(){
    var h = '<div class="chead"><span class="kicker">Question bank</span><h1>بنك الأسئلة</h1></div>';
    if(qSearch){
      h += '<div class="sbar">بتحسب على: <b dir="ltr">'+esc(qSearch)+'</b>'+
           '<button class="chip" id="qClear" style="margin-right:10px">امسح</button></div>';
    }
    h += '<div class="chips" id="grp"><button class="chip on" data-f="all">الكل</button>'+
         '<button class="chip" data-f="deck">على الفصول</button>'+
         '<button class="chip" data-f="papers">الكويزات</button></div>';
    h += '<div class="chips" id="chips"><button class="chip on" data-f="all">الكل</button>';
    C.chapters.forEach(function(c){ h += '<button class="chip num" data-f="'+c.id+'">'+c.id+'</button>'; });
    h += '</div><div id="qlist"></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>بنك الأسئلة</b>';
    barB.classList.remove('hide');
    buildNav('quiz');

    function paint(){
      var list = C.quiz.filter(function(q){
        if(qSearch && q.q.toLowerCase().indexOf(qSearch)<0) return false;
        if(qCh!=='all' && String(q.ch)!==String(qCh)) return false;
        if(qGrp==='deck') return !isPaper(q.src);
        if(qGrp==='papers') return isPaper(q.src);
        return true;
      });
      var el = document.getElementById('qlist');
      if(!list.length){ el.innerHTML = '<div class="center">مفيش أسئلة هنا لسه.</div>'; return; }
      el.innerHTML = '<div class="qcount" style="margin-bottom:12px">'+list.length+' سؤال</div>' +
      list.map(function(q,idx){
        return '<div class="q" data-a="'+q.a+'">'+
          '<span class="qn">Q'+(idx+1)+(q.src?' &middot; '+esc(q.src):'')+'</span>'+
          '<p class="qt">'+esc(q.q)+'</p>'+
          q.opts.map(function(o,i){
            return '<button class="opt" data-i="'+i+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></button>';
          }).join('')+
          (q.exp?'<div class="qexp">'+q.exp+'</div>':'')+
          (solOf(q)?'<button class="solbtn">اشرحلي الحل</button><div class="sol" hidden>'+solHTML(solOf(q))+'</div>':'')+
        '</div>';
      }).join('');
    }
    paint();
    var qc = document.getElementById('qClear');
    if(qc) qc.addEventListener('click', function(){ qSearch=''; quiz(); });

    function wire(id, setter){
      document.getElementById(id).addEventListener('click', function(e){
        var b = e.target.closest('.chip'); if(!b) return;
        setter(b.getAttribute('data-f'));
        [].forEach.call(this.querySelectorAll('.chip'), function(c){ c.classList.toggle('on', c===b); });
        paint();
      });
    }
    wire('grp', function(v){ qGrp=v; });
    wire('chips', function(v){ qCh=v; });

    document.getElementById('qlist').addEventListener('click', function(e){
      var sb = e.target.closest('.solbtn');
      if(sb){
        var box = sb.nextElementSibling;
        if(box.hasAttribute('hidden')){ box.removeAttribute('hidden'); sb.textContent='اقفل الشرح'; }
        else { box.setAttribute('hidden',''); sb.textContent='اشرحلي الحل'; }
        return;
      }
      var o = e.target.closest('.opt'); if(!o) return;
      var q = o.closest('.q'); if(q.classList.contains('answered')) return;
      var a = +q.getAttribute('data-a'), i = +o.getAttribute('data-i');
      q.classList.add('answered');
      var opts = q.querySelectorAll('.opt');
      opts[a].classList.add('correct');
      if(i!==a) o.classList.add('wrong');
    });
  }

  /* ---------- worked solutions ---------- */
  function solOf(q){
    var idx = C.quiz.indexOf(q);
    var S = C.solutions || {};
    return S[idx] || S[String(idx)] || null;
  }
  function solHTML(sol){
    if(!sol) return '';
    var wrong = sol.wrong || {};
    var wl = Object.keys(wrong).sort().map(function(k){
      return '<li><b>'+esc(k)+'</b> '+esc(wrong[k])+'</li>';
    }).join('');
    var h = '';
    if(sol.mean) h += '<div class="solh"><span class="k">السؤال بيسأل عن</span><p>'+esc(sol.mean)+'</p></div>';
    if(sol.how)  h += '<div class="solh"><span class="k">إزاي تفكر</span><p>'+esc(sol.how)+'</p></div>';
    if(sol.why)  h += '<div class="solh"><span class="k">ليه دي الصح</span><p>'+esc(sol.why)+'</p></div>';
    if(wl)       h += '<div class="solh"><span class="k">وليه الباقي غلط</span><ul class="wl">'+wl+'</ul></div>';
    return h;
  }

  /* ---------- mock exam ---------- */
  var ex = null, exTimer = null, qSearch = '';
  function stopExamTimer(){ if(exTimer){ clearInterval(exTimer); exTimer = null; } }
  function fmtT(s){ var m = Math.floor(s/60), r = s%60; return (m<10?'0':'')+m+':'+(r<10?'0':'')+r; }

  function exam(){
    if(ex && !ex.done) return examRun();
    return examSetup();
  }

  function examSetup(){
    stopExamTimer(); ex = null;
    var h = '<div class="chead"><span class="kicker">Mock exam</span><h1>امتحان تجريبي</h1>'+
      '<p class="en-t">Random questions, no answers until the end</p></div>';
    h += '<p class="eyebrow" style="margin:0 0 10px">عدد الأسئلة</p>';
    h += '<div class="chips" id="exN">'+
      '<button class="chip" data-v="10">10</button>'+
      '<button class="chip on" data-v="20">20</button>'+
      '<button class="chip" data-v="30">30</button>'+
      '<button class="chip" data-v="all">كل الأسئلة</button></div>';
    h += '<p class="eyebrow" style="margin:20px 0 10px">الفصول</p>';
    h += '<div class="chips" id="exC"><button class="chip on" data-v="all">كل الفصول</button>'+
      C.chapters.map(function(c){ return '<button class="chip num" data-v="'+c.id+'">'+c.id+'</button>'; }).join('')+'</div>';
    h += '<button class="btn" id="exStart" style="margin-top:22px">ابدأ الامتحان</button>';
    var sw = (store.get('wrong', []) || []).filter(function(i){ return i>=0 && i<C.quiz.length; });
    if(sw.length) h += '<button class="btn ghost" id="exWrong" style="margin-top:10px">راجع اللي غلطت فيه <span dir="ltr">('+sw.length+')</span></button>';
    root.innerHTML = h;
    barT.innerHTML = '<b>امتحان تجريبي</b>'; barB.classList.remove('hide'); buildNav('exam');
    var n = '20', ch = 'all';
    document.getElementById('exN').addEventListener('click', function(e){
      var b = e.target.closest('.chip'); if(!b) return; n = b.getAttribute('data-v');
      [].forEach.call(this.querySelectorAll('.chip'), function(c){ c.classList.toggle('on', c===b); });
    });
    document.getElementById('exC').addEventListener('click', function(e){
      var b = e.target.closest('.chip'); if(!b) return; ch = b.getAttribute('data-v');
      [].forEach.call(this.querySelectorAll('.chip'), function(c){ c.classList.toggle('on', c===b); });
    });
    var ew = document.getElementById('exWrong');
    if(ew) ew.addEventListener('click', function(){
      var sw = (store.get('wrong', []) || []).filter(function(i){ return i>=0 && i<C.quiz.length; });
      if(!sw.length) return;
      ex = { list: sw.map(function(i){ return C.quiz[i]; }), i:0, ans:[], t0:Date.now(), done:false };
      examRun();
    });
    document.getElementById('exStart').addEventListener('click', function(){
      var pool = C.quiz.filter(function(q){ return ch==='all' || String(q.ch)===String(ch); }).slice();
      for(var i=pool.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=pool[i]; pool[i]=pool[j]; pool[j]=t; }
      var count = n==='all' ? pool.length : Math.min(+n, pool.length);
      ex = { list: pool.slice(0,count), i:0, ans:[], t0:Date.now(), done:false };
      examRun();
    });
  }

  function examRun(){
    stopExamTimer();
    var q = ex.list[ex.i], total = ex.list.length;
    var h = '<div class="exbar">'+
      '<span class="exn" dir="ltr">'+(ex.i+1)+' / '+total+'</span>'+
      '<span class="exline"><i style="width:'+Math.round(ex.i/total*100)+'%"></i></span>'+
      '<span class="extime" id="exTime" dir="ltr">00:00</span></div>';
    h += '<div class="q" id="exq">'+
      '<span class="qn">Q'+(ex.i+1)+(q.src?' &middot; '+esc(q.src):'')+'</span>'+
      '<p class="qt">'+esc(q.q)+'</p>'+
      q.opts.map(function(o,i){ return '<button class="opt" data-i="'+i+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></button>'; }).join('')+
      '</div>';
    h += '<div class="exfoot"><button class="btn" id="exNext" disabled>'+
         (ex.i===total-1?'خلاص، شوف النتيجة':'التالي')+'</button>'+
         '<button class="btn ghost" id="exQuit">وقف</button></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>سؤال '+(ex.i+1)+' من '+total+'</b>';
    barB.classList.remove('hide'); buildNav('exam');

    var picked = ex.ans[ex.i];
    if(picked!==undefined && picked!==null){
      [].forEach.call(document.querySelectorAll('#exq .opt'), function(o){
        if(+o.getAttribute('data-i')===picked) o.classList.add('pick');
      });
      document.getElementById('exNext').disabled = false;
    }

    document.getElementById('exq').addEventListener('click', function(e){
      var o = e.target.closest('.opt'); if(!o) return;
      var i = +o.getAttribute('data-i');
      ex.ans[ex.i] = i;
      [].forEach.call(this.querySelectorAll('.opt'), function(x){ x.classList.toggle('pick', x===o); });
      document.getElementById('exNext').disabled = false;
    });
    document.getElementById('exNext').addEventListener('click', function(){
      if(ex.i < total-1){ ex.i++; examRun(); } else { examDone(); }
    });
    document.getElementById('exQuit').addEventListener('click', function(){
      if(confirm('تحب تسيب الامتحان وتشوف النتيجة؟')){ examDone(); }
    });

    var t = document.getElementById('exTime');
    function tick(){ var el=document.getElementById('exTime'); if(el) el.textContent = fmtT(Math.floor((Date.now()-ex.t0)/1000)); }
    tick(); exTimer = setInterval(tick, 1000);
  }

  function examDone(){
    stopExamTimer();
    var total = ex.list.length, right = 0, wrong = [];
    ex.list.forEach(function(q,i){
      if(ex.ans[i]===q.a) right++; else wrong.push({ q:q, i:i, pick:ex.ans[i] });
    });
    var secs = Math.floor((Date.now()-ex.t0)/1000), pct = Math.round(right/total*100);
    ex.done = true;
    try { store.set('wrong', wrong.map(function(w){ return C.quiz.indexOf(w.q); }).filter(function(i){ return i>=0; })); } catch(e){}
    var h = '<div class="chead"><span class="kicker">Result</span><h1 dir="ltr">'+right+' / '+total+'</h1>'+
      '<p class="en-t">'+pct+'% &middot; '+fmtT(secs)+'</p></div>';
    h += '<div class="scorebar"><i style="width:'+pct+'%"></i></div>';
    if(!wrong.length){ h += '<p class="okmsg">كلهم صح. جامد.</p>'; }
    else {
      h += '<p class="eyebrow" style="margin:24px 0 12px">الغلط ('+wrong.length+')</p>';
      h += wrong.map(function(w){
        var q = w.q;
        return '<div class="q answered">'+
          '<span class="qn">Q'+(w.i+1)+(q.src?' &middot; '+esc(q.src):'')+'</span>'+
          '<p class="qt">'+esc(q.q)+'</p>'+
          q.opts.map(function(o,i){
            var cls = i===q.a ? 'opt correct' : (i===w.pick ? 'opt wrong' : 'opt');
            return '<button class="'+cls+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></button>';
          }).join('')+
          (q.exp?'<div class="qexp">'+q.exp+'</div>':'')+
          (solOf(q)?'<div class="sol open">'+solHTML(solOf(q))+'</div>':'')+
          '</div>';
      }).join('');
    }
    h += '<div class="exfoot"><button class="btn" id="exAgain">امتحان تاني</button>'+
         '<button class="btn ghost" id="exHome">الرئيسية</button></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>النتيجة</b>'; barB.classList.remove('hide'); buildNav('exam');
    document.getElementById('exAgain').addEventListener('click', function(){ ex=null; examSetup(); });
    document.getElementById('exHome').addEventListener('click', function(){ ex=null; location.hash='#/'; });
  }

  /* ---------- search ---------- */
  var searchIdx = null;
  function buildIdx(){
    if(searchIdx) return searchIdx;
    searchIdx = C.chapters.map(function(c){
      var txt = c.blocks.map(function(b){
        var parts = [b.ar||'', b.en||'', b.term||'', b.body||''];
        if(b.items) parts.push(b.items.join(' '));
        if(b.head) parts.push(b.head.join(' '));
        if(b.rows) parts.push(b.rows.map(function(r){ return r.join(' '); }).join(' '));
        if(b.cols) parts.push(b.cols.map(function(x){ return x.h+' '+x.items.join(' '); }).join(' '));
        return parts.join(' ');
      }).join(' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
      return { id:c.id, ar:c.ar, en:c.en, txt:txt };
    });
    return searchIdx;
  }

  function runSearch(v){
    v = (v||'').trim().toLowerCase();
    if(v.length < 2){ buildNav(curView); return; }
    var out = '', n = 0;
    buildIdx().forEach(function(c){
      var hay = (c.ar+' '+c.en+' '+c.txt).toLowerCase();
      var at = hay.indexOf(v);
      if(at < 0) return;
      var src = (c.ar+' '+c.en+' '+c.txt);
      var i = src.toLowerCase().indexOf(v);
      var snip = i>=0 ? src.substr(Math.max(0,i-24), 80).replace(/\s+/g,' ').trim() : '';
      n++;
      out += '<a class="dr-link sr" href="#/ch/'+c.id+'"><span class="n">'+c.id+'</span>'+
             '<span class="t">'+esc(c.ar)+'<span class="sn">'+esc(snip)+'</span></span></a>';
    });
    C.quiz.forEach(function(q){
      if(q.q.toLowerCase().indexOf(v) >= 0){
        n++;
        out += '<a class="dr-link sr" href="#/quiz" data-s="'+esc(v)+'"><span class="n">Q</span>'+
               '<span class="t" dir="ltr" style="text-align:left">'+esc(q.q.slice(0,70))+
               '<span class="sn" dir="rtl" style="text-align:right">سؤال في بنك الأسئلة</span></span></a>';
      }
    });
    drNav.innerHTML = '<div class="dr-sec">'+(n?n+' نتيجة':'مفيش نتائج')+'</div>'+out;
  }

  /* ---------- sheet ---------- */
  function sheet(){
    var h = '<div class="chead"><span class="kicker">Last sheet</span><h1>الورقة الأخيرة</h1></div>';
    h += C.sheet.map(function(s){
      return '<div class="sheet-sec'+(s.inline?' inline':'')+'"><h2>'+esc(s.ar)+' <span class="en">'+esc(s.en)+'</span></h2><ul>'+
        s.items.map(function(it){ return '<li>'+it+'</li>'; }).join('')+
      '</ul></div>';
    }).join('');
    h += '<div class="pnav"><a class="next" href="#/quiz"><span class="lbl">التالي</span><span class="tt">بنك الأسئلة</span></a></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>الورقة الأخيرة</b>';
    barB.classList.remove('hide');
    buildNav('sheet');
  }

  /* ---------- video ---------- */
  function video(){
    var V = C.video;
    if(!V || !V.src){ root.innerHTML='<div class="center">الفيديو لسه بيتعمل.</div>'; return; }
    var chs = V.chapters || [];
    var h = '<div class="chead"><span class="kicker">Watch</span><h1>فيديو الملخص</h1>'+
      '<p class="sub-ar">'+esc(V.len||'')+' &middot; سبع فصول</p></div>';
    h += '<div class="pl" id="pl">'+
      '<video id="vid" playsinline preload="metadata" poster="'+esc(V.poster||'')+'">'+
      '<source src="'+esc(V.src)+'" type="video/mp4"></video>'+
      '<div class="pl-load" id="plLoad"></div>'+
      '<button class="pl-big" id="bigPlay" aria-label="تشغيل"><span>'+ICO.play+'</span></button>'+
      '<div class="pl-ctl" id="plCtl">'+
        '<div class="pl-bar" id="plBar">'+
          '<div class="pl-track">'+
            '<div class="pl-buf" id="plBuf"></div>'+
            '<div class="pl-fill" id="plFill"></div>'+
            '<div class="pl-marks" id="plMarks"></div>'+
            '<div class="pl-knob" id="plKnob"></div>'+
          '</div>'+
        '</div>'+
        '<div class="pl-row">'+
          '<button class="pl-btn pl-play" id="bPlay" aria-label="تشغيل">'+ICO.play+'</button>'+
          '<button class="pl-btn pl-skip" id="bBack" aria-label="ارجع 15">'+ICO.back+'<i>15</i></button>'+
          '<button class="pl-btn pl-skip" id="bFwd" aria-label="قدم 15">'+ICO.fwd+'<i>15</i></button>'+
          '<div class="pl-vol">'+
            '<button class="pl-btn" id="bMute" aria-label="الصوت">'+ICO.vol+'</button>'+
            '<input class="pl-rng" id="volR" type="range" min="0" max="1" step="0.02" value="1" aria-label="مستوى الصوت">'+
          '</div>'+
          '<span class="pl-time" id="plTime" dir="ltr">0:00 / 0:00</span>'+
          '<span class="pl-sp"></span>'+
          '<button class="pl-btn pl-rate" id="bRate" aria-label="سرعة التشغيل">1x</button>'+
          '<button class="pl-btn" id="bFull" aria-label="شاشة كاملة">'+ICO.full+'</button>'+
        '</div>'+
        '<div class="pl-menu" id="plMenu">'+
          '<div class="pl-menu-h">سرعة التشغيل</div>'+
          [0.5,0.75,1,1.25,1.5,1.75,2].map(function(r){
            return '<button data-r="'+r+'"'+(r===1?' class="on"':'')+'>'+(r===1?'عادي':r+'x')+'</button>';
          }).join('')+
        '</div>'+
      '</div>'+
    '</div>';

    h += '<div class="vlist" id="vlist">';
    chs.forEach(function(c,i){
      var next = chs[i+1] ? chs[i+1].t : null;
      var len = next ? next - c.t : null;
      h += '<button class="vrow" data-t="'+c.t+'" data-i="'+i+'">'+
        '<span class="vn">'+String(i+1).padStart(2,'0')+'</span>'+
        '<span class="vt">'+esc(c.label.replace(/^\d+\.\s*/,''))+'</span>'+
        '<span class="vd">'+fmt(c.t)+(len?' &middot; '+fmt(len):'')+'</span></button>';
    });
    h += '</div>';

    h += '<div class="pnav">';
    if(i>0) h += '<a href="#/ch/'+C.chapters[i-1].id+'"><span class="lbl">السابق</span><span class="tt">'+esc(C.chapters[i-1].ar)+'</span></a>';
    if(i<C.chapters.length-1) h += '<a class="next" href="#/ch/'+C.chapters[i+1].id+'"><span class="lbl">التالي</span><span class="tt">'+esc(C.chapters[i+1].ar)+'</span></a>';
    else h += '<a class="next" href="#/quiz"><span class="lbl">التالي</span><span class="tt">بنك الأسئلة</span></a>';
    h += '</div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>'+esc(c.ar)+'</b>';
    barB.classList.remove('hide');
    buildNav('ch'+c.id);
    var rb = document.getElementById('readBtn');
    rb.addEventListener('click', function(){
      var r = store.get('read',{});
      r[c.id] = !r[c.id];
      store.set('read', r);
      rb.setAttribute('data-on', r[c.id]?1:0);
      rb.innerHTML = r[c.id]?'&#10003; خلصت الفصل':'علّمه كمقروء';
      buildNav('ch'+c.id);
    });
  }

  /* ---------- quiz ---------- */
  var qCh = 'all', qGrp = 'all';
  function quiz(){
    var h = '<div class="chead"><span class="kicker">Question bank</span><h1>بنك الأسئلة</h1></div>';
    if(qSearch){
      h += '<div class="sbar">بتحسب على: <b dir="ltr">'+esc(qSearch)+'</b>'+
           '<button class="chip" id="qClear" style="margin-right:10px">امسح</button></div>';
    }
    h += '<div class="chips" id="grp"><button class="chip on" data-f="all">الكل</button>'+
         '<button class="chip" data-f="deck">على الفصول</button>'+
         '<button class="chip" data-f="papers">الكويزات</button></div>';
    h += '<div class="chips" id="chips"><button class="chip on" data-f="all">الكل</button>';
    C.chapters.forEach(function(c){ h += '<button class="chip num" data-f="'+c.id+'">'+c.id+'</button>'; });
    h += '</div><div id="qlist"></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>بنك الأسئلة</b>';
    barB.classList.remove('hide');
    buildNav('quiz');

    function paint(){
      var list = C.quiz.filter(function(q){
        if(qSearch && q.q.toLowerCase().indexOf(qSearch)<0) return false;
        if(qCh!=='all' && String(q.ch)!==String(qCh)) return false;
        if(qGrp==='deck') return !isPaper(q.src);
        if(qGrp==='papers') return isPaper(q.src);
        return true;
      });
      var el = document.getElementById('qlist');
      if(!list.length){ el.innerHTML = '<div class="center">مفيش أسئلة هنا لسه.</div>'; return; }
      el.innerHTML = '<div class="qcount" style="margin-bottom:12px">'+list.length+' سؤال</div>' +
      list.map(function(q,idx){
        return '<div class="q" data-a="'+q.a+'">'+
          '<span class="qn">Q'+(idx+1)+(q.src?' &middot; '+esc(q.src):'')+'</span>'+
          '<p class="qt">'+esc(q.q)+'</p>'+
          q.opts.map(function(o,i){
            return '<button class="opt" data-i="'+i+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></button>';
          }).join('')+
          (q.exp?'<div class="qexp">'+q.exp+'</div>':'')+
          (solOf(q)?'<button class="solbtn">اشرحلي الحل</button><div class="sol" hidden>'+solHTML(solOf(q))+'</div>':'')+
        '</div>';
      }).join('');
    }
    paint();
    var qc = document.getElementById('qClear');
    if(qc) qc.addEventListener('click', function(){ qSearch=''; quiz(); });

    function wire(id, setter){
      document.getElementById(id).addEventListener('click', function(e){
        var b = e.target.closest('.chip'); if(!b) return;
        setter(b.getAttribute('data-f'));
        [].forEach.call(this.querySelectorAll('.chip'), function(c){ c.classList.toggle('on', c===b); });
        paint();
      });
    }
    wire('grp', function(v){ qGrp=v; });
    wire('chips', function(v){ qCh=v; });

    document.getElementById('qlist').addEventListener('click', function(e){
      var sb = e.target.closest('.solbtn');
      if(sb){
        var box = sb.nextElementSibling;
        if(box.hasAttribute('hidden')){ box.removeAttribute('hidden'); sb.textContent='اقفل الشرح'; }
        else { box.setAttribute('hidden',''); sb.textContent='اشرحلي الحل'; }
        return;
      }
      var o = e.target.closest('.opt'); if(!o) return;
      var q = o.closest('.q'); if(q.classList.contains('answered')) return;
      var a = +q.getAttribute('data-a'), i = +o.getAttribute('data-i');
      q.classList.add('answered');
      var opts = q.querySelectorAll('.opt');
      opts[a].classList.add('correct');
      if(i!==a) o.classList.add('wrong');
    });
  }

  /* ---------- worked solutions ---------- */
  function solOf(q){
    var idx = C.quiz.indexOf(q);
    var S = C.solutions || {};
    return S[idx] || S[String(idx)] || null;
  }
  function solHTML(sol){
    if(!sol) return '';
    var wrong = sol.wrong || {};
    var wl = Object.keys(wrong).sort().map(function(k){
      return '<li><b>'+esc(k)+'</b> '+esc(wrong[k])+'</li>';
    }).join('');
    var h = '';
    if(sol.mean) h += '<div class="solh"><span class="k">السؤال بيسأل عن</span><p>'+esc(sol.mean)+'</p></div>';
    if(sol.how)  h += '<div class="solh"><span class="k">إزاي تفكر</span><p>'+esc(sol.how)+'</p></div>';
    if(sol.why)  h += '<div class="solh"><span class="k">ليه دي الصح</span><p>'+esc(sol.why)+'</p></div>';
    if(wl)       h += '<div class="solh"><span class="k">وليه الباقي غلط</span><ul class="wl">'+wl+'</ul></div>';
    return h;
  }

  /* ---------- mock exam ---------- */
  var ex = null, exTimer = null, qSearch = '';
  function stopExamTimer(){ if(exTimer){ clearInterval(exTimer); exTimer = null; } }
  function fmtT(s){ var m = Math.floor(s/60), r = s%60; return (m<10?'0':'')+m+':'+(r<10?'0':'')+r; }

  function exam(){
    if(ex && !ex.done) return examRun();
    return examSetup();
  }

  function examSetup(){
    stopExamTimer(); ex = null;
    var h = '<div class="chead"><span class="kicker">Mock exam</span><h1>امتحان تجريبي</h1>'+
      '<p class="en-t">Random questions, no answers until the end</p></div>';
    h += '<p class="eyebrow" style="margin:0 0 10px">عدد الأسئلة</p>';
    h += '<div class="chips" id="exN">'+
      '<button class="chip" data-v="10">10</button>'+
      '<button class="chip on" data-v="20">20</button>'+
      '<button class="chip" data-v="30">30</button>'+
      '<button class="chip" data-v="all">كل الأسئلة</button></div>';
    h += '<p class="eyebrow" style="margin:20px 0 10px">الفصول</p>';
    h += '<div class="chips" id="exC"><button class="chip on" data-v="all">كل الفصول</button>'+
      C.chapters.map(function(c){ return '<button class="chip num" data-v="'+c.id+'">'+c.id+'</button>'; }).join('')+'</div>';
    h += '<button class="btn" id="exStart" style="margin-top:22px">ابدأ الامتحان</button>';
    var sw = (store.get('wrong', []) || []).filter(function(i){ return i>=0 && i<C.quiz.length; });
    if(sw.length) h += '<button class="btn ghost" id="exWrong" style="margin-top:10px">راجع اللي غلطت فيه <span dir="ltr">('+sw.length+')</span></button>';
    root.innerHTML = h;
    barT.innerHTML = '<b>امتحان تجريبي</b>'; barB.classList.remove('hide'); buildNav('exam');
    var n = '20', ch = 'all';
    document.getElementById('exN').addEventListener('click', function(e){
      var b = e.target.closest('.chip'); if(!b) return; n = b.getAttribute('data-v');
      [].forEach.call(this.querySelectorAll('.chip'), function(c){ c.classList.toggle('on', c===b); });
    });
    document.getElementById('exC').addEventListener('click', function(e){
      var b = e.target.closest('.chip'); if(!b) return; ch = b.getAttribute('data-v');
      [].forEach.call(this.querySelectorAll('.chip'), function(c){ c.classList.toggle('on', c===b); });
    });
    var ew = document.getElementById('exWrong');
    if(ew) ew.addEventListener('click', function(){
      var sw = (store.get('wrong', []) || []).filter(function(i){ return i>=0 && i<C.quiz.length; });
      if(!sw.length) return;
      ex = { list: sw.map(function(i){ return C.quiz[i]; }), i:0, ans:[], t0:Date.now(), done:false };
      examRun();
    });
    document.getElementById('exStart').addEventListener('click', function(){
      var pool = C.quiz.filter(function(q){ return ch==='all' || String(q.ch)===String(ch); }).slice();
      for(var i=pool.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=pool[i]; pool[i]=pool[j]; pool[j]=t; }
      var count = n==='all' ? pool.length : Math.min(+n, pool.length);
      ex = { list: pool.slice(0,count), i:0, ans:[], t0:Date.now(), done:false };
      examRun();
    });
  }

  function examRun(){
    stopExamTimer();
    var q = ex.list[ex.i], total = ex.list.length;
    var h = '<div class="exbar">'+
      '<span class="exn" dir="ltr">'+(ex.i+1)+' / '+total+'</span>'+
      '<span class="exline"><i style="width:'+Math.round(ex.i/total*100)+'%"></i></span>'+
      '<span class="extime" id="exTime" dir="ltr">00:00</span></div>';
    h += '<div class="q" id="exq">'+
      '<span class="qn">Q'+(ex.i+1)+(q.src?' &middot; '+esc(q.src):'')+'</span>'+
      '<p class="qt">'+esc(q.q)+'</p>'+
      q.opts.map(function(o,i){ return '<button class="opt" data-i="'+i+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></button>'; }).join('')+
      '</div>';
    h += '<div class="exfoot"><button class="btn" id="exNext" disabled>'+
         (ex.i===total-1?'خلاص، شوف النتيجة':'التالي')+'</button>'+
         '<button class="btn ghost" id="exQuit">وقف</button></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>سؤال '+(ex.i+1)+' من '+total+'</b>';
    barB.classList.remove('hide'); buildNav('exam');

    var picked = ex.ans[ex.i];
    if(picked!==undefined && picked!==null){
      [].forEach.call(document.querySelectorAll('#exq .opt'), function(o){
        if(+o.getAttribute('data-i')===picked) o.classList.add('pick');
      });
      document.getElementById('exNext').disabled = false;
    }

    document.getElementById('exq').addEventListener('click', function(e){
      var o = e.target.closest('.opt'); if(!o) return;
      var i = +o.getAttribute('data-i');
      ex.ans[ex.i] = i;
      [].forEach.call(this.querySelectorAll('.opt'), function(x){ x.classList.toggle('pick', x===o); });
      document.getElementById('exNext').disabled = false;
    });
    document.getElementById('exNext').addEventListener('click', function(){
      if(ex.i < total-1){ ex.i++; examRun(); } else { examDone(); }
    });
    document.getElementById('exQuit').addEventListener('click', function(){
      if(confirm('تحب تسيب الامتحان وتشوف النتيجة؟')){ examDone(); }
    });

    var t = document.getElementById('exTime');
    function tick(){ var el=document.getElementById('exTime'); if(el) el.textContent = fmtT(Math.floor((Date.now()-ex.t0)/1000)); }
    tick(); exTimer = setInterval(tick, 1000);
  }

  function examDone(){
    stopExamTimer();
    var total = ex.list.length, right = 0, wrong = [];
    ex.list.forEach(function(q,i){
      if(ex.ans[i]===q.a) right++; else wrong.push({ q:q, i:i, pick:ex.ans[i] });
    });
    var secs = Math.floor((Date.now()-ex.t0)/1000), pct = Math.round(right/total*100);
    ex.done = true;
    try { store.set('wrong', wrong.map(function(w){ return C.quiz.indexOf(w.q); }).filter(function(i){ return i>=0; })); } catch(e){}
    var h = '<div class="chead"><span class="kicker">Result</span><h1 dir="ltr">'+right+' / '+total+'</h1>'+
      '<p class="en-t">'+pct+'% &middot; '+fmtT(secs)+'</p></div>';
    h += '<div class="scorebar"><i style="width:'+pct+'%"></i></div>';
    if(!wrong.length){ h += '<p class="okmsg">كلهم صح. جامد.</p>'; }
    else {
      h += '<p class="eyebrow" style="margin:24px 0 12px">الغلط ('+wrong.length+')</p>';
      h += wrong.map(function(w){
        var q = w.q;
        return '<div class="q answered">'+
          '<span class="qn">Q'+(w.i+1)+(q.src?' &middot; '+esc(q.src):'')+'</span>'+
          '<p class="qt">'+esc(q.q)+'</p>'+
          q.opts.map(function(o,i){
            var cls = i===q.a ? 'opt correct' : (i===w.pick ? 'opt wrong' : 'opt');
            return '<button class="'+cls+'"><span class="k">'+'ABCD'[i]+'</span><span>'+esc(o)+'</span></button>';
          }).join('')+
          (q.exp?'<div class="qexp">'+q.exp+'</div>':'')+
          (solOf(q)?'<div class="sol open">'+solHTML(solOf(q))+'</div>':'')+
          '</div>';
      }).join('');
    }
    h += '<div class="exfoot"><button class="btn" id="exAgain">امتحان تاني</button>'+
         '<button class="btn ghost" id="exHome">الرئيسية</button></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>النتيجة</b>'; barB.classList.remove('hide'); buildNav('exam');
    document.getElementById('exAgain').addEventListener('click', function(){ ex=null; examSetup(); });
    document.getElementById('exHome').addEventListener('click', function(){ ex=null; location.hash='#/'; });
  }

  /* ---------- search ---------- */
  var searchIdx = null;
  function buildIdx(){
    if(searchIdx) return searchIdx;
    searchIdx = C.chapters.map(function(c){
      var txt = c.blocks.map(function(b){
        var parts = [b.ar||'', b.en||'', b.term||'', b.body||''];
        if(b.items) parts.push(b.items.join(' '));
        if(b.head) parts.push(b.head.join(' '));
        if(b.rows) parts.push(b.rows.map(function(r){ return r.join(' '); }).join(' '));
        if(b.cols) parts.push(b.cols.map(function(x){ return x.h+' '+x.items.join(' '); }).join(' '));
        return parts.join(' ');
      }).join(' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
      return { id:c.id, ar:c.ar, en:c.en, txt:txt };
    });
    return searchIdx;
  }

  function runSearch(v){
    v = (v||'').trim().toLowerCase();
    if(v.length < 2){ buildNav(curView); return; }
    var out = '', n = 0;
    buildIdx().forEach(function(c){
      var hay = (c.ar+' '+c.en+' '+c.txt).toLowerCase();
      var at = hay.indexOf(v);
      if(at < 0) return;
      var src = (c.ar+' '+c.en+' '+c.txt);
      var i = src.toLowerCase().indexOf(v);
      var snip = i>=0 ? src.substr(Math.max(0,i-24), 80).replace(/\s+/g,' ').trim() : '';
      n++;
      out += '<a class="dr-link sr" href="#/ch/'+c.id+'"><span class="n">'+c.id+'</span>'+
             '<span class="t">'+esc(c.ar)+'<span class="sn">'+esc(snip)+'</span></span></a>';
    });
    C.quiz.forEach(function(q){
      if(q.q.toLowerCase().indexOf(v) >= 0){
        n++;
        out += '<a class="dr-link sr" href="#/quiz" data-s="'+esc(v)+'"><span class="n">Q</span>'+
               '<span class="t" dir="ltr" style="text-align:left">'+esc(q.q.slice(0,70))+
               '<span class="sn" dir="rtl" style="text-align:right">سؤال في بنك الأسئلة</span></span></a>';
      }
    });
    drNav.innerHTML = '<div class="dr-sec">'+(n?n+' نتيجة':'مفيش نتائج')+'</div>'+out;
  }

  /* ---------- sheet ---------- */
  function sheet(){
    var h = '<div class="chead"><span class="kicker">Last sheet</span><h1>الورقة الأخيرة</h1></div>';
    h += C.sheet.map(function(s){
      return '<div class="sheet-sec'+(s.inline?' inline':'')+'"><h2>'+esc(s.ar)+' <span class="en">'+esc(s.en)+'</span></h2><ul>'+
        s.items.map(function(it){ return '<li>'+it+'</li>'; }).join('')+
      '</ul></div>';
    }).join('');
    h += '<div class="pnav"><a class="next" href="#/quiz"><span class="lbl">التالي</span><span class="tt">بنك الأسئلة</span></a></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>الورقة الأخيرة</b>';
    barB.classList.remove('hide');
    buildNav('sheet');
  }

  /* ---------- video ---------- */
  function video(){
    var V = C.video;
    if(!V || !V.src){ root.innerHTML='<div class="center">الفيديو لسه بيتعمل.</div>'; return; }
    var chs = V.chapters || [];
    var h = '<div class="chead"><span class="kicker">Watch</span><h1>فيديو الملخص</h1>'+
      '<p class="sub-ar">'+esc(V.len||'')+' &middot; سبع فصول</p></div>';
    h += '<div class="pl" id="pl">'+
      '<video id="vid" playsinline preload="metadata" poster="'+esc(V.poster||'')+'">'+
      '<source src="'+esc(V.src)+'" type="video/mp4"></video>'+
      '<div class="pl-load" id="plLoad"></div>'+
      '<button class="pl-big" id="bigPlay" aria-label="تشغيل"><span>'+ICO.play+'</span></button>'+
      '<div class="pl-ctl" id="plCtl">'+
        '<div class="pl-bar" id="plBar">'+
          '<div class="pl-track">'+
            '<div class="pl-buf" id="plBuf"></div>'+
            '<div class="pl-fill" id="plFill"></div>'+
            '<div class="pl-marks" id="plMarks"></div>'+
            '<div class="pl-knob" id="plKnob"></div>'+
          '</div>'+
        '</div>'+
        '<div class="pl-row">'+
          '<button class="pl-btn pl-play" id="bPlay" aria-label="تشغيل">'+ICO.play+'</button>'+
          '<button class="pl-btn pl-skip" id="bBack" aria-label="ارجع 15">'+ICO.back+'<i>15</i></button>'+
          '<button class="pl-btn pl-skip" id="bFwd" aria-label="قدم 15">'+ICO.fwd+'<i>15</i></button>'+
          '<div class="pl-vol">'+
            '<button class="pl-btn" id="bMute" aria-label="الصوت">'+ICO.vol+'</button>'+
            '<input class="pl-rng" id="volR" type="range" min="0" max="1" step="0.02" value="1" aria-label="مستوى الصوت">'+
          '</div>'+
          '<span class="pl-time" id="plTime" dir="ltr">0:00 / 0:00</span>'+
          '<span class="pl-sp"></span>'+
          '<button class="pl-btn pl-rate" id="bRate" aria-label="سرعة التشغيل">1x</button>'+
          '<button class="pl-btn" id="bFull" aria-label="شاشة كاملة">'+ICO.full+'</button>'+
        '</div>'+
        '<div class="pl-menu" id="plMenu">'+
          '<div class="pl-menu-h">سرعة التشغيل</div>'+
          [0.5,0.75,1,1.25,1.5,1.75,2].map(function(r){
            return '<button data-r="'+r+'"'+(r===1?' class="on"':'')+'>'+(r===1?'عادي':r+'x')+'</button>';
          }).join('')+
        '</div>'+
      '</div>'+
    '</div>';

    h += '<div class="vlist" id="vlist">';
    chs.forEach(function(c,i){
      var next = chs[i+1] ? chs[i+1].t : null;
      var len = next ? next - c.t : null;
      h += '<button class="vrow" data-t="'+c.t+'" data-i="'+i+'">'+
        '<span class="vn">'+String(i+1).padStart(2,'0')+'</span>'+
        '<span class="vt">'+esc(c.label.replace(/^\d+\.\s*/,''))+'</span>'+
        '<span class="vd">'+fmt(c.t)+(len?' &middot; '+fmt(len):'')+'</span></button>';
    });
    h += '</div>';

    /* rating */
    h += '<div class="vrate" id="vRate"><span class="vrate-l">تقييمك للفيديو</span>'+
         '<span class="vrate-s" id="vRateS">'+[1,2,3,4,5].map(function(n){
           return '<button data-n="'+n+'" aria-label="'+n+'">&#9734;</button>';
         }).join('')+'</span></div>';

    /* comments */
    h += '<div class="vcom">'+
      '<div class="vcom-h">كومنتات <span class="vcom-n" id="vcomN"></span></div>'+
      '<div class="vcom-list" id="vcomList"></div>'+
      '<div class="vcom-new">'+
        '<button type="button" class="vcom-at" id="vcomAt">0:00</button>'+
        '<input class="vcom-in" id="vcomIn" placeholder="اكتب كومنت على الجزء ده">'+
        '<button type="button" class="btn vcom-add" id="vcomAdd">أضف</button>'+
      '</div>'+
    '</div>';

    h += '<div class="pnav"><a class="next" href="#/quiz"><span class="lbl">التالي</span><span class="tt">بنك الأسئلة</span></a></div>';
    root.innerHTML = h;
    barT.innerHTML = '';
    barB.classList.remove('hide');
    buildNav('video');

    var v = document.getElementById('vid');
    var pl = document.getElementById('pl');
    var ctl = document.getElementById('plCtl');
    var fill = document.getElementById('plFill');
    var buf = document.getElementById('plBuf');
    var knob = document.getElementById('plKnob');
    var marks = document.getElementById('plMarks');
    var timeEl = document.getElementById('plTime');
    var big = document.getElementById('bigPlay');
    var bPlay = document.getElementById('bPlay');
    var menu = document.getElementById('plMenu');
    var rows = [].slice.call(document.querySelectorAll('.vrow'));
    var load = document.getElementById('plLoad');
    var volR = document.getElementById('volR');
    var DUR = 0, cur = -1, hideT, dragging = false;

    try {
      var sv = store.get('vol', 1);
      v.volume = (typeof sv === 'number') ? Math.max(0, Math.min(1, sv)) : 1;
      volR.value = v.volume;
    } catch(e){}
    muteIcon();

    v.addEventListener('loadedmetadata', function(){
      DUR = v.duration || 0;
      marks.innerHTML = chs.slice(1).map(function(c){
        return '<i style="left:'+(c.t/DUR*100)+'%"></i>';
      }).join('');
      var saved = store.get('vpos',0);
      if (saved > 8 && saved < DUR - 30) v.currentTime = saved;
      sync();
    });
    v.addEventListener('waiting', function(){ load.classList.add('on'); });
    v.addEventListener('playing', function(){ load.classList.remove('on'); });
    v.addEventListener('canplay', function(){ load.classList.remove('on'); });

    function fmtIcon(paused){ return paused ? ICO.play : ICO.pause; }
    function muteIcon(){
      var el = document.getElementById('bMute');
      if(!el) return;
      el.innerHTML = (v.muted || v.volume === 0) ? ICO.mute : (v.volume < 0.5 ? ICO.volLow : ICO.vol);
    }
    function sync(){
      var p = DUR ? (v.currentTime/DUR*100) : 0;
      fill.style.width = p + '%';
      knob.style.left = p + '%';
      try {
        if (v.buffered.length && DUR){
          buf.style.width = (v.buffered.end(v.buffered.length-1)/DUR*100) + '%';
        }
      } catch(e){}
      timeEl.textContent = fmt(v.currentTime) + ' / ' + fmt(DUR);
      bPlay.innerHTML = fmtIcon(v.paused);
      big.classList.toggle('hide', !v.paused);
      var idx = -1;
      chs.forEach(function(c,i){ if (v.currentTime >= c.t - 0.4) idx = i; });
      if (idx !== cur){
        cur = idx;
        rows.forEach(function(r,i){ r.classList.toggle('on', i===idx); });
      }
    }
    v.addEventListener('timeupdate', function(){
      if(!dragging) sync();
      if (Math.floor(v.currentTime) % 5 === 0) store.set('vpos', v.currentTime);
    });
    v.addEventListener('progress', sync);
    v.addEventListener('play', function(){ sync(); wake(); });
    v.addEventListener('pause', function(){ sync(); store.set('vpos', v.currentTime); pl.classList.remove('quiet'); });
    v.addEventListener('ended', function(){ sync(); store.set('vpos', 0); pl.classList.remove('quiet'); });
    v.addEventListener('volumechange', function(){ muteIcon(); store.set('vol', v.muted ? 0 : v.volume); });

    function toggle(){ v.paused ? v.play() : v.pause(); }
    bPlay.addEventListener('click', function(e){ e.stopPropagation(); toggle(); wake(); });
    big.addEventListener('click', function(e){ e.stopPropagation(); toggle(); wake(); });

    function seekTo(t){ v.currentTime = Math.max(0, Math.min(DUR || 1e9, t)); sync(); }
    function seekBy(d){
      seekTo(v.currentTime + d);
      var z = document.createElement('div');
      z.className = 'pl-zap';
      z.innerHTML = '<span>' + (d>0?'&#8631;':'&#8630;') + ' ' + Math.abs(d) + '</span>';
      z.style.left = (d>0 ? '72%' : '28%');
      pl.appendChild(z);
      setTimeout(function(){ if(z.parentNode) z.parentNode.removeChild(z); }, 620);
    }
    document.getElementById('bBack').addEventListener('click', function(){ seekBy(-15); });
    document.getElementById('bFwd').addEventListener('click', function(){ seekBy(15); });

    /* --- drag / tap the bar --- */
    var bar = document.getElementById('plBar');
    function barSeek(e){
      var r = bar.getBoundingClientRect();
      var x = Math.max(0, Math.min(r.width, e.clientX - r.left));
      seekTo((x/r.width) * DUR);
    }
    bar.addEventListener('pointerdown', function(e){
      dragging = true; bar.setPointerCapture(e.pointerId); barSeek(e); e.preventDefault();
    });
    bar.addEventListener('pointermove', function(e){ if(dragging) barSeek(e); });
    bar.addEventListener('pointerup', function(e){ dragging = false; try{ bar.releasePointerCapture(e.pointerId); }catch(err){} });
    bar.addEventListener('pointercancel', function(){ dragging = false; });

    /* --- tap model, like YouTube:
       controls hidden -> a tap only brings them back
       controls showing -> a tap plays/pauses
       double tap on either side -> 10s back or forward --- */
    var lastTap = 0, tapTimer = null, wasQuiet = false;
    var downX = 0, downY = 0, downT = 0, moved = false;
    pl.addEventListener('pointerdown', function(e){
      downX = e.clientX; downY = e.clientY; downT = Date.now(); moved = false;
      if(pl.classList.contains('quiet')){ wasQuiet = true; wake(); }
    }, true);
    pl.addEventListener('pointermove', function(e){
      if(Math.abs(e.clientX - downX) > 10 || Math.abs(e.clientY - downY) > 10) moved = true;
    }, true);
    pl.addEventListener('pointercancel', function(){ moved = true; }, true);
    pl.addEventListener('click', function(e){
      if(e.target.closest('.pl-ctl') || e.target.closest('.pl-big')) return;
      if(moved || (Date.now() - downT) > 550){ moved = false; return; }
      if(wasQuiet){ wasQuiet = false; return; }
      var r = pl.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var now = Date.now();
      if(now - lastTap < 320){
        clearTimeout(tapTimer); tapTimer = null; lastTap = 0;
        if(x > 0.62) seekBy(10);
        else if(x < 0.38) seekBy(-10);
        else toggle();
        wake();
      } else {
        lastTap = now;
        tapTimer = setTimeout(function(){ tapTimer = null; toggle(); wake(); }, 240);
      }
    });

    /* --- speed menu --- */
    var rates = menu;
    rates.addEventListener('click', function(e){
      var b = e.target.closest('button[data-r]'); if(!b) return;
      var r = parseFloat(b.getAttribute('data-r'));
      v.playbackRate = r;
      [].forEach.call(rates.querySelectorAll('button[data-r]'), function(x){ x.classList.toggle('on', x===b); });
      var rb = document.getElementById('bRate');
      if(rb) rb.textContent = (r===1 ? '1x' : r+'x');
      menu.classList.remove('on');
    });
    document.getElementById('bRate').addEventListener('click', function(e){
      e.stopPropagation(); menu.classList.toggle('on');
    });
    document.addEventListener('click', function(e){
      if(!e.target.closest('#bRate') && !e.target.closest('#plMenu')) menu.classList.remove('on');
    });

    /* --- volume --- */
    document.getElementById('bMute').addEventListener('click', function(){
      v.muted = !v.muted;
      if(!v.muted && v.volume === 0) v.volume = 1;
      volR.value = v.muted ? 0 : v.volume;
      muteIcon();
    });
    volR.addEventListener('input', function(){
      v.muted = false;
      v.volume = parseFloat(volR.value);
      muteIcon();
    });

    /* --- fullscreen --- */
    document.getElementById('bFull').addEventListener('click', function(){
      if (document.fullscreenElement || document.webkitFullscreenElement){
        (document.exitFullscreen || document.webkitExitFullscreen || function(){}).call(document);
        return;
      }
      if (v.webkitEnterFullscreen){ v.webkitEnterFullscreen(); return; }
      var req = pl.requestFullscreen || pl.webkitRequestFullscreen;
      if (req){
        var pr = req.call(pl);
        if (pr && pr.then){
          pr.then(function(){
            if (screen.orientation && screen.orientation.lock){
              screen.orientation.lock('landscape').catch(function(){});
            }
          }).catch(function(){});
        }
      }
    });

    document.addEventListener('fullscreenchange', function(){
      var f = document.getElementById('bFull');
      if(!f) return;
      f.innerHTML = document.fullscreenElement ? ICO.exitfull : ICO.full;
    });

    /* --- auto hide --- */
    function wake(){
      pl.classList.remove('quiet');
      clearTimeout(hideT);
      hideT = setTimeout(function(){ if(!v.paused && !menu.classList.contains('on')) pl.classList.add('quiet'); }, 5000);
    }
    pl.addEventListener('mousemove', wake);
    pl.addEventListener('pointerdown', wake);

    /* --- keyboard --- */
    function keys(e){
      if(!document.body.contains(v)) { document.removeEventListener('keydown', keys); return; }
      if(e.target.matches('input,textarea')) return;
      if(e.key===' '||e.key==='k'){ e.preventDefault(); toggle(); wake(); }
      else if(e.key==='ArrowRight'){ e.preventDefault(); seekBy(5); wake(); }
      else if(e.key==='ArrowLeft'){ e.preventDefault(); seekBy(-5); wake(); }
      else if(e.key==='ArrowUp'){ e.preventDefault(); v.volume=Math.min(1,v.volume+0.1); volR.value=v.volume; wake(); }
      else if(e.key==='ArrowDown'){ e.preventDefault(); v.volume=Math.max(0,v.volume-0.1); volR.value=v.volume; wake(); }
      else if(e.key==='m'){ v.muted=!v.muted; muteIcon(); wake(); }
      else if(e.key==='f'){ document.getElementById('bFull').click(); wake(); }
    }
    document.addEventListener('keydown', keys);

    rows.forEach(function(r){
      r.addEventListener('click', function(){
        seekTo(parseFloat(r.getAttribute('data-t')) + 0.05);
        v.play(); wake();
      });
    });

    /* --- rating --- */
    var rateS = document.getElementById('vRateS');
    function paintRate(){
      var r = store.get('vrate', 0) || 0;
      [].forEach.call(rateS.querySelectorAll('button'), function(b){
        var n = parseInt(b.getAttribute('data-n'),10);
        b.innerHTML = (n <= r ? '&#9733;' : '&#9734;');
        b.classList.toggle('on', n <= r);
      });
    }
    rateS.addEventListener('click', function(e){
      var b = e.target.closest('button[data-n]'); if(!b) return;
      var n = parseInt(b.getAttribute('data-n'),10);
      store.set('vrate', store.get('vrate',0) === n ? 0 : n);
      paintRate();
    });
    paintRate();

    /* --- comments, timestamped to the video --- */
    var cList = document.getElementById('vcomList');
    var cN = document.getElementById('vcomN');
    var cAt = document.getElementById('vcomAt');
    var cIn = document.getElementById('vcomIn');
    var cAdd = document.getElementById('vcomAdd');

    function comments(){ var a = store.get('vcomments', []); return Array.isArray(a) ? a : []; }
    function saveComments(a){ store.set('vcomments', a); }
    function paintComments(){
      var a = comments();
      cN.textContent = a.length ? '(' + a.length + ')' : '';
      if(!a.length){ cList.innerHTML = '<p class="vcom-empty">لسه مفيش كومنتات. اكتب واحد وانت واقف على الجزء اللي عايز ترجع له.</p>'; return; }
      cList.innerHTML = a.map(function(c,i){
        return '<div class="vcom-row">'+
          '<button type="button" class="vcom-t" data-t="'+c.t+'" data-i="'+i+'">'+fmt(c.t)+'</button>'+
          '<span class="vcom-x">'+esc(c.text)+'</span>'+
          '<button type="button" class="vcom-del" data-i="'+i+'" aria-label="امسح">&#215;</button>'+
        '</div>';
      }).join('');
    }
    cList.addEventListener('click', function(e){
      var t = e.target.closest('.vcom-t');
      if(t){ seekTo(parseFloat(t.getAttribute('data-t'))); v.play(); wake(); return; }
      var d = e.target.closest('.vcom-del');
      if(d){
        var a = comments(); a.splice(parseInt(d.getAttribute('data-i'),10),1); saveComments(a); paintComments();
      }
    });
    function addComment(){
      var txt = (cIn.value || '').trim();
      if(!txt) return;
      var a = comments();
      a.push({ t: Math.floor(v.currentTime || 0), text: txt, at: Date.now() });
      a.sort(function(x,y){ return x.t - y.t; });
      saveComments(a); cIn.value = ''; paintComments();
    }
    cAdd.addEventListener('click', addComment);
    cIn.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); addComment(); } });
    function paintAt(){ cAt.textContent = fmt(v.currentTime || 0); }
    v.addEventListener('timeupdate', paintAt);
    paintAt();
    paintComments();
  }

  function route(){
    var hash = location.hash || '#/';
    window.scrollTo(0,0);
    if(hash!=='#/exam') stopExamTimer();
    if(hash.indexOf('#/ch/')===0) return chapter(hash.slice(5));
    if(hash==='#/quiz') return quiz();
    if(hash==='#/exam') return exam();
    if(hash==='#/sheet') return sheet();
    if(hash==='#/solve'){
      if(window.renderSolve){ barT.innerHTML=''; barB.classList.remove('hide'); buildNav('solve'); return window.renderSolve(root, C, store); }
      return home();
    }
    if(hash==='#/video') return video();
    return home();
  }
  document.addEventListener('click', function(e){
    var a = e.target.closest('a[data-ch]');
    if(a){ qCh = a.getAttribute('data-ch'); qGrp = 'all'; qSearch = ''; }
  });
  window.addEventListener('hashchange', route);
  barB.addEventListener('click', function(){ if(history.length>1) history.back(); else location.hash='#/'; });
  document.addEventListener('keydown', function(e){
    if(e.key==='Escape') openDrawer(false);
  });
  route();
})();
