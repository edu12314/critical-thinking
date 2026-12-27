/* "حل معايا" — reads a question out loud in a recorded voice and listens for the answer. */
(function(){
  var MIC = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3.5"/></svg>';
  var LETTERS = 'ABCDEF';

  function strip(html){
    var d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function norm(t){
    return (t || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\w\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  var LETTER_WORDS = {
    a:0, b:1, c:2, d:3, e:4, f:5,
    'ا':0, 'ب':1, 'ج':2, 'د':3,
    'سي':2, 'سى':2, 'سين':2, 'بي':1, 'بى':1, 'دي':3, 'دى':3, 'اي':0, 'أي':0, 'ايه':0, 'اى':0
  };
  var ORD = {اول:0,'الاول':0,first:0,one:0,واحد:0,
             تاني:1,'التاني':1,ثاني:1,'الثاني':1,second:1,two:1,اتنين:1,
             تالت:2,'التالت':2,ثالث:2,'الثالث':2,third:2,three:2,تلاته:2,
             رابع:3,'الرابع':3,fourth:3,four:3,اربعه:3,
             خامس:4,'الخامس':4,fifth:4,five:4};

  function pick(text, opts){
    var t = norm(text);
    if(!t) return -1;
    var words = t.split(' ');
    for(var i = 0; i < words.length; i++){
      var w = words[i];
      if(LETTER_WORDS.hasOwnProperty(w) && (w.length > 1 || words.length === 1 || LETTER_WORDS[w] < opts.length)) return LETTER_WORDS[w];
    }
    for(var j = 0; j < words.length; j++){
      if(ORD.hasOwnProperty(words[j])) return ORD[words[j]];
    }
    var best = -1, bestScore = 0;
    opts.forEach(function(o, k){
      var ow = norm(o).split(' ').filter(function(x){ return x.length > 2; });
      if(!ow.length) return;
      var hit = 0;
      ow.forEach(function(x){ if(t.indexOf(x) > -1) hit++; });
      var sc = hit / ow.length;
      if(hit >= 2 && sc > bestScore){ bestScore = sc; best = k; }
    });
    if(bestScore >= 0.4) return best;
    return -1;
  }
  function isYes(t){ return /(اه|ايوه|ايوة|نعم|تمام|ماشي|يلا|اكيد|طبعا|yes|yeah|ok|okay|sure)/.test(norm(t)); }
  function isNo(t){ return /(لا|لأ|مش|كمل|كفايه|بلاش|no|nope|skip|next)/.test(norm(t)); }

  window.renderSolve = function(root, C, store){
    var Q = C.quiz || [], S = C.solutions || {};
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var canSpeak = ('speechSynthesis' in window);

    var chap = store.get('svchap', 0) || 0;
    var idx = 0, streak = 0, best = store.get('svbest', 0) || 0;
    var rec = null, listening = false, running = false, answered = false, tries = 0, posting = false;
    var curAudio = null;

    root.innerHTML =
      '<div class="chead"><span class="kicker">Voice</span><h1>حل معايا</h1>'+
      '<p class="sub-ar">بقولك السؤال، وانت تجاوب بصوتك</p></div>'+
      '<div class="sv-chaps" id="svChaps"></div>'+
      '<div class="sv-prog"><div class="sv-bar"><i id="svBar"></i></div>'+
        '<span class="sv-count" id="svCount" dir="ltr"></span>'+
        '<span class="sv-streak" id="svStreak"></span></div>'+
      '<div class="sv-card">'+
        '<div class="sv-top"><span class="sv-n" id="svN"></span><span class="sv-ch" id="svCh"></span></div>'+
        '<div class="sv-q" id="svQ" dir="ltr"></div>'+
        '<div class="sv-opts" id="svO"></div>'+
      '</div>'+
      '<div class="sv-explain" id="svEx"></div>'+
      '<div class="sv-pad">'+
        '<button class="sv-mic" id="svMic" aria-label="ابدأ">'+MIC+'</button>'+
        '<div class="sv-state" id="svState">دوس على المايك ونبدأ</div>'+
        '<div class="sv-heard" id="svHeard"></div>'+
      '</div>'+
      '<div class="sv-type"><input id="svType" placeholder="أو اكتب A / B / C / D" maxlength="40" dir="ltr"><button id="svTypeGo">جاوب</button></div>'+
      '<div class="sv-actions">'+
        '<button class="btn ghost" id="svReveal">وريني الإجابة</button>'+
        '<button class="btn ghost" id="svAgain">اسمع تاني</button>'+
        '<button class="btn ghost" id="svSkip">تخطى</button>'+
      '</div>'+
      (SR ? '' : '<p class="sv-warn">المايك مش شغال على المتصفح ده — اكتب الإجابة أو اختار من الزراير.</p>');

    var elChaps = document.getElementById('svChaps'), elBar = document.getElementById('svBar'),
        elCount = document.getElementById('svCount'), elStreak = document.getElementById('svStreak'),
        elN = document.getElementById('svN'), elCh = document.getElementById('svCh'),
        elQ = document.getElementById('svQ'), elO = document.getElementById('svO'),
        elMic = document.getElementById('svMic'), elState = document.getElementById('svState'),
        elHeard = document.getElementById('svHeard'), elEx = document.getElementById('svEx'),
        elType = document.getElementById('svType');

    function pool(){
      if(!chap) return Q.map(function(q, i){ return i; });
      var out = [];
      Q.forEach(function(q, i){ if(String(q.ch) === String(chap)) out.push(i); });
      return out;
    }
    function current(){ return pool()[idx]; }

    function setState(t, cls){ elState.textContent = t || ''; elState.className = 'sv-state' + (cls ? ' ' + cls : ''); }
    function setMic(mode){ elMic.className = 'sv-mic' + (mode ? ' ' + mode : ''); }
    function say(t){ elHeard.textContent = t || ''; }

    function paintChaps(){
      var html = '<button class="sv-cp' + (chap === 0 ? ' on' : '') + '" data-c="0">الكل</button>';
      var seen = {};
      Q.forEach(function(q){ seen[q.ch] = (seen[q.ch] || 0) + 1; });
      Object.keys(seen).sort().forEach(function(c){
        html += '<button class="sv-cp' + (String(chap) === String(c) ? ' on' : '') + '" data-c="' + c + '">' + c + ' <i>' + seen[c] + '</i></button>';
      });
      elChaps.innerHTML = html;
    }

    function playFile(src, cb){
      stopAudio();
      var done = false;
      function fin(){ if(done) return; done = true; if(cb) cb(); }
      try{
        var a = new Audio(src);
        a.preload = 'auto';
        a.onended = fin;
        a.onerror = function(){ curAudio = null; fin(); };
        a.playbackRate = store.get('svrate', 1) || 1;
        var pr = a.play();
        if(pr && pr.catch) pr.catch(function(){ curAudio = null; fin(); });
        setTimeout(fin, 25000);
        curAudio = a;
      }catch(e){ fin(); }
    }
    function stopAudio(){ try{ if(curAudio){ curAudio.pause(); curAudio = null; } }catch(e){} try{ speechSynthesis.cancel(); }catch(e){} }

    function speak(text, lang, cb){
      if(!canSpeak || !text){ if(cb) setTimeout(cb, 100); return; }
      try{ speechSynthesis.cancel(); }catch(e){}
      var u = new SpeechSynthesisUtterance(text);
      u.lang = lang || 'ar-EG';
      u.rate = 0.97;
      var done = false;
      function fin(){ if(done) return; done = true; if(cb) cb(); }
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, Math.min(60000, 900 + text.length * 90));
      speechSynthesis.speak(u);
    }
    function feedback(name, cb){ playFile('audio/fb/' + name + '.mp3', cb); }

    function draw(){
      var i = current();
      if(i == null){ root.querySelector('.sv-card').innerHTML = '<p class="sv-warn">مفيش أسئلة في الفصل ده.</p>'; return; }
      var q = Q[i];
      var p = pool();
      elN.textContent = (idx + 1) + ' / ' + p.length;
      elCh.textContent = 'فصل ' + q.ch;
      elQ.textContent = q.q;
      elO.innerHTML = q.opts.map(function(o, k){
        return '<div class="sv-opt" data-k="' + k + '"><span class="sv-l">' + LETTERS[k] + '</span><span class="sv-t" dir="ltr">' + o + '</span></div>';
      }).join('');
      elBar.style.width = ((idx) / Math.max(1, p.length) * 100) + '%';
      elCount.textContent = (idx + 1) + '/' + p.length;
      elStreak.textContent = streak > 1 ? streak + ' صح على التوالي' : (best > 1 ? 'أحسن نتيجة ' + best : '');
      answered = false; tries = 0;
      elEx.classList.remove('on'); elEx.innerHTML = '';
      say(''); setMic(''); setState('دوس على المايك ونبدأ');
      store.set('svpos' + chap, idx);
    }

    function mark(k){
      [].forEach.call(elO.querySelectorAll('.sv-opt'), function(el){
        var kk = parseInt(el.getAttribute('data-k'), 10);
        el.classList.toggle('right', kk === Q[current()].a);
        if(kk === k && kk !== Q[current()].a) el.classList.add('bad');
      });
    }
    function showExplain(){
      var s = S[current()]; if(!s) return;
      var w = s.wrong || {}, keys = Object.keys(w);
      var h = '<div class="sv-ex-h">ليه دي صح</div><p>' + strip(s.why) + '</p>';
      if(keys.length){
        h += '<div class="sv-ex-h">وليه الباقي غلط</div><ul>';
        keys.forEach(function(k){ h += '<li><b>' + k + '</b> ' + strip(w[k]) + '</li>'; });
        h += '</ul>';
      }
      elEx.innerHTML = h; elEx.classList.add('on');
    }

    function questionText(){
      var q = Q[current()];
      return 'Question. ' + q.q + ' . ' + q.opts.map(function(o, k){ return LETTERS[k] + '. ' + o; }).join(' . ');
    }

    function listen(onText){
      if(!SR){ setState('اختار الإجابة من الزراير أو اكتبها'); return; }
      if(listening){ try{ rec.abort(); }catch(e){} return; }
      try{ rec = new SR(); }catch(e){ setState('المايك مش متاح'); return; }
      rec.lang = 'ar-EG';
      rec.interimResults = false;
      rec.maxAlternatives = 4;
      rec.continuous = false;
      listening = true;
      setMic('on'); setState('بسمعك...');
      rec.onresult = function(e){
        var txt = '';
        try{
          for(var i = 0; i < e.results[0].length; i++){
            var alt = e.results[0][i].transcript || '';
            if(alt){ txt = alt; break; }
          }
        }catch(err){}
        listening = false; setMic('');
        onText(txt);
      };
      rec.onerror = function(ev){
        listening = false; setMic('');
        if(ev.error === 'not-allowed' || ev.error === 'service-not-allowed'){
          setState('المايك مش مسموح. اكتب الإجابة');
          return;
        }
        onText('');
      };
      rec.onend = function(){ listening = false; setMic(''); };
      try{ rec.start(); }catch(err){ listening = false; setMic(''); onText(''); }
    }

    function judge(txt){
      var q = Q[current()];
      var k = pick(txt, q.opts);
      if(k < 0){
        tries++;
        if(tries <= 2){
          setState('مفهمتش، قول تاني');
          feedback('unclear', function(){ setTimeout(askAnswer, 350); });
        } else setState('مش واضح. اختار أو اكتب الإجابة');
        return;
      }
      answered = true;
      mark(k);
      if(k === q.a){
        streak++; if(streak > best){ best = streak; store.set('svbest', best); }
        setState('تمام!');
        showExplain();
        feedback('right', function(){ setTimeout(askExplain, 300); });
      } else {
        streak = 0;
        setState('لأ، الصح ' + LETTERS[q.a]);
        showExplain();
        feedback('wrong', function(){ setTimeout(askExplain, 300); });
      }
      elStreak.textContent = streak > 1 ? streak + ' صح على التوالي' : '';
    }

    function askAnswer(){
      if(answered) return;
      setState('قول الإجابة');
      listen(function(txt){
        say(txt ? 'سمعت: ' + txt : '');
        if(!txt){
          tries++;
          if(tries <= 2){
            setState('مسمعتش، حاول تاني');
            feedback('miss', function(){ setTimeout(askAnswer, 350); });
          } else setState('مش سامعك. اكتب الإجابة أو اختار');
          return;
        }
        judge(txt);
      });
    }

    function askExplain(){
      setState('تحب نكمل؟ قول أيوه أو لا');
      listen(function(txt){
        if(!txt || isNo(txt)){ setState('ماشي، نكمل'); feedback('next', function(){ setTimeout(nextQuestion, 300); }); return; }
        if(isYes(txt)){ setState('الشرح تحت — قول تاني لما تخلص'); return; }
        setState('قول أيوه أو لا');
      });
    }

    function start(){
      if(running) return;
      running = true;
      setState('بقرا السؤال...');
      var i = current(), n = String(i + 1);
      while(n.length < 3) n = '0' + n;
      var done = false;
      function after(){ if(done) return; done = true; running = false; setTimeout(function(){ if(!answered) askAnswer(); }, 350); }
      playFile('audio/q/q' + n + '.mp3', function(){
        if(!curAudio) speak(questionText(), 'en', after);
        else after();
      });
    }

    function nextQuestion(){
      stopAudio();
      var p = pool();
      if(idx + 1 >= p.length){ setState('خلصت الفصل ده. ' + (streak ? streak + ' صح على التوالي.' : 'جرب فصل تاني.')); idx = 0; draw(); return; }
      idx++;
      store.set('svpos' + chap, idx);
      draw(); start();
    }

    /* ---- events ---- */
    elChaps.addEventListener('click', function(e){
      var b = e.target.closest('.sv-cp'); if(!b) return;
      stopAudio(); chap = parseInt(b.getAttribute('data-c'), 10);
      store.set('svchap', chap);
      idx = store.get('svpos' + chap, 0) || 0;
      if(idx >= pool().length) idx = 0;
      paintChaps(); draw(); setState('دوس على المايك ونبدأ');
    });
    elMic.addEventListener('click', function(){ if(!running) start(); });
    document.getElementById('svAgain').addEventListener('click', function(){ running = false; stopAudio(); start(); });
    document.getElementById('svSkip').addEventListener('click', function(){ running = false; streak = 0; nextQuestion(); });
    document.getElementById('svReveal').addEventListener('click', function(){
      if(answered) return;
      answered = true; streak = 0;
      mark(-1); showExplain();
      setState('الإجابة الصح ' + LETTERS[Q[current()].a]);
    });
    elO.addEventListener('click', function(e){
      var el = e.target.closest('.sv-opt'); if(!el || answered) return;
      answered = true; mark(parseInt(el.getAttribute('data-k'), 10));
      if(parseInt(el.getAttribute('data-k'), 10) === Q[current()].a){
        streak++; if(streak > best){ best = streak; store.set('svbest', best); }
        setState('تمام!'); showExplain();
        feedback('right');
      } else {
        streak = 0; setState('لأ، الصح ' + LETTERS[Q[current()].a]); showExplain(); feedback('wrong');
      }
    });
    function typed(){
      var v = elType.value.trim(); if(!v) return;
      elType.value = '';
      if(answered){ nextQuestion(); return; }
      answered = true;
      var k = pick(v, Q[current()].opts);
      if(k < 0){ answered = false; setState('مش فاهم الإجابة، جرب A أو B أو C أو D'); return; }
      mark(k);
      if(k === Q[current()].a){ streak++; setState('تمام!'); feedback('right'); }
      else { streak = 0; setState('لأ، الصح ' + LETTERS[Q[current()].a]); feedback('wrong'); }
      showExplain();
    }
    document.getElementById('svTypeGo').addEventListener('click', typed);
    elType.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); typed(); } });

    paintChaps();
    var saved = store.get('svpos' + chap, 0) || 0;
    idx = (saved < pool().length) ? saved : 0;
    draw();
    if(canSpeak){ try{ speechSynthesis.getVoices(); }catch(e){} }
  };
})();
