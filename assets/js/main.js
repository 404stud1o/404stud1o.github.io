// 404 Studio — site behaviour: dark mode, mobile navigation, contact form
(function () {
  'use strict';

  var root = document.documentElement;

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
    return null;
  }

  // ---------- Dark mode ----------
  var themeBtn = document.querySelector('.theme-toggle');

  // the app's title / status bar follows the site's own light or dark setting
  function paintThemeColour() {
    var colour = root.classList.contains('dark') ? '#1c1c1c' : '#f5f5f5';
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', colour); });
  }

  function paintThemeIcon() {
    paintThemeColour();
    if (!themeBtn) return;
    var dark = root.classList.contains('dark');
    themeBtn.innerHTML = dark ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>' : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var dark = !root.classList.contains('dark');
      root.classList.toggle('dark', dark);
      store('theme', dark ? 'dark' : 'light');
      paintThemeIcon();
    });
  }
  paintThemeIcon();

  // ---------- Installable app: service worker for offline pages ----------
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
    });
  }

  // ---------- Form messages ----------
  var MESSAGES = {
    'form.sent': 'Your email app has been opened with your message filled in. Press send to finish. Thank you for your enquiries.',
    'form.invalid': 'Please fill in all required fields with a valid e-mail address.'
  };

  function t(key) {
    return MESSAGES[key] || key;
  }

  // ---------- Navigation ----------
  var burger = document.querySelector('.nav-burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = !document.body.classList.contains('nav-open');
      document.body.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.innerHTML = open ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>' : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    });
  }

  document.querySelectorAll('.sub-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var li = btn.closest('.has-sub');
      var open = !li.classList.contains('open');
      li.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.has-sub.open').forEach(function (li) { li.classList.remove('open'); });
      if (document.body.classList.contains('nav-open') && burger) burger.click();
    }
  });

  // ---------- Images: block the save menu (right-click / long-press) and dragging ----------
  var onImage = function (e) { return e.target && e.target.closest && e.target.closest('img, .fig, picture, svg image'); };
  document.addEventListener('contextmenu', function (e) { if (onImage(e)) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (onImage(e)) e.preventDefault(); });

  // ---------- Instagram feed: show the 3 newest posts saved by the daily GitHub Action ----------
  var igSection = document.querySelector('[data-instagram-feed]');
  if (igSection && window.fetch) {
    fetch(igSection.getAttribute('data-instagram-feed'), { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.posts || !data.posts.length) return; // keep the cards already on the page
        var grid = igSection.querySelector('.grid');
        var sample = grid.querySelector('.rich');
        var textSize = sample ? sample.style.fontSize : '14px';
        grid.textContent = '';
        data.posts.forEach(function (post) {
          var lines = (post.caption || '').split(/\r?\n/);
          var first = 0;
          while (first < lines.length && !lines[first].trim()) first++;
          var title = (lines[first] || '').trim();
          var rest = lines.slice(first + 1);
          while (rest.length && !rest[0].trim()) rest.shift();
          var shown = [];
          var chars = 0;
          for (var i = 0; i < rest.length && shown.length < 5 && chars < 160; i++) {
            shown.push(rest[i]);
            chars += rest[i].length;
          }
          var truncated = shown.length < rest.length && rest.slice(shown.length).join('').trim() !== '';

          // the whole post (picture, title and caption) is one link to Instagram
          var card = document.createElement('a');
          card.className = 'card ig-card';
          card.href = post.permalink;
          card.target = '_blank';
          card.rel = 'noopener';
          var fig = document.createElement('div');
          fig.className = 'fig ar-1_1 size-medium';
          var img = document.createElement('img');
          img.src = post.image;
          img.alt = title;
          img.loading = 'lazy';
          fig.appendChild(img);
          var h = document.createElement('h3');
          h.className = 'card-title';
          h.style.fontSize = '18.72px';
          h.textContent = title;
          var text = document.createElement('div');
          text.className = 'rich';
          text.style.fontSize = textSize;
          shown.forEach(function (line) {
            var p = document.createElement('p');
            if (line.trim()) p.textContent = line; else p.appendChild(document.createElement('br'));
            text.appendChild(p);
          });
          if (truncated) {
            var more = document.createElement('p');
            more.className = 'ig-more';
            more.textContent = 'read more……';
            text.appendChild(more);
          }
          var slot = document.createElement('div');
          slot.className = 'slot';
          card.appendChild(fig);
          card.appendChild(h);
          card.appendChild(text);
          card.appendChild(slot);
          grid.appendChild(card);
        });
      })
      .catch(function () {});
  }

  // ---------- Audio players: one per track, data from /assets/audio/tracks.json ----------
  var trackSlots = document.querySelectorAll('.track[data-track]');
  if (trackSlots.length && window.fetch) {
    var SVG = 'http://www.w3.org/2000/svg';
    var players = [];

    var fmtTime = function (sec) {
      if (!isFinite(sec) || sec < 0) sec = 0;
      var m = Math.floor(sec / 60);
      var s = Math.floor(sec % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    };

    var caption = function (t) {
      // e.g. "FLAC · 24-bit / 48 kHz · 1,328 kbps"
      var parts = [t.format || ''];
      var rate = t.sample_rate ? (t.sample_rate / 1000).toFixed(t.sample_rate % 1000 ? 1 : 0) + ' kHz' : '';
      if (t.bits && rate) parts.push(t.bits + '-bit' + (t.float ? ' float' : '') + ' / ' + rate);
      else if (rate) parts.push(rate);
      if (t.bit_rate) parts.push(Math.round(t.bit_rate / 1000).toLocaleString('en-GB') + ' kbps');
      return parts.filter(Boolean).join(' · ');
    };

    var waveSvg = function (peaks, cls) {
      var svg = document.createElementNS(SVG, 'svg');
      var n = peaks.length || 1;
      svg.setAttribute('viewBox', '0 0 ' + (n * 3) + ' 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('class', cls);
      svg.setAttribute('aria-hidden', 'true');
      peaks.forEach(function (p, i) {
        var h = Math.max(3, Math.min(100, p));
        var r = document.createElementNS(SVG, 'rect');
        r.setAttribute('x', i * 3);
        r.setAttribute('y', (100 - h) / 2);
        r.setAttribute('width', 2);
        r.setAttribute('height', h);
        r.setAttribute('rx', 1);
        svg.appendChild(r);
      });
      return svg;
    };

    var setIcon = function (btn, state) {
      var icon = state === 'playing' ? 'fa-pause' : state === 'loading' ? 'fa-spinner fa-spin' : 'fa-play';
      btn.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i>';
    };

    var build = function (slot, t) {
      var title = (t && t.title) || slot.getAttribute('data-label') || 'Track';
      var wrap = document.createElement('div');
      wrap.className = 'player' + (t ? '' : ' is-missing');
      var h = document.createElement('p');
      h.className = 'player-title';
      h.textContent = title;
      var box = document.createElement('div');
      box.className = 'player-box';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'player-btn';
      btn.setAttribute('aria-label', 'Play ' + title);
      setIcon(btn, 'paused');
      var wave = document.createElement('div');
      wave.className = 'player-wave';
      wave.setAttribute('role', 'slider');
      wave.setAttribute('tabindex', '0');
      wave.setAttribute('aria-label', 'Seek ' + title);
      var peaks = (t && t.peaks) || new Array(120).fill(12);
      var played = waveSvg(peaks, 'wave-played');
      wave.appendChild(waveSvg(peaks, 'wave-base'));
      wave.appendChild(played);
      var hover = document.createElement('span');
      hover.className = 'wave-hover';
      wave.appendChild(hover);
      var cur = document.createElement('span');
      cur.className = 'player-time cur';
      cur.textContent = '0:00';
      var dur = document.createElement('span');
      dur.className = 'player-time dur';
      var duration = (t && t.duration) || 0;
      dur.textContent = fmtTime(duration);
      wave.setAttribute('aria-valuemin', '0');
      wave.setAttribute('aria-valuemax', String(Math.round(duration)));
      wave.setAttribute('aria-valuenow', '0');
      wave.setAttribute('aria-valuetext', '0:00 of ' + fmtTime(duration));
      box.appendChild(btn);
      box.appendChild(wave);
      box.appendChild(cur);
      box.appendChild(dur);
      var cap = document.createElement('p');
      cap.className = 'player-caption';
      cap.textContent = t ? caption(t) : 'This track is not available yet.';
      wrap.appendChild(h);
      wrap.appendChild(box);
      wrap.appendChild(cap);
      slot.textContent = '';
      slot.appendChild(wrap);
      if (!t) {
        btn.disabled = true;
        return;
      }

      var audio = new Audio();
      audio.preload = 'none';
      var pending = null;
      var ensureSrc = function () {
        if (!audio.src) {
          audio.src = t.src;
          audio.load();
        }
      };
      var paint = function () {
        if (pending !== null) return;
        var d = audio.duration && isFinite(audio.duration) ? audio.duration : duration;
        var pct = d ? Math.min(100, (audio.currentTime / d) * 100) : 0;
        played.style.clipPath = 'inset(0 ' + (100 - pct) + '% 0 0)';
        cur.textContent = fmtTime(audio.currentTime);
        wave.setAttribute('aria-valuenow', String(Math.round(audio.currentTime)));
        wave.setAttribute('aria-valuetext', fmtTime(audio.currentTime) + ' of ' + fmtTime(d));
      };
      var seekTo = function (sec) {
        var d = audio.duration && isFinite(audio.duration) ? audio.duration : duration;
        sec = Math.max(0, Math.min(d || 0, sec));
        if (audio.readyState >= 1) {
          audio.currentTime = sec;
        } else {
          pending = sec;
          audio.preload = 'metadata';
          ensureSrc();
        }
        cur.textContent = fmtTime(sec);
        played.style.clipPath = 'inset(0 ' + (100 - (d ? (sec / d) * 100 : 0)) + '% 0 0)';
      };
      var play = function () {
        players.forEach(function (p) { if (p !== audio) p.pause(); });
        ensureSrc();
        if ('mediaSession' in navigator && window.MediaMetadata) {
          var card = slot.closest('.demo-card, .row-item');
          var img = card && card.querySelector('img');
          try {
            navigator.mediaSession.metadata = new MediaMetadata({ title: title, artist: 'Henry L | 404 Studio', artwork: img ? [{ src: img.src }] : [] });
          } catch (e) {}
        }
        var pr = audio.play();
        if (pr && pr.catch) pr.catch(function () {});
      };
      players.push(audio);

      btn.addEventListener('click', function () {
        if (audio.paused) play(); else audio.pause();
      });
      var applyPending = function () {
        if (pending !== null && audio.readyState >= 1) {
          var sec = pending;
          pending = null;
          audio.currentTime = sec;
        }
      };
      audio.addEventListener('loadedmetadata', function () {
        applyPending();
        dur.textContent = fmtTime(audio.duration);
      });
      audio.addEventListener('canplay', applyPending);
      audio.addEventListener('timeupdate', paint);
      audio.addEventListener('play', function () { wrap.classList.add('is-playing'); setIcon(btn, 'playing'); btn.setAttribute('aria-label', 'Pause ' + title); });
      audio.addEventListener('playing', function () { setIcon(btn, 'playing'); });
      audio.addEventListener('waiting', function () { if (!audio.paused) setIcon(btn, 'loading'); });
      audio.addEventListener('pause', function () { wrap.classList.remove('is-playing'); setIcon(btn, 'paused'); btn.setAttribute('aria-label', 'Play ' + title); });
      audio.addEventListener('ended', function () { pending = null; audio.currentTime = 0; paint(); });
      audio.addEventListener('error', function () {
        wrap.classList.add('is-error');
        setIcon(btn, 'paused');
        cap.textContent = caption(t) + ' · this browser could not play the file';
      });

      var fromPointer = function (e) {
        var rect = wave.getBoundingClientRect();
        var x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        return { x: x, sec: (x / rect.width) * ((audio.duration && isFinite(audio.duration)) ? audio.duration : duration) };
      };
      var dragging = false;
      wave.addEventListener('pointerdown', function (e) {
        dragging = true;
        wave.setPointerCapture(e.pointerId);
        seekTo(fromPointer(e).sec);
      });
      wave.addEventListener('pointermove', function (e) {
        var p = fromPointer(e);
        hover.style.left = p.x + 'px';
        if (dragging) seekTo(p.sec);
      });
      wave.addEventListener('pointerup', function () { dragging = false; });
      wave.addEventListener('pointercancel', function () { dragging = false; });
      wave.addEventListener('keydown', function (e) {
        var step = e.shiftKey ? 15 : 5;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { seekTo((pending !== null ? pending : audio.currentTime) + step); e.preventDefault(); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { seekTo((pending !== null ? pending : audio.currentTime) - step); e.preventDefault(); }
        else if (e.key === 'Home') { seekTo(0); e.preventDefault(); }
        else if (e.key === 'End') { seekTo(duration); e.preventDefault(); }
        else if (e.key === ' ' || e.key === 'Enter') { btn.click(); e.preventDefault(); }
      });
    };

    fetch('/assets/audio/tracks.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (data) {
        var tracks = (data && data.tracks) || {};
        trackSlots.forEach(function (slot) { build(slot, tracks[slot.getAttribute('data-track')]); });
      });
  }

  // ---------- Contact form: format the enquiry and hand it to the visitor's email app ----------
  document.querySelectorAll('form.contact-form').forEach(function (form) {
    var status = form.querySelector('.form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      var lines = [];
      var name = '';
      var email = '';
      form.querySelectorAll('.field').forEach(function (field) {
        var ctl = field.querySelector('input, textarea');
        var value = (ctl.value || '').trim();
        var valid = !ctl.required || value !== '';
        if (valid && ctl.type === 'email' && value !== '') valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        field.classList.toggle('invalid', !valid);
        if (!valid) ok = false;
        var label = field.getAttribute('data-label') || ctl.name;
        if (ctl.tagName === 'TEXTAREA') {
          lines.push('', label.charAt(0).toUpperCase() + label.slice(1) + ':', value || '-');
        } else {
          lines.push(label.charAt(0).toUpperCase() + label.slice(1) + ': ' + (value || '-'));
        }
        if (ctl.type === 'email') email = value;
        if (!name && ctl.type !== 'email' && ctl.tagName !== 'TEXTAREA') name = value;
      });
      if (!ok) {
        status.hidden = false;
        status.textContent = t('form.invalid');
        var first = form.querySelector('.field.invalid input, .field.invalid textarea');
        if (first) first.focus();
        return;
      }
      lines.push('', '---', 'Sent from the contact form on 404stud1o.github.io');
      var subject = 'Website Enquiry from ' + (name || email);
      var href = 'mailto:' + form.getAttribute('data-mailto') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\r\n'));
      window.location.href = href;
      status.hidden = false;
      status.textContent = t('form.sent');
    });
    form.querySelectorAll('input, textarea').forEach(function (ctl) {
      ctl.addEventListener('input', function () { ctl.closest('.field').classList.remove('invalid'); });
    });
  });
})();
