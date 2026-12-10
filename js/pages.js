/* ==========================================================================
   js/pages.js — Calm, Focused Page Renderers (One Primary Task Per Screen)
   ========================================================================== */

(function (global) {
  'use strict';

  const BloodPortal = (global.BloodPortal = global.BloodPortal || {});
  const Data = BloodPortal.Data;
  const Store = BloodPortal.Store;
  const UI = BloodPortal.UI;
  const esc = UI.esc;

  function areaDatalistHtml(id) {
    return `
      <datalist id="${esc(id)}">
        ${Data.HASSAN_AREAS.map((a) => `<option value="${esc(a)}"></option>`).join('')}
      </datalist>
    `;
  }

  /* ------------------------------------------------------------------------
     1. HOME
     ------------------------------------------------------------------------ */
  function renderHomePage(root) {
    const metrics = Store.getSummaryMetrics();
    const state = Store.getState();
    const activeReqs = state.requests.filter((r) => r.status !== 'Fulfilled').slice(0, 3);

    root.innerHTML = `
      <div class="container">
        <section class="hero-box">
          <h1>Connecting <span>blood donors</span>, hospitals, and patients during emergencies.</h1>
          <p class="hero-box__lead">
            A centralized portal to find compatible donors, send urgent blood requests, and track hospital stock without delays.
          </p>
          <div class="hero-box__actions">
            <a href="#requests" class="btn btn-primary btn-lg">Send Blood Request</a>
            <a href="#register" class="btn btn-outline btn-lg">Register</a>
            <a href="#find-blood" class="btn btn-outline btn-lg">Find Blood</a>
          </div>
          <div class="metrics-row">
            <div>
              <div class="metric-item__val">${metrics.registeredDonors}</div>
              <div class="metric-item__label">Registered Donors (${metrics.availableDonors} available)</div>
            </div>
            <div>
              <div class="metric-item__val">${metrics.availableUnits}</div>
              <div class="metric-item__label">Available Hospital Units</div>
            </div>
            <div class="metric-item--urgent">
              <div class="metric-item__val">${metrics.activeRequests}</div>
              <div class="metric-item__label">Active Emergency Requests</div>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="section-head">
            <h2>How It Works</h2>
          </div>
          <div class="workflow-row">
            <div class="step-card">
              <span class="step-card__num">1</span>
              <h3>Register</h3>
              <p>Donors, patients, or hospitals create a profile.</p>
            </div>
            <div class="step-card">
              <span class="step-card__num">2</span>
              <h3>Request</h3>
              <p>Submit blood group, units, and hospital location.</p>
            </div>
            <div class="step-card">
              <span class="step-card__num">3</span>
              <h3>Match</h3>
              <p>Compatible registered donors are matched instantly.</p>
            </div>
            <div class="step-card">
              <span class="step-card__num">4</span>
              <h3>Notify</h3>
              <p>Send direct alerts to matched donors.</p>
            </div>
            <div class="step-card">
              <span class="step-card__num">5</span>
              <h3>Coordinate</h3>
              <p>Track responses from Accepted to Fulfilled.</p>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="section-head">
            <h2>Active Emergency Requests (${metrics.activeRequests})</h2>
            <a href="#requests" class="btn btn-outline btn-sm">Open Request Tracker</a>
          </div>
          ${
            activeReqs.length
              ? `<div class="list-stack">${activeReqs.map((r) => UI.renderRequestCard(r)).join('')}</div>`
              : `<div class="empty-state">
                  <strong>0 active requests</strong>
                  <p>No emergency blood requests have been submitted yet.</p>
                  <a href="#requests" class="btn btn-primary btn-sm">Send Blood Request</a>
                </div>`
          }
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     2. FIND BLOOD
     ------------------------------------------------------------------------ */
  function renderFindBloodPage(root) {
    const state = Store.getState();
    const f = state.searchFilters;

    const areaSet = new Set();
    state.donors.forEach((d) => d.area && areaSet.add(d.area));
    state.hospitals.forEach((h) => h.area && areaSet.add(h.area));
    const areas = Array.from(areaSet).sort();

    const compatTypes =
      f.bloodGroup !== 'All' && f.compatible
        ? Data.getCompatibleDonorTypes(f.bloodGroup)
        : f.bloodGroup !== 'All'
          ? [f.bloodGroup]
          : Data.BLOOD_GROUPS;

    const filteredDonors = state.donors.filter((d) => {
      const groupMatch = f.bloodGroup === 'All' ? true : compatTypes.includes(d.bloodGroup);
      const areaMatch = f.area === 'All' ? true : d.area.toLowerCase().includes(f.area.toLowerCase());
      const availMatch =
        f.availability === 'available' ? d.available : f.availability === 'unavailable' ? !d.available : true;
      return groupMatch && areaMatch && availMatch;
    });

    if (f.bloodGroup !== 'All') {
      filteredDonors.sort((a, b) => {
        if (a.bloodGroup === f.bloodGroup && b.bloodGroup !== f.bloodGroup) return -1;
        if (b.bloodGroup === f.bloodGroup && a.bloodGroup !== f.bloodGroup) return 1;
        return Number(b.available) - Number(a.available);
      });
    }

    const matchingHospitals = state.hospitals
      .map((h) => {
        const entries = compatTypes
          .map((bg) => ({ bg, units: Number((h.stock && h.stock[bg]) || 0) }))
          .filter((x) => x.units > 0);
        const total = entries.reduce((s, x) => s + x.units, 0);
        const areaOk = f.area === 'All' || h.area.toLowerCase().includes(f.area.toLowerCase());
        return { hospital: h, entries, total, visible: areaOk };
      })
      .filter((x) => x.visible);

    let donorResultsHtml = '';
    if (state.donors.length === 0) {
      donorResultsHtml = `
        <div class="empty-state">
          <strong>No donors registered yet. Be the first to register!</strong>
          <p>Registered donors appear here immediately for live search and matching.</p>
          <a href="#register" class="btn btn-primary btn-sm" data-goto-reg="donor">Register as Donor</a>
        </div>
      `;
    } else if (filteredDonors.length === 0) {
      donorResultsHtml = `
        <div class="empty-state">
          <strong>No donors match your current filters</strong>
          <p>Try including compatible blood types or clearing the location filter.</p>
          <button type="button" class="btn btn-outline btn-sm" id="resetFiltersBtn">Reset Filters</button>
        </div>
      `;
    } else {
      donorResultsHtml = `<div class="list-stack">${filteredDonors.map((d) => UI.renderDonorCard(d)).join('')}</div>`;
    }

    root.innerHTML = `
      <div class="container">
        <div class="page-intro">
          <h1>Find Blood</h1>
          <p>Search registered donors and hospital stock by blood group, location, and availability.</p>
        </div>

        <div class="filter-bar">
          <div class="filter-row">
            <div class="form-group">
              <label class="form-label" for="filterBloodGroup">Blood Group</label>
              <select id="filterBloodGroup" class="form-control">
                <option value="All" ${f.bloodGroup === 'All' ? 'selected' : ''}>All Blood Groups</option>
                ${Data.BLOOD_GROUPS.map(
                  (bg) => `<option value="${bg}" ${f.bloodGroup === bg ? 'selected' : ''}>${bg}</option>`
                ).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="filterArea">Location / Area</label>
              <select id="filterArea" class="form-control">
                <option value="All" ${f.area === 'All' ? 'selected' : ''}>All Locations</option>
                ${areas.map((a) => `<option value="${esc(a)}" ${f.area === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="filterAvailability">Availability</label>
              <select id="filterAvailability" class="form-control">
                <option value="available" ${f.availability === 'available' ? 'selected' : ''}>Available Only</option>
                <option value="all" ${f.availability === 'all' ? 'selected' : ''}>All Registered</option>
              </select>
            </div>
          </div>

          <div class="filter-row__bottom">
            <label class="checkbox-label">
              <input type="checkbox" id="filterCompatible" ${f.compatible ? 'checked' : ''} />
              <span>Show all compatible donor blood types</span>
            </label>
            <span style="font-size:0.84rem; color:var(--text-muted);">
              ${
                f.bloodGroup === 'All'
                  ? 'Select a blood group to see compatible donor types.'
                  : `Compatible types for <strong>${esc(f.bloodGroup)}</strong>: <strong>${esc(compatTypes.join(', '))}</strong>`
              }
            </span>
          </div>
        </div>

        <section class="section">
          <div class="section-head">
            <h2>Registered Donors (${filteredDonors.length})</h2>
          </div>
          ${donorResultsHtml}
        </section>

        <section class="section">
          <div class="section-head">
            <h2>Hospital Blood Banks (${matchingHospitals.length})</h2>
            <a href="#hospital" class="btn btn-outline btn-sm">Hospital Stock</a>
          </div>
          ${
            state.hospitals.length === 0
              ? `<div class="empty-state">
                  <strong>No hospitals registered yet</strong>
                  <p>Register a hospital or blood bank to share live blood unit counts.</p>
                  <a href="#register" class="btn btn-outline btn-sm" data-goto-reg="hospital">Register Hospital</a>
                </div>`
              : matchingHospitals.length === 0
                ? '<div class="empty-state"><strong>No hospitals in the selected area</strong></div>'
                : `<div class="list-stack">
                    ${matchingHospitals
                      .map(
                        ({ hospital, entries, total }) => `
                        <div class="donor-item">
                          <div>
                            <div class="donor-item__name">${esc(hospital.name)}</div>
                            <div class="donor-item__area">${esc(hospital.area)} &bull; ${esc(hospital.phone)}</div>
                            <div style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
                              ${
                                entries.length
                                  ? entries.map((e) => `${esc(e.bg)}: <strong>${e.units}</strong>`).join(' &bull; ')
                                  : '0 matching units in stock'
                              }
                            </div>
                          </div>
                          <span class="pill ${total > 0 ? 'pill--available' : 'pill--unavailable'}">${total} units</span>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
          }
        </section>
      </div>
    `;

    root.querySelector('#filterBloodGroup').addEventListener('change', (e) => {
      Store.setSearchFilters({ bloodGroup: e.target.value });
    });
    root.querySelector('#filterArea').addEventListener('change', (e) => {
      Store.setSearchFilters({ area: e.target.value });
    });
    root.querySelector('#filterAvailability').addEventListener('change', (e) => {
      Store.setSearchFilters({ availability: e.target.value });
    });
    root.querySelector('#filterCompatible').addEventListener('change', (e) => {
      Store.setSearchFilters({ compatible: e.target.checked });
    });

    const resetBtn = root.querySelector('#resetFiltersBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        Store.setSearchFilters({ bloodGroup: 'All', area: 'All', availability: 'available', compatible: true });
      });
    }

    root.querySelectorAll('[data-goto-reg]').forEach((link) => {
      link.addEventListener('click', () => {
        Store.setRegisterTab(link.getAttribute('data-goto-reg'));
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. SEND REQUEST (Focused Single-Column Flow)
     ------------------------------------------------------------------------ */
  function renderRequestsPage(root) {
    const state = Store.getState();
    const activeCount = state.requests.filter((r) => r.status !== 'Fulfilled').length;

    root.innerHTML = `
      <div class="container narrow">
        <div class="page-intro">
          <h1>Send Blood Request</h1>
          <p>Submit an emergency blood requirement to automatically match compatible registered donors and track coordination status.</p>
        </div>

        <section class="section">
          <div class="surface">
            <h2 style="font-size:1.1rem; margin-bottom:16px;">New Blood Request</h2>
            <form id="emergencyRequestForm" class="form-grid">
              <div class="form-group">
                <label class="form-label" for="reqPatientName">Patient Name *</label>
                <input id="reqPatientName" name="patientName" class="form-control" type="text" required placeholder="Full name" />
              </div>
              <div class="form-group">
                <label class="form-label" for="reqBloodGroup">Blood Group *</label>
                <select id="reqBloodGroup" name="bloodGroup" class="form-control" required>
                  ${Data.BLOOD_GROUPS.map((bg) => `<option value="${bg}">${bg}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="reqUnits">Units Needed *</label>
                <input id="reqUnits" name="unitsNeeded" class="form-control" type="number" min="1" max="12" value="1" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="reqUrgency">Urgency *</label>
                <select id="reqUrgency" name="urgency" class="form-control" required>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Standard">Standard</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="reqHospital">Hospital Name *</label>
                <input id="reqHospital" name="hospitalName" list="hospSuggestions" class="form-control" type="text" required placeholder="Hospital name" />
                <datalist id="hospSuggestions">
                  ${state.hospitals.map((h) => `<option value="${esc(h.name)}"></option>`).join('')}
                </datalist>
              </div>
              <div class="form-group">
                <label class="form-label" for="reqArea">Location / Area *</label>
                <input id="reqArea" name="area" list="reqAreaSuggestions" class="form-control" type="text" required placeholder="e.g., Krishnaraja Pura" />
                ${areaDatalistHtml('reqAreaSuggestions')}
              </div>
              <div class="form-group form-group--full">
                <label class="form-label" for="reqContact">Contact Phone *</label>
                <input id="reqContact" name="contact" class="form-control" type="tel" required placeholder="+91 98450 XXXXX" />
              </div>
              <div class="form-group form-group--full">
                <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Submit Request &amp; Find Matches</button>
              </div>
            </form>
          </div>
        </section>

        <section class="section">
          <div class="section-head">
            <h2>Request Tracker (${activeCount} Active)</h2>
          </div>
          ${
            state.requests.length
              ? `<div class="list-stack">${state.requests.map((r) => UI.renderRequestCard(r)).join('')}</div>`
              : `<div class="empty-state">
                  <strong>0 active requests</strong>
                  <p>Submitted requests and their matched donors will appear here.</p>
                </div>`
          }
        </section>
      </div>
    `;

    root.querySelector('#emergencyRequestForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const { request, matchedDonors } = Store.createEmergencyRequest({
        patientName: fd.get('patientName'),
        bloodGroup: fd.get('bloodGroup'),
        unitsNeeded: fd.get('unitsNeeded'),
        urgency: fd.get('urgency'),
        hospitalName: fd.get('hospitalName'),
        area: fd.get('area'),
        contact: fd.get('contact')
      });
      UI.showToast(
        `Request <strong>${esc(request.id)}</strong> saved (<strong>Pending</strong>). Found <strong>${matchedDonors.length}</strong> compatible donor(s).`
      );
    });
  }

  /* ------------------------------------------------------------------------
     4. REGISTER (Clean Tabs: Donor | Patient | Hospital)
     ------------------------------------------------------------------------ */
  function renderRegisterPage(root) {
    const state = Store.getState();
    const tab = state.session.registerTab || 'donor';

    const activeDonor = state.donors.length
      ? state.donors.find((d) => d.id === state.session.activeDonorId) || state.donors[0]
      : null;

    let tabBodyHtml = '';

    if (tab === 'donor') {
      tabBodyHtml = `
        <div class="surface" style="margin-bottom:24px;">
          <h2 style="font-size:1.1rem; margin-bottom:16px;">Register as a Blood Donor</h2>
          <form id="donorRegForm" class="form-grid">
            <div class="form-group form-group--full">
              <label class="form-label" for="donorName">Full Name *</label>
              <input id="donorName" name="name" class="form-control" type="text" required placeholder="Your full name" />
            </div>
            <div class="form-group">
              <label class="form-label" for="donorAge">Age (18 – 65) *</label>
              <input id="donorAge" name="age" class="form-control" type="number" min="18" max="65" value="22" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="donorBloodGroup">Blood Group *</label>
              <select id="donorBloodGroup" name="bloodGroup" class="form-control" required>
                ${Data.BLOOD_GROUPS.map((bg) => `<option value="${bg}">${bg}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="donorPhone">Phone Number *</label>
              <input id="donorPhone" name="phone" class="form-control" type="tel" required placeholder="+91 98450 XXXXX" />
            </div>
            <div class="form-group">
              <label class="form-label" for="donorArea">Area / Locality *</label>
              <input id="donorArea" name="area" list="donorAreaSuggestions" class="form-control" type="text" required placeholder="e.g., Salagame Rd" />
              ${areaDatalistHtml('donorAreaSuggestions')}
            </div>
            <div class="form-group">
              <label class="form-label" for="donorLastDate">Last Donation Date (Optional)</label>
              <input id="donorLastDate" name="lastDonationDate" class="form-control" type="date" />
            </div>
            <div class="form-group">
              <label class="form-label" for="donorAvailability">Availability Status</label>
              <select id="donorAvailability" name="available" class="form-control">
                <option value="true" selected>Available</option>
                <option value="false">Unavailable</option>
              </select>
            </div>
            <div class="form-group form-group--full">
              <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Save Donor Profile</button>
            </div>
          </form>
        </div>

        ${
          activeDonor
            ? `<div class="surface">
                <div class="section-head" style="margin-bottom:12px;">
                  <h3 style="font-size:1rem;">Manage Donor Availability</h3>
                  <select id="activeDonorSelect" class="form-control" style="width:auto; min-width:210px;">
                    ${state.donors
                      .map(
                        (d) =>
                          `<option value="${esc(d.id)}" ${activeDonor.id === d.id ? 'selected' : ''}>${esc(d.name)} (${esc(d.bloodGroup)})</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <div class="donor-item" style="border:none; padding:8px 0 0;">
                  <div class="donor-item__left">
                    <span class="blood-badge">${esc(activeDonor.bloodGroup)}</span>
                    <div>
                      <div class="donor-item__name">${esc(activeDonor.name)}</div>
                      <div class="donor-item__area">${esc(activeDonor.area)} &bull; ${esc(activeDonor.phone)}</div>
                    </div>
                  </div>
                  <div class="donor-item__right">
                    ${UI.availabilityPill(activeDonor.available)}
                    <button type="button" id="toggleDonorAvailBtn" class="btn btn-outline btn-sm">
                      Mark ${activeDonor.available ? 'Unavailable' : 'Available'}
                    </button>
                  </div>
                </div>
              </div>`
            : ''
        }
      `;
    } else if (tab === 'patient') {
      tabBodyHtml = `
        <div class="surface">
          <h2 style="font-size:1.1rem; margin-bottom:16px;">Register as Patient / Family Attender</h2>
          <form id="patientRegForm" class="form-grid">
            <div class="form-group form-group--full">
              <label class="form-label" for="patName">Patient / Attender Name *</label>
              <input id="patName" name="name" class="form-control" type="text" required placeholder="Full name" />
            </div>
            <div class="form-group">
              <label class="form-label" for="patPhone">Phone Number *</label>
              <input id="patPhone" name="phone" class="form-control" type="tel" required placeholder="+91 98450 XXXXX" />
            </div>
            <div class="form-group">
              <label class="form-label" for="patArea">Area *</label>
              <input id="patArea" name="area" list="patAreaSuggestions" class="form-control" type="text" required placeholder="e.g., Krishnaraja Pura" />
              ${areaDatalistHtml('patAreaSuggestions')}
            </div>
            <div class="form-group form-group--full">
              <label class="form-label" for="patHospital">Hospital Name (Optional)</label>
              <input id="patHospital" name="hospital" class="form-control" type="text" placeholder="Hospital where patient is admitted" />
            </div>
            <div class="form-group form-group--full">
              <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Register Patient &amp; Continue to Request</button>
            </div>
          </form>
        </div>
      `;
    } else {
      tabBodyHtml = `
        <div class="surface">
          <h2 style="font-size:1.1rem; margin-bottom:16px;">Register Hospital / Blood Bank</h2>
          <form id="hospitalRegForm" class="form-grid">
            <div class="form-group form-group--full">
              <label class="form-label" for="hospName">Hospital or Blood Bank Name *</label>
              <input id="hospName" name="name" class="form-control" type="text" required placeholder="e.g., Hassan Blood Centre" />
            </div>
            <div class="form-group">
              <label class="form-label" for="hospArea">Location / Area *</label>
              <input id="hospArea" name="area" list="hospAreaSuggestions" class="form-control" type="text" required placeholder="e.g., Shankar Mutt Rd" />
              ${areaDatalistHtml('hospAreaSuggestions')}
            </div>
            <div class="form-group">
              <label class="form-label" for="hospPhone">Phone Number *</label>
              <input id="hospPhone" name="phone" class="form-control" type="tel" required placeholder="08172-XXXXXX" />
            </div>
            <div class="form-group form-group--full">
              <label class="form-label" for="hospLicense">Licence / Registration No. (Optional)</label>
              <input id="hospLicense" name="license" class="form-control" type="text" placeholder="e.g., KTK / 28C / 245 / 2011" />
            </div>
            <div class="form-group form-group--full">
              <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Register Hospital &amp; Manage Stock</button>
            </div>
          </form>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="container narrow">
        <div class="page-intro">
          <h1>Register</h1>
          <p>Choose your role to save a profile in the portal.</p>
        </div>

        <div class="tabs" role="tablist" aria-label="Registration type">
          <button type="button" class="tab-btn ${tab === 'donor' ? 'active' : ''}" data-reg-tab="donor">Donor</button>
          <button type="button" class="tab-btn ${tab === 'patient' ? 'active' : ''}" data-reg-tab="patient">Patient</button>
          <button type="button" class="tab-btn ${tab === 'hospital' ? 'active' : ''}" data-reg-tab="hospital">Hospital</button>
        </div>

        ${tabBodyHtml}
      </div>
    `;

    root.querySelectorAll('[data-reg-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.setRegisterTab(btn.getAttribute('data-reg-tab'));
      });
    });

    const donorForm = root.querySelector('#donorRegForm');
    if (donorForm) {
      donorForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const created = Store.registerDonor({
          name: fd.get('name'),
          age: fd.get('age'),
          bloodGroup: fd.get('bloodGroup'),
          phone: fd.get('phone'),
          area: fd.get('area'),
          lastDonationDate: fd.get('lastDonationDate'),
          available: fd.get('available') === 'true'
        });
        UI.showToast(`Donor <strong>${esc(created.name)}</strong> (${esc(created.bloodGroup)}) registered.`);
      });
    }

    const activeDonorSel = root.querySelector('#activeDonorSelect');
    if (activeDonorSel) {
      activeDonorSel.addEventListener('change', (e) => {
        Store.setActiveDonor(e.target.value);
      });
    }

    const toggleAvailBtn = root.querySelector('#toggleDonorAvailBtn');
    if (toggleAvailBtn && activeDonor) {
      toggleAvailBtn.addEventListener('click', () => {
        const updated = Store.toggleDonorAvailability(activeDonor.id);
        UI.showToast(`<strong>${esc(updated.name)}</strong> is now <strong>${updated.available ? 'Available' : 'Unavailable'}</strong>.`);
      });
    }

    const patientForm = root.querySelector('#patientRegForm');
    if (patientForm) {
      patientForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const pat = Store.registerPatient({
          name: fd.get('name'),
          phone: fd.get('phone'),
          area: fd.get('area'),
          hospital: fd.get('hospital')
        });
        UI.showToast(`Registered <strong>${esc(pat.name)}</strong>.`);
        global.location.hash = '#requests';
      });
    }

    const hospForm = root.querySelector('#hospitalRegForm');
    if (hospForm) {
      hospForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const hosp = Store.addHospital({
          name: fd.get('name'),
          area: fd.get('area'),
          phone: fd.get('phone'),
          license: fd.get('license')
        });
        UI.showToast(`Registered <strong>${esc(hosp.name)}</strong>.`);
        global.location.hash = '#hospital';
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. HOSPITAL STOCK (Clean Table + Direct +/- Controls)
     ------------------------------------------------------------------------ */
  function renderHospitalDashboardPage(root) {
    const state = Store.getState();
    const activeHospital = state.hospitals.length
      ? state.hospitals.find((h) => h.id === state.session.activeHospitalId) || state.hospitals[0]
      : null;

    if (!activeHospital) {
      root.innerHTML = `
        <div class="container narrow">
          <div class="page-intro">
            <h1>Hospital Stock</h1>
            <p>Manage live blood unit counts for registered hospitals and blood banks.</p>
          </div>
          <div class="empty-state">
            <strong>No hospitals registered yet</strong>
            <p>Register a hospital or blood bank first to update blood group inventory.</p>
            <a href="#register" class="btn btn-primary btn-sm" id="gotoHospRegBtn">Register Hospital</a>
          </div>
        </div>
      `;
      const btn = root.querySelector('#gotoHospRegBtn');
      if (btn) {
        btn.addEventListener('click', () => Store.setRegisterTab('hospital'));
      }
      return;
    }

    const totalUnits = Object.values(activeHospital.stock || {}).reduce((s, v) => s + Number(v || 0), 0);

    root.innerHTML = `
      <div class="container narrow">
        <div class="page-intro" style="display:flex; justify-content:space-between; align-items:flex-end; gap:16px; flex-wrap:wrap;">
          <div>
            <h1>Hospital Stock</h1>
            <p>${esc(activeHospital.name)} &bull; ${esc(activeHospital.area)} &bull; Total: <strong>${totalUnits} unit(s)</strong></p>
          </div>
          <div style="display:flex; gap:10px; align-items:center;">
            ${
              state.hospitals.length > 1
                ? `<select id="activeHospitalSelect" class="form-control" style="width:auto; min-width:210px;">
                    ${state.hospitals
                      .map(
                        (h) =>
                          `<option value="${esc(h.id)}" ${h.id === activeHospital.id ? 'selected' : ''}>${esc(h.name)}</option>`
                      )
                      .join('')}
                  </select>`
                : ''
            }
            <a href="#register" class="btn btn-outline btn-sm" id="addAnotherHospBtn">+ Add Hospital</a>
          </div>
        </div>

        <div class="surface" style="padding:0; overflow:hidden;">
          <table class="stock-table">
            <thead>
              <tr>
                <th>Blood Group</th>
                <th>Available Units</th>
                <th style="text-align:right;">Update Stock</th>
              </tr>
            </thead>
            <tbody>
              ${Data.BLOOD_GROUPS.map((bg) => {
                const units = Number((activeHospital.stock && activeHospital.stock[bg]) || 0);
                return `
                  <tr>
                    <td><span class="blood-badge blood-badge--sm">${esc(bg)}</span></td>
                    <td><strong>${units}</strong> unit(s)</td>
                    <td style="text-align:right;">
                      <div class="stock-controls">
                        <button type="button" class="stock-btn" data-stock-delta="-1" data-bg="${esc(bg)}" ${units <= 0 ? 'disabled' : ''} aria-label="Decrease ${esc(bg)}">&minus;</button>
                        <button type="button" class="stock-btn" data-stock-delta="1" data-bg="${esc(bg)}" aria-label="Increase ${esc(bg)}">+</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const hospSelect = root.querySelector('#activeHospitalSelect');
    if (hospSelect) {
      hospSelect.addEventListener('change', (e) => Store.setActiveHospital(e.target.value));
    }

    const addBtn = root.querySelector('#addAnotherHospBtn');
    if (addBtn) {
      addBtn.addEventListener('click', () => Store.setRegisterTab('hospital'));
    }

    root.querySelectorAll('[data-stock-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bg = btn.getAttribute('data-bg');
        const delta = Number(btn.getAttribute('data-stock-delta'));
        const newVal = Store.adjustHospitalStock(activeHospital.id, bg, delta);
        UI.showToast(`${esc(activeHospital.name)}: <strong>${esc(bg)}</strong> set to <strong>${newVal}</strong>.`);
      });
    });
  }

  BloodPortal.Pages = {
    home: renderHomePage,
    'find-blood': renderFindBloodPage,
    requests: renderRequestsPage,
    register: renderRegisterPage,
    hospital: renderHospitalDashboardPage
  };
})(window);
