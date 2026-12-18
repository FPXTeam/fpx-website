/* FPX public website: shared behaviour for the redesigned pages and the preserved pages. */
(function () {
  'use strict';

  /* ---------- New site header: mobile menu + Resources dropdown ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var panel = document.getElementById('mobile-menu');
  if (toggle && panel) {
    var setOpen = function (open) {
      panel.hidden = !open;
      panel.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.classList.toggle('menu-lock', open);
    };
    toggle.addEventListener('click', function () { setOpen(panel.hidden); });
    panel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setOpen(false); });
  }
  var resources = document.querySelector('.resources');
  if (resources) {
    var rBtn = resources.querySelector('button');
    rBtn.addEventListener('click', function () {
      var open = !resources.classList.contains('is-open');
      resources.classList.toggle('is-open', open);
      rBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) { if (!resources.contains(e.target)) { resources.classList.remove('is-open'); rBtn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { resources.classList.remove('is-open'); rBtn.setAttribute('aria-expanded', 'false'); } });
  }

  /* ---------- Analytics: only after the visitor allows analytics (same consent record as the current site) ---------- */
  var CONSENT_KEY = 'fpx-cookie-consent-v2';
  var GA_ID = 'G-480Y8RQVR3';
  function readConsent() {
    try {
      var raw = window.localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || c.version !== 2) return null;
      return c;
    } catch (e) { return null; }
  }
  function writeConsent(choice) {
    var c = { version: 2, necessary: true, preferences: !!choice.preferences, analytics: !!choice.analytics, marketing: false, updatedAt: new Date().toISOString() };
    try { window.localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch (e) {}
    window.dispatchEvent(new CustomEvent('fpx-consent-change', { detail: c }));
    return c;
  }
  function loadAnalytics() {
    if (window.__fpxGaLoaded || !(readConsent() || {}).analytics) return;
    window.__fpxGaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  function track(name, params) {
    if ((readConsent() || {}).analytics && typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }
  loadAnalytics();
  window.addEventListener('fpx-consent-change', loadAnalytics);

  /* ---------- Cookie notice (compact, fixed to the bottom edge) ---------- */
  function buildNotice() {
    if (document.querySelector('.cookie-notice') || document.querySelector('.cookie-banner')) return;
    if (readConsent()) return;
    var box = document.createElement('aside');
    box.className = 'cookie-notice';
    box.setAttribute('aria-label', 'FPX cookie choices');
    box.innerHTML = '<div><strong>Your privacy choices</strong><p>FPX uses necessary browser storage to run the site and remember your privacy choice. If you allow analytics, FPX uses Google Analytics 4 to understand how the website is used. <a href="/cookie-policy">Cookie Policy</a>, <a href="/privacy-policy">Privacy Policy</a>.</p></div>' +
      '<div class="cookie-actions"><button type="button" data-consent="necessary">Necessary only</button><button type="button" class="cookie-allow" data-consent="all">Allow optional</button><a href="/cookie-settings">Cookie settings</a></div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-consent]');
      if (!b) return;
      var all = b.getAttribute('data-consent') === 'all';
      writeConsent({ preferences: all, analytics: all });
      box.remove();
    });
    document.body.insertBefore(box, document.body.firstChild);
  }
  buildNotice();

  /* ---------- Saw Point subscriptions (footer + Saw Point page): existing /api/saw-point-subscribe ---------- */
  function bindSubscribe(form, statusEl, source) {
    if (!form || form.dataset.bound) return;
    form.dataset.bound = '1';
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var button = form.querySelector('button[type="submit"]');
      if (!button || !statusEl) return;
      button.disabled = true;
      button.textContent = 'Subscribing...';
      statusEl.textContent = '';
      fetch('/api/saw-point-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries()))
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) throw new Error(data.error || 'Unable to subscribe right now.');
          form.reset();
          statusEl.textContent = "You're on the Saw Point list.";
          track('saw_point_subscribe', { source: source });
        });
      }).catch(function (error) {
        statusEl.textContent = error instanceof Error ? error.message : 'Unable to subscribe right now.';
      }).then(function () {
        button.disabled = false;
        button.textContent = 'Subscribe';
      });
    });
  }
  document.querySelectorAll('form[aria-label="Subscribe to Saw Point"]').forEach(function (f) {
    var status = f.parentElement.querySelector('.footer-status, small[aria-live]');
    bindSubscribe(f, status, 'footer');
  });
  document.querySelectorAll('form[aria-label="Saw Point subscription"]').forEach(function (f) {
    bindSubscribe(f, f.querySelector('small[aria-live]'), 'saw_point_page');
  });

  /* ---------- Contact form: existing /api/contact ---------- */
  var contact = document.querySelector('form[aria-label="Contact FPX"]');
  if (contact) {
    contact.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!contact.reportValidity()) return;
      var button = contact.querySelector('button[type="submit"]');
      var status = contact.querySelector('.pct2-form-foot small[aria-live]');
      if (button) { button.disabled = true; button.textContent = 'Sending...'; }
      if (status) status.textContent = '';
      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(contact).entries()))
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) throw new Error(data.error || 'Unable to send your message.');
          contact.reset();
          if (status) status.textContent = 'Thanks, your message has been sent to FPX.';
          track('contact_submit', { source: 'contact_page' });
        });
      }).catch(function (error) {
        if (status) status.textContent = (error instanceof Error ? error.message : 'Unable to send your message.') + ' You can also email support@fpx.nz.';
      }).then(function () {
        if (button) { button.disabled = false; button.textContent = 'Send message'; }
      });
    });
  }

  /* ---------- Cookie Settings page ---------- */
  var settings = document.querySelector('.cookie-settings-panel');
  if (settings) {
    var boxes = settings.querySelectorAll('input[type="checkbox"]');
    var saved = readConsent() || {};
    if (boxes[0]) boxes[0].checked = !!saved.preferences;
    if (boxes[1]) boxes[1].checked = !!saved.analytics;
    var syncLabels = function () { boxes.forEach(function (b) { var l = b.parentElement.querySelector('b'); if (l) l.textContent = b.checked ? 'On' : 'Off'; }); };
    boxes.forEach(function (b) { b.addEventListener('change', syncLabels); });
    syncLabels();
    var saveBtn = settings.querySelector('.cookie-settings-save button');
    var saveMsg = settings.querySelector('.cookie-settings-save [aria-live]');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      var before = readConsent() || {};
      var prefs = boxes[0] ? boxes[0].checked : false;
      var analytics = boxes[1] ? boxes[1].checked : false;
      writeConsent({ preferences: prefs, analytics: analytics });
      if (saveMsg) saveMsg.textContent = 'Settings saved.';
      if (before.analytics && !analytics) window.setTimeout(function () { window.location.reload(); }, 250);
    });
  }

  /* ---------- Preserved pages: product group hero carousels ---------- */
  document.querySelectorAll('.pg-hero-carousel-dots').forEach(function (dots) {
    var holder = dots.parentElement;
    var imgs = Array.prototype.filter.call(holder.querySelectorAll('img'), function (i) { return !dots.contains(i); });
    var buttons = Array.prototype.slice.call(dots.querySelectorAll('button'));
    if (imgs.length < 2) return;
    var show = function (n) {
      imgs.forEach(function (img, i) { img.classList.toggle('is-active', i === n); img.style.opacity = i === n ? '' : '0'; });
      buttons.forEach(function (b, i) { b.classList.toggle('is-active', i === n); if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    };
    buttons.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
  });

  /* ---------- Preserved pages: FAQ topic buttons scroll to topic ---------- */
  var faqNav = document.querySelector('.pfq-main nav[aria-label="FAQ topics"]');
  if (faqNav) {
    var faqButtons = Array.prototype.slice.call(faqNav.querySelectorAll('button'));
    var topics = Array.prototype.slice.call(document.querySelectorAll('.pfq-topic'));
    faqButtons.forEach(function (b, i) {
      b.addEventListener('click', function () {
        faqButtons.forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        if (topics[i]) topics[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ---------- Supply map: tabs, and pause motion when off screen ---------- */
  var tradeMap = document.querySelector('[data-trade-map]');
  if (tradeMap) {
    var tabButtons = tradeMap.querySelectorAll('[data-map-tab]');
    var tabPanels = tradeMap.querySelectorAll('[data-map-panel]');
    var showMap = function (name) {
      tabButtons.forEach(function (button) {
        var on = button.getAttribute('data-map-tab') === name;
        button.setAttribute('aria-selected', String(on));
      });
      tabPanels.forEach(function (panel) {
        var on = panel.getAttribute('data-map-panel') === name;
        panel.hidden = !on;
        panel.classList.toggle('is-active', on);
      });
    };
    var mapSvgs = tradeMap.querySelectorAll('svg');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mapInView = true;
    var setMapMotion = function () {
      mapSvgs.forEach(function (svg) {
        var panel = svg.closest('[data-map-panel]');
        var play = !reduceMotion && mapInView && panel && !panel.hidden;
        if (play && typeof svg.unpauseAnimations === 'function') svg.unpauseAnimations();
        else if (typeof svg.pauseAnimations === 'function') svg.pauseAnimations();
      });
    };
    var showMapAndMotion = showMap;
    showMap = function (name) {
      showMapAndMotion(name);
      setMapMotion();
    };
    tabButtons.forEach(function (button) {
      button.addEventListener('click', function () { showMap(button.getAttribute('data-map-tab')); });
    });
    if ('IntersectionObserver' in window) {
      var mapObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { mapInView = entry.isIntersecting; setMapMotion(); });
      }, { threshold: 0.08 });
      mapObserver.observe(tradeMap);
    } else {
      setMapMotion();
    }
  }

  /* ---------- Beat My Quote form ---------- */
  var bmq = document.getElementById('bmq-form');
  if (bmq) {
    var err = document.getElementById('bmq-error');
    var status = document.getElementById('bmq-status');
    var val = function (name) { var el = bmq.elements[name]; return el ? String(el.value || '').trim() : ''; };
    var validate = function () {
      var missing = [];
      if (!val('specs')) missing.push('key specs or volume summary');
      if (!val('name')) missing.push('your name');
      if (!val('email')) missing.push('your work email');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) missing.push('a valid work email');
      if (missing.length) {
        err.hidden = false;
        err.textContent = 'Please add ' + missing.join(', ') + '.';
        return false;
      }
      err.hidden = true;
      return true;
    };
    var summary = function () {
      var file = bmq.elements.quoteFile && bmq.elements.quoteFile.files[0];
      return [
        'Beat My Quote request',
        '',
        'Key specs / volume summary: ' + val('specs'),
        'Delivery region: ' + val('region'),
        'Company: ' + (val('company') || 'Not given'),
        'Name: ' + val('name'),
        'Work email: ' + val('email'),
        'Phone: ' + (val('phone') || 'Not given'),
        'Quote file: ' + (file ? file.name + ' (please attach this file to the email)' : 'No file selected')
      ].join('\n');
    };
    bmq.addEventListener('submit', function (e) {
      e.preventDefault();
      if (val('website')) return;
      if (!validate()) return;
      var href = 'mailto:support@fpx.nz?subject=' + encodeURIComponent('Beat My Quote: ' + (val('company') || val('name'))) + '&body=' + encodeURIComponent(summary());
      status.textContent = 'Your email app should open with the details filled in. Attach your quote file before sending. If it does not open, email support@fpx.nz.';
      window.location.href = href;
    });
    var sendBtn = document.getElementById('bmq-send');
    if (sendBtn) sendBtn.addEventListener('click', function () {
      if (val('website')) return;
      if (!validate()) return;
      sendBtn.disabled = true;
      status.textContent = 'Sending...';
      var file = bmq.elements.quoteFile && bmq.elements.quoteFile.files[0];
      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          website: '',
          name: val('name'),
          company: val('company'),
          email: val('email'),
          phone: val('phone'),
          deliveryLocation: val('region'),
          topic: 'Timber sourcing requirement',
          message: summary()
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) throw new Error(data.error || 'Unable to send your details right now.');
          status.textContent = 'Thanks, your quote details have been sent to FPX.' + (file ? ' Please also email the file ' + file.name + ' to support@fpx.nz so the desk can review it.' : '');
          track('beat_my_quote_submit', { source: 'beat_my_quote_page' });
        });
      }).catch(function (error) {
        status.textContent = (error instanceof Error ? error.message : 'Unable to send your details right now.') + ' Use Prepare Quote Email or email support@fpx.nz instead.';
      }).then(function () { sendBtn.disabled = false; });
    });
  }

  /* ---------- Make a Request form: existing /api/contact, with email fallback ---------- */
  var mar = document.getElementById('mar-form');
  if (mar) {
    var marErr = document.getElementById('mar-error');
    var marStatus = document.getElementById('mar-status');
    var marVal = function (name) { var el = mar.elements[name]; return el ? String(el.value || '').trim() : ''; };
    var marValidate = function () {
      var missing = [];
      if (!marVal('profile')) missing.push('dimensions or profile');
      if (!marVal('quantity')) missing.push('packet or m3 quantity');
      if (!marVal('name')) missing.push('your name');
      if (!marVal('email')) missing.push('your work email');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(marVal('email'))) missing.push('a valid work email');
      if (missing.length) {
        marErr.hidden = false;
        marErr.textContent = 'Please add ' + missing.join(', ') + '.';
        return false;
      }
      marErr.hidden = true;
      return true;
    };
    var marSummary = function () {
      return [
        'Timber request',
        '',
        'Dimensions / profile: ' + marVal('profile'),
        'Grade: ' + (marVal('grade') || 'Not given'),
        'Treatment: ' + (marVal('treatment') || 'Not given'),
        'Preferred lengths: ' + (marVal('lengths') || 'Not given'),
        'Packet / m3 quantity: ' + marVal('quantity'),
        'Delivery region: ' + marVal('region'),
        'Target date: ' + (marVal('targetDate') || 'Not given'),
        'Company: ' + (marVal('company') || 'Not given'),
        'Name: ' + marVal('name'),
        'Work email: ' + marVal('email'),
        'Phone: ' + (marVal('phone') || 'Not given')
      ].join('\n');
    };
    mar.addEventListener('submit', function (e) {
      e.preventDefault();
      if (marVal('website')) return;
      if (!marValidate()) return;
      var href = 'mailto:support@fpx.nz?subject=' + encodeURIComponent('Timber request: ' + (marVal('company') || marVal('name'))) + '&body=' + encodeURIComponent(marSummary());
      marStatus.textContent = 'Your email app should open with the request filled in. If it does not open, email support@fpx.nz.';
      window.location.href = href;
    });
    var marSend = document.getElementById('mar-send');
    if (marSend) marSend.addEventListener('click', function () {
      if (marVal('website')) return;
      if (!marValidate()) return;
      marSend.disabled = true;
      marStatus.textContent = 'Sending...';
      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          website: '',
          name: marVal('name'),
          company: marVal('company'),
          email: marVal('email'),
          phone: marVal('phone'),
          deliveryLocation: marVal('region'),
          topic: 'Timber sourcing requirement',
          message: marSummary()
        })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) throw new Error(data.error || 'Unable to send your request right now.');
          marStatus.textContent = 'Thanks, your timber request has been sent to FPX.';
          track('make_a_request_submit', { source: 'make_a_request_page' });
        });
      }).catch(function (error) {
        marStatus.textContent = (error instanceof Error ? error.message : 'Unable to send your request right now.') + ' Use Prepare Request Email or email support@fpx.nz instead.';
      }).then(function () { marSend.disabled = false; });
    });
  }
})();
