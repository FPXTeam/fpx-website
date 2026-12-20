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

  /* ---------- Make a Request list: local only, no email and no live submit ---------- */
  var mar = document.getElementById('mar-form');
  if (mar) {
    var REQUEST_KEY = 'fpx-make-a-request';
    var items = [];
    var currentStep = 'products';
    var marErr = document.getElementById('mar-error');
    var marDeliveryErr = document.getElementById('mar-delivery-error');
    var marStatus = document.getElementById('mar-status');
    var marList = document.getElementById('mar-list');
    var marEmpty = document.getElementById('mar-empty');
    var marSummary = document.getElementById('mar-summary');
    var marSignup = document.getElementById('mar-signup');
    var stepProducts = document.getElementById('mar-step-products');
    var stepDelivery = document.getElementById('mar-step-delivery');
    var stepAccount = document.getElementById('mar-step-account');
    var marVal = function (name) { var el = mar.elements[name]; return el ? String(el.value || '').trim() : ''; };
    var setVal = function (name, value) { var el = mar.elements[name]; if (el && value != null) el.value = value; };
    var snapshot = function () {
      return {
        items: items,
        region: marVal('region'),
        targetDate: marVal('targetDate'),
        truckAccess: marVal('truckAccess'),
        step: currentStep
      };
    };
    var persist = function () {
      var data = snapshot();
      try { window.localStorage.setItem(REQUEST_KEY, JSON.stringify(data)); } catch (storageErr) { void storageErr; }
      try {
        var encoded = encodeURIComponent(JSON.stringify(data));
        if (encoded.length < 3500) {
          document.cookie = 'fpx_request_list=' + encoded + '; Path=/; Max-Age=604800; SameSite=Lax';
          if (location.hostname === 'www.fpx.nz' || location.hostname === 'fpx.nz') {
            document.cookie = 'fpx_request_list=' + encoded + '; Path=/; Domain=.fpx.nz; Max-Age=604800; SameSite=Lax';
          }
        }
      } catch (cookieErr) { void cookieErr; }
      updateSignupLinks();
    };
    var signupUrl = function () {
      var url = new URL('https://app.fpx.nz/sourcing-sign-up');
      url.searchParams.set('from', 'fpx-website-request');
      url.searchParams.set('return', location.origin + '/make-a-request');
      if (items.length) {
        url.searchParams.set('requestCount', String(items.length));
        try {
          var payload = JSON.stringify(snapshot());
          if (payload.length < 1400) url.searchParams.set('request', payload);
        } catch (payloadErr) { void payloadErr; }
      }
      return url.toString();
    };
    var updateSignupLinks = function () {
      var href = signupUrl();
      document.querySelectorAll('a[href^="https://app.fpx.nz/sourcing-sign-up"]').forEach(function (link) {
        link.setAttribute('href', href);
      });
      if (marSignup) marSignup.setAttribute('href', href);
    };
    var showStep = function (step) {
      currentStep = step;
      stepProducts.hidden = step !== 'products';
      stepDelivery.hidden = step !== 'delivery';
      stepAccount.hidden = step !== 'account';
    };
    var renderList = function (target) {
      if (!target) return;
      target.innerHTML = '';
      items.forEach(function (item, index) {
        var li = document.createElement('li');
        var copy = document.createElement('div');
        copy.innerHTML = '<b></b><small></small>';
        copy.querySelector('b').textContent = item.profile + ' · ' + item.quantity;
        copy.querySelector('small').textContent = [item.grade, item.treatment, item.lengths].filter(Boolean).join(' · ') || 'No extra detail';
        li.appendChild(copy);
        if (target === marList) {
          var remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'btn btn-ghost btn-sm';
          remove.textContent = 'Remove';
          remove.addEventListener('click', function () {
            items.splice(index, 1);
            renderList(marList);
            persist();
          });
          li.appendChild(remove);
        }
        target.appendChild(li);
      });
      if (target === marList) {
        var hasItems = items.length > 0;
        marList.hidden = !hasItems;
        marEmpty.hidden = hasItems;
      }
    };
    var renderSummary = function () {
      renderList(marSummary);
      var extra = document.createElement('li');
      extra.innerHTML = '<div><b></b><small></small></div>';
      extra.querySelector('b').textContent = marVal('truckAccess') || 'Delivery not chosen yet';
      extra.querySelector('small').textContent = marVal('region') + (marVal('targetDate') ? ' · ' + marVal('targetDate') : '');
      marSummary.appendChild(extra);
    };
    var requestListText = function () {
      var lines = ['FPX request list'];
      items.forEach(function (item, index) {
        var detail = [item.grade, item.treatment, item.lengths].filter(Boolean).join(', ');
        lines.push((index + 1) + '. ' + item.profile + ' · ' + item.quantity + (detail ? ' · ' + detail : ''));
      });
      lines.push('Delivery region: ' + (marVal('region') || 'Not chosen'));
      if (marVal('targetDate')) lines.push('Target date: ' + marVal('targetDate'));
      lines.push('Truck access: ' + (marVal('truckAccess') || 'Not chosen'));
      return lines.join('\n');
    };
    var copyRequestList = function () {
      var text = requestListText();
      var done = function (ok) {
        marStatus.textContent = ok
          ? 'Request list copied. Paste it into sign-up or onboarding if you need it there. The list stays saved on this website when you return.'
          : 'Copy did not work in this browser. The list stays saved on this website when you return.';
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () { done(false); });
        return;
      }
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.select();
        done(document.execCommand('copy'));
        document.body.removeChild(area);
      } catch (copyErr) {
        void copyErr;
        done(false);
      }
    };
    var restore = function () {
      var raw = null;
      try { raw = window.localStorage.getItem(REQUEST_KEY); } catch (readErr) { void readErr; }
      if (!raw) {
        var match = document.cookie.match(/(?:^|; )fpx_request_list=([^;]*)/);
        if (match) {
          try { raw = decodeURIComponent(match[1]); } catch (cookieReadErr) { void cookieReadErr; }
        }
      }
      if (!raw) return;
      try {
        var data = JSON.parse(raw);
        if (!data || !Array.isArray(data.items)) return;
        items = data.items.filter(function (item) { return item && item.profile && item.quantity; });
        setVal('region', data.region);
        setVal('targetDate', data.targetDate);
        if (data.truckAccess) {
          var radios = mar.querySelectorAll('input[name="truckAccess"]');
          radios.forEach(function (radio) { radio.checked = radio.value === data.truckAccess; });
        }
        renderList(marList);
        if (data.step === 'account' && items.length) {
          renderSummary();
          marStatus.textContent = 'Your request list stays saved on this website when you return. Nothing has been emailed or sent.';
          showStep('account');
        } else if (data.step === 'delivery' && items.length) {
          showStep('delivery');
        } else {
          showStep('products');
        }
      } catch (parseErr) { void parseErr; }
    };
    restore();
    persist();
    ['region', 'targetDate', 'truckAccess'].forEach(function (name) {
      var fields = mar.querySelectorAll('[name="' + name + '"]');
      fields.forEach(function (field) {
        field.addEventListener('change', persist);
      });
    });
    document.getElementById('mar-add').addEventListener('click', function () {
      var missing = [];
      if (!marVal('profile')) missing.push('dimensions or profile');
      if (!marVal('quantity')) missing.push('packet or m3 quantity');
      if (missing.length) {
        marErr.hidden = false;
        marErr.textContent = 'Please add ' + missing.join(', ') + '.';
        return;
      }
      marErr.hidden = true;
      items.push({
        profile: marVal('profile'),
        grade: marVal('grade'),
        treatment: marVal('treatment'),
        lengths: marVal('lengths'),
        quantity: marVal('quantity')
      });
      mar.elements.profile.value = '';
      mar.elements.grade.value = '';
      mar.elements.lengths.value = '';
      mar.elements.quantity.value = '';
      renderList(marList);
      persist();
    });
    document.getElementById('mar-next').addEventListener('click', function () {
      if (!items.length) {
        marErr.hidden = false;
        marErr.textContent = 'Add at least one product to the request list.';
        return;
      }
      marErr.hidden = true;
      showStep('delivery');
      persist();
    });
    document.getElementById('mar-back').addEventListener('click', function () { showStep('products'); persist(); });
    mar.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!items.length) {
        showStep('products');
        marErr.hidden = false;
        marErr.textContent = 'Add at least one product to the request list.';
        return;
      }
      if (!marVal('truckAccess')) {
        marDeliveryErr.hidden = false;
        marDeliveryErr.textContent = 'Choose truck and trailer or standard delivery.';
        return;
      }
      marDeliveryErr.hidden = true;
      renderSummary();
      marStatus.textContent = 'Nothing has been emailed or sent. The list stays saved on this website when you return. Copy the list if you want to paste it into sign-up.';
      showStep('account');
      persist();
      track('make_a_request_ready', { source: 'make_a_request_page', items: items.length });
    });
    var marCopy = document.getElementById('mar-copy');
    if (marCopy) marCopy.addEventListener('click', copyRequestList);
  }
})();
