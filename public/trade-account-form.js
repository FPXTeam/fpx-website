(function () {
  'use strict';
  var MANUFACTURING_ID = 'recUXfW8kDqplQfGX';
  var CATEGORIES = [
    { id: 'recUXfW8kDqplQfGX', name: 'Manufacturing Grades' },
    { id: 'recBZUeJBcYJVJd4d', name: 'Structural (Stress Graded)' },
    { id: 'recRkQGH44OakERvd', name: 'Retaining' },
    { id: 'recP2TX1Y3nrqx5wX', name: 'Posts' },
    { id: 'recR0Rtm3bul50Clo', name: 'Decking' },
    { id: 'rec64FMiy69Ki8x5s', name: 'Rails' },
    { id: 'recWHi3OzsBKVru42', name: 'Palings' },
    { id: 'recooQcbCktBh8rJA', name: 'Fencing' },
    { id: 'recm7ueQOjxxQbM3F', name: 'Pegs' },
    { id: 'recQQ4dWwJ3dKKQgn', name: 'Ceiling Batten' },
    { id: 'reco8HmOCVynmQtdP', name: 'Dunnage' },
    { id: 'recEs4prXbBP8FQs4', name: 'House Piles' },
    { id: 'recLrpuwdxsB83SmU', name: 'Roundwood' },
    { id: 'rec7uV8ogo92OTqQB', name: 'Sleepers, Squares and Beams' },
    { id: 'rec7UIVl2Nlssktk9', name: 'Balustrades' },
    { id: 'recW5w8HilkoOMDsY', name: 'Screening' },
    { id: 'recgi4KQgqvXDyp01', name: 'Trellis Batten' },
    { id: 'rec2LbnxenJ7yddnY', name: 'Mouldings' },
    { id: 'recM0PN6NQfDJvQlf', name: 'Fascia' },
    { id: 'recQB5PDtMiVB9QLV', name: 'Weatherboard' },
    { id: 'recnOUIy2AOU7E1LE', name: 'Scaffolding Timber' }
  ];
  var TYPES = [
    'Wood Processor',
    'Frame & Truss',
    'Merchant',
    'Importer',
    'End User'
  ];
  var FULL_TRUCK_OPTIONS = ['Truck and trailer', 'Truck (rigid)', 'HIAB', 'Collection', 'Not sure'];
  var NO_FORKLIFT_TRUCK_OPTIONS = ['HIAB', 'Collection'];

  function isExportBuyer(type) {
    return type === 'Export buyer' || type === 'Importer';
  }
  function normalizeTruck(value) {
    if (value === 'Truck and Trailer' || value === 'Truck and trailer') return 'Truck and trailer';
    if (value === 'Standard delivery' || value === 'Truck') return 'Truck (rigid)';
    if (value === 'Hiab' || value === 'HIAB' || value === 'HIAB delivery') return 'HIAB';
    return value || '';
  }
  function visibleCategories(types) {
    if (!types.length) return [];
    var hasProcessor = types.indexOf('Wood Processor') !== -1;
    var hasOther = types.some(function (type) { return type !== 'Wood Processor' && type !== 'Importer'; });
    if (hasProcessor && !hasOther) return CATEGORIES.filter(function (category) { return category.id === MANUFACTURING_ID; });
    if (hasProcessor) return CATEGORIES;
    return CATEGORIES.filter(function (category) { return category.id !== MANUFACTURING_ID; });
  }
  function truckOptionsFor(forklift) {
    return forklift === 'No' ? NO_FORKLIFT_TRUCK_OPTIONS : FULL_TRUCK_OPTIONS;
  }

  function field(name, label, type, required, value) {
    var id = 'ta-' + name + '-' + Math.random().toString(36).slice(2, 7);
    return '<div class="request-field"><label for="' + id + '">' + label + (required ? '*' : '') + '</label><input id="' + id + '" name="' + name + '" type="' + (type || 'text') + '" ' + (required ? 'required' : '') + ' value="' + String(value || '').replace(/"/g, '&quot;') + '"><p class="request-error" data-error-for="' + name + '" hidden></p></div>';
  }

  function mount(target, options) {
    if (!target) return;
    var opts = options || {};
    var prefill = opts.prefill || {};
    var variant = opts.variant || 'standalone';
    var reference = prefill.requestReference || '';
    var badge = variant === 'after-request' && reference
      ? '<p class="trade-prefill">Pre-filled from your request ' + reference + '</p>'
      : '';
    var typeDefault = prefill.businessType || (prefill.supplyRoute === 'Export' ? 'Importer' : '');
    var routeDefault = prefill.supplyRoute || (isExportBuyer(typeDefault) ? 'Export' : 'New Zealand delivery');
    var truckDefault = normalizeTruck(prefill.truckAccess);
    target.innerHTML = '<form class="trade-form" novalidate>' +
      '<input class="fpx-honeypot" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<input type="hidden" name="requestReference" value="' + String(reference).replace(/"/g, '') + '">' +
      '<input type="hidden" name="requestRecordId" value="' + String(prefill.requestRecordId || '').replace(/"/g, '') + '">' +
      '<section class="trade-section"><h3><span class="trade-num">01</span>Your details</h3>' + badge +
      field('firstName', 'First name', 'text', true, prefill.firstName) +
      field('lastName', 'Last name', 'text', true, prefill.lastName) +
      field('email', 'Business email', 'email', true, prefill.email) +
      '<div class="request-field"><label for="ta-phone">Phone</label><div class="phone-row"><input id="ta-phone-code" name="phoneCode" value="+64" aria-label="Country code" inputmode="tel"><input id="ta-phone" name="phone" type="tel" value="' + String(prefill.phone || '').replace(/^\+\d+\s*/, '').replace(/"/g, '&quot;') + '"></div></div>' +
      '</section>' +
      '<section class="trade-section"><h3><span class="trade-num">02</span>Your business</h3>' +
      field('businessName', 'Business name', 'text', true, prefill.businessName) +
      field('companyWebsite', 'Website', 'url', false, prefill.companyWebsite) +
      field('businessAddress', 'Business address', 'text', false, prefill.businessAddress || prefill.deliveryLocation) +
      '</section>' +
      '<section class="trade-section"><h3><span class="trade-num">03</span>Company type</h3><p class="request-hint">Select all that apply.</p><div class="request-tiles">' +
      TYPES.map(function (type) {
        return '<label><input type="checkbox" name="businessType" value="' + type + '"' + (typeDefault === type ? ' checked' : '') + '> ' + type + '</label>';
      }).join('') +
      '</div><p class="request-error" data-error-for="businessType" hidden></p></section>' +
      '<section class="trade-section"><h3><span class="trade-num">04</span>Timber categories</h3>' +
      '<p class="trade-cats-empty" data-cats-empty>Choose what fits your company above and FPX will tailor the categories shown here.</p>' +
      '<div class="trade-cats" data-cats-list hidden></div>' +
      '<label class="request-profile-toggle"><input type="checkbox" name="skipCategories"> Skip for now. Choose later in Notification Centre.</label>' +
      '<p class="request-error" data-error-for="categories" hidden></p></section>' +
      '<section class="trade-section"><h3><span class="trade-num">05</span>Supply and delivery</h3>' +
      '<div class="request-field"><label>Supply route</label><div class="request-tiles" data-supply-route>' +
      ['New Zealand delivery', 'Export', 'Both'].map(function (route) {
        return '<label><input type="radio" name="supplyRoute" value="' + route + '"' + (routeDefault === route ? ' checked' : '') + '> ' + route + '</label>';
      }).join('') +
      '</div></div>' +
      '<div data-domestic-fields>' +
      '<div class="request-field"><label>Forklift on site?</label><div class="request-tiles">' +
      ['Yes', 'No', 'Not sure'].map(function (value) {
        return '<label><input type="radio" name="forklift" value="' + value + '"' + ((prefill.forklift || '') === value ? ' checked' : '') + '> ' + value + '</label>';
      }).join('') +
      '</div><p class="request-error" data-error-for="forklift" hidden></p></div>' +
      '<div class="request-field"><label>Truck access</label><div class="request-tiles" data-truck-options>' +
      FULL_TRUCK_OPTIONS.map(function (value) {
        return '<label data-truck-option="' + value + '"><input type="radio" name="truckAccess" value="' + value + '"' + (truckDefault === value ? ' checked' : '') + '> ' + (value === 'HIAB' ? 'HIAB delivery' : value) + '</label>';
      }).join('') +
      '</div><p class="request-hint" data-no-forklift-note hidden>No forklift: HIAB delivery or collection is required.</p><p class="request-error" data-error-for="truckAccess" hidden></p></div></div>' +
      '<div class="request-field" data-port-field hidden><label for="ta-port">Port of discharge</label><input id="ta-port" name="port" value="' + String((routeDefault === 'Export' || routeDefault === 'Both') ? (prefill.port || '') : '').replace(/"/g, '&quot;') + '" placeholder="Search a port or country"><p class="request-hint" data-export-note>FPX will review container, shipping and documentation requirements with you.</p><p class="request-error" data-error-for="port" hidden></p></div>' +
      '</section>' +
      '<section class="trade-section"><h3><span class="trade-num">06</span>Terms and request access</h3>' +
      '<div class="trade-checks">' +
      '<label><input type="checkbox" name="agreeTerms"> <span>I agree to the FPX <a class="trade-legal" href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">terms</a> and <a class="trade-legal" href="/privacy-policy" target="_blank" rel="noopener noreferrer">privacy policy</a>.</span></label>' +
      '<p class="request-error" data-error-for="agreeTerms" hidden></p>' +
      '<label><input type="checkbox" name="agreeMarketing"> <span>Send me occasional FPX updates.</span></label>' +
      '</div>' +
      '<div class="request-field"><label for="ta-notes">Anything else we should know?</label><textarea id="ta-notes" name="notes" rows="3"></textarea></div>' +
      '<p class="request-banner" data-form-error hidden></p>' +
      '<button class="request-primary" type="submit">Request FPX access</button>' +
      '</section></form>';

    var form = target.querySelector('form');
    function currentRoute() {
      return (form.querySelector('input[name="supplyRoute"]:checked') || {}).value || 'New Zealand delivery';
    }
    function currentForklift() {
      return (form.querySelector('input[name="forklift"]:checked') || {}).value || '';
    }
    function clearRadios(name) {
      form.querySelectorAll('input[name="' + name + '"]').forEach(function (input) { input.checked = false; });
    }
    function renderTruckOptions() {
      var allowed = truckOptionsFor(currentForklift());
      var selected = (form.querySelector('input[name="truckAccess"]:checked') || {}).value || '';
      form.querySelectorAll('[data-truck-option]').forEach(function (label) {
        var value = label.getAttribute('data-truck-option');
        var show = allowed.indexOf(value) !== -1;
        label.hidden = !show;
        var input = label.querySelector('input');
        if (input && !show) input.checked = false;
      });
      if (selected && allowed.indexOf(selected) === -1) clearRadios('truckAccess');
      if (currentForklift() === 'No' && !(form.querySelector('input[name="truckAccess"]:checked'))) {
        var hiab = form.querySelector('input[name="truckAccess"][value="HIAB"]');
        if (hiab) hiab.checked = true;
      }
      var note = form.querySelector('[data-no-forklift-note]');
      if (note) note.hidden = currentForklift() !== 'No';
    }
    function syncSupply() {
      var route = currentRoute();
      var domestic = route === 'New Zealand delivery' || route === 'Both';
      var exportRoute = route === 'Export' || route === 'Both';
      var domesticFields = form.querySelector('[data-domestic-fields]');
      var portField = form.querySelector('[data-port-field]');
      var portInput = form.querySelector('input[name="port"]');
      if (domesticFields) domesticFields.hidden = !domestic;
      if (portField) portField.hidden = !exportRoute;
      if (!domestic) {
        clearRadios('forklift');
        clearRadios('truckAccess');
      }
      if (!exportRoute && portInput) portInput.value = '';
      renderTruckOptions();
    }
    form.querySelectorAll('input[name="supplyRoute"]').forEach(function (input) {
      input.addEventListener('change', syncSupply);
    });
    form.querySelectorAll('input[name="forklift"]').forEach(function (input) {
      input.addEventListener('change', renderTruckOptions);
    });
    function selectedTypes() {
      return Array.prototype.map.call(form.querySelectorAll('input[name="businessType"]:checked'), function (input) { return input.value; });
    }
    function renderCategories() {
      var types = selectedTypes();
      var empty = form.querySelector('[data-cats-empty]');
      var list = form.querySelector('[data-cats-list]');
      var visible = visibleCategories(types);
      if (empty) empty.hidden = types.length > 0;
      if (!list) return;
      list.hidden = !types.length;
      var previous = Array.prototype.map.call(list.querySelectorAll('input[name="categories"]:checked'), function (input) { return input.value; });
      list.innerHTML = visible.map(function (category) {
        var checked = previous.indexOf(category.id) !== -1 || (types.indexOf('Wood Processor') !== -1 && category.id === MANUFACTURING_ID);
        return '<label><input type="checkbox" name="categories" value="' + category.id + '" data-category-name="' + category.name + '"' + (checked ? ' checked' : '') + '> ' + category.name + '</label>';
      }).join('');
    }
    form.querySelectorAll('input[name="businessType"]').forEach(function (input) {
      input.addEventListener('change', function () {
        renderCategories();
        if (!isExportBuyer(input.value) || !input.checked) return;
        var exportRoute = form.querySelector('input[name="supplyRoute"][value="Export"]');
        if (exportRoute && currentRoute() === 'New Zealand delivery') {
          exportRoute.checked = true;
          syncSupply();
        }
      });
    });
    renderCategories();
    syncSupply();

    function setError(name, text) {
      var node = form.querySelector('[data-error-for="' + name + '"]');
      if (!node) return;
      node.hidden = !text;
      node.textContent = text || '';
    }
    function validate(payload) {
      var ok = true;
      setError('firstName', payload.firstName ? '' : 'Enter your first name.');
      setError('lastName', payload.lastName ? '' : 'Enter your last name.');
      setError('email', /^\S+@\S+\.\S+$/.test(payload.email) ? '' : 'Enter a valid business email.');
      setError('businessName', payload.businessName ? '' : 'Enter your business name.');
      setError('businessType', payload.businessTypes.length ? '' : 'Choose a company type.');
      setError('categories', payload.skipCategories || payload.categories.length ? '' : 'Choose at least one timber category.');
      var domestic = payload.supplyRoute === 'New Zealand delivery' || payload.supplyRoute === 'Both';
      var exportRoute = payload.supplyRoute === 'Export' || payload.supplyRoute === 'Both';
      setError('forklift', domestic && !payload.forklift ? 'Confirm whether a forklift is available.' : '');
      setError('truckAccess', domestic && !payload.truckAccess ? 'Choose a truck access option.' : '');
      setError('port', exportRoute && !payload.port ? 'Add a port of discharge.' : '');
      setError('agreeTerms', payload.agreeTerms ? '' : 'Agree to the FPX terms and privacy policy.');
      if (!payload.firstName || !payload.lastName || !/^\S+@\S+\.\S+$/.test(payload.email) || !payload.businessName || !payload.businessTypes.length || (!payload.skipCategories && !payload.categories.length) || !payload.agreeTerms) ok = false;
      if (domestic && (!payload.forklift || !payload.truckAccess)) ok = false;
      if (domestic && payload.forklift === 'No' && NO_FORKLIFT_TRUCK_OPTIONS.indexOf(payload.truckAccess) === -1) {
        setError('truckAccess', 'No forklift: HIAB delivery or collection is required.');
        ok = false;
      }
      if (exportRoute && !payload.port) ok = false;
      return ok;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var payload = {
        website: String(data.get('website') || ''),
        firstName: String(data.get('firstName') || '').trim(),
        lastName: String(data.get('lastName') || '').trim(),
        email: String(data.get('email') || '').trim(),
        phone: String(data.get('phone') || '').trim() ? String(data.get('phoneCode') || '+64').trim() + ' ' + String(data.get('phone') || '').trim() : '',
        businessName: String(data.get('businessName') || '').trim(),
        companyWebsite: String(data.get('companyWebsite') || '').trim(),
        businessAddress: String(data.get('businessAddress') || '').trim(),
        businessTypes: data.getAll('businessType'),
        businessType: data.getAll('businessType').join(', '),
        categories: Array.prototype.map.call(form.querySelectorAll('input[name="categories"]:checked'), function (input) { return input.getAttribute('data-category-name') || input.value; }),
        categoryIds: data.getAll('categories'),
        skipCategories: data.get('skipCategories') === 'on',
        supplyRoute: String(data.get('supplyRoute') || ''),
        forklift: (String(data.get('supplyRoute') || '') === 'Export') ? '' : String(data.get('forklift') || ''),
        truckAccess: (String(data.get('supplyRoute') || '') === 'Export') ? '' : String(data.get('truckAccess') || ''),
        port: (String(data.get('supplyRoute') || '') === 'New Zealand delivery') ? '' : String(data.get('port') || '').trim(),
        domesticUser: String(data.get('supplyRoute') || '') === 'Export' ? 'No' : 'Yes',
        notes: String(data.get('notes') || '').trim(),
        agreeTerms: data.get('agreeTerms') === 'on',
        agreeMarketing: data.get('agreeMarketing') === 'on',
        requestReference: String(data.get('requestReference') || ''),
        requestRecordId: String(data.get('requestRecordId') || '')
      };
      var errorBox = form.querySelector('[data-form-error]');
      if (!validate(payload)) {
        if (errorBox) {
          errorBox.hidden = false;
          errorBox.textContent = 'Please complete the required fields before requesting access.';
        }
        return;
      }
      if (errorBox) errorBox.hidden = true;
      fetch('/api/trade-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (result) {
          if (!response.ok) throw new Error(result.error || 'We could not send your application. Please try again, or email support@fpx.nz.');
          var ref = payload.requestReference;
          target.innerHTML = '<section class="trade-section"><h3>Thanks, we have your application</h3><p>' +
            (ref ? 'Your request ' + ref + ' will be linked to your account once access is approved.' : 'We will review your application and come back to you.') +
            '</p>' + (result.reference ? '<p>Application reference ' + result.reference + '</p>' : '') +
            (result.dryRun ? '<p class="request-quiet">Preview: not sent</p>' : '') + '</section>';
          document.dispatchEvent(new CustomEvent('fpx-trade-account-submitted'));
        });
      }).catch(function (error) {
        if (!errorBox) return;
        errorBox.hidden = false;
        errorBox.textContent = error && error.message && error.message !== 'Failed to fetch'
          ? error.message
          : 'We could not send your application. Please try again, or email support@fpx.nz.';
      });
    });
  }

  window.FPXTradeAccountForm = { mount: mount };
  var standalone = document.getElementById('trade-account-form');
  if (standalone) mount(standalone, { variant: 'standalone' });
})();
