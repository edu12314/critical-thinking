(function(){
  var C = window.COURSE || {chapters:[],quiz:[],sheet:[]};
  var root = document.getElementById('app');
  var barT = document.getElementById('barTitle');
  var barB = document.getElementById('barBack');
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
  function buildNav(active){
    var read = store.get('read',{});
    var h = '<div class="dr-sec">المراجعة</div>';
    h += '<a class="dr-link'+(active==='home'?' on':'')+'" href="#/"><span class="n">&#9679;</span><span class="t">الرئيسية</span></a>';
    if (C.video && C.video.src)
      h += '<a class="dr-link'+(active==='video'?' on':'')+'" href="#/video"><span class="n">&#9654;</span><span class="t">فيديو الملخص</span></a>';
    h += '<a class="dr-link'+(active==='quiz'?' on':'')+'" href="#/quiz"><span class="n">&#10003;</span><span class="t">بنك الأسئلة</span></a>';
    h += '<a class="dr-link'+(active==='sheet'?' on':'')+'" href="#/sheet"><span class="n">&#9633;</span><span class="t">الورقة الأخيرة</span></a>';
    h += '<div class="dr-sec">الفصول</div>';
    C.chapters.forEach(function(c){
      var on = active==='ch'+c.id;
      h += '<a class="dr-link'+(on?' on':'')+'" href="#/ch/'+c.id+'">'+
           '<span class="n">'+c.id+'</span><span class="t">'+esc(c.ar)+'</span>'+
           (read[c.id]?'<span class="d">&#10003;</span>':'')+'</a>';
    });
    drNav.innerHTML = h;
  }
  function openDrawer(v){
    drawer.classList.toggle('open', v);
    scrim.classList.toggle('on', v);
    drawer.setAttribute('aria-hidden', v ? 'false' : 'true');
    document.body.style.overflow = v ? 'hidden' : '';
  }
  document.getElementById('menuBtn').addEventListener('click', function(){ openDrawer(true); });
  scrim.addEventListener('click', function(){ openDrawer(false); });
  drNav.addEventListener('click', function(e){
    if(e.target.closest('.dr-link')) openDrawer(false);
  });

  /* ---------- install ---------- */
  var deferred = null;
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  function syncInstall(){
    document.querySelectorAll('.js-install').forEach(function(el){ el.hidden = !!(deferred===null && standalone); });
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
    if (V && V.src){
      h += '<a class="card feat wide" href="#/video"><span class="n">WATCH</span><h3>فيديو الملخص</h3>'+
        '<p class="sub">'+esc(V.len||'')+' · seven chapters</p></a>';
    }

    h += '<div class="appbox">'+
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
        '</div>';
      }).join('');
    }
    paint();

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
      var o = e.target.closest('.opt'); if(!o) return;
      var q = o.closest('.q'); if(q.classList.contains('answered')) return;
      var a = +q.getAttribute('data-a'), i = +o.getAttribute('data-i');
      q.classList.add('answered');
      var opts = q.querySelectorAll('.opt');
      opts[a].classList.add('correct');
      if(i!==a) o.classList.add('wrong');
    });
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
      '<p class="sub-ar">'+esc(V.len||'')+' · سبع فصول</p></div>';
    h += '<div class="pl" id="pl">'+
      '<video id="vid" playsinline preload="metadata" poster="'+esc(V.poster||'')+'">'+
      '<source src="'+esc(V.src)+'" type="video/mp4"></video>'+
      '<button class="pl-big" id="bigPlay" aria-label="تشغيل"><span>&#9654;</span></button>'+
      '<div class="pl-ctl" id="plCtl">'+
        '<div class="pl-bar" id="plBar"><div class="pl-track"><div class="pl-fill" id="plFill"></div>'+
          '<div class="pl-marks" id="plMarks"></div></div></div>'+
        '<div class="pl-row">'+
          '<button class="pl-btn" id="bPlay">&#9654;</button>'+
          '<button class="pl-btn" id="bBack">&#8630;15</button>'+
          '<button class="pl-btn" id="bFwd">15&#8631;</button>'+
          '<span class="pl-time" id="plTime">0:00 / 0:00</span>'+
          '<span class="pl-sp"></span>'+
          '<button class="pl-btn" id="bRate">1x</button>'+
          '<button class="pl-btn" id="bPip">&#9634;</button>'+
          '<button class="pl-btn" id="bFull">&#9974;</button>'+
        '</div>'+
        '<div class="pl-menu" id="plMenu">'+
          [0.75,1,1.25,1.5,1.75,2].map(function(r){
            return '<button data-r="'+r+'"'+(r===1?' class="on"':'')+'>'+(r===1?'Normal':r+'x')+'</button>';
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
        '<span class="vd">'+fmt(c.t)+(len?' · '+fmt(len):'')+'</span></button>';
    });
    h += '</div>';
    h += '<div class="pnav"><a class="next" href="#/quiz"><span class="lbl">التالي</span><span class="tt">بنك الأسئلة</span></a></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>فيديو الملخص</b>';
    barB.classList.remove('hide');
    buildNav('video');

    var v = document.getElementById('vid');
    var pl = document.getElementById('pl');
    var fill = document.getElementById('plFill');
    var marks = document.getElementById('plMarks');
    var timeEl = document.getElementById('plTime');
    var big = document.getElementById('bigPlay');
    var bPlay = document.getElementById('bPlay');
    var menu = document.getElementById('plMenu');
    var rows = [].slice.call(document.querySelectorAll('.vrow'));
    var DUR = 0, cur = -1, hideT;

    v.addEventListener('loadedmetadata', function(){
      DUR = v.duration || 0;
      marks.innerHTML = chs.slice(1).map(function(c){
        return '<i style="left:'+(c.t/DUR*100)+'%"></i>';
      }).join('');
      var saved = store.get('vpos',0);
      if (saved > 8 && saved < DUR - 30) v.currentTime = saved;
      sync();
    });
    function sync(){
      var p = DUR ? (v.currentTime/DUR*100) : 0;
      fill.style.width = p + '%';
      timeEl.textContent = fmt(v.currentTime) + ' / ' + fmt(DUR);
      bPlay.innerHTML = v.paused ? '&#9654;' : '&#10074;&#10074;';
      big.classList.toggle('hide', !v.paused);
      var idx = -1;
      chs.forEach(function(c,i){ if (v.currentTime >= c.t - 0.4) idx = i; });
      if (idx !== cur){
        cur = idx;
        rows.forEach(function(r,i){ r.classList.toggle('on', i===idx); });
      }
    }
    v.addEventListener('timeupdate', function(){
      sync();
      if (Math.floor(v.currentTime) % 5 === 0) store.set('vpos', v.currentTime);
    });
    v.addEventListener('play', sync);
    v.addEventListener('pause', function(){ sync(); store.set('vpos', v.currentTime); });
    v.addEventListener('ended', function(){ sync(); store.set('vpos', 0); });

    function toggle(){ v.paused ? v.play() : v.pause(); }
    big.addEventListener('click', toggle);
    bPlay.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    document.getElementById('bBack').addEventListener('click', function(){ v.currentTime -= 15; });
    document.getElementById('bFwd').addEventListener('click', function(){ v.currentTime += 15; });

    document.getElementById('plBar').addEventListener('click', function(e){
      var r = this.getBoundingClientRect();
      var x = e.clientX - r.left;          // bar is LTR
      v.currentTime = Math.max(0, Math.min(DUR, (x/r.width) * DUR));
      sync();
    });

    var rates = document.getElementById('plMenu');
    rates.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return;
      var r = parseFloat(b.getAttribute('data-r'));
      v.playbackRate = r;
      document.getElementById('bRate').textContent = (r===1?'1x':r+'x');
      [].forEach.call(rates.querySelectorAll('button'), function(x){ x.classList.toggle('on', x===b); });
      menu.classList.remove('on');
    });
    document.getElementById('bRate').addEventListener('click', function(e){
      e.stopPropagation(); menu.classList.toggle('on');
    });
    document.getElementById('bFull').addEventListener('click', function(){
      if (document.fullscreenElement) document.exitFullscreen();
      else if (pl.requestFullscreen) pl.requestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    });
    document.getElementById('bPip').addEventListener('click', function(){
      if (document.pictureInPictureElement) document.exitPictureInPicture();
      else if (v.requestPictureInPicture) v.requestPictureInPicture();
    });

    rows.forEach(function(r){
      r.addEventListener('click', function(){
        v.currentTime = parseFloat(r.getAttribute('data-t')) + 0.05;
        v.play(); sync();
      });
    });

    pl.addEventListener('mousemove', function(){
      pl.classList.remove('quiet');
      clearTimeout(hideT);
      hideT = setTimeout(function(){ if(!v.paused) pl.classList.add('quiet'); }, 2600);
    });
    pl.addEventListener('mouseleave', function(){ if(!v.paused) pl.classList.add('quiet'); });

    document.addEventListener('click', function(e){
      if(!e.target.closest('#bRate') && !e.target.closest('#plMenu')) menu.classList.remove('on');
    });
  }

  function route(){
    var hash = location.hash || '#/';
    window.scrollTo(0,0);
    if(hash.indexOf('#/ch/')===0) return chapter(hash.slice(5));
    if(hash==='#/quiz') return quiz();
    if(hash==='#/sheet') return sheet();
    if(hash==='#/video') return video();
    return home();
  }
  window.addEventListener('hashchange', route);
  barB.addEventListener('click', function(){ if(history.length>1) history.back(); else location.hash='#/'; });
  document.addEventListener('keydown', function(e){
    if(e.key==='Escape') openDrawer(false);
  });
  route();
})();
