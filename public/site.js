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

  /* ---------- Make a Request: catalogue spec builder with live guest submit ---------- */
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
    var stepProducts = document.getElementById('mar-step-products');
    var stepDelivery = document.getElementById('mar-step-delivery');
    var stepAccount = document.getElementById('mar-step-account');
    var cataloguePanel = document.getElementById('mar-catalogue-panel');
    var specPanel = document.getElementById('mar-spec-panel');
    var tabCatalogue = document.getElementById('mar-tab-catalogue');
    var tabSpec = document.getElementById('mar-tab-spec');
    var catPicks = document.getElementById('mar-cat-picks');
    var nzFields = document.getElementById('mar-nz-fields');
    var exportFields = document.getElementById('mar-export-fields');
    var portSearch = document.getElementById('mar-port');
    var portValue = document.getElementById('mar-port-value');
    var portResults = document.getElementById('mar-port-results');
    var catalogue = ['Manufacturing Timber','Untreated timber','Structural (Stress Graded)','Decking','Fencing','Palings','Retaining','Posts','Rails','House Piles','Weatherboard','Roundwood','Mouldings','Balustrades','Ceiling Batten','Fascia','Kickboards','Pegs','Screening','Sleepers, Squares and Beams','Trellis Batten','Dunnage','Other'];
    var ports = [
      'Shanghai, China','Qingdao, China','Ningbo, China','Tianjin, China','Shenzhen, China','Guangzhou, China','Xiamen, China','Dalian, China',
      'Busan, South Korea','Tokyo, Japan','Singapore','Port Klang, Malaysia','Ho Chi Minh City, Vietnam','Jebel Ali, United Arab Emirates',
      'Sydney, Australia','Melbourne, Australia','Los Angeles, United States','Rotterdam, Netherlands'
    ];
    var marVal = function (name) { var el = mar.elements[name]; return el ? String(el.value || '').trim() : ''; };
    var setVal = function (name, value) { var el = mar.elements[name]; if (el && value != null) el.value = value; };
    var snapshot = function () {
      return {
        items: items,
        supplyRoute: marVal('supplyRoute'),
        location: marVal('location'),
        destinationPort: marVal('destinationPort') || marVal('portSearch'),
        requestedDate: marVal('requestedDate'),
        truckAccess: marVal('truckAccess'),
        name: marVal('name'),
        business: marVal('business'),
        email: marVal('email'),
        phone: marVal('phone'),
        notes: marVal('notes'),
        step: currentStep
      };
    };
    var persist = function () {
      try { window.localStorage.setItem(REQUEST_KEY, JSON.stringify(snapshot())); } catch (storageErr) { void storageErr; }
    };
    var showStep = function (step) {
      currentStep = step;
      stepProducts.hidden = step !== 'products';
      stepDelivery.hidden = step !== 'delivery';
      stepAccount.hidden = step !== 'account';
    };
    var setTab = function (mode) {
      var catalogueMode = mode !== 'spec';
      tabCatalogue.setAttribute('aria-selected', String(catalogueMode));
      tabSpec.setAttribute('aria-selected', String(!catalogueMode));
      cataloguePanel.hidden = !catalogueMode;
      specPanel.hidden = catalogueMode;
    };
    var renderCatalogue = function (query) {
      if (!catPicks) return;
      var q = String(query || '').trim().toLowerCase();
      catPicks.innerHTML = '';
      catalogue.forEach(function (name) {
        if (q && name.toLowerCase().indexOf(q) === -1) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = name;
        btn.setAttribute('aria-pressed', String(marVal('productType') === name));
        btn.addEventListener('click', function () {
          setVal('productType', name);
          renderCatalogue(document.getElementById('mar-search').value);
        });
        catPicks.appendChild(btn);
      });
    };
    var syncRoute = function () {
      var exportRoute = marVal('supplyRoute') === 'Export';
      if (nzFields) nzFields.hidden = exportRoute;
      if (exportFields) exportFields.hidden = !exportRoute;
    };
    var renderPorts = function (query) {
      if (!portResults) return;
      var q = String(query || '').trim().toLowerCase();
      var matches = ports.filter(function (port) {
        if (!q) return true;
        var hay = port.toLowerCase();
        if (hay.indexOf(q) !== -1) return true;
        return q.indexOf('chai') === 0 && hay.indexOf('china') !== -1;
      });
      portResults.innerHTML = '';
      matches.forEach(function (port) {
        var li = document.createElement('li');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = port;
        btn.setAttribute('aria-selected', String((portValue && portValue.value) === port));
        btn.addEventListener('click', function () {
          if (portSearch) portSearch.value = port;
          if (portValue) portValue.value = port;
          portResults.hidden = true;
          persist();
        });
        li.appendChild(btn);
        portResults.appendChild(li);
      });
      portResults.hidden = matches.length === 0;
    };
    var renderList = function (target) {
      if (!target) return;
      target.innerHTML = '';
      items.forEach(function (item, index) {
        var li = document.createElement('li');
        var copy = document.createElement('div');
        copy.innerHTML = '<b></b><small></small>';
        copy.querySelector('b').textContent = (item.productType || 'Timber') + ' · ' + item.profile + ' · ' + item.quantity;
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
      extra.querySelector('b').textContent = marVal('supplyRoute') || 'Delivery not chosen yet';
      var place = marVal('supplyRoute') === 'Export' ? (marVal('destinationPort') || marVal('portSearch')) : marVal('location');
      extra.querySelector('small').textContent = [place, marVal('requestedDate')].filter(Boolean).join(' · ');
      marSummary.appendChild(extra);
    };
    var restore = function () {
      var raw = null;
      try { raw = window.localStorage.getItem(REQUEST_KEY); } catch (readErr) { void readErr; }
      if (!raw) return;
      try {
        var data = JSON.parse(raw);
        if (!data || !Array.isArray(data.items)) return;
        items = data.items.filter(function (item) { return item && item.profile && item.quantity; });
        setVal('supplyRoute', data.supplyRoute);
        if (data.supplyRoute) {
          mar.querySelectorAll('input[name="supplyRoute"]').forEach(function (radio) { radio.checked = radio.value === data.supplyRoute; });
        }
        setVal('location', data.location);
        setVal('destinationPort', data.destinationPort || 'Shanghai, China');
        if (portSearch) portSearch.value = data.destinationPort || 'Shanghai, China';
        setVal('requestedDate', data.requestedDate);
        setVal('name', data.name);
        setVal('business', data.business);
        setVal('email', data.email);
        setVal('phone', data.phone);
        setVal('notes', data.notes);
        if (data.truckAccess) {
          mar.querySelectorAll('input[name="truckAccess"]').forEach(function (radio) { radio.checked = radio.value === data.truckAccess; });
        }
        renderList(marList);
        syncRoute();
        if (data.step === 'account' && items.length) {
          renderSummary();
          showStep('account');
        } else if (data.step === 'delivery' && items.length) {
          showStep('delivery');
        } else {
          showStep('products');
        }
      } catch (parseErr) { void parseErr; }
    };
    if (tabCatalogue) tabCatalogue.addEventListener('click', function () { setTab('catalogue'); });
    if (tabSpec) tabSpec.addEventListener('click', function () { setTab('spec'); });
    var search = document.getElementById('mar-search');
    if (search) search.addEventListener('input', function () { renderCatalogue(search.value); });
    mar.querySelectorAll('input[name="supplyRoute"]').forEach(function (radio) {
      radio.addEventListener('change', function () { syncRoute(); persist(); });
    });
    if (portSearch) {
      portSearch.addEventListener('focus', function () { renderPorts(portSearch.value); });
      portSearch.addEventListener('input', function () {
        if (portValue) portValue.value = '';
        renderPorts(portSearch.value);
        persist();
      });
    }
    ['location', 'requestedDate', 'truckAccess', 'name', 'business', 'email', 'phone', 'notes', 'productType'].forEach(function (name) {
      mar.querySelectorAll('[name="' + name + '"]').forEach(function (field) {
        field.addEventListener('change', persist);
      });
    });
    renderCatalogue('');
    restore();
    syncRoute();
    persist();
    document.getElementById('mar-add').addEventListener('click', function () {
      var missing = [];
      if (!marVal('productType')) missing.push('a product type');
      if (!marVal('profile')) missing.push('dimensions or profile');
      if (!marVal('quantity')) missing.push('quantity');
      if (missing.length) {
        marErr.hidden = false;
        marErr.textContent = 'Please add ' + missing.join(', ') + '.';
        return;
      }
      marErr.hidden = true;
      items.push({
        productType: marVal('productType'),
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
      var exportRoute = marVal('supplyRoute') === 'Export';
      var chosenPort = marVal('destinationPort') || marVal('portSearch');
      if (exportRoute && ports.indexOf(chosenPort) === -1) {
        marDeliveryErr.hidden = false;
        marDeliveryErr.textContent = 'Choose a destination port from the search list.';
        return;
      }
      if (!marVal('name') || !marVal('email')) {
        marDeliveryErr.hidden = false;
        marDeliveryErr.textContent = 'Please add your name and email so FPX can reply.';
        return;
      }
      marDeliveryErr.hidden = true;
      var submitBtn = mar.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      var payload = snapshot();
      payload.destinationPort = exportRoute ? chosenPort : '';
      payload.website = marVal('website');
      fetch('/api/timber-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) throw new Error(data.error || 'Unable to send your request right now.');
          renderSummary();
          marStatus.textContent = 'Request sent. FPX will review the list and come back to you.';
          showStep('account');
          try { window.localStorage.removeItem(REQUEST_KEY); } catch (clearErr) { void clearErr; }
          track('make_a_request_submitted', { source: 'make_a_request_page', items: items.length });
        });
      }).catch(function (error) {
        marDeliveryErr.hidden = false;
        marDeliveryErr.textContent = error instanceof Error ? error.message : 'Unable to send your request right now.';
      }).finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
    });
  }
})();
