window.CT_SYNC = 'https://ct-reviews.elembe9945.workers.dev';

window.CTSync = {
  enabled: function(){ return !!window.CT_SYNC; },
  load: function(){
    if(!window.CT_SYNC) return Promise.resolve([]);
    return fetch(window.CT_SYNC + '/reviews', { cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : []; })
      .then(function(a){ return Array.isArray(a) ? a : []; })
      .catch(function(){ return []; });
  },
  add: function(rec){
    if(!window.CT_SYNC) return Promise.resolve(false);
    return fetch(window.CT_SYNC + '/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rec)
    }).then(function(r){ return r.ok; }).catch(function(){ return false; });
  }
};
