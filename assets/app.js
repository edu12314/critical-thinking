(function(){
  var C = window.COURSE || {chapters:[],quiz:[],sheet:[]};
  var root = document.getElementById('app');
  var barT = document.getElementById('barTitle');
  var barB = document.getElementById('barBack');
  var esc = function(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
  var store = {
    get:function(k,d){ try{ var v=localStorage.getItem('ct_'+k); return v?JSON.parse(v):d; }catch(e){ return d; } },
    set:function(k,v){ try{ localStorage.setItem('ct_'+k, JSON.stringify(v)); }catch(e){} }
  };
  var isPaper = function(s){ return /^P\d$/.test(s||'') || s==='VOCAB'; };

  /* ---------- theme ---------- */
  var th = store.get('theme','dark');
  document.documentElement.setAttribute('data-theme', th);
  document.getElementById('themeBtn').addEventListener('click', function(){
    th = th==='dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', th);
    store.set('theme', th);
  });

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
      default: return '';
    }
  }

  /* ---------- home ---------- */
  function home(){
    var read = store.get('read',{});
    var V = C.video;
    var h = '<div class="hero">'+
      '<p class="eyebrow">Critical Thinking &middot; Final</p>'+
      '<h1>كل المادة في مكان واحد</h1>'+
      '<p>الفصول السبعة ملخصة بالمصطلحات والتعريفات والقوائم اللي بتتسأل، وبنك أسئلة من الكويزات القديمة، وورقة أخيرة تقرأها قبل ما تدخل.</p>'+
      '<div class="meta"><span class="pill">7 فصول</span><span class="pill">'+C.quiz.length+' سؤال</span>'+
      (V && V.src ? '<span class="pill">فيديو ملخص</span>' : '')+'</div>'+
    '</div>';

    h += '<div class="grid two" style="margin-bottom:12px">'+
      '<a class="card feat" href="#/quiz"><span class="n">QUESTION BANK</span><h3>بنك الأسئلة</h3><p class="sub">'+C.quiz.length+' questions · with answers</p></a>'+
      '<a class="card feat" href="#/sheet"><span class="n">LAST SHEET</span><h3>الورقة الأخيرة</h3><p class="sub">everything to memorise · one page</p></a>'+
    '</div>';
    if (V && V.src){
      h += '<a class="card feat wide" href="#/video"><span class="n">WATCH</span><h3>فيديو الملخص</h3>'+
        '<p class="sub">'+esc(V.len||'')+' · المادة كلها بشرح مصري</p></a>';
    }

    h += '<p class="eyebrow" style="margin:26px 0 14px">Chapters</p><div class="grid">';
    C.chapters.forEach(function(c){
      h += '<a class="card" href="#/ch/'+c.id+'" data-read="'+(read[c.id]?1:0)+'">'+
        '<span class="done">&#10003; خلصته</span>'+
        '<span class="n">CHAPTER '+String(c.id).padStart(2,'0')+'</span>'+
        '<h3>'+esc(c.ar)+'</h3><p class="sub">'+esc(c.en)+'</p></a>';
    });
    h += '</div>';
    h += '<div class="credit"><span class="by">Made By Eto.Edu - Mohammed Saad</span><span class="cr">© 2026 جميع الحقوق محفوظة</span></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>التفكير النقدي</b>';
    barB.classList.add('hide');
  }

  /* ---------- chapter ---------- */
  function chapter(id){
    var i = C.chapters.findIndex(function(c){return String(c.id)===String(id);});
    if(i<0){ root.innerHTML='<div class="center">الفصل مش موجود</div>'; return; }
    var c = C.chapters[i];
    var read = store.get('read',{});
    var h = '<div class="chead"><span class="kicker">Chapter '+String(c.id).padStart(2,'0')+'</span>'+
      '<h1>'+esc(c.ar)+'</h1><p class="en-t">'+esc(c.en)+'</p></div>';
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
    var rb = document.getElementById('readBtn');
    rb.addEventListener('click', function(){
      var r = store.get('read',{});
      r[c.id] = !r[c.id];
      store.set('read', r);
      rb.setAttribute('data-on', r[c.id]?1:0);
      rb.innerHTML = r[c.id]?'&#10003; خلصت الفصل':'علّمه كمقروء';
    });
  }

  /* ---------- quiz ---------- */
  var qCh = 'all', qGrp = 'all';
  function quiz(){
    var h = '<div class="chead"><span class="kicker">Question bank</span><h1>بنك الأسئلة</h1>'+
      '<p class="sub-ar">'+C.quiz.length+' سؤال: أسئلة على الفصول، وأسئلة الكويزات القديمة، والمصطلحات اللي برّا المحاضرات</p></div>';
    h += '<div class="chips" id="grp"><button class="chip on" data-f="all">الكل</button>'+
         '<button class="chip" data-f="deck">على الفصول</button>'+
         '<button class="chip" data-f="papers">الكويزات</button></div>';
    h += '<div class="chips" id="chips"><button class="chip on" data-f="all">الكل</button>';
    C.chapters.forEach(function(c){ h += '<button class="chip num" data-f="'+c.id+'">'+c.id+'</button>'; });
    h += '</div><div id="qlist"></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>بنك الأسئلة</b>';
    barB.classList.remove('hide');

    function paint(){
      var list = C.quiz.filter(function(q){
        if(qCh!=='all' && String(q.ch)!==String(qCh)) return false;
        if(qGrp==='deck') return !isPaper(q.src);
        if(qGrp==='papers') return isPaper(q.src);
        return true;
      });
      var el = document.getElementById('qlist');
      if(!list.length){ el.innerHTML = '<div class="center">مفيش أسئلة هنا لسه.</div>'; return; }
      el.innerHTML = list.map(function(q,idx){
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
    var h = '<div class="chead"><span class="kicker">Last sheet</span><h1>الورقة الأخيرة</h1>'+
      '<p class="sub-ar">الأرقام والقوائم والفروقات اللي لازم تكون في دماغك</p></div>';
    h += C.sheet.map(function(s){
      return '<div class="sheet-sec'+(s.inline?' inline':'')+'"><h2>'+esc(s.ar)+' <span class="en">'+esc(s.en)+'</span></h2><ul>'+
        s.items.map(function(it){ return '<li>'+it+'</li>'; }).join('')+
      '</ul></div>';
    }).join('');
    h += '<div class="pnav"><a class="next" href="#/quiz"><span class="lbl">التالي</span><span class="tt">بنك الأسئلة</span></a></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>الورقة الأخيرة</b>';
    barB.classList.remove('hide');
  }

  /* ---------- video ---------- */
  function video(){
    var V = C.video;
    if(!V || !V.src){ root.innerHTML='<div class="center">الفيديو لسه بيتعمل.</div>'; return; }
    var h = '<div class="chead"><span class="kicker">Watch</span><h1>فيديو الملخص</h1>'+
      '<p class="sub-ar">'+esc(V.len||'')+' · المصطلحات إنجليزي والشرح مصري</p></div>';
    h += '<div class="player"><video id="vid" controls playsinline preload="metadata" poster="'+esc(V.poster||'')+'">'+
         '<source src="'+esc(V.src)+'" type="video/mp4"></video></div>';
    h += '<div class="vchips" id="vchips">';
    (V.chapters||[]).forEach(function(c,i){
      h += '<button class="chip" data-t="'+c.t+'">'+esc(c.label)+'</button>';
    });
    h += '</div>';
    h += '<div class="pnav"><a class="next" href="#/quiz"><span class="lbl">التالي</span><span class="tt">بنك الأسئلة</span></a></div>';
    root.innerHTML = h;
    barT.innerHTML = '<b>فيديو الملخص</b>';
    barB.classList.remove('hide');
    var v = document.getElementById('vid');
    document.getElementById('vchips').addEventListener('click', function(e){
      var b = e.target.closest('.chip'); if(!b) return;
      v.currentTime = parseFloat(b.getAttribute('data-t'));
      v.play();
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
  barB.addEventListener('click', function(){ if(history.indexOf && history.length>1) history.back(); else location.hash='#/'; });
  route();
})();
