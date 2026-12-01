// The Outside Option front page.
// Reads data/items.json (written by the daily build) and draws one block per item.
// All text from feeds is inserted with textContent, never as HTML.
(function () {
  'use strict';
  var cfg = window.OO_CONFIG || {};
  var grid = document.getElementById('grid');
  var moreBtn = document.getElementById('more');
  var state = { items: [], research: [], researchAll: [], filter: 'all', topic: null, builtAt: 0, shown: cfg.firstPage || 14, votes: {}, clicks: {}, db: null, sample: false };

  var ADVENTURE = ['snow', 'climbing', 'cycling', 'paddling', 'hiking', 'running', 'fishing-hunting', 'surf'];
  function isMedia(i) { return i.media_type === 'film' || i.media_type === 'audio'; }
  // Feeds. Adventure, culture, and media do not overlap: a film or podcast is media,
  // a story about an activity is adventure, and every other story is culture.
  var FILTERS = [
    ['all', function () { return true; }],
    ['adventure', function (i) { return !isMedia(i) && overlap(i.topics, ADVENTURE); }],
    ['culture', function (i) { return !isMedia(i) && !overlap(i.topics, ADVENTURE); }],
    ['media', isMedia],
    ['research', function (i) { return i.media_type === 'research'; }],
    ['picks', function (i) { return i.hand_picked; }]
  ];
  // Topics. A second row of filters, applied inside the open feed. A story can fall under several.
  var TOPICS = [
    ['snow', function (i) { return overlap(i.topics, ['snow']); }],
    ['public lands', function (i) { return overlap(i.topics, ['public-lands', 'parks', 'policy', 'conservation', 'wildlife', 'climate', 'wildfire']); }],
    ['gear', function (i) { return overlap(i.topics, ['gear', 'tech']); }],
    ['bike', function (i) { return overlap(i.topics, ['cycling']); }],
    ['long reads', function (i) { return i.format === 'essay' || !!i.longform; }],
    ['hike', function (i) { return overlap(i.topics, ['hiking', 'running']); }],
    ['climb', function (i) { return overlap(i.topics, ['climbing']); }]
  ];
  function testOf(list, name) {
    var hit = list.filter(function (f) { return f[0] === name; })[0];
    return hit ? hit[1] : function () { return true; };
  }

  // ---------- small helpers ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function overlap(a, b) { return (a || []).some(function (x) { return b.indexOf(x) >= 0; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : '#'; }
  function link(url, text, cls) {
    var a = el('a', cls, text);
    a.href = safeUrl(url);
    if (a.getAttribute('href') !== '#') { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function age(iso) {
    var h = Math.max(0, (Date.now() - new Date(iso).getTime()) / 36e5);
    if (h < 1) return 'now';
    if (h < 24) return Math.round(h) + 'h';
    return Math.round(h / 24) + 'd';
  }
  function label(item) {
    var parts = [];
    if (item.topics && item.topics[0]) parts.push(item.topics[0].replace('-', ' '));
    var fmt = item.media_type === 'audio' || item.media_type === 'film' ? item.media_type : (item.format || 'news');
    parts.push(fmt.replace('-', ' '));
    if (item.duration_min) parts.push(item.duration_min + ' min');
    if (item.explore) parts.push('new source');
    return parts.join(' · ');
  }

  // ---------- generated artwork ----------
  // A flat ridgeline drawn from the item title. Stands in when an item has no
  // publisher image or the image fails to load.
  var PALETTES = [
    ['#D9E2DF', '#A9BDB7', '#6E8F88', '#2F4F4A'], ['#E9DACB', '#D8BFA9', '#C2A08A', '#6B5248'],
    ['#E4EAF0', '#F7F9FA', '#9FB2C4', '#5F7488'], ['#DCE5D8', '#B4C7AE', '#7D9A78', '#3D5A3C'],
    ['#2B3A44', '#3A4E5B', '#46606E', '#17232B'], ['#D6E3E6', '#B5CFD5', '#8FB3BC', '#3F7480']
  ];
  function ridge(seed) {
    var h = hash(seed), p = PALETTES[h % PALETTES.length], out = [];
    function rnd() { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return (h % 1000) / 1000; }
    out.push('<rect width="400" height="240" fill="' + p[0] + '"/>');
    out.push('<circle cx="' + (250 + rnd() * 110) + '" cy="' + (50 + rnd() * 40) + '" r="20" fill="' + p[1] + '"/>');
    [[120, 60], [165, 40], [200, 24]].forEach(function (band, k) {
      var d = 'M0 ' + (band[0] + rnd() * 20);
      for (var x = 50; x <= 400; x += 50) d += ' L' + x + ' ' + Math.round(band[0] - band[1] / 2 + rnd() * band[1]);
      out.push('<path d="' + d + ' V240 H0Z" fill="' + p[k + 1] + '"/>');
    });
    return '<svg viewBox="0 0 400 240" preserveAspectRatio="none" aria-hidden="true">' + out.join('') + '</svg>';
  }
  function wave(seed) {
    var h = hash(seed), d = '';
    for (var x = 4; x < 200; x += 8) { h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; var a = 2 + (h % 13); d += 'M' + x + ' ' + (16 - a) + 'V' + (16 + a); }
    return '<svg class="wave" viewBox="0 0 200 32" preserveAspectRatio="none" aria-hidden="true"><path d="' + d +
      '" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".55"/></svg>';
  }
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 L19 12 L8 19Z" fill="currentColor"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';

  // ---------- blocks ----------
  function mediaBox(item) {
    var box = el('div', 'media');
    function fallback() { box.querySelectorAll('img').forEach(function (n) { n.remove(); }); box.insertAdjacentHTML('afterbegin', ridge(item.title)); }
    if (item.thumbnail_url && safeUrl(item.thumbnail_url) !== '#') {
      var img = el('img');
      img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
      img.onerror = fallback;
      img.src = item.thumbnail_url;
      box.appendChild(img);
    } else { fallback(); }
    if (item.media_type === 'film') {
      var play = link(item.url, null, 'play');
      play.setAttribute('aria-label', 'Play film: ' + item.title);
      play.innerHTML = PLAY;
      if (cfg.inlineEmbeds && /^https:\/\/(www\.youtube\.com\/embed|player\.vimeo\.com\/video)\//.test(item.embed_url || '')) {
        play.addEventListener('click', function (e) {
          e.preventDefault();
          var frame = el('iframe');
          frame.src = item.embed_url + '?autoplay=1';
          frame.title = item.title;
          frame.allow = 'autoplay; fullscreen; picture-in-picture';
          box.textContent = '';
          box.appendChild(frame);
        });
      }
      box.appendChild(play);
    }
    return box;
  }

  function textBox(item, keepBlurb) {
    var box = el('div', 'text');
    var lab = el('span', 'label');
    // The pick mark is always in the label and hidden until the story is starred, so a star can show it without a redraw.
    var pick = el('span', 'picked', '★ pick · ');
    pick.hidden = !item.hand_picked;
    lab.appendChild(pick);
    lab.appendChild(document.createTextNode((item.tier === 'lead' ? 'lead · ' : '') + label(item)));
    box.appendChild(lab);
    var title = el(item.tier === 'lead' ? 'h1' : 'h2', 'title');
    title.appendChild(link(item.url, item.title));
    box.appendChild(title);
    if (item.blurb) box.appendChild(el('p', 'blurb' + (keepBlurb ? ' keep' : ''), item.blurb));
    if (item.curator_note) box.appendChild(el('p', 'blurb keep note', item.curator_note));
    return box;
  }

  function metaRow(item) {
    var row = el('div', 'meta');
    var wall = item.paywall === 'hard' ? ' · paywall' : item.paywall === 'metered' ? ' · metered' : '';
    // The click count is loaded only for the curator. Readers never see it.
    var opened = state.clicks[item.id] ? ' · ' + state.clicks[item.id] + (state.clicks[item.id] === 1 ? ' click' : ' clicks') : '';
    var label = el('span');
    // "new" marks a story added in the day before this edition was built.
    if (state.builtAt && item.created_at && state.builtAt - Date.parse(item.created_at) < 86400000) {
      label.appendChild(el('span', 'new-tag', 'new'));
    }
    label.appendChild(document.createTextNode((item.source_name || '').toLowerCase() + ' · ' + age(item.published_at) + wall + opened));
    row.appendChild(label);
    var votes = el('div', 'votes');
    // The star marks a pick. Readers see the mark after the next build.
    var star = el('button', 'vote star', '★');
    star.type = 'button';
    star.setAttribute('aria-label', 'Pick: ' + item.title);
    star.setAttribute('aria-pressed', String(!!item.hand_picked));
    star.addEventListener('click', function () { togglePick(item); });
    votes.appendChild(star);
    [[1, '↑', 'Upvote'], [-1, '↓', 'Downvote']].forEach(function (v) {
      var b = el('button', 'vote', v[1]);
      b.type = 'button';
      b.setAttribute('aria-label', v[2] + ': ' + item.title);
      b.setAttribute('aria-pressed', String(state.votes[item.id] === v[0]));
      b.addEventListener('click', function () { castVote(item, v[0]); });
      votes.appendChild(b);
    });
    row.appendChild(votes);
    return row;
  }

  function audioBlock(item) {
    var text = textBox(item, item.hand_picked);
    var player = el('div', 'player');
    var btn = el('button', 'play');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Play episode: ' + item.title);
    btn.innerHTML = PLAY;
    var audio = null;
    btn.addEventListener('click', function () {
      if (safeUrl(item.embed_url) === '#') { if (safeUrl(item.url) !== '#') window.open(item.url, '_blank', 'noopener'); return; }
      if (!audio) { audio = new Audio(item.embed_url); audio.addEventListener('ended', function () { btn.innerHTML = PLAY; }); }
      if (audio.paused) { audio.play().then(function () { btn.innerHTML = PAUSE; }).catch(function () {}); }
      else { audio.pause(); btn.innerHTML = PLAY; }
    });
    player.appendChild(btn);
    player.insertAdjacentHTML('beforeend', wave(item.title));
    text.appendChild(player);
    text.appendChild(metaRow(item));
    return text;
  }

  function block(item, wide) {
    var lead = item.tier === 'lead';
    var hasPicture = !!item.thumbnail_url || item.media_type === 'film' || item.format === 'photo';
    var node = el('article', 'block');
    node.dataset.id = item.id;
    if (item.media_type === 'audio' && !lead) {
      node.classList.add('audio');
      node.appendChild(audioBlock(item));
    } else if (lead || hasPicture) {
      if (lead) node.classList.add('lead', 'w3');
      else if (wide) node.classList.add('w2');
      node.appendChild(mediaBox(item));
      var text = textBox(item, lead || item.hand_picked);
      text.appendChild(metaRow(item));
      node.appendChild(text);
    } else {
      node.classList.add('plain', 'tone-' + (1 + hash(item.title) % 3));
      var plain = textBox(item, item.hand_picked);
      plain.appendChild(metaRow(item));
      node.appendChild(plain);
    }
    if (state.votes[item.id] === -1) node.classList.add('gone');
    return node;
  }

  // Front-page research block: a short list that links to the full research view.
  function researchBlock(items) {
    var node = el('section', 'block research');
    node.setAttribute('aria-label', 'New research');
    node.appendChild(el('h2', null, '> new research'));
    items.forEach(function (item) {
      var a = link(item.url, item.title);
      a.dataset.clickId = item.id;
      a.appendChild(el('small', null, (item.source_name || '').toLowerCase() + ' · ' + age(item.published_at)));
      node.appendChild(a);
    });
    if (state.researchAll.length > items.length) {
      var all = el('button', 'linklike mono', '[all ' + state.researchAll.length + ' papers]');
      all.type = 'button';
      all.addEventListener('click', function () {
        state.filter = 'research';
        renderFilters();
        render();
        window.scrollTo(0, 0);
      });
      node.appendChild(all);
    }
    return node;
  }

  // One paper in the research view. The summary opens on hover with a mouse and
  // with the [+] button on a touch screen. A paper with no summary shows its blurb.
  function paper(item) {
    var node = el('article', 'paper');
    node.dataset.id = item.id;
    var title = el('h3', 'paper-title');
    var pick = el('span', 'picked', '★ ');
    pick.hidden = !item.hand_picked;
    title.appendChild(pick);
    title.appendChild(link(item.url, item.title));
    node.appendChild(title);
    var detail = item.summary || item.blurb;
    if (detail) {
      var toggle = el('button', 'paper-toggle mono', '[+]');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Summary: ' + item.title);
      toggle.addEventListener('click', function () {
        var open = node.classList.toggle('open');
        toggle.textContent = open ? '[-]' : '[+]';
        toggle.setAttribute('aria-expanded', String(open));
      });
      node.appendChild(toggle);
      node.appendChild(el('p', 'paper-summary', detail));
    }
    node.appendChild(metaRow(item));
    if (state.votes[item.id] === -1) node.classList.add('gone');
    return node;
  }

  // Research view: every paper in the edition, full width, economics first.
  function researchView(items) {
    var node = el('section', 'research-view');
    [['economics', '> economics'], ['policy', '> policy'], ['science', '> science']].forEach(function (f) {
      var papers = items.filter(function (i) { return (i.field || 'economics') === f[0]; });
      if (!papers.length) return;
      node.appendChild(el('h2', null, f[1]));
      var list = el('div', 'papers');
      papers.forEach(function (item) { list.appendChild(paper(item)); });
      node.appendChild(list);
    });
    return node;
  }

  // ---------- page ----------
  var observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); observer.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -40px 0px' })
    : null;

  function render() {
    var all = state.filter === 'research' ? state.researchAll : state.items.filter(testOf(FILTERS, state.filter));
    if (state.topic && state.filter !== 'research') all = all.filter(testOf(TOPICS, state.topic));
    grid.textContent = '';
    if (!all.length) {
      grid.appendChild(el('p', 'empty mono muted', state.items.length ? 'nothing under this heading today.' : 'nothing yet. the first build has not run.'));
      moreBtn.hidden = true;
      return;
    }
    if (state.filter === 'research') {
      grid.appendChild(researchView(all));
      moreBtn.hidden = true;
    } else {
      var visible = all.slice(0, state.shown + 1);
      var wideLeft = 2;  // at most two double-width blocks per screenful
      visible.forEach(function (item, n) {
        var wide = item.tier === 'featured' && wideLeft > 0 && (!!item.thumbnail_url || item.media_type === 'film');
        if (wide) wideLeft--;
        grid.appendChild(block(item, wide));
        if (n === 3 && state.filter === 'all' && !state.topic && state.research.length) grid.appendChild(researchBlock(state.research));
      });
      moreBtn.hidden = all.length <= visible.length;
    }
    Array.prototype.forEach.call(grid.children, function (n, k) {
      n.style.transitionDelay = (k % 3) * 0.1 + 's';
      if (observer) observer.observe(n); else n.classList.add('in');
    });
  }

  // A heading shows only when the current edition has at least one item under it.
  function hasItems(name, test) {
    if (name === 'all') return true;
    if (name === 'research') return state.researchAll.length > 0;
    return state.items.some(test);
  }

  function renderFilters() {
    var nav = document.getElementById('filters');
    nav.textContent = '';
    if (!hasItems(state.filter, function () { return true; }) ||
        !FILTERS.some(function (f) { return f[0] === state.filter && hasItems(f[0], f[1]); })) state.filter = 'all';
    FILTERS.forEach(function (f) {
      if (!hasItems(f[0], f[1])) return;
      var b = el('button', null, '[' + f[0] + ']');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(f[0] === state.filter));
      b.addEventListener('click', function () {
        state.filter = f[0];
        state.topic = null;
        state.shown = cfg.firstPage || 14;
        Array.prototype.forEach.call(nav.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
        renderTopics();
        render();
      });
      nav.appendChild(b);
    });
    renderTopics();
  }

  // The topic row lists the topics that have a story in the open feed. A second press clears the topic.
  function renderTopics() {
    var nav = document.getElementById('topics');
    if (!nav) return;
    nav.textContent = '';
    var inFeed = state.filter === 'research' ? [] : state.items.filter(testOf(FILTERS, state.filter));
    TOPICS.forEach(function (t) {
      if (!inFeed.some(t[1])) return;
      var b = el('button', null, t[0]);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(t[0] === state.topic));
      b.addEventListener('click', function () {
        state.topic = state.topic === t[0] ? null : t[0];
        state.shown = cfg.firstPage || 14;
        Array.prototype.forEach.call(nav.children, function (c) { c.setAttribute('aria-pressed', String(c === b && !!state.topic)); });
        render();
      });
      nav.appendChild(b);
    });
    nav.hidden = !nav.children.length;
  }

  // ---------- click counts ----------
  // One record per story per visit: the story and the time, nothing about the reader.
  // The curator's own clicks are not counted. Counts show which stories readers open.
  var counted = {};
  grid.addEventListener('click', function (e) {
    var target = e.target.closest ? e.target.closest('a[href], button.play') : null;
    if (!target || !cfg.supabaseUrl || !cfg.supabaseAnonKey || state.sample) return;
    if (document.body.classList.contains('signed-in')) return;
    var holder = target.closest('[data-click-id]') || target.closest('[data-id]');
    var id = holder ? Number(holder.dataset.clickId || holder.dataset.id) : 0;
    if (!id || counted[id]) return;
    counted[id] = true;
    try {
      fetch(cfg.supabaseUrl + '/rest/v1/clicks', {
        method: 'POST', keepalive: true,
        headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey,
                   'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ item_id: id })
      }).catch(function () {});
    } catch (err) { /* a failed count never blocks the link */ }
  });

  moreBtn.addEventListener('click', function () { state.shown += cfg.pageStep || 12; render(); });

  // ---------- sign-in and votes (Supabase) ----------
  function setSignedIn(on) {
    document.body.classList.toggle('signed-in', on);
    document.getElementById('auth-toggle').textContent = on ? '[sign out]' : '[sign in]';
    document.getElementById('signin').hidden = true;
  }

  function paintVote(item) {
    var node = grid.querySelector('[data-id="' + item.id + '"]');
    if (!node) return;
    var v = state.votes[item.id] || 0;
    node.classList.toggle('gone', v === -1);
    var buttons = node.querySelectorAll('.vote:not(.star)');
    if (buttons[0]) buttons[0].setAttribute('aria-pressed', String(v === 1));
    if (buttons[1]) buttons[1].setAttribute('aria-pressed', String(v === -1));
  }

  // Clicking the active arrow a second time removes the vote.
  function castVote(item, value) {
    if (!state.db) return;
    var previous = state.votes[item.id] || 0;
    var next = previous === value ? 0 : value;
    state.votes[item.id] = next;
    paintVote(item);
    var request = next === 0
      ? state.db.from('votes').delete().eq('item_id', item.id)
      : state.db.from('votes').upsert({ item_id: item.id, value: next, voted_at: new Date().toISOString() }, { onConflict: 'user_id,item_id' });
    request.then(function (res) {
      if (res.error) { state.votes[item.id] = previous; paintVote(item); showNotice('vote not saved: ' + res.error.message); }
    });
  }

  // ---------- picks ----------
  // A star sets hand_picked on the story. The ranking boosts a picked story at the next build,
  // and the weekly digest counts the pick. A second press removes the pick.
  function paintPick(item) {
    Array.prototype.forEach.call(grid.querySelectorAll('[data-id="' + item.id + '"]'), function (node) {
      Array.prototype.forEach.call(node.querySelectorAll('.picked'), function (p) { p.hidden = !item.hand_picked; });
      var star = node.querySelector('.vote.star');
      if (star) star.setAttribute('aria-pressed', String(!!item.hand_picked));
    });
  }

  function togglePick(item) {
    if (!state.db) return;
    var previous = !!item.hand_picked;
    item.hand_picked = !previous;
    paintPick(item);
    state.db.from('items').update({ hand_picked: item.hand_picked }).eq('id', item.id).select('id').then(function (res) {
      if (res.error || !res.data || !res.data.length) {
        item.hand_picked = previous;
        paintPick(item);
        showNotice('pick not saved' + (res.error ? ': ' + res.error.message : '.'));
      }
    });
  }

  // The page file holds the picks as of the last build. The curator's view reads the current picks.
  function loadPicks() {
    state.db.from('items').select('id').eq('hand_picked', true).then(function (res) {
      if (res.error) return;
      var picked = {};
      res.data.forEach(function (r) { picked[r.id] = true; });
      state.items.concat(state.researchAll).forEach(function (i) { i.hand_picked = !!picked[i.id]; });
      renderFilters();
      render();
    });
  }

  function showNotice(text) {
    var n = document.getElementById('notice');
    n.textContent = text;
    n.hidden = !text;
  }

  function startAuth() {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    s.onload = function () {
      state.db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
      var toggle = document.getElementById('auth-toggle');
      var form = document.getElementById('signin');
      var status = document.getElementById('signin-status');
      // The sign-in link is for the curator. It shows only at the address ending in #signin,
      // and as [sign out] after sign-in.
      var asked = location.hash === '#signin';
      toggle.hidden = !asked;

      // Weekly email. A reader confirms the address through the same emailed link the
      // curator signs in with. The digest goes to every confirmed address.
      var subToggle = document.getElementById('subscribe-toggle');
      var subForm = document.getElementById('subscribe');
      var subStatus = document.getElementById('subscribe-status');
      subToggle.hidden = false;
      subToggle.addEventListener('click', function () { subForm.hidden = !subForm.hidden; });
      subForm.addEventListener('submit', function (e) {
        e.preventDefault();
        subStatus.textContent = 'sending...';
        state.db.auth.signInWithOtp({
          email: document.getElementById('subscribe-email').value,
          options: { emailRedirectTo: location.origin + location.pathname }
        }).then(function (res) { subStatus.textContent = res.error ? res.error.message : 'check email to confirm.'; });
      });
      toggle.addEventListener('click', function () {
        if (document.body.classList.contains('signed-in')) state.db.auth.signOut();
        else form.hidden = !form.hidden;
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        status.textContent = 'sending...';
        state.db.auth.signInWithOtp({
          email: document.getElementById('email').value,
          options: { emailRedirectTo: location.origin + location.pathname }
        }).then(function (res) { status.textContent = res.error ? res.error.message : 'link sent. check email.'; });
      });
      state.db.auth.onAuthStateChange(function (event, session) {
        if (!session) {
          setSignedIn(false);
          toggle.hidden = !asked;
          state.votes = {};
          render();
          return;
        }
        // Supabase calls made inside this callback can stall, so the rest runs after it returns.
        setTimeout(function () {
          state.db.rpc('is_curator').then(function (res) {
            // A reader who is not the curator arrived from the confirmation email. The address
            // is confirmed, so the reader is told and signed out. Only the curator stays signed in.
            if (!res.error && res.data === false) {
              state.flash = 'subscribed. the weekly overlook arrives on fridays.';
              showNotice(state.flash);
              subForm.hidden = true;
              state.db.auth.signOut();
              return;
            }
            setSignedIn(true);
            toggle.hidden = false;
            state.db.from('votes').select('item_id,value').then(function (votes) {
              if (votes.error) return;
              state.votes = {};
              votes.data.forEach(function (v) { state.votes[v.item_id] = v.value; });
              render();
            });
            loadPicks();
            state.db.rpc('click_counts', { days: 14 }).then(function (counts) {
              if (counts.error) return;
              state.clicks = {};
              counts.data.forEach(function (c) { state.clicks[c.item_id] = c.clicks; });
              render();
            });
          });
        }, 0);
      });
    };
    document.head.appendChild(s);
  }

  // ---------- editions ----------
  // The page shows today's edition by default. A past edition loads from
  // data/archive/YYYY-MM-DD.json and is marked in the address as #d-YYYY-MM-DD.
  var DAY = /^\d{4}-\d{2}-\d{2}$/;

  function load(day) {
    var path = day ? 'data/archive/' + day + '.json' : 'data/items.json';
    return fetch(path, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        var items = data.items || [];
        state.sample = !!data.sample;
        state.research = items.filter(function (i) { return i.tier === 'research'; });
        state.researchAll = items.filter(function (i) { return i.tier === 'research' || i.tier === 'research_more'; });
        state.items = items.filter(function (i) { return i.tier !== 'research' && i.tier !== 'research_more'; });
        state.shown = cfg.firstPage || 14;
        state.builtAt = data.built_at ? Date.parse(data.built_at) : 0;
        state.topic = null;
        if (data.built_at) {
          document.getElementById('built').textContent = (day ? 'edition of ' : 'updated ') +
            new Date(data.built_at).toLocaleString('en-US', day
              ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }
              : { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).toLowerCase();
        }
        showNotice(state.sample ? 'sample data. headlines are placeholders, not real articles.'
          : day ? 'a past edition. links may have moved.' : (state.flash || ''));
        renderFilters();
        render();
      })
      .catch(function () {
        grid.textContent = '';
        grid.appendChild(el('p', 'empty mono muted', day ? 'that edition could not be loaded.' : 'the item list could not be loaded.'));
      });
  }

  function dayFromHash() {
    var d = location.hash.replace(/^#d-/, '');
    return DAY.test(d) ? d : null;
  }

  window.addEventListener('hashchange', function () { load(dayFromHash()); window.scrollTo(0, 0); });

  // ---------- tagline ----------
  // A different line on each load. The last one shown is remembered so it does not repeat.
  function pickTagline() {
    var lines = cfg.taglines || [];
    if (!lines.length) return;
    var last = null;
    try { last = localStorage.getItem('oo-tagline'); } catch (e) {}
    var pool = lines.length > 1 ? lines.filter(function (l) { return l !== last; }) : lines;
    var line = pool[Math.floor(Math.random() * pool.length)];
    document.getElementById('tagline').textContent = line;
    try { localStorage.setItem('oo-tagline', line); } catch (e) {}
  }

  // ---------- start ----------
  pickTagline();
  load(dayFromHash()).then(startAuth);
})();
