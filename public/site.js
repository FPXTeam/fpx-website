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

  /* Request list UI is handled by /request-list.js */

  /* ---------- V3 homepage: request list, range filters, sticky CTA ---------- */
  if (document.body.classList.contains('page-v3')) {
    Array.prototype.forEach.call(document.querySelectorAll('.trust-card'), function (card) {
      card.addEventListener('click', function () {
        var pressed = card.getAttribute('aria-pressed') === 'true';
        card.setAttribute('aria-pressed', pressed ? 'false' : 'true');
      });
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

    document.querySelectorAll('[data-scroll-target]').forEach(function (button) {
      button.addEventListener('click', function () {
        var row = document.getElementById(button.getAttribute('data-scroll-target') || '');
        if (!row) return;
        row.scrollBy({ left: Number(button.getAttribute('data-scroll-dir') || '1') * 280, behavior: 'smooth' });
      });
    });
    /* WEB-11: keep the original static /images/... photo so a failed Airtable photo falls back cleanly. */
    var prepareCategoryImage = function (img) {
      if (!img || img.getAttribute('data-category-fallback-bound') === '1') return;
      var original = img.getAttribute('src') || '';
      if (!img.getAttribute('data-fallback-src') && original.indexOf('/images/') === 0) {
        img.setAttribute('data-fallback-src', original);
      }
      img.setAttribute('data-category-fallback-bound', '1');
      img.addEventListener('error', function () { restoreCategoryImage(img); });
    };
    var restoreCategoryImage = function (img) {
      if (!img) return;
      var fallback = img.getAttribute('data-fallback-src') || '';
      var current = img.getAttribute('src') || '';
      if (!fallback || current === fallback || img.getAttribute('data-fallback-applied') === '1') return;
      img.setAttribute('data-fallback-applied', '1');
      img.removeAttribute('srcset');
      img.src = fallback;
    };
    var categoryImageBroken = function (img) {
      return !!img && img.complete && img.naturalWidth === 0 && !!(img.getAttribute('src') || '');
    };
    var checkCategoryImage = function (img) {
      if (!img) return;
      if (categoryImageBroken(img)) { restoreCategoryImage(img); return; }
      if (typeof img.decode === 'function' && (img.getAttribute('src') || '').indexOf('/api/') === 0) {
        var requested = img.getAttribute('src');
        img.decode().catch(function () {
          if (img.getAttribute('src') === requested) restoreCategoryImage(img);
        });
      }
    };
    document.querySelectorAll('[data-category-photo] img').forEach(function (img) {
      prepareCategoryImage(img);
      checkCategoryImage(img);
    });
    fetch('/api/fpx-category-photos')
      .then(function (response) {
        if (!response.ok) throw new Error('Category photos unavailable');
        return response.json();
      })
      .then(function (data) {
        var photos = Array.isArray(data.categories) ? data.categories : [];
        var byCategory = {};
        photos.forEach(function (item) {
          if (item && item.category && item.photo) {
            byCategory[item.category] = item.photo;
            if (item.category === 'Kickboards') byCategory['Scaffolding Timber'] = item.photo;
          }
        });
        document.querySelectorAll('[data-category-photo]').forEach(function (card) {
          var img = card.querySelector('img');
          if (!img) return;
          prepareCategoryImage(img);
          var photo = byCategory[card.getAttribute('data-category-photo') || ''];
          if (photo) {
            if (img.getAttribute('src') !== photo) {
              img.removeAttribute('data-fallback-applied');
              img.src = photo;
            }
            checkCategoryImage(img);
          } else if (data.configured) {
            var placeholder = document.createElement('span');
            placeholder.className = 'category-photo-placeholder';
            placeholder.setAttribute('aria-hidden', 'true');
            var mark = document.createElement('img');
            mark.src = '/images/brand-assets/fpx-logo-x-eggshell-white.png';
            mark.alt = '';
            mark.width = 42;
            mark.height = 42;
            placeholder.appendChild(mark);
            img.replaceWith(placeholder);
          }
        });
      })
      .catch(function () {
        document.querySelectorAll('[data-category-photo] img').forEach(function (img) { checkCategoryImage(img); });
      });

    var requestModal = document.getElementById('request-modal');
    var openRequest = function (category) {
      if (!requestModal) return;
      requestModal.hidden = false;
      document.body.classList.add('request-lock');
      document.dispatchEvent(new CustomEvent('fpx-request-open', { detail: { category: category || '' } }));
      var closeBtn = requestModal.querySelector('[data-request-close].request-modal-close');
      if (closeBtn) closeBtn.focus({ preventScroll: true });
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

    var sticky = document.getElementById('sticky-cta');
    var requestModalOpen = document.getElementById('request-modal');
    var visibleAccountCtas = 0;
    var syncSticky = function () {
      var modalOpen = Boolean(requestModalOpen && !requestModalOpen.hidden);
      document.body.classList.toggle('search-open', modalOpen);
      if (sticky) sticky.classList.toggle('show', visibleAccountCtas === 0 && !modalOpen);
    };
    if (sticky && 'IntersectionObserver' in window) {
      var accountCtas = document.querySelectorAll('.hero .btn-lime, #accounts .btn-lime, .band .btn-lime, .seg .btn-lime');
      var stickyObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var wasVisible = entry.target.getAttribute('data-sticky-visible') === '1';
          if (entry.isIntersecting && !wasVisible) {
            visibleAccountCtas += 1;
            entry.target.setAttribute('data-sticky-visible', '1');
          } else if (!entry.isIntersecting && wasVisible) {
            visibleAccountCtas = Math.max(0, visibleAccountCtas - 1);
            entry.target.setAttribute('data-sticky-visible', '0');
          }
        });
        syncSticky();
      }, { threshold: 0.2 });
      accountCtas.forEach(function (cta) { stickyObserver.observe(cta); });
    }
    if (requestModalOpen && 'MutationObserver' in window) {
      new MutationObserver(syncSticky).observe(requestModalOpen, { attributes: true, attributeFilter: ['hidden'] });
    }
  }
})();
