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
    var catalogue = [];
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
      if (tabCatalogue) tabCatalogue.setAttribute('aria-selected', String(catalogueMode));
      if (tabSpec) tabSpec.setAttribute('aria-selected', String(!catalogueMode));
      if (cataloguePanel) cataloguePanel.hidden = false;
      if (specPanel) specPanel.hidden = catalogueMode;
    };
    var showSpec = document.getElementById('mar-show-spec');
    var addCategory = document.getElementById('mar-add-category');
    var categoryFallback = document.getElementById('mar-category-fallback');
    var pendingCategory = '';
    var fillSpecFromSearch = function (label) {
      var value = String(label || (search && search.value) || pendingCategory || '').trim();
      setTab('spec');
      if (value) {
        if (mar.elements.productType) mar.elements.productType.value = value;
        if (mar.elements.profile && !mar.elements.profile.value) mar.elements.profile.placeholder = value;
        var notes = document.getElementById('mar-notes-line');
        if (notes && !notes.value) notes.value = value;
      }
    };
    if (showSpec) showSpec.addEventListener('click', function () { fillSpecFromSearch(pendingCategory || (search && search.value)); });
    if (addCategory) addCategory.addEventListener('click', function () {
      var label = pendingCategory || (search && search.value) || 'Timber';
      items.push({
        productType: label,
        profile: label,
        grade: '',
        treatment: 'Not sure yet',
        lengths: '',
        quantity: 'To confirm',
        notes: label
      });
      if (search) search.value = '';
      pendingCategory = '';
      catalogue = [];
      renderCatalogue('');
      renderList(marList);
      persist();
    });
    var customerDetail = function (value) {
      var text = String(value || '').trim();
      if (!text || /^not sur/i.test(text)) return '';
      return text;
    };
    var searchThumb = function (photo) {
      var thumb = document.createElement('img');
      thumb.className = 'search-thumb';
      thumb.src = photo || '/images/timber-thumb.svg';
      thumb.alt = '';
      thumb.addEventListener('error', function () {
        thumb.src = '/images/timber-thumb.svg';
      });
      return thumb;
    };
    var renderCatalogue = function (query) {
      if (!catPicks) return;
      var q = String(query || '').trim().toLowerCase();
      var matches = catalogue.slice();
      catPicks.innerHTML = '';
      catPicks.hidden = !q || matches.length === 0;
      matches.forEach(function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'option');
        var thumb = searchThumb(item.photo);
        var copy = document.createElement('span');
        var label = document.createElement('span');
        label.textContent = item.name;
        var small = document.createElement('small');
        small.textContent = [customerDetail(item.profile), customerDetail(item.grade), customerDetail(item.treatment)].filter(Boolean).join(' · ');
        copy.appendChild(label);
        copy.appendChild(small);
        btn.appendChild(thumb);
        btn.appendChild(copy);
        btn.setAttribute('aria-pressed', String(marVal('productType') === item.productType && marVal('profile') === item.profile && marVal('grade') === item.grade && marVal('treatment') === item.treatment));
        btn.addEventListener('click', function () {
          items.push({
            productType: item.productType || item.name,
            profile: item.profile || item.name,
            grade: item.grade || '',
            treatment: item.treatment || '',
            lengths: '',
            quantity: marVal('quantity') || 'To confirm'
          });
          if (search) search.value = '';
          catalogue = [];
          renderCatalogue('');
          renderList(marList);
          persist();
        });
        catPicks.appendChild(btn);
      });
      var empty = Boolean(q) && matches.length === 0;
      if (catalogueEmpty) catalogueEmpty.hidden = !empty;
      if (categoryFallback) categoryFallback.hidden = !empty;
      if (addCategory && empty) addCategory.textContent = 'Add ' + (pendingCategory || query || 'this category') + ' to the request list';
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
        var heading = item.productType && item.productType !== item.profile ? item.productType : (item.profile || item.productType || 'Timber');
        copy.querySelector('b').textContent = [heading, item.profile && item.profile !== heading ? item.profile : '', item.quantity].filter(Boolean).join(' · ');
        copy.querySelector('small').textContent = [item.grade, item.treatment, item.lengths, item.notes].filter(Boolean).join(' · ') || 'No extra detail';
        li.appendChild(copy);
        if (target === marList) {
          var remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'req-remove';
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
    setTab('catalogue');
    var search = document.getElementById('mar-search');
    var catalogueRequest = 0;
    var loadCatalogue = function (query) {
      var q = String(query || '').trim();
      if (q.length < 2) {
        catalogue = [];
        renderCatalogue(q);
        return;
      }
      var requestId = ++catalogueRequest;
      fetch('/api/fpx-catalogue?q=' + encodeURIComponent(q))
        .then(function (response) { return response.json(); })
        .then(function (data) {
          if (requestId !== catalogueRequest) return;
          catalogue = Array.isArray(data.products) ? data.products.map(function (item) {
            return {
              name: item.title,
              productType: item.title,
              profile: item.size || item.title,
              grade: item.grade || '',
              treatment: customerDetail(item.treatment),
              category: item.category || item.title,
              photo: item.photo || '/images/timber-thumb.svg'
            };
          }) : [];
          renderCatalogue(q);
        })
        .catch(function () {
          if (requestId !== catalogueRequest) return;
          catalogue = [];
          renderCatalogue(q);
        });
    };
    if (search) search.addEventListener('input', function () { loadCatalogue(search.value); });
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
      if (!marVal('profile')) {
        marErr.hidden = false;
        marErr.textContent = 'Add a size before adding this spec to the request list.';
        return;
      }
      marErr.hidden = true;
      items.push({
        productType: marVal('productType') || marVal('profile') || 'Timber',
        profile: marVal('profile'),
        grade: marVal('grade'),
        treatment: marVal('treatment'),
        lengths: marVal('lengths'),
        quantity: marVal('quantity') || 'To confirm',
        notes: marVal('notesLine')
      });
      if (mar.elements.productType) mar.elements.productType.value = '';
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

  /* ---------- V3 homepage: live stock, request list, range filters, sticky CTA ---------- */
  if (document.body.classList.contains('page-v3')) {
    var weekStatus = document.getElementById('week-status');
    var weekTabs = document.getElementById('week-tabs');
    var weekButtons = Array.prototype.slice.call(document.querySelectorAll('.teaser [role="tab"]'));
    function visibleWeekTabs() {
      return weekButtons.filter(function (tab) { return !tab.hidden; });
    }
    function selectTab(tab, focus) {
      visibleWeekTabs().forEach(function (item) {
        var on = item === tab;
        item.setAttribute('aria-selected', on ? 'true' : 'false');
        item.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(item.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus && tab) tab.focus();
    }
    function renderWeekLines(panel, lines, kind) {
      panel.innerHTML = '';
      lines.forEach(function (line) {
        var item = document.createElement('div');
        item.className = 'item';
        var photo = line.photo || '/images/timber-thumb.svg';
        var img = document.createElement('img');
        img.className = 'thumb';
        img.src = photo;
        img.alt = line.title || 'Timber piece';
        img.addEventListener('error', function () {
          img.src = '/images/timber-thumb.svg';
          img.alt = line.title || 'Timber piece';
        });
        img.width = 52;
        img.height = 52;
        var copy = document.createElement('div');
        var title = document.createElement('h3');
        title.textContent = line.title || 'Timber line';
        var detail = document.createElement('p');
        var status = document.createElement('span');
        status.className = 'status' + (kind === 'incoming' ? ' due' : kind === 'specials' ? ' spec' : '');
        status.textContent = kind === 'incoming' ? 'Incoming' : kind === 'specials' ? 'Special' : 'In stock';
        detail.appendChild(status);
        var extra = [line.length, line.grade, line.treatment, line.availability].filter(Boolean).join(' · ');
        if (extra) detail.appendChild(document.createTextNode(' · ' + extra));
        copy.appendChild(title);
        copy.appendChild(detail);
        var lock = document.createElement('span');
        lock.className = 'lock';
        lock.textContent = 'Account pricing';
        item.appendChild(img);
        item.appendChild(copy);
        item.appendChild(lock);
        panel.appendChild(item);
      });
    }
    weekButtons.forEach(function (tab, index) {
      tab.addEventListener('click', function () { selectTab(tab, false); });
      tab.addEventListener('keydown', function (event) {
        var open = visibleWeekTabs();
        var current = open.indexOf(tab);
        var next = null;
        if (event.key === 'ArrowRight') next = open[(current + 1) % open.length];
        else if (event.key === 'ArrowLeft') next = open[(current - 1 + open.length) % open.length];
        else if (event.key === 'Home') next = open[0];
        else if (event.key === 'End') next = open[open.length - 1];
        if (next) { event.preventDefault(); selectTab(next, true); }
        void index;
      });
    });
    fetch('/api/fpx-week')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        var groups = [
          ['stock', 'panel-stock', 'tab-stock'],
          ['incoming', 'panel-incoming', 'tab-incoming'],
          ['specials', 'panel-specials', 'tab-specials']
        ];
        var shown = 0;
        groups.forEach(function (group) {
          var lines = Array.isArray(data[group[0]]) ? data[group[0]].filter(function (line) { return line && line.title; }) : [];
          var panel = document.getElementById(group[1]);
          var tab = document.getElementById(group[2]);
          if (!panel || !tab || !lines.length) return;
          renderWeekLines(panel, lines.slice(0, 4), group[0]);
          tab.hidden = false;
          shown += 1;
        });
        var weekPill = document.getElementById('week-pill');
        if (!shown) {
          if (weekPill) weekPill.hidden = true;
          if (weekTabs) weekTabs.hidden = true;
          if (weekStatus) weekStatus.textContent = data && data.configured === false
            ? 'Live stock opens for approved trade accounts. Sign in to see current lines.'
            : 'No public lines are listed this week. Sign in for live stock and account pricing.';
          return;
        }
        if (weekPill) weekPill.hidden = false;
        if (weekTabs) weekTabs.hidden = false;
        if (weekStatus) {
          weekStatus.textContent = '';
          weekStatus.hidden = true;
        }
        var first = visibleWeekTabs()[0];
        if (first) selectTab(first, false);
      })
      .catch(function () {
        if (weekStatus) weekStatus.textContent = 'Live stock opens for approved trade accounts. Sign in to see current lines.';
      });

    var homeRequest = document.getElementById('home-request');
    if (homeRequest) {
      var homeItems = [];
      var homeList = document.getElementById('home-list');
      var homeEmpty = document.getElementById('home-empty');
      var homeError = document.getElementById('home-request-error');
      var homeResults = document.getElementById('home-results');
      var homeSearch = document.getElementById('home-search');
      var homeSearchEmpty = document.getElementById('home-search-empty');
      var homeSearchPanel = document.getElementById('home-search-panel');
      var homeSpecPanel = document.getElementById('home-spec-panel');
      var homeTabSearch = document.getElementById('home-tab-search');
      var homeTabSpec = document.getElementById('home-tab-spec');
      var homeField = function (id) {
        var field = document.getElementById(id);
        return field ? String(field.value || '').trim() : '';
      };
      var homeSet = function (id, value) {
        var field = document.getElementById(id);
        if (field) field.value = value || '';
      };
      var homePersist = function () {
        try {
          var existing = {};
          var raw = window.localStorage.getItem('fpx-make-a-request');
          if (raw) existing = JSON.parse(raw) || {};
          existing.items = homeItems;
          existing.step = 'products';
          window.localStorage.setItem('fpx-make-a-request', JSON.stringify(existing));
        } catch (storageErr) { void storageErr; }
      };
      var homeRender = function () {
        if (!homeList || !homeEmpty) return;
        homeList.innerHTML = '';
        homeItems.forEach(function (item, index) {
          var li = document.createElement('li');
          var copy = document.createElement('div');
          var title = document.createElement('b');
          var heading = item.productType && item.productType !== item.profile ? item.productType : (item.profile || item.productType);
          title.textContent = heading;
          var small = document.createElement('small');
          small.textContent = [item.profile && item.profile !== heading ? item.profile : '', item.grade, item.treatment, item.lengths, item.quantity, item.notes].filter(Boolean).join(' · ');
          copy.appendChild(title);
          copy.appendChild(small);
          var remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'req-remove';
          remove.textContent = 'Remove';
          remove.addEventListener('click', function () {
            homeItems.splice(index, 1);
            homeRender();
            homePersist();
          });
          li.appendChild(copy);
          li.appendChild(remove);
          homeList.appendChild(li);
        });
        var hasItems = homeItems.length > 0;
        homeList.hidden = !hasItems;
        homeEmpty.hidden = hasItems;
      };
      var homeAdd = function (item) {
        if (!item.profile && !item.productType) return;
        homeItems.push(item);
        homeRender();
        homePersist();
        if (homeError) homeError.hidden = true;
      };
      var setHomeTab = function (spec) {
        if (homeTabSearch) homeTabSearch.setAttribute('aria-selected', String(!spec));
        if (homeTabSpec) homeTabSpec.setAttribute('aria-selected', String(spec));
        if (homeSearchPanel) homeSearchPanel.hidden = spec;
        if (homeSpecPanel) homeSpecPanel.hidden = !spec;
      };
      if (homeTabSearch) homeTabSearch.addEventListener('click', function () { setHomeTab(false); });
      if (homeTabSpec) homeTabSpec.addEventListener('click', function () { setHomeTab(true); });
      setHomeTab(false);
      var homeSearchRequest = 0;
      if (homeSearch) {
        homeSearch.addEventListener('input', function () {
          var q = homeSearch.value.trim();
          if (homeSearchEmpty) homeSearchEmpty.hidden = true;
          if (q.length < 2) {
            if (homeResults) {
              homeResults.innerHTML = '';
              homeResults.hidden = true;
            }
            return;
          }
          var requestId = ++homeSearchRequest;
          fetch('/api/fpx-catalogue?q=' + encodeURIComponent(q))
            .then(function (response) { return response.json(); })
            .then(function (data) {
              if (requestId !== homeSearchRequest || !homeResults) return;
              var products = Array.isArray(data.products) ? data.products : [];
              homeResults.innerHTML = '';
              homeResults.hidden = products.length === 0;
              products.forEach(function (product) {
                var button = document.createElement('button');
                button.type = 'button';
                button.setAttribute('role', 'option');
                var thumb = document.createElement('img');
                thumb.className = 'search-thumb';
                thumb.src = product.photo || '/images/timber-thumb.svg';
                thumb.alt = '';
                thumb.addEventListener('error', function () {
                  thumb.src = '/images/timber-thumb.svg';
                });
                var copy = document.createElement('span');
                var label = document.createElement('span');
                label.textContent = product.title;
                var small = document.createElement('small');
                var detail = [product.size, product.grade, product.treatment].filter(function (value) {
                  var text = String(value || '').trim();
                  return text && !/^not sur/i.test(text);
                });
                small.textContent = detail.join(' · ');
                copy.appendChild(label);
                copy.appendChild(small);
                button.appendChild(thumb);
                button.appendChild(copy);
                button.addEventListener('click', function () {
                  homeAdd({
                    productType: product.title,
                    profile: product.size || product.title,
                    grade: product.grade || '',
                    treatment: product.treatment || '',
                    lengths: '',
                    quantity: 'To confirm'
                  });
                  homeSearch.value = '';
                  homeResults.innerHTML = '';
                  homeResults.hidden = true;
                });
                homeResults.appendChild(button);
              });
              if (homeSearchEmpty) homeSearchEmpty.hidden = products.length > 0;
            })
            .catch(function () {
              if (homeSearchEmpty) homeSearchEmpty.hidden = false;
            });
        });
      }
      var homeAddButton = document.getElementById('home-add');
      if (homeAddButton) homeAddButton.addEventListener('click', function () {
        var profile = homeField('h-profile');
        var homeOk = document.getElementById('home-request-ok');
        if (!profile) {
          if (homeError) {
            homeError.hidden = false;
            homeError.textContent = 'Add a size, then add the spec to the request list.';
          }
          if (homeOk) homeOk.hidden = true;
          setHomeTab(true);
          return;
        }
        homeAdd({
          productType: profile,
          profile: profile,
          grade: homeField('h-grade'),
          treatment: homeField('h-treatment'),
          lengths: homeField('h-lengths'),
          quantity: homeField('h-quantity') || 'To confirm',
          notes: homeField('h-notes')
        });
        ['h-profile', 'h-grade', 'h-treatment', 'h-lengths', 'h-quantity', 'h-notes'].forEach(function (id) { homeSet(id, ''); });
        if (homeOk) {
          homeOk.hidden = false;
          homeOk.textContent = 'Added to the request list.';
        }
      });
      var homeGo = document.getElementById('home-go');
      if (homeGo) homeGo.addEventListener('click', homePersist);
      try {
        var stored = JSON.parse(window.localStorage.getItem('fpx-make-a-request') || '{}');
        if (stored && Array.isArray(stored.items)) {
          homeItems = stored.items.filter(function (item) { return item && (item.profile || item.productType); });
          homeRender();
        }
      } catch (readErr) { void readErr; }
    }

    var requestCats = document.getElementById('request-cats');
    var syncRequestCats = function () {
      if (!requestCats) return;
      var visible = 0;
      Array.prototype.forEach.call(requestCats.querySelectorAll('.request-cat'), function (chip) {
        if (!chip.hidden) visible += 1;
      });
      requestCats.hidden = visible === 0;
    };
    var showDunnageCard = function () {
      var card = document.querySelector('.cat[data-category="Dunnage"]');
      if (!card) return;
      var img = card.querySelector('.cat-img');
      if (img) {
        img.src = '/images/product-groups/dunnage/dunnage-stamped-stack.png';
        img.alt = 'Stack of stamped dunnage';
      }
      card.hidden = false;
      var chip = requestCats && requestCats.querySelector('[data-request-category="Dunnage"]');
      if (chip) chip.hidden = true;
    };
    fetch('/api/fpx-category-photos')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        var photos = Array.isArray(data.categories) ? data.categories : [];
        var used = {};
        photos.forEach(function (item) {
          if (!item || !item.category || !item.photo || used[item.photo]) return;
          if (item.category === 'Dunnage') return;
          var card = document.querySelector('.cat[data-category="' + String(item.category).replace(/"/g, '') + '"]');
          if (!card) return;
          var img = card.querySelector('.cat-img');
          if (!img) return;
          used[item.photo] = true;
          img.src = item.photo;
          img.alt = item.category;
          card.hidden = false;
          var chip = requestCats && requestCats.querySelector('[data-request-category="' + String(item.category).replace(/"/g, '') + '"]');
          if (chip) chip.hidden = true;
        });
        showDunnageCard();
        syncRequestCats();
        if (typeof applyRangeFilter === 'function') applyRangeFilter((document.querySelector('[data-range-filter][aria-selected="true"]') || { getAttribute: function () { return 'all'; } }).getAttribute('data-range-filter') || 'all');
      })
      .catch(function () {
        showDunnageCard();
        syncRequestCats();
        if (typeof applyRangeFilter === 'function') applyRangeFilter('all');
      });

    var requestModal = document.getElementById('request-modal');
    var openRequest = function (category) {
      if (!requestModal) return;
      requestModal.hidden = false;
      document.body.classList.add('request-lock');
      var field = document.getElementById('mar-search');
      pendingCategory = category || '';
      if (field) {
        if (category) {
          field.value = category;
          field.dispatchEvent(new Event('input', { bubbles: true }));
        }
        field.focus({ preventScroll: true });
      }
    };
    var closeRequest = function () {
      if (!requestModal) return;
      requestModal.hidden = true;
      document.body.classList.remove('request-lock');
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-request-open]'), function (control) {
      control.addEventListener('click', function (event) {
        if (!requestModal) return;
        event.preventDefault();
        openRequest(control.getAttribute('data-request-category') || '');
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-request-close]'), function (control) {
      control.addEventListener('click', closeRequest);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeRequest();
    });
    if (requestModal && (new URLSearchParams(window.location.search).get('request') === '1' || window.location.hash === '#request')) openRequest();

    var filters = Array.prototype.slice.call(document.querySelectorAll('[data-range-filter]'));
    var groups = Array.prototype.slice.call(document.querySelectorAll('.range-group[data-range-group]'));
    var applyRangeFilter = function (value) {
      filters.forEach(function (item) { item.setAttribute('aria-selected', item.getAttribute('data-range-filter') === value ? 'true' : 'false'); });
      var board = document.querySelector('.range-board');
      if (board) board.classList.toggle('is-filtered', value !== 'all');
      if (requestCats) {
        Array.prototype.forEach.call(requestCats.querySelectorAll('.request-cat'), function (chip) {
          var photoCard = document.querySelector('.cat[data-category="' + chip.getAttribute('data-request-category') + '"]');
          var hasPhoto = Boolean(photoCard && !photoCard.hidden);
          var inFilter = value === 'all' || chip.getAttribute('data-request-group') === value;
          chip.hidden = hasPhoto || !inFilter;
        });
        syncRequestCats();
      }
      groups.forEach(function (group) {
        var inFilter = value === 'all' || group.getAttribute('data-range-group') === value;
        var hasPhotoCard = Boolean(group.querySelector('.cat[data-category]:not([hidden])'));
        var hasChip = Boolean(requestCats && requestCats.querySelector('.request-cat[data-request-group="' + group.getAttribute('data-range-group') + '"]:not([hidden])'));
        group.hidden = !inFilter || (!hasPhotoCard && !hasChip && !group.querySelector('.cat-cta'));
      });
    };
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyRangeFilter(btn.getAttribute('data-range-filter') || 'all');
      });
    });
    applyRangeFilter('all');

    var sticky = document.getElementById('sticky-cta');
    var hero = document.querySelector('.hero');
    var requestModalOpen = document.getElementById('request-modal');
    var heroAway = false;
    var syncSticky = function () {
      var modalOpen = Boolean(requestModalOpen && !requestModalOpen.hidden);
      document.body.classList.toggle('search-open', modalOpen);
      if (sticky) sticky.classList.toggle('show', heroAway && !modalOpen);
    };
    if (sticky && hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        heroAway = !entries[0].isIntersecting;
        syncSticky();
      }).observe(hero);
    }
    if (requestModalOpen && 'MutationObserver' in window) {
      new MutationObserver(syncSticky).observe(requestModalOpen, { attributes: true, attributeFilter: ['hidden'] });
    }
  }
})();
