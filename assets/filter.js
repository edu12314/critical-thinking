/* Matches the blocklist against English, Arabic and Franco, and survives
   dots, spaces, asterisks, leet digits and stretched letters between the letters. */
(function(){
  var W = window.BADWORDS || {en:[],ar:[],franco:[]};
  var LEET = {'0':'o','1':'i','3':'e','4':'a','5':'s','6':'g','7':'t','8':'b','9':'g','@':'a','$':'s','!':'i','|':'i','+':'t'};
  var LETTER = 'a-z0-9\\u0621-\\u064A';
  var JOIN = new RegExp('([' + LETTER + '])[^\\s' + LETTER + ']+([' + LETTER + '])', 'g');
  var RUN  = new RegExp('(^|\\s)((?:[' + LETTER + ']\\s){2,}[' + LETTER + '])(?=\\s|$)', 'g');
  var KEEP = new RegExp('[^' + LETTER + ']+', 'g');
  var ARL = /[\u0621-\u064A]/;
  var LATL = /[a-z0-9]/;

  function base(s){
    s = String(s == null ? '' : s).toLowerCase();
    try{ s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); }catch(e){}
    s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    for(var i = 0; i < 6; i++){
      var prev = s;
      s = s.replace(JOIN, '$1$2');
      if(s === prev) break;
    }
    s = s.replace(RUN, function(m){ return m.replace(/\s/g, ''); });
    s = s.replace(KEEP, ' ').trim();
    return s;
  }
  function leetRaw(s){ return String(s == null ? '' : s).toLowerCase().replace(/[013456789@$!|+]/g, function(c){ return LEET[c] || c; }); }
  function squash(s){ return s.replace(/(.)\1{2,}/g, '$1'); }

  function hit(hay, needle){
    if(!needle) return false;
    var ar = ARL.test(needle);
    var i = hay.indexOf(needle);
    while(i > -1){
      var b = hay[i - 1], a = hay[i + needle.length];
      var okB = ar ? !(b && ARL.test(b)) : !(b && LATL.test(b));
      var okA = ar ? !(a && ARL.test(a)) : !(a && LATL.test(a));
      if(okB && okA) return true;
      i = hay.indexOf(needle, i + 1);
    }
    return false;
  }
  function scan(hay, list){
    for(var i = 0; i < list.length; i++){
      var t = base(list[i]);
      if(t && hit(hay, t)) return list[i];
    }
    return null;
  }

  window.cleanText = function(text){
    var b = base(text);
    if(!b) return { ok: true, hit: null };
    var l = base(leetRaw(text)), sq = squash(b), sql = squash(l);
    var found = scan(b, W.ar) || scan(b, W.franco) || scan(l, W.en)
             || scan(sq, W.ar) || scan(sq, W.franco) || scan(sql, W.en);
    return { ok: !found, hit: found || null };
  };

  window.cleanName = function(name){
    var n = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
    if(n.length < 2) return { ok: false, reason: 'short', hit: null };
    if(n.length > 24) return { ok: false, reason: 'long', hit: null };
    if(!/[\u0621-\u064Aa-zA-Z]/.test(n)) return { ok: false, reason: 'short', hit: null };
    var r = window.cleanText(n);
    if(!r.ok) return { ok: false, reason: 'bad', hit: r.hit };
    return { ok: true, reason: null, hit: null };
  };
})();
