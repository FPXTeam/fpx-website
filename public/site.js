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
    var catalogueEmpty = document.getElementById('mar-catalogue-empty');
    var catalogue = [
      { name: 'Structural SG8 90x45 H1.2', productType: 'Structural (Stress Graded)', profile: '90x45', grade: 'SG8', treatment: 'H1.2 Boron', category: 'Structural' },
      { name: 'Structural SG8 90x45 Untreated', productType: 'Structural (Stress Graded)', profile: '90x45', grade: 'SG8', treatment: 'Untreated', category: 'Structural Untreated timber' },
      { name: 'Structural SG10 140x45 H1.2', productType: 'Structural (Stress Graded)', profile: '140x45', grade: 'SG10', treatment: 'H1.2 Boron', category: 'Structural' },
      { name: 'Structural SG8 140x45 H1.2', productType: 'Structural (Stress Graded)', profile: '140x45', grade: 'SG8', treatment: 'H1.2 Boron', category: 'Structural' },
      { name: 'Untreated timber 90x45', productType: 'Untreated timber', profile: '90x45', grade: '', treatment: 'Untreated', category: 'Untreated timber' },
      { name: 'Untreated timber 140x45', productType: 'Untreated timber', profile: '140x45', grade: '', treatment: 'Untreated', category: 'Untreated timber' },
      { name: 'Manufacturing Timber industrial', productType: 'Manufacturing Timber', profile: 'Manufacturing grade', grade: 'industrial', treatment: 'Untreated', category: 'Manufacturing Timber' },
      { name: 'Decking H3.2 90x19', productType: 'Decking', profile: '90x19', grade: '', treatment: 'H3.2 CCA', category: 'Decking' },
      { name: 'Fencing H3.2 palings', productType: 'Fencing', profile: 'Palings', grade: '', treatment: 'H3.2 CCA', category: 'Fencing Palings' },
      { name: 'Posts H4', productType: 'Posts', profile: 'Posts', grade: '', treatment: 'H4', category: 'Posts' },
      { name: 'Retaining H4', productType: 'Retaining', profile: 'Retaining boards', grade: '', treatment: 'H4', category: 'Retaining' },
      { name: 'House Piles H5', productType: 'House Piles', profile: 'House piles', grade: '', treatment: 'H5', category: 'House Piles' },
      { name: 'Weatherboard', productType: 'Weatherboard', profile: 'Weatherboard', grade: '', treatment: 'H3.2 CCA', category: 'Weatherboard' },
      { name: 'Dunnage', productType: 'Dunnage', profile: 'Dunnage', grade: '', treatment: 'Untreated', category: 'Dunnage' }
    ];
    var portShowAll = false;
    var portActive = -1;
    var visiblePorts = [];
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
    var catalogueHaystack = function (item) {
      return [item.name, item.productType, item.profile, item.grade, item.treatment, item.category].join(' ').toLowerCase();
    };
    var renderCatalogue = function (query) {
      if (!catPicks) return;
      var q = String(query || '').trim().toLowerCase();
      var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
      var matches = catalogue.filter(function (item) {
        if (!tokens.length) return true;
        var hay = catalogueHaystack(item);
        return tokens.every(function (token) { return hay.indexOf(token) !== -1; });
      });
      catPicks.innerHTML = '';
      matches.forEach(function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = '<span></span><small></small>';
        btn.querySelector('span').textContent = item.name;
        btn.querySelector('small').textContent = [item.profile, item.grade, item.treatment].filter(Boolean).join(' · ');
        btn.setAttribute('aria-pressed', String(marVal('productType') === item.productType && marVal('profile') === item.profile && marVal('grade') === item.grade && marVal('treatment') === item.treatment));
        btn.addEventListener('click', function () {
          setVal('productType', item.productType);
          setVal('profile', item.profile);
          setVal('grade', item.grade);
          setVal('treatment', item.treatment || 'Not sure yet');
          renderCatalogue(document.getElementById('mar-search').value);
          persist();
        });
        catPicks.appendChild(btn);
      });
      if (catalogueEmpty) catalogueEmpty.hidden = matches.length > 0 || !q;
    };
    var syncRoute = function () {
      var exportRoute = marVal('supplyRoute') === 'Export';
      if (nzFields) nzFields.hidden = exportRoute;
      if (exportFields) exportFields.hidden = !exportRoute;
    };
    var portMatches = function (port, query) {
      var q = String(query || '').trim().toLowerCase();
      if (!q) return true;
      var hay = port.toLowerCase();
      if (hay.indexOf(q) !== -1) return true;
      return q.indexOf('chai') === 0 && hay.indexOf('china') !== -1;
    };
    var choosePort = function (port) {
      if (portSearch) portSearch.value = port;
      if (portValue) portValue.value = port;
      if (portResults) portResults.hidden = true;
      if (portSearch) portSearch.setAttribute('aria-expanded', 'false');
      portShowAll = false;
      portActive = -1;
      persist();
    };
    var renderPorts = function (query, showAll) {
      if (!portResults) return;
      var matches = ports.filter(function (port) { return portMatches(port, showAll ? '' : query); });
      visiblePorts = matches;
      portResults.innerHTML = '';
      matches.forEach(function (port, index) {
        var li = document.createElement('li');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = port;
        btn.setAttribute('aria-selected', String((portValue && portValue.value) === port));
        if (index === portActive) btn.classList.add('is-active');
        btn.addEventListener('click', function () { choosePort(port); });
        li.appendChild(btn);
        portResults.appendChild(li);
      });
      portResults.hidden = matches.length === 0;
      if (portSearch) portSearch.setAttribute('aria-expanded', String(!portResults.hidden));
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
      portSearch.setAttribute('role', 'combobox');
      portSearch.setAttribute('aria-autocomplete', 'list');
      portSearch.setAttribute('aria-controls', 'mar-port-results');
      portSearch.setAttribute('aria-expanded', 'false');
      portSearch.addEventListener('focus', function () {
        portShowAll = true;
        portActive = Math.max(0, ports.indexOf(portValue && portValue.value ? portValue.value : portSearch.value));
        renderPorts(portSearch.value, true);
      });
      portSearch.addEventListener('click', function () {
        portShowAll = true;
        renderPorts(portSearch.value, true);
      });
      portSearch.addEventListener('input', function () {
        portShowAll = false;
        portActive = 0;
        if (portValue) portValue.value = '';
        renderPorts(portSearch.value, false);
        persist();
      });
      portSearch.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          var opening = portResults.hidden;
          if (opening && ports.indexOf(portSearch.value) !== -1) {
            portShowAll = true;
            portActive = ports.indexOf(portSearch.value);
          }
          if (opening) renderPorts(portSearch.value, portShowAll);
          if (!visiblePorts.length) return;
          if (!opening) {
            if (event.key === 'ArrowDown') portActive = portActive < visiblePorts.length - 1 ? portActive + 1 : 0;
            else portActive = portActive > 0 ? portActive - 1 : visiblePorts.length - 1;
          } else if (portActive < 0) {
            portActive = event.key === 'ArrowDown' ? 0 : visiblePorts.length - 1;
          }
          renderPorts(portSearch.value, portShowAll);
          var activeBtn = portResults.querySelector('.is-active');
          if (activeBtn) activeBtn.scrollIntoView({ block: 'nearest' });
        } else if (event.key === 'Enter' && !portResults.hidden && portActive >= 0 && visiblePorts[portActive]) {
          event.preventDefault();
          choosePort(visiblePorts[portActive]);
        } else if (event.key === 'Escape') {
          portResults.hidden = true;
          portSearch.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('click', function (event) {
        if (!exportFields || exportFields.contains(event.target)) return;
        if (portResults) portResults.hidden = true;
        portSearch.setAttribute('aria-expanded', 'false');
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
      mar.elements.productType.value = '';
      mar.elements.profile.value = '';
      mar.elements.grade.value = '';
      mar.elements.treatment.value = 'Not sure yet';
      mar.elements.lengths.value = '';
      mar.elements.quantity.value = '';
      if (search) search.value = '';
      renderCatalogue('');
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

  /* ---------- V3 homepage: stock tabs, request starter, range filters, sticky CTA ---------- */
  if (document.body.classList.contains('page-v3')) {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.teaser [role="tab"]'));
    function selectTab(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectTab(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); selectTab(next, true); }
      });
    });

    var buyer = document.getElementById('q-buyer');
    var delivery = document.getElementById('q-delivery');
    var hint = document.getElementById('q-hint');
    var nzHint = 'Full loads delivered to your NZ yard or site.';
    function syncDelivery() {
      if (!buyer || !delivery || !hint) return;
      if (buyer.value === 'export') {
        delivery.value = 'container-40';
        hint.textContent = 'Export loads are quoted as 40ft containers to your destination port on CIF, CFR or other agreed incoterms.';
        hint.classList.add('on');
      } else {
        if (delivery.value === 'container-40') delivery.value = 'curtainsider';
        hint.textContent = nzHint;
        hint.classList.remove('on');
      }
    }
    if (buyer && delivery && hint) {
      buyer.addEventListener('change', syncDelivery);
      delivery.addEventListener('change', function () {
        hint.textContent = delivery.value === 'container-40' ? 'Quoted as a 40ft container to your destination port on CIF, CFR or other agreed incoterms.' : nzHint;
        hint.classList.toggle('on', delivery.value === 'container-40');
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll('a[href="#request"]'), function (a) {
      a.addEventListener('click', function () {
        setTimeout(function () {
          var field = document.getElementById('q-need');
          if (field) field.focus({ preventScroll: true });
        }, 450);
      });
    });

    var filters = Array.prototype.slice.call(document.querySelectorAll('[data-range-filter]'));
    var groups = Array.prototype.slice.call(document.querySelectorAll('[data-range-group]'));
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var value = btn.getAttribute('data-range-filter');
        filters.forEach(function (item) { item.setAttribute('aria-selected', item === btn ? 'true' : 'false'); });
        groups.forEach(function (group) {
          group.hidden = value !== 'all' && group.getAttribute('data-range-group') !== value;
        });
      });
    });

    var sticky = document.getElementById('sticky-cta');
    var hero = document.querySelector('.hero');
    if (sticky && hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        sticky.classList.toggle('show', !entries[0].isIntersecting);
      }).observe(hero);
    }
  }
})();
