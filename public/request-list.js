(function () {
  'use strict';
  var form = document.getElementById('request-list-form');
  if (!form) return;

  var KEY = 'fpx-make-a-request';
  var items = [];
  var step = 'products';
  var builderOpen = false;
  var builderMode = 'search';
  var selected = null;
  var editing = -1;
  var result = null;
  var details = { supplyRoute: 'New Zealand delivery', location: '', destinationPort: '', requestedDate: '', truckAccess: 'Truck and trailer', forklift: '', firstName: '', lastName: '', business: '', email: '', phoneCode: '+64', phone: '', notes: '' };
  var ports = ['Shanghai, China','Qingdao, China','Ningbo, China','Tianjin, China','Shenzhen, China','Guangzhou, China','Xiamen, China','Dalian, China','Busan, South Korea','Tokyo, Japan','Singapore','Port Klang, Malaysia','Ho Chi Minh City, Vietnam','Jebel Ali, United Arab Emirates','Sydney, Australia','Melbourne, Australia','Los Angeles, United States','Rotterdam, Netherlands'];

  var title = document.getElementById('mar-title');
  var body = document.getElementById('request-sheet-body');
  var footer = document.getElementById('request-sheet-footer');
  var pills = document.getElementById('request-steps');

  function esc(value) {
    return String(value || '').replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }
  function countLabel(n) { return n === 1 ? '1 item' : n + ' items'; }
  function parseSize(size) {
    var match = String(size || '').trim().match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i);
    return { width: match ? match[1] : '', thickness: match ? match[2] : '' };
  }
  function formatTreatment(choice, type, preservative) {
    if (choice === 'Untreated') return 'Untreated';
    if (choice !== 'Treated') return 'Not sure yet';
    var hazard = type && type !== 'Not sure' ? type : '';
    var finish = preservative && preservative !== 'Not sure' ? preservative : '';
    if (hazard && finish) return hazard + ' ' + finish;
    if (hazard) return hazard + ' (preservative not specified)';
    if (finish) return finish;
    return 'Treated';
  }
  var PROFILE_TYPES = ['D4S / Gauged', 'Tongue and groove (T&G)', 'TGV (Tongue, groove & V-joint)', 'Bevel-back weatherboard', 'Rusticated weatherboard', 'Shiplap', 'Decking (ribbed)', 'Decking (smooth)', 'Batten / bevelled', 'Fencing / picket', 'Other (describe)'];
  function formatProfileLabel(item) {
    if (!item || !item.addProfile) return '';
    var type = String(item.profileType || '').trim();
    var description = String(item.profileDescription || '').trim();
    var label = type === 'Other (describe)' ? (description || 'Other') : type;
    if (!label || label === 'Select profile type...') return '';
    var finishedWidth = String(item.finishedWidth || '').trim();
    var finishedThickness = String(item.finishedThickness || '').trim();
    if (Number(finishedWidth) > 0 && Number(finishedThickness) > 0) {
      return label + ' (finished ' + finishedWidth + 'x' + finishedThickness + ' mm)';
    }
    return label;
  }
  function unitLabel(unit, quantity) {
    var one = Number(quantity) === 1;
    if (unit === 'Packets') return one ? 'Packet' : 'Packets';
    if (unit === 'Pieces') return one ? 'Piece' : 'Pieces';
    if (unit === 'Loads') return one ? 'Load' : 'Loads';
    if (unit === 'LM' || unit === 'Lengths' || unit === 'Length') return one ? 'Length' : 'Lengths';
    return unit;
  }
  function specLine(item) {
    var grade = item.grade && item.grade !== 'Not sure yet' ? item.grade : '';
    var length = item.length && item.length !== 'Random lengths' ? item.length : 'Length: not specified';
    return [item.profile, formatProfileLabel(item), grade, item.treatment, specDryness(item), specFinish(item), length].filter(Boolean).join(' · ');
  }
  function specFinish(item) {
    return item.finish && item.finish !== 'Not sure yet' ? item.finish : '';
  }
  function specDryness(item) {
    return item.dryness && item.dryness !== 'Not sure yet' ? item.dryness : '';
  }
  function formatQuantity(quantity, unit) {
    var amount = String(quantity || '').trim();
    var rawUnit = String(unit || '').trim();
    var singular = { Packets: 'Packet', Pieces: 'Piece', Loads: 'Load', Lengths: 'Length' };
    if (!amount && !rawUnit) return 'To confirm';
    if (!rawUnit) return amount || 'To confirm';
    var label = Number(amount) === 1 ? (singular[rawUnit] || rawUnit) : rawUnit;
    return amount ? amount + ' ' + label : label;
  }
  function receiptLine(item) {
    var grade = item.grade && item.grade !== 'Not sure yet' ? item.grade : '';
    var length = item.length && item.length !== 'Random lengths' ? item.length : 'Length: not specified';
    var parts = [item.name, item.profile, formatProfileLabel(item), grade, item.treatment, specDryness(item), specFinish(item), length, formatQuantity(item.quantity, item.unit)].filter(Boolean);
    return parts.filter(function (part, index) { return part !== parts[index - 1]; }).join(' · ');
  }
  function thumb(item) {
    if (item.photo) return '<img class="request-thumb" src="' + esc(item.photo) + '" alt="">';
    return '<span class="request-thumb">FPX</span>';
  }
  function migrate(raw) {
    if (!raw || typeof raw !== 'object') return [];
    var list = Array.isArray(raw.items) ? raw.items : [];
    return list.map(function (item) {
      return {
        productId: item.productId || '',
        name: item.name || item.productType || item.profile || 'Timber',
        productType: item.productType || item.name || 'Timber',
        profile: item.profile || '',
        width: item.width || parseSize(item.profile || '').width,
        thickness: item.thickness || parseSize(item.profile || '').thickness,
        addProfile: Boolean(item.addProfile),
        profileType: item.addProfile ? (item.profileType || '') : '',
        profileDescription: item.addProfile ? (item.profileDescription || '') : '',
        finishedWidth: item.addProfile ? (item.finishedWidth || '') : '',
        finishedThickness: item.addProfile ? (item.finishedThickness || '') : '',
        grade: item.grade || '',
        treatment: item.treatment || '',
        treatmentChoice: item.treatmentChoice || '',
        treatmentType: item.treatmentType || '',
        preservative: item.preservative || '',
        dryness: item.dryness || '',
        finish: item.finish || '',
        length: item.length || item.lengths || '',
        quantity: item.quantity || '1',
        unit: item.unit || 'Packets',
        notes: item.notes || '',
        photo: item.photo || '',
        category: item.category || '',
        kind: item.productId ? 'product' : 'custom'
      };
    });
  }
  function readDetails() {
    if (step !== 'delivery') return details;
    var data = new FormData(form);
    details = {
      supplyRoute: data.get('supplyRoute') || details.supplyRoute,
      location: data.get('location') || '',
      destinationPort: data.get('destinationPort') || data.get('portSearch') || '',
      requestedDate: data.get('requestedDate') || '',
      truckAccess: data.get('truckAccess') || details.truckAccess,
      forklift: data.get('forklift') || '',
      firstName: data.get('firstName') || '',
      lastName: data.get('lastName') || '',
      business: data.get('business') || '',
      email: data.get('email') || '',
      phoneCode: data.get('phoneCode') || '+64',
      phone: data.get('phone') || '',
      notes: data.get('notes') || ''
    };
    return details;
  }
  function snapshot() {
    return Object.assign({ items: items, step: step }, readDetails());
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(snapshot())); } catch (e) { void e; }
  }
  function restore() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!raw) return;
      items = migrate(raw);
      ['supplyRoute','location','destinationPort','requestedDate','truckAccess','forklift','firstName','lastName','business','email','phoneCode','phone','notes'].forEach(function (name) {
        if (raw[name] != null && raw[name] !== '') details[name] = raw[name];
      });
      if (!details.firstName && raw.name) {
        var parts = String(raw.name).trim().split(/\s+/);
        details.firstName = parts[0] || '';
        details.lastName = parts.slice(1).join(' ');
      }
    } catch (e) { void e; }
  }

  function setChrome() {
    var titles = { products: 'Add products', delivery: 'Delivery & contact details', done: 'Request received' };
    if (title) title.textContent = titles[step];
    var sheet = document.querySelector('.request-sheet');
    if (sheet) sheet.classList.toggle('is-done', step === 'done');
    if (pills) {
      pills.querySelectorAll('button').forEach(function (button) {
        var id = button.getAttribute('data-step');
        var order = { products: 1, delivery: 2, done: 3 };
        button.classList.toggle('is-active', id === step);
        button.classList.toggle('is-done', order[id] < order[step]);
        button.disabled = order[id] > order[step];
      });
    }
  }

  function renderItems() {
    if (!items.length) {
      return '<div class="request-empty"><div class="request-thumb" style="margin:0 auto 8px">FPX</div><b>No products added yet</b><p>Search for a product or build a spec to start your request.</p></div>';
    }
    return items.map(function (item, index) {
      return '<div class="request-item" data-index="' + index + '">' + thumb(item) +
        '<div class="request-item-main"><b>' + esc(item.name) + '</b><div>' + esc(specLine(item)) + '</div><span class="request-chip">' + (item.kind === 'product' ? 'FPX product' : 'Custom spec') + '</span>' +
        '<div class="request-item-controls"><input aria-label="Quantity for ' + esc(item.name) + '" data-qty="' + index + '" type="number" min="1" value="' + esc(item.quantity) + '"><select aria-label="Unit for ' + esc(item.name) + '" data-unit="' + index + '">' +
        ['Packets','m³','LM','Pieces','Loads'].map(function (unit) { return '<option value="' + unit + '"' + (item.unit === unit ? ' selected' : '') + '>' + unitLabel(unit, item.quantity) + '</option>'; }).join('') +
        '</select></div>' + (item.notes ? '<div>' + esc(item.notes) + '</div>' : '') +
        '<div class="request-item-actions"><button type="button" class="request-edit" data-edit="' + index + '">Edit</button><button type="button" class="request-remove" data-remove="' + index + '" aria-label="Remove ' + esc(item.name) + '">Remove</button></div></div></div>';
    }).join('');
  }

  function builderHtml() {
    if (!builderOpen) {
      return '<button type="button" class="request-card request-spec-card" id="open-spec-card"><span><b>Can\'t find it? Build a spec</b><p>Describe the size, grade, treatment and length.</p></span><span class="request-spec-chevron" aria-hidden="true">›</span></button>';
    }
    var selectedHtml = selected ? '<div class="request-card" id="selected-product"><div style="display:flex;gap:10px">' + thumb(selected) + '<div><span class="request-chip">Selected product</span><b>' + esc(selected.name) + '</b><div>' + esc(specLine(selected)) + '</div><button type="button" id="change-product">Change</button></div></div>' +
      qtyFields('sel') + '<div style="display:flex;gap:8px"><button type="button" class="request-secondary" id="clear-builder">Clear</button><button type="button" class="request-dark" id="add-selected">+ Add to request</button></div></div>' : '';
    return '<div class="request-card"><div class="request-seg" role="tablist"><button type="button" data-mode="search" aria-selected="' + (builderMode === 'search') + '">Search or describe</button><button type="button" data-mode="spec" aria-selected="' + (builderMode === 'spec') + '">Build a spec</button></div>' +
      (builderMode === 'search'
        ? '<label for="mar-search">Search NZ standard specs</label><input class="request-search" id="mar-search" placeholder="Search the catalogue or describe what you need." autocomplete="off"><ul class="request-results" id="mar-cat-picks"></ul>' + selectedHtml
        : specFormHtml(editing >= 0 ? items[editing] : null) + '<p class="request-error" id="spec-error" hidden></p><div style="display:flex;gap:8px"><button type="button" class="request-secondary" id="clear-builder">Clear</button><button type="button" class="request-dark" id="add-spec">+ Add to request</button></div>') +
      '</div>';
  }

  function optionList(values, selected) {
    return values.map(function (value) { return '<option' + (selected === value ? ' selected' : '') + '>' + value + '</option>'; }).join('');
  }
  function specFormHtml(item) {
    var draft = item || {};
    var size = parseSize(draft.profile || '');
    var width = draft.width || size.width;
    var thickness = draft.thickness || size.thickness;
    var choice = draft.treatmentChoice || (draft.treatment === 'Untreated' ? 'Untreated' : (draft.treatment && draft.treatment !== 'Not sure yet' ? 'Treated' : 'Not sure yet'));
    var treatedHidden = choice === 'Treated' ? '' : ' hidden';
    var grade = draft.grade || 'Not sure yet';
    var knownGrades = ['Not sure yet', 'SG8', 'SG10', 'Merch', 'Box', 'No.1 / Cuttings', 'Clears', 'Seconds', 'Other'];
    var gradeChoice = knownGrades.indexOf(grade) === -1 && grade ? 'Other' : grade;
    var addProfile = Boolean(draft.addProfile);
    var profileType = addProfile ? (draft.profileType || '') : '';
    var profileHidden = addProfile ? '' : ' hidden';
    var describeHidden = addProfile && profileType === 'Other (describe)' ? '' : ' hidden';
    return '<div class="request-size-row"><div class="request-field"><label for="mar-width">Width (mm)*</label><input id="mar-width" inputmode="numeric" value="' + esc(width) + '"><p class="request-error" id="width-error" hidden></p></div>' +
      '<div class="request-field"><label for="mar-thickness">Thickness (mm)*</label><input id="mar-thickness" inputmode="numeric" value="' + esc(thickness) + '"><p class="request-error" id="thickness-error" hidden></p></div></div>' +
      '<label class="request-profile-toggle"><input type="checkbox" id="mar-add-profile"' + (addProfile ? ' checked' : '') + '> Add profile</label>' +
      '<div id="profile-fields"' + profileHidden + '>' +
      '<div class="request-field"><label for="mar-profile-type">Profile type</label><select id="mar-profile-type"><option value="">Select profile type...</option>' + optionList(PROFILE_TYPES, profileType) + '</select></div>' +
      '<div class="request-field" id="profile-describe-wrap"' + describeHidden + '><label for="mar-profile-describe">Describe profile</label><input id="mar-profile-describe" value="' + esc(addProfile ? (draft.profileDescription || '') : '') + '" placeholder="e.g. half-lap, custom moulding"></div>' +
      '<div class="request-field"><p class="request-finished-heading">Finished size (mm)</p><p class="request-hint">Optional. Leave blank if you are not sure. For T&amp;G, enter cover width.</p>' +
      '<div class="request-size-row"><div class="request-field"><label for="mar-finished-width">Width</label><input id="mar-finished-width" inputmode="numeric" value="' + esc(addProfile ? (draft.finishedWidth || '') : '') + '" placeholder="Optional"><p class="request-error" id="finished-width-error" hidden></p></div>' +
      '<div class="request-field"><label for="mar-finished-thickness">Thickness</label><input id="mar-finished-thickness" inputmode="numeric" value="' + esc(addProfile ? (draft.finishedThickness || '') : '') + '" placeholder="Optional"><p class="request-error" id="finished-thickness-error" hidden></p></div></div></div></div>' +
      '<div class="request-field"><label for="mar-treatment">Treatment</label><select id="mar-treatment">' + optionList(['Not sure yet', 'Untreated', 'Treated'], choice) + '</select></div>' +
      '<div id="treated-fields"' + treatedHidden + '><div class="request-field"><label for="mar-treatment-type">Treatment type</label><select id="mar-treatment-type">' + optionList(['Not sure', 'H1.2', 'H3.1', 'H3.2', 'H4', 'H5', 'H6'], draft.treatmentType || 'Not sure') + '</select></div>' +
      '<div class="request-field"><label for="mar-preservative">Preservative or colour</label><select id="mar-preservative">' + optionList(['Not sure', 'CCA', 'LOSP', 'Clear', 'MicroPro', 'ACQ', 'Boron'], draft.preservative || 'Not sure') + '</select></div></div>' +
      '<div class="request-field"><label for="mar-grade">Grade</label><select id="mar-grade">' + optionList(knownGrades, gradeChoice) + '</select></div>' +
      '<div class="request-field" id="grade-other-wrap"' + (gradeChoice === 'Other' ? '' : ' hidden') + '><label for="mar-grade-other">Other grade</label><input id="mar-grade-other" value="' + esc(gradeChoice === 'Other' ? grade : '') + '"></div>' +
      '<div class="request-field"><label for="mar-dryness">Dryness</label><select id="mar-dryness">' + optionList(['Not sure yet', 'Kiln dried', 'Wet / Green'], draft.dryness || 'Not sure yet') + '</select></div>' +
      '<div class="request-field"><label for="mar-finish">Finish</label><select id="mar-finish">' + optionList(['Not sure yet', 'Rough sawn', 'Gauged / Dressed', 'Other'], draft.finish || 'Not sure yet') + '</select></div>' +
      '<div class="request-field"><label>Length (m)</label><div class="request-tiles"><label><input type="radio" name="lengthMode" value="random"' + (!draft.length || draft.length === 'Random lengths' ? ' checked' : '') + '> Not sure / Random</label><label><input type="radio" name="lengthMode" value="specific"' + (draft.length && draft.length !== 'Random lengths' ? ' checked' : '') + '> Specific length</label></div></div>' +
      '<div class="request-field" id="length-specific-wrap"' + (draft.length && draft.length !== 'Random lengths' ? '' : ' hidden') + '><label for="spec-length">Length</label><input id="spec-length" inputmode="decimal" value="' + esc(draft.length && draft.length !== 'Random lengths' ? String(draft.length).replace(/\s*m$/i, '') : '') + '" placeholder="e.g. 4.8"></div>' +
      '<div class="request-field"><label>Quantity</label><input id="spec-qty" type="number" min="1" value="' + esc(draft.quantity || '1') + '"></div>' +
      '<div class="request-field"><label>Unit</label><select id="spec-unit">' + ['Packets', 'm³', 'LM', 'Pieces', 'Loads'].map(function (unit) { return '<option value="' + unit + '"' + ((draft.unit || 'Packets') === unit ? ' selected' : '') + '>' + unitLabel(unit, draft.quantity || 1) + '</option>'; }).join('') + '</select></div>' +
      '<div class="request-field"><label>Notes</label><input id="spec-notes" value="' + esc(draft.notes || '') + '" placeholder="Optional"></div>';
  }
  function qtyFields(prefix) {
    return '<div class="request-field"><label>Quantity</label><input id="' + prefix + '-qty" type="number" min="1" value="1"></div>' +
      '<div class="request-field"><label>Unit</label><select id="' + prefix + '-unit"><option>Packets</option><option>m³</option><option>LM</option><option>Pieces</option><option>Loads</option></select></div>' +
      '<div class="request-field"><label>Length preference</label><input id="' + prefix + '-length" placeholder="e.g. 4.8 m, random lengths"></div>' +
      '<div class="request-field"><label>Notes</label><input id="' + prefix + '-notes" placeholder="Optional"></div>';
  }
  function fieldValue(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }
  function positiveSize(value) {
    return Number(value) > 0;
  }
  function setFieldErrorState(id, hasError) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('is-error', Boolean(hasError));
    if (hasError) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  }
  function clearProfileFields() {
    var type = document.getElementById('mar-profile-type');
    var describe = document.getElementById('mar-profile-describe');
    var finishedWidth = document.getElementById('mar-finished-width');
    var finishedThickness = document.getElementById('mar-finished-thickness');
    if (type) type.value = '';
    if (describe) describe.value = '';
    if (finishedWidth) finishedWidth.value = '';
    if (finishedThickness) finishedThickness.value = '';
    var describeWrap = document.getElementById('profile-describe-wrap');
    if (describeWrap) describeWrap.hidden = true;
  }
  function specSizeReady() {
    return positiveSize(fieldValue('mar-width')) && positiveSize(fieldValue('mar-thickness'));
  }
  function footerHelperText() {
    if (builderOpen && builderMode === 'spec' && !specSizeReady()) return 'Enter a width and thickness to continue.';
    if (items.length) return '';
    if (builderOpen && builderMode === 'spec' && specSizeReady()) return "We'll add this spec to your request.";
    return 'Add at least one product to continue.';
  }
  function syncFooterHelper() {
    var helper = footer.querySelector('.helper');
    var text = footerHelperText();
    if (!text) {
      if (helper) helper.remove();
      return;
    }
    if (!helper) {
      helper = document.createElement('p');
      helper.className = 'helper';
      footer.appendChild(helper);
    }
    helper.textContent = text;
  }
  function commitSpec(message) {
    var width = fieldValue('mar-width');
    var thickness = fieldValue('mar-thickness');
    var widthOk = positiveSize(width);
    var thicknessOk = positiveSize(thickness);
    var widthError = document.getElementById('width-error');
    var thicknessError = document.getElementById('thickness-error');
    if (widthError) { widthError.hidden = widthOk; widthError.textContent = widthOk ? '' : 'Enter the width in mm.'; }
    if (thicknessError) { thicknessError.hidden = thicknessOk; thicknessError.textContent = thicknessOk ? '' : 'Enter the thickness in mm.'; }
    setFieldErrorState('mar-width', !widthOk);
    setFieldErrorState('mar-thickness', !thicknessOk);
    if (!widthOk || !thicknessOk) {
      showBanner(message || 'Enter width and thickness before adding this spec.');
      var focus = document.getElementById(widthOk ? 'mar-thickness' : 'mar-width');
      if (focus) { focus.focus({ preventScroll: true }); focus.scrollIntoView({ block: 'center' }); }
      return false;
    }
    var addProfile = Boolean((document.getElementById('mar-add-profile') || {}).checked);
    var finishedWidth = addProfile ? fieldValue('mar-finished-width') : '';
    var finishedThickness = addProfile ? fieldValue('mar-finished-thickness') : '';
    var finishedWidthOk = !finishedWidth || positiveSize(finishedWidth);
    var finishedThicknessOk = !finishedThickness || positiveSize(finishedThickness);
    var finishedWidthError = document.getElementById('finished-width-error');
    var finishedThicknessError = document.getElementById('finished-thickness-error');
    if (finishedWidthError) { finishedWidthError.hidden = finishedWidthOk; finishedWidthError.textContent = finishedWidthOk ? '' : 'Enter a finished width in mm, or leave it blank.'; }
    if (finishedThicknessError) { finishedThicknessError.hidden = finishedThicknessOk; finishedThicknessError.textContent = finishedThicknessOk ? '' : 'Enter a finished thickness in mm, or leave it blank.'; }
    setFieldErrorState('mar-finished-width', !finishedWidthOk);
    setFieldErrorState('mar-finished-thickness', !finishedThicknessOk);
    if (!finishedWidthOk || !finishedThicknessOk) {
      showBanner('Enter finished sizes in mm, or leave them blank.');
      return false;
    }
    var profileType = addProfile ? fieldValue('mar-profile-type') : '';
    var profileDescription = addProfile && profileType === 'Other (describe)' ? fieldValue('mar-profile-describe') : '';
    var choice = fieldValue('mar-treatment') || 'Not sure yet';
    var gradeChoice = fieldValue('mar-grade') || 'Not sure yet';
    var grade = gradeChoice === 'Other' ? (fieldValue('mar-grade-other') || 'Other') : gradeChoice;
    var lengthMode = (document.querySelector('input[name="lengthMode"]:checked') || {}).value;
    var length = lengthMode === 'specific' && fieldValue('spec-length') ? fieldValue('spec-length') + ' m' : 'Random lengths';
    var size = width + 'x' + thickness;
    addItem({
      productId: '',
      name: size,
      productType: size,
      profile: size,
      width: width,
      thickness: thickness,
      addProfile: addProfile,
      profileType: profileType,
      profileDescription: profileDescription,
      finishedWidth: finishedWidth,
      finishedThickness: finishedThickness,
      grade: grade,
      treatmentChoice: choice,
      treatmentType: choice === 'Treated' ? fieldValue('mar-treatment-type') : '',
      preservative: choice === 'Treated' ? fieldValue('mar-preservative') : '',
      treatment: formatTreatment(choice, fieldValue('mar-treatment-type'), fieldValue('mar-preservative')),
      dryness: fieldValue('mar-dryness'),
      finish: fieldValue('mar-finish'),
      quantity: fieldValue('spec-qty') || '1',
      unit: fieldValue('spec-unit') || 'Packets',
      length: length,
      notes: fieldValue('spec-notes'),
      kind: 'custom'
    });
    return true;
  }

  function renderProducts() {
    body.innerHTML = '<p class="request-banner" id="request-banner" hidden></p>' +
      '<section class="request-card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h3>Timber for your quote</h3><span class="request-count" id="request-count">' + countLabel(items.length) + '</span></div>' +
      renderItems() + '</section>' +
      '<section class="request-card request-addbar"><div><b>' + (items.length ? 'Add another product' : 'Add a product') + '</b><p>Search the catalogue or describe what you need.</p></div>' +
      (builderOpen ? '' : '<button type="button" class="request-dark" id="open-builder">+ Add product</button>') + '</section>' +
      builderHtml();
    var canContinue = items.length > 0 || builderOpen;
    var helper = footerHelperText();
    footer.innerHTML = '<button class="request-primary" type="button" id="mar-next"' + (canContinue ? '' : ' aria-disabled="true" disabled') + '>Continue to delivery</button>' +
      (helper ? '<p class="helper">' + helper + '</p>' : '');
    bindProducts();
  }

  function showBanner(text) {
    var banner = document.getElementById('request-banner');
    if (!banner) return;
    banner.hidden = !text;
    banner.textContent = text || '';
  }

  function addItem(item) {
    if (editing >= 0) items[editing] = item;
    else items.push(item);
    editing = -1;
    selected = null;
    builderOpen = false;
    persist();
    render();
  }

  function bindProducts() {
    var open = document.getElementById('open-builder');
    var specCard = document.getElementById('open-spec-card');
    if (open) open.addEventListener('click', function () { builderOpen = true; builderMode = 'search'; render(); var search = document.getElementById('mar-search'); if (search) { search.focus(); search.scrollIntoView({ block: 'center' }); } });
    if (specCard) specCard.addEventListener('click', function () { builderOpen = true; builderMode = 'spec'; render(); var size = document.getElementById('mar-width'); if (size) size.scrollIntoView({ block: 'center' }); });
    var treatment = document.getElementById('mar-treatment');
    if (treatment) treatment.addEventListener('change', function () {
      var treated = document.getElementById('treated-fields');
      if (treated) treated.hidden = treatment.value !== 'Treated';
      if (treatment.value !== 'Treated') {
        var type = document.getElementById('mar-treatment-type');
        var preservative = document.getElementById('mar-preservative');
        if (type) type.value = 'Not sure';
        if (preservative) preservative.value = 'Not sure';
      }
    });
    ['mar-width', 'mar-thickness'].forEach(function (id) {
      var input = document.getElementById(id);
      if (input) input.addEventListener('input', function () {
        setFieldErrorState(id, false);
        var error = document.getElementById(id === 'mar-width' ? 'width-error' : 'thickness-error');
        if (error) { error.hidden = true; error.textContent = ''; }
        syncFooterHelper();
      });
    });
    var addProfile = document.getElementById('mar-add-profile');
    if (addProfile) addProfile.addEventListener('change', function () {
      var fields = document.getElementById('profile-fields');
      if (fields) fields.hidden = !addProfile.checked;
      if (!addProfile.checked) clearProfileFields();
    });
    var profileType = document.getElementById('mar-profile-type');
    if (profileType) profileType.addEventListener('change', function () {
      var describeWrap = document.getElementById('profile-describe-wrap');
      if (describeWrap) describeWrap.hidden = profileType.value !== 'Other (describe)';
      if (profileType.value !== 'Other (describe)') {
        var describe = document.getElementById('mar-profile-describe');
        if (describe) describe.value = '';
      }
    });
    ['mar-finished-width', 'mar-finished-thickness'].forEach(function (id) {
      var input = document.getElementById(id);
      if (input) input.addEventListener('input', function () {
        setFieldErrorState(id, false);
        var error = document.getElementById(id === 'mar-finished-width' ? 'finished-width-error' : 'finished-thickness-error');
        if (error) { error.hidden = true; error.textContent = ''; }
      });
    });
    var grade = document.getElementById('mar-grade');
    if (grade) grade.addEventListener('change', function () {
      var other = document.getElementById('grade-other-wrap');
      if (other) other.hidden = grade.value !== 'Other';
    });
    body.querySelectorAll('input[name="lengthMode"]').forEach(function (input) {
      input.addEventListener('change', function () {
        var wrap = document.getElementById('length-specific-wrap');
        if (wrap) wrap.hidden = input.value !== 'specific' || !input.checked;
      });
    });
    var specQty = document.getElementById('spec-qty');
    var specUnit = document.getElementById('spec-unit');
    if (specQty && specUnit) specQty.addEventListener('input', function () {
      Array.prototype.forEach.call(specUnit.options, function (option) { option.textContent = unitLabel(option.value, specQty.value); });
    });
    body.querySelectorAll('[data-mode]').forEach(function (button) {
      button.addEventListener('click', function () { builderMode = button.getAttribute('data-mode'); selected = null; render(); });
    });
    body.querySelectorAll('[data-remove]').forEach(function (button) {
      button.addEventListener('click', function () { items.splice(Number(button.getAttribute('data-remove')), 1); persist(); render(); });
    });
    body.querySelectorAll('[data-edit]').forEach(function (button) {
      button.addEventListener('click', function () {
        editing = Number(button.getAttribute('data-edit'));
        var item = items[editing];
        builderOpen = true;
        if (item.kind === 'product') { builderMode = 'search'; selected = item; }
        else builderMode = 'spec';
        render();
      });
    });
    body.querySelectorAll('[data-qty]').forEach(function (input) {
      input.addEventListener('change', function () {
        var index = Number(input.getAttribute('data-qty'));
        items[index].quantity = input.value || '1';
        persist();
        render();
      });
    });
    body.querySelectorAll('[data-unit]').forEach(function (input) {
      input.addEventListener('change', function () { items[Number(input.getAttribute('data-unit'))].unit = input.value; persist(); });
    });
    var search = document.getElementById('mar-search');
    var picks = document.getElementById('mar-cat-picks');
    var timer = 0;
    if (search && picks) {
      search.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () { loadSearch(search.value, picks); }, 180);
      });
      if (search.value) loadSearch(search.value, picks);
    }
    var change = document.getElementById('change-product');
    if (change) change.addEventListener('click', function () { selected = null; render(); });
    var clear = document.getElementById('clear-builder');
    if (clear) clear.addEventListener('click', function () { selected = null; editing = -1; builderOpen = false; render(); });
    var addSelected = document.getElementById('add-selected');
    if (addSelected) addSelected.addEventListener('click', function () {
      if (!selected) return;
      addItem(Object.assign({}, selected, {
        quantity: (document.getElementById('sel-qty') || {}).value || '1',
        unit: (document.getElementById('sel-unit') || {}).value || 'Packets',
        length: (document.getElementById('sel-length') || {}).value || '',
        notes: (document.getElementById('sel-notes') || {}).value || '',
        kind: selected.productId ? 'product' : 'custom'
      }));
    });
    var addSpec = document.getElementById('add-spec');
    if (addSpec) addSpec.addEventListener('click', function () { commitSpec(); });
    var next = document.getElementById('mar-next');
    if (next) next.addEventListener('click', function () {
      if (builderOpen && builderMode === 'spec' && !commitSpec('Enter a width and thickness to continue.')) {
        var helper = footer.querySelector('.helper');
        if (helper) helper.textContent = 'Enter a width and thickness to continue.';
        return;
      }
      if (!items.length) { showBanner('Add at least one product to continue.'); return; }
      step = 'delivery'; persist(); render();
    });
  }

  function loadSearch(query, picks) {
    var q = String(query || '').trim();
    if (q.length < 2) { picks.innerHTML = ''; return; }
    fetch('/api/fpx-catalogue?q=' + encodeURIComponent(q)).then(function (response) { return response.json(); }).then(function (data) {
      var products = Array.isArray(data.products) ? data.products : [];
      picks.innerHTML = products.map(function (item, index) {
        return '<li><button type="button" data-pick="' + index + '">' + thumb({ photo: item.photo }) + '<span><b>' + esc(item.title) + '</b><span class="request-chip">' + esc(item.category || '') + '</span><div>' + esc([item.size, item.grade, item.treatment].filter(Boolean).join(' · ')) + '</div></span></button></li>';
      }).join('') + '<li><button type="button" data-custom="1">Request "' + esc(q) + '"</button></li>';
      picks.querySelectorAll('[data-pick]').forEach(function (button) {
        button.addEventListener('click', function () {
          var item = products[Number(button.getAttribute('data-pick'))];
          selected = { productId: item.id || '', name: item.title, productType: item.title, profile: item.size || '', grade: item.grade || '', treatment: item.treatment || '', category: item.category || '', photo: item.photo || '', kind: 'product' };
          render();
        });
      });
      var custom = picks.querySelector('[data-custom]');
      if (custom) custom.addEventListener('click', function () {
        selected = { productId: '', name: q, productType: q, profile: q, grade: '', treatment: '', kind: 'custom' };
        render();
      });
    }).catch(function () {
      picks.innerHTML = '<li><button type="button" data-custom="1">Request "' + esc(q) + '"</button></li>';
    });
  }

  function renderDelivery() {
    var saved = details;
    body.innerHTML = '<p class="request-banner" id="request-banner" hidden></p>' +
      '<section class="request-card"><h3>Delivery</h3><div class="request-tiles"><label><input type="radio" name="supplyRoute" value="New Zealand delivery"' + (saved.supplyRoute !== 'Export' ? ' checked' : '') + '> New Zealand delivery</label><label><input type="radio" name="supplyRoute" value="Export"' + (saved.supplyRoute === 'Export' ? ' checked' : '') + '> Export</label></div>' +
      '<div id="nz-fields"><div class="request-field"><label for="mar-location">Delivery location</label><input id="mar-location" name="location" value="' + esc(saved.location) + '" placeholder="Town, region or full address"><p class="request-error" data-error-for="location" hidden></p></div>' +
      '<div class="request-field"><label>Truck access</label><div class="request-tiles"><label><input type="radio" name="truckAccess" value="Truck and trailer"' + (saved.truckAccess !== 'Truck (rigid)' ? ' checked' : '') + '> Truck and trailer</label><label><input type="radio" name="truckAccess" value="Truck (rigid)"' + (saved.truckAccess === 'Truck (rigid)' ? ' checked' : '') + '> Truck (rigid)</label></div></div>' +
      '<div class="request-field"><label>Forklift on site?</label><div class="request-tiles"><label><input type="radio" name="forklift" value="Yes"> Yes</label><label><input type="radio" name="forklift" value="No"> No</label><label><input type="radio" name="forklift" value="Not sure"> Not sure</label></div></div></div>' +
      '<div id="export-fields" hidden><div class="request-field"><label for="mar-port">Destination port</label><input id="mar-port" name="portSearch" value="' + esc(saved.supplyRoute === 'Export' ? saved.destinationPort : '') + '" placeholder="Search a port or country" autocomplete="off"><input type="hidden" name="destinationPort" id="mar-port-value" value="' + esc(saved.supplyRoute === 'Export' ? saved.destinationPort : '') + '"><ul class="port-results" id="mar-port-results" hidden></ul><p class="request-error" data-error-for="port" hidden></p></div></div>' +
      '<div class="request-field"><label for="mar-date">Requested delivery date</label><p class="request-hint" id="mar-date-hint">Use day/month/year, for example 24/12/2026.</p><input id="mar-date" name="requestedDate" type="date" lang="en-NZ" aria-describedby="mar-date-hint" value="' + esc(saved.requestedDate) + '"></div>' +
      '<div class="request-field"><label for="mar-notes">Delivery notes</label><textarea id="mar-notes" name="notes" rows="3">' + esc(saved.notes) + '</textarea></div></section>' +
      '<section class="request-card"><h3>Your details</h3>' +
      '<div class="request-field"><label for="mar-first">First name*</label><input id="mar-first" name="firstName" value="' + esc(saved.firstName) + '" autocomplete="given-name"><p class="request-error" data-error-for="firstName" hidden></p></div>' +
      '<div class="request-field"><label for="mar-last">Last name*</label><input id="mar-last" name="lastName" value="' + esc(saved.lastName) + '" autocomplete="family-name"><p class="request-error" data-error-for="lastName" hidden></p></div>' +
      '<div class="request-field"><label for="mar-business">Business*</label><input id="mar-business" name="business" value="' + esc(saved.business) + '" autocomplete="organization"><p class="request-error" data-error-for="business" hidden></p></div>' +
      '<div class="request-field"><label for="mar-email">Email*</label><input id="mar-email" name="email" type="email" value="' + esc(saved.email) + '" autocomplete="email"><p class="request-error" data-error-for="email" hidden></p></div>' +
      '<div class="request-field"><label for="mar-phone">Phone</label><div class="phone-row"><input id="mar-phone-code" name="phoneCode" value="' + esc(saved.phoneCode || '+64') + '" aria-label="Country code" inputmode="tel"><input id="mar-phone" name="phone" value="' + esc(saved.phone) + '" autocomplete="tel"></div></div></section>';
    footer.innerHTML = '<div class="request-footer-row"><button class="request-secondary" type="button" id="mar-back">Back to products</button><button class="request-primary" type="submit">Submit request</button></div>';
    bindDelivery();
  }

  function fieldError(name, text) {
    var node = body.querySelector('[data-error-for="' + name + '"]');
    if (!node) return;
    node.hidden = !text;
    node.textContent = text || '';
  }

  function bindDelivery() {
    var sync = function () {
      var exportRoute = (form.querySelector('input[name="supplyRoute"]:checked') || {}).value === 'Export';
      var nz = document.getElementById('nz-fields');
      var ex = document.getElementById('export-fields');
      if (nz) nz.hidden = exportRoute;
      if (ex) ex.hidden = !exportRoute;
    };
    form.querySelectorAll('input[name="supplyRoute"]').forEach(function (input) { input.addEventListener('change', function () { sync(); persist(); }); });
    sync();
    var port = document.getElementById('mar-port');
    var portValue = document.getElementById('mar-port-value');
    var results = document.getElementById('mar-port-results');
    if (port && results) {
      var draw = function () {
        var q = port.value.toLowerCase();
        var matches = ports.filter(function (item) { return item.toLowerCase().indexOf(q) !== -1; });
        results.hidden = !matches.length;
        results.innerHTML = matches.map(function (item) { return '<li><button type="button">' + esc(item) + '</button></li>'; }).join('');
        results.querySelectorAll('button').forEach(function (button) {
          button.addEventListener('click', function () { port.value = button.textContent; if (portValue) portValue.value = button.textContent; results.hidden = true; persist(); });
        });
      };
      port.addEventListener('focus', draw);
      port.addEventListener('input', function () { if (portValue) portValue.value = ''; draw(); });
      port.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') results.hidden = true;
        if (event.key === 'Enter') {
          var first = results.querySelector('button');
          if (first && !results.hidden) { event.preventDefault(); first.click(); }
        }
      });
    }
    var back = document.getElementById('mar-back');
    if (back) back.addEventListener('click', function () { step = 'products'; persist(); render(); });
    form.querySelectorAll('input,textarea,select').forEach(function (field) { field.addEventListener('change', persist); });
  }

  function renderDone() {
    var saved = result || {};
    var reference = saved.reference || 'REQ-PREVIEW';
    body.innerHTML = '<section class="request-card request-success"><span class="request-check">✓</span><div><h3>Request received</h3><p>Request reference ' + esc(reference) + '</p>' +
      (saved.dryRun ? '<p class="request-quiet">Preview: not sent</p>' : '') +
      '<ul>' + items.map(function (item) { return '<li>' + esc(receiptLine(item)) + '</li>'; }).join('') + '</ul>' +
      '<p>' + (saved.buyerConfirmationSent ? 'A confirmation email is on its way to ' + esc(saved.email) + '.' : 'FPX will follow up using the details you entered.') + '</p></div></section>' +
      '<section class="request-card" id="request-signup-nudge"><h3>Sign up to track your request</h3><p>Open a trade account to follow this request, see quotes, and order in FPX.</p></section>';
    footer.innerHTML = '';
    footer.hidden = true;
    var host = document.getElementById('request-signup-host');
    var slot = document.getElementById('request-done-actions-slot');
    if (host) host.hidden = false;
    if (slot) {
      slot.hidden = false;
      slot.innerHTML = '<div class="request-done-actions" id="request-done-actions"><button type="button" class="request-secondary" id="start-another">Start another request</button><button type="button" class="request-secondary" id="not-now">Not now</button><p class="request-signin">Already have a trade account? <a href="https://app.fpx.nz/sign-in">Sign in</a></p></div>';
    }
    if (window.FPXTradeAccountForm && host) {
      window.FPXTradeAccountForm.mount(host, {
        variant: 'after-request',
        prefill: {
          firstName: saved.firstName,
          lastName: saved.lastName,
          email: saved.email,
          phone: saved.phone,
          businessName: saved.business,
          deliveryLocation: saved.location,
          businessAddress: saved.location,
          supplyRoute: saved.supplyRoute,
          forklift: saved.forklift,
          truckAccess: saved.truckAccess,
          port: saved.supplyRoute === 'Export' ? saved.destinationPort : '',
          requestReference: reference,
          requestRecordId: saved.requestRecordId || ''
        }
      });
    }
    var again = document.getElementById('start-another');
    if (again) again.addEventListener('click', function () {
      items = []; result = null; step = 'products';
      try { localStorage.removeItem(KEY); } catch (e) { void e; }
      render();
    });
    var later = document.getElementById('not-now');
    if (later) later.addEventListener('click', function () {
      var nudge = document.getElementById('request-signup-nudge');
      if (nudge && nudge.hidden) {
        var close = document.querySelector('#request-modal [data-request-close]');
        if (close) close.click();
        return;
      }
      var mount = document.getElementById('request-signup-host');
      if (mount) mount.hidden = true;
      nudge = document.getElementById('request-signup-nudge');
      if (nudge) nudge.hidden = true;
    });
  }

  function render() {
    setChrome();
    var host = document.getElementById('request-signup-host');
    if (host && step !== 'done') {
      host.hidden = true;
      host.innerHTML = '';
    }
    var slot = document.getElementById('request-done-actions-slot');
    if (slot && step !== 'done') {
      slot.hidden = true;
      slot.innerHTML = '';
    }
    if (step !== 'done') {
      footer.hidden = false;
      var openAccount = document.querySelector('.request-account-bar .open-account');
      if (openAccount) openAccount.hidden = false;
    }
    if (step === 'delivery') renderDelivery();
    else if (step === 'done') renderDone();
    else renderProducts();
  }

  document.addEventListener('fpx-trade-account-submitted', function () {
    var nudge = document.getElementById('request-signup-nudge');
    var actions = document.getElementById('request-done-actions');
    var host = document.getElementById('request-signup-host');
    var openAccount = document.querySelector('.request-account-bar .open-account');
    var accountBar = document.querySelector('.request-account-bar');
    var later = document.getElementById('not-now');
    var slot = document.getElementById('request-done-actions-slot');
    if (nudge) nudge.hidden = true;
    if (openAccount) openAccount.hidden = true;
    if (accountBar) accountBar.hidden = true;
    if (later) later.textContent = 'Close';
    if (host && actions) host.appendChild(actions);
    if (slot) slot.hidden = true;
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (step !== 'delivery') return;
    var data = Object.assign({ items: items }, readDetails());
    var ok = true;
    if (!data.firstName) { fieldError('firstName', 'Enter your first name.'); ok = false; }
    if (!data.lastName) { fieldError('lastName', 'Enter your last name.'); ok = false; }
    if (!data.business) { fieldError('business', 'Enter your business name.'); ok = false; }
    if (!/^\S+@\S+\.\S+$/.test(data.email)) { fieldError('email', 'Enter a valid email address.'); ok = false; }
    if (data.supplyRoute === 'Export' && ports.indexOf(data.destinationPort) === -1) { fieldError('port', 'Choose a destination port from the search list.'); ok = false; }
    if (data.supplyRoute !== 'Export' && !data.location) { fieldError('location', 'Enter a delivery location.'); ok = false; }
    if (!ok) return;
    var payload = {
      website: (form.elements.website && form.elements.website.value) || '',
      lines: items.map(function (item) {
        return { productId: item.productId, name: item.name, productType: item.productType, profile: item.profile, profileLabel: formatProfileLabel(item), addProfile: Boolean(item.addProfile), profileType: item.addProfile ? (item.profileType || '') : '', profileDescription: item.addProfile ? (item.profileDescription || '') : '', finishedWidth: item.addProfile ? (item.finishedWidth || '') : '', finishedThickness: item.addProfile ? (item.finishedThickness || '') : '', grade: item.grade, treatment: item.treatment, dryness: item.dryness, finish: item.finish, length: item.length, quantity: item.quantity, unit: item.unit, notes: item.notes };
      }),
      items: items,
      firstName: data.firstName,
      lastName: data.lastName,
      name: data.firstName + ' ' + data.lastName,
      business: data.business,
      email: data.email,
      phone: data.phone ? ((data.phoneCode || '+64') + ' ' + data.phone.replace(/^\+\d+\s*/, '')) : '',
      supplyRoute: data.supplyRoute,
      location: data.location,
      destinationPort: data.supplyRoute === 'Export' ? data.destinationPort : '',
      requestedDate: data.requestedDate,
      truckAccess: data.truckAccess,
      forklift: data.forklift,
      notes: data.notes
    };
    fetch('/api/timber-request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (response) { return response.json().catch(function () { return {}; }).then(function (bodyJson) {
        if (!response.ok) throw new Error(bodyJson.error || 'We could not send your request. Please try again, or email support@fpx.nz.');
        result = Object.assign({}, data, bodyJson);
        step = 'done';
        try { localStorage.removeItem(KEY); } catch (e) { void e; }
        render();
      }); })
      .catch(function (error) {
        var banner = document.getElementById('request-banner');
        var message = error && error.message && error.message !== 'Failed to fetch' ? error.message : 'We could not send your request. Please try again, or email support@fpx.nz.';
        if (banner) { banner.hidden = false; banner.textContent = message; }
      });
  });

  if (pills) pills.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-step]');
    if (!button || button.disabled) return;
    var next = button.getAttribute('data-step');
    if (next === 'products' || (next === 'delivery' && items.length)) { step = next; render(); }
  });

  document.addEventListener('fpx-request-open', function (event) {
    var category = event.detail && event.detail.category;
    if (category) {
      builderOpen = true;
      builderMode = 'search';
    }
    render();
    if (category) {
      var search = document.getElementById('mar-search');
      if (search) { search.value = category; search.dispatchEvent(new Event('input')); }
    }
  });

  var params = new URLSearchParams(location.search);
  restore();
  var productTitle = String(params.get('product') || '').trim();
  if (productTitle) {
    items.push({ productId: params.get('productId') || '', name: productTitle, productType: productTitle, profile: params.get('size') || productTitle, grade: params.get('grade') || '', treatment: params.get('treatment') || '', quantity: '1', unit: 'Packets', length: '', notes: '', kind: params.get('productId') ? 'product' : 'custom' });
  }
  render();
})();
