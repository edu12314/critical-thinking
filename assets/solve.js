/* "حل معايا" — the site reads a question out loud and listens for the answer. */
(function(){
  var LET = ['A','B','C','D'];
  var MIC = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3.5"/></svg>';

  function strip(html){
    var d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g,' ').trim();
  }
  function norm(t){
    return (t||'').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
      .replace(/[^\w\u0600-\u06FF\s]/g,' ')
      .replace(/\s+/g,' ').trim();
  }

  /* work out which option the student said */
  function pick(text, opts){
    var t = norm(text);
    if(!t) return -1;
    var words = t.split(' ');
    /* a bare letter, latin or arabic */
    var letterMap = {a:0,b:1,c:2,d:3,'ا':0,'ب':1,'ج':2,'د':3,
                     'سي':2,'سين':2,'بي':1,'دي':3,'اي':0,'أي':0,'ايه':0,
                     'سى':2,'دى':3,'بى':1};
    /* "C B A D" read out as one run */
    var seq = words.filter(function(w){ return letterMap.hasOwnProperty(w); });
    if(seq.length >= 2) return letterMap[seq[0]];
    for(var i=0;i<words.length;i++){
      var w = words[i];
      if(w.length === 1 && letterMap.hasOwnProperty(w)) return letterMap[w];
    }
    /* ordinal words */
    var ord = {اول:0,'الاول':0,first:0,one:0,واحد:0,تاني:1,التاني:1,ثاني:1,الثاني:1,second:1,two:1,اتنين:1,
               تالت:2,التالت:2,ثالث:2,الثالث:2,third:2,three:2,تلاته:2,رابع:3,الرابع:3,fourth:3,four:3,اربعه:3};
    for(var j=0;j<words.length;j++){ if(ord.hasOwnProperty(words[j])) return ord[words[j]]; }
    /* otherwise score by how much of each option was said */
    var best = -1, bestScore = 0;
    opts.forEach(function(o,k){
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
  function isYes(t){
    var n = norm(t);
    return /(اه|ايوه|ايوة|نعم|تمام|ماشي|يلا|اكيد|طبعا|yes|yeah|ok|okay|sure)/.test(n);
  }
  function isNo(t){
    var n = norm(t);
    return /(لا|لأ|مش|كمل|كفايه|بلاش|no|nope|skip|next)/.test(n);
  }

  window.renderSolve = function(root, C, store){
    var Q = C.quiz || [], S = C.solutions || {};
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var canSpeak = ('speechSynthesis' in window);
    var cur = store.get('solvepos', 0) || 0;
    if(cur >= Q.length) cur = 0;

    var rec = null, listening = false, running = false, wantAbort = false;
    var tries = 0, answered = false;

    root.innerHTML =
      '<div class="chead"><span class="kicker">Voice</span><h1>حل معايا</h1>'+
      '<p class="sub-ar">بقولك السؤال، وانت تجاوب بصوتك</p></div>'+
      '<div class="sv-card">'+
        '<div class="sv-top"><span class="sv-n" id="svN"></span><span class="sv-ch" id="svCh"></span></div>'+
        '<div class="sv-q" id="svQ" dir="ltr"></div>'+
        '<div class="sv-opts" id="svO"></div>'+
      '</div>'+
      '<div class="sv-pad">'+
        '<button class="sv-mic" id="svMic" aria-label="ابدأ">'+MIC+'</button>'+
        '<div class="sv-state" id="svState">دوس على المايك ونبدأ</div>'+
        '<div class="sv-heard" id="svHeard"></div>'+
      '</div>'+
      '<div class="sv-explain" id="svEx"></div>'+
      '<div class="sv-actions">'+
        '<button class="btn ghost" id="svAgain">اسمع السؤال تاني</button>'+
        '<button class="btn ghost" id="svNext">التالي</button>'+
      '</div>'+
      (SR ? '' : '<p class="sv-warn">المايك مش شغال على المتصفح ده. اختار الإجابة من الزراير تحت.</p>');

    var elN = document.getElementById('svN'), elCh = document.getElementById('svCh'),
        elQ = document.getElementById('svQ'), elO = document.getElementById('svO'),
        elMic = document.getElementById('svMic'), elState = document.getElementById('svState'),
        elHeard = document.getElementById('svHeard');

    function setState(t, cls){ elState.textContent = t || ''; elState.className = 'sv-state' + (cls ? ' ' + cls : ''); }
    function setMic(mode){ elMic.className = 'sv-mic' + (mode ? ' ' + mode : ''); }

    function voice(lang){
      var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
      for(var i=0;i<vs.length;i++){ if(vs[i].lang && vs[i].lang.toLowerCase().indexOf(lang) === 0) return vs[i]; }
      return null;
    }
    function playFile(src, cb){
      var done = false;
      function fin(){ if(done) return; done = true; if(cb) cb(); }
      try{
        var a = new Audio(src);
        a.preload = 'auto';
        a.onended = fin;
        a.onerror = function(){ fin(); };
        var pr = a.play();
        if(pr && pr.catch) pr.catch(function(){ fin(); });
        setTimeout(fin, 20000);
        curAudio = a;
      }catch(e){ fin(); }
    }
    var curAudio = null;
    function stopAudio(){ try{ if(curAudio){ curAudio.pause(); curAudio = null; } }catch(e){} try{ speechSynthesis.cancel(); }catch(e){} }
    function feedback(name, text, cb){
      playFile('audio/fb/' + name + '.mp3', function(){ if(cb) cb(); });
    }
    function speak(text, lang, cb){
      if(!canSpeak || !text){ if(cb) setTimeout(cb, 120); return; }
      try{ speechSynthesis.cancel(); }catch(e){}
      var u = new SpeechSynthesisUtterance(text);
      u.lang = lang || 'ar-EG';
      var v = voice(lang === 'en' ? 'en' : 'ar');
      if(v) u.voice = v;
      u.rate = 0.97;
      var done = false;
      function fin(){ if(done) return; done = true; if(cb) cb(); }
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, Math.min(60000, 900 + text.length * 90));
      speechSynthesis.speak(u);
    }

    function draw(){
      var q = Q[cur]; if(!q) return;
      elN.textContent = (cur+1) + ' / ' + Q.length;
      elCh.textContent = 'فصل ' + q.ch;
      elQ.textContent = q.q;
      elO.innerHTML = q.opts.map(function(o,k){
        return '<div class="sv-opt" data-k="'+k+'"><span class="sv-l">'+LET[k]+'</span><span class="sv-t" dir="ltr">'+o+'</span></div>';
      }).join('');
      answered = false; tries = 0;
      hideExplain();
      elHeard.textContent = '';
      setMic(''); setState('دوس على المايك ونبدأ');
    }

    function markResult(k){
      [].forEach.call(elO.querySelectorAll('.sv-opt'), function(el){
        var kk = parseInt(el.getAttribute('data-k'),10);
        el.classList.toggle('right', kk === Q[cur].a);
        if(kk === k && kk !== Q[cur].a) el.classList.add('bad');
      });
    }

    function showExplain(){
      var s = S[cur]; if(!s) return;
      var w = s.wrong || {};
      var h = '<div class="sv-ex-h">ليه دي صح</div><p>'+strip(s.why)+'</p>';
      var keys = Object.keys(w);
      if(keys.length){
        h += '<div class="sv-ex-h">وليه الباقي غلط</div><ul>';
        keys.forEach(function(k){ h += '<li><b>'+k+'</b> '+strip(w[k])+'</li>'; });
        h += '</ul>';
      }
      var el = document.getElementById('svEx');
      el.innerHTML = h; el.classList.add('on');
    }
    function hideExplain(){ var el = document.getElementById('svEx'); el.classList.remove('on'); el.innerHTML = ''; }
    function questionText(){
      var q = Q[cur];
      return 'Question ' + (cur+1) + '. ' + q.q + ' . ' + q.opts.map(function(o,k){ return LET[k] + '. ' + o; }).join(' . ');
    }

    function explainText(){
      var s = S[cur]; if(!s) return '';
      var out = 'ليه دي صح. ' + strip(s.why) + ' ';
      var w = s.wrong || {};
      Object.keys(w).forEach(function(k){ out += ' واختيار ' + k + ' غلط. ' + strip(w[k]) + ' '; });
      return out;
    }

    function nextQuestion(){
      stopAudio();
      cur = (cur + 1) % Q.length;
      store.set('solvepos', cur);
      draw();
      start();
    }

    function listen(onText){
      if(!SR){ setState('اختار الإجابة من الزراير'); return; }
      if(listening) { wantAbort = true; try{ rec.abort(); }catch(e){} return; }
      try{ rec = new SR(); }catch(e){ setState('المايك مش متاح'); return; }
      rec.lang = 'ar-EG';
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      rec.continuous = false;
      listening = true; wantAbort = false;
      setMic('on'); setState('بسمعك...');
      rec.onresult = function(e){
        var txt = '';
        try{ txt = e.results[0][0].transcript || ''; }catch(err){}
        listening = false; setMic('');
        onText(txt);
      };
      rec.onerror = function(e){
        listening = false; setMic('');
        if(e.error === 'no-speech' || e.error === 'aborted' && !wantAbort){
          if(wantAbort) return;
          onText('');
        } else if(e.error === 'not-allowed' || e.error === 'service-not-allowed'){
          setState('المايك مش مسموح. اختار من الزراير');
        } else {
          onText('');
        }
      };
      rec.onend = function(){ listening = false; setMic(''); };
      try{ rec.start(); }catch(err){ listening = false; setMic(''); onText(''); }
    }

    function askAnswer(){
      setState('قول الإجابة');
      listen(function(txt){
        elHeard.textContent = txt ? 'سمعت: ' + txt : '';
        if(!txt){
          tries++;
          if(tries <= 2){
            setState('مسمعتش، حاول تاني');
            feedback('miss', '', function(){ setTimeout(askAnswer, 350); });
          } else {
            setState('مش سامعك. اختار الإجابة من الزراير');
          }
          return;
        }
        var k = pick(txt, Q[cur].opts);
        if(k < 0){
          tries++;
          if(tries <= 2){
            setState('مفهمتش، قول تاني');
            feedback('unclear', '', function(){ setTimeout(askAnswer, 350); });
          } else {
            setState('مش واضح. اختار من الزراير');
          }
          return;
        }
        answered = true;
        markResult(k);
        if(k === Q[cur].a){
          setState('تمام!');
          showExplain();
          feedback('right', '', function(){ setTimeout(function(){ askExplain(); }, 300); });
        } else {
          setState('لأ، الصح ' + LET[Q[cur].a]);
          showExplain();
          feedback('wrong', '', function(){ setTimeout(function(){ askExplain(); }, 300); });
        }
      });
    }

    function askExplain(){
      listen(function(txt){
        if(!txt){ setState('قول أيوه أو لا'); setTimeout(askExplain, 400); return; }
        if(isNo(txt)){ setState('ماشي، نكمل'); feedback('next', '', function(){ setTimeout(nextQuestion, 300); }); return; }
        if(isYes(txt)){
          showExplain();
          setState('الشرح تحت — دوس التالي لما تخلص');
          return;
        }
        setState('قول أيوه أو لا');
        setTimeout(askExplain, 400);
      });
    }

    function start(){
      if(running) return;
      running = true;
      setState('بقرا السؤال...');
      var n = String(cur + 1);
      while(n.length < 3) n = '0' + n;
      var done = false;
      function after(){
        if(done) return; done = true;
        running = false;
        setTimeout(function(){ if(!answered) askAnswer(); }, 350);
      }
      playFile('audio/q/q' + n + '.mp3', function(){
        /* if the clip is missing, fall back to the browser voice */
        var a = curAudio;
        if(!a || a.error || a.readyState === 0){ speak(questionText(), 'en', after); }
        else after();
      });
    }

    elMic.addEventListener('click', function(){
      if(!running){ start(); }
    });
    document.getElementById('svAgain').addEventListener('click', function(){
      running = false; start();
    });
    document.getElementById('svNext').addEventListener('click', function(){
      running = false; nextQuestion();
    });
    elO.addEventListener('click', function(e){
      var el = e.target.closest('.sv-opt'); if(!el) return;
      var k = parseInt(el.getAttribute('data-k'),10);
      if(answered) return;
      answered = true; markResult(k);
      var ok = (k === Q[cur].a);
      setState(ok ? 'تمام!' : 'لأ، الصح ' + LET[Q[cur].a]);
      var ex = explainText();
      speak((ok ? 'تمام. ' : 'لأ. الإجابة الصح هي ' + LET[Q[cur].a] + '. ') + ex, 'ar-EG', function(){
        setState('تحب نكمل؟');
      });
    });

    if(canSpeak){ try{ speechSynthesis.getVoices(); }catch(e){} }
    draw();
  };
})();
