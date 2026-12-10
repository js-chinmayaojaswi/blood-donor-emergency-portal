/* ==========================================================================
   js/store.js — LocalStorage-Backed State Management (100% Empty Initial State)
   ========================================================================== */

(function (global) {
  'use strict';

  const BloodPortal = (global.BloodPortal = global.BloodPortal || {});
  const Data = BloodPortal.Data;

  const STORAGE_KEY = 'bloodcare_hassan_live_v1';
  const LEGACY_STORAGE_KEY = 'bloodcare_hassan_portal_v1';

  const REQUEST_STATUSES = [
    'Pending',
    'Notified',
    'Accepted',
    'Fulfilled'
  ];

  function createInitialState() {
    return {
      donors: [],
      hospitals: [],
      patients: [],
      requests: [],
      session: {
        role: 'guest', // 'guest' | 'donor' | 'patient' | 'hospital'
        registerTab: 'donor', // 'donor' | 'patient' | 'hospital'
        activeDonorId: null,
        activePatientId: null,
        activeHospitalId: null
      },
      searchFilters: {
        bloodGroup: 'All',
        area: 'All',
        availability: 'available',
        compatible: true,
        query: ''
      }
    };
  }

  function loadState() {
    try {
      // Remove any legacy pre-populated seed data key so initial load is strictly empty
      global.localStorage.removeItem(LEGACY_STORAGE_KEY);
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.donors) || !Array.isArray(parsed.hospitals) || !Array.isArray(parsed.requests)) {
        return createInitialState();
      }
      const fallback = createInitialState();
      return {
        donors: parsed.donors,
        hospitals: parsed.hospitals,
        patients: Array.isArray(parsed.patients) ? parsed.patients : [],
        requests: parsed.requests,
        session: Object.assign({}, fallback.session, parsed.session || {}),
        searchFilters: Object.assign({}, fallback.searchFilters, parsed.searchFilters || {})
      };
    } catch (err) {
      console.warn('Could not load saved portal state, starting empty:', err);
      return createInitialState();
    }
  }

  let state = loadState();
  const listeners = new Set();

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Could not persist state to localStorage:', err);
    }
  }

  function notify() {
    saveState();
    listeners.forEach((fn) => {
      try {
        fn(state);
      } catch (e) {
        console.error(e);
      }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function clearAllData() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
      global.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch (err) {
      console.warn('Could not clear localStorage:', err);
    }
    state = createInitialState();
    notify();
    return state;
  }

  // Session & Role Management
  function setRole(role) {
    state.session.role = role;
    notify();
  }

  function setActiveDonor(donorId) {
    state.session.activeDonorId = donorId || null;
    notify();
  }

  function setActivePatient(patientId) {
    state.session.activePatientId = patientId || null;
    notify();
  }

  function setActiveHospital(hospitalId) {
    state.session.activeHospitalId = hospitalId || null;
    notify();
  }

  function setRegisterTab(tab) {
    state.session.registerTab = tab;
    notify();
  }

  function setSearchFilters(partial) {
    state.searchFilters = Object.assign({}, state.searchFilters, partial);
    notify();
  }

  // Matching Helpers (Strictly queries real user-registered donors & hospitals)
  function findMatchingDonors(bloodGroup, includeCompatible = true, onlyAvailable = true) {
    const allowedGroups = includeCompatible
      ? Data.getCompatibleDonorTypes(bloodGroup)
      : [bloodGroup];

    return state.donors
      .filter((d) => {
        const groupOk = allowedGroups.includes(d.bloodGroup);
        const availOk = onlyAvailable ? d.available : true;
        return groupOk && availOk;
      })
      .sort((a, b) => {
        if (a.bloodGroup === bloodGroup && b.bloodGroup !== bloodGroup) return -1;
        if (b.bloodGroup === bloodGroup && a.bloodGroup !== bloodGroup) return 1;
        return Number(b.available) - Number(a.available);
      });
  }

  function findMatchingHospitalUnits(bloodGroup, includeCompatible = true) {
    const allowedGroups = includeCompatible
      ? Data.getCompatibleDonorTypes(bloodGroup)
      : [bloodGroup];

    return state.hospitals
      .map((h) => {
        const matchingGroups = {};
        let totalMatchingUnits = 0;
        allowedGroups.forEach((bg) => {
          const count = Number((h.stock && h.stock[bg]) || 0);
          if (count > 0) {
            matchingGroups[bg] = count;
            totalMatchingUnits += count;
          }
        });
        return {
          hospital: h,
          matchingGroups,
          totalMatchingUnits
        };
      })
      .filter((item) => item.totalMatchingUnits > 0);
  }

  // Summary Counters
  function getSummaryMetrics() {
    const registeredDonors = state.donors.length;
    const availableDonors = state.donors.filter((d) => d.available).length;
    const availableUnits = state.hospitals.reduce((sum, h) => {
      return sum + Object.values(h.stock || {}).reduce((s, v) => s + Number(v || 0), 0);
    }, 0);
    const activeRequests = state.requests.filter((r) => r.status !== 'Fulfilled').length;
    const fulfilledRequests = state.requests.filter((r) => r.status === 'Fulfilled').length;

    const unitsByGroup = {};
    Data.BLOOD_GROUPS.forEach((bg) => {
      unitsByGroup[bg] = state.hospitals.reduce((sum, h) => sum + Number((h.stock && h.stock[bg]) || 0), 0);
    });

    return {
      registeredDonors,
      availableDonors,
      registeredHospitals: state.hospitals.length,
      availableUnits,
      activeRequests,
      fulfilledRequests,
      unitsByGroup
    };
  }

  function nextId(prefix, existingList, startNum) {
    const maxNum = existingList.reduce((max, item) => {
      const m = String(item.id || '').match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, startNum - 1);
    return `${prefix}${maxNum + 1}`;
  }

  // Donor Actions
  function registerDonor(payload) {
    const id = nextId('D-', state.donors, 101);
    const newDonor = {
      id,
      name: payload.name.trim(),
      age: Number(payload.age),
      bloodGroup: payload.bloodGroup,
      phone: payload.phone.trim(),
      area: payload.area.trim(),
      city: (payload.city || 'Hassan').trim(),
      lastDonationDate: payload.lastDonationDate || '',
      available: Boolean(payload.available),
      donationsCount: Number(payload.donationsCount || 0)
    };
    state.donors.unshift(newDonor);
    state.session.activeDonorId = newDonor.id;
    state.session.role = 'donor';
    notify();
    return newDonor;
  }

  function toggleDonorAvailability(donorId) {
    const donor = state.donors.find((d) => d.id === donorId);
    if (!donor) return null;
    donor.available = !donor.available;
    notify();
    return donor;
  }

  // Patient Actions
  function registerPatient(payload) {
    const id = nextId('P-', state.patients, 201);
    const newPatient = {
      id,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      area: payload.area.trim(),
      hospital: (payload.hospital || '').trim()
    };
    state.patients.unshift(newPatient);
    state.session.activePatientId = newPatient.id;
    state.session.role = 'patient';
    notify();
    return newPatient;
  }

  // Emergency Request Actions
  function createEmergencyRequest(payload) {
    const id = nextId('REQ-', state.requests, 401);
    const matchingDonors = findMatchingDonors(payload.bloodGroup, true, true);
    const nowIso = new Date().toISOString();

    const newReq = {
      id,
      patientId: payload.patientId || state.session.activePatientId || null,
      patientName: payload.patientName.trim(),
      attenderName: (payload.attenderName || '').trim(),
      bloodGroup: payload.bloodGroup,
      unitsNeeded: Math.max(1, Number(payload.unitsNeeded || 1)),
      hospitalName: payload.hospitalName.trim(),
      area: (payload.area || 'Hassan').trim(),
      urgency: payload.urgency || 'Critical',
      contact: payload.contact.trim(),
      notes: (payload.notes || '').trim(),
      status: 'Pending',
      notifiedDonorIds: [],
      notifiedCount: 0,
      acceptedBy: null,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    state.requests.unshift(newReq);
    notify();
    return { request: newReq, matchedDonors: matchingDonors };
  }

  function notifyDonorForRequest(requestId, donorId) {
    const req = state.requests.find((r) => r.id === requestId);
    const donor = state.donors.find((d) => d.id === donorId);
    if (!req || !donor || req.status === 'Fulfilled') return null;

    if (!Array.isArray(req.notifiedDonorIds)) req.notifiedDonorIds = [];
    if (!req.notifiedDonorIds.includes(donorId)) {
      req.notifiedDonorIds.push(donorId);
    }
    req.notifiedCount = req.notifiedDonorIds.length;
    if (req.status === 'Pending') {
      req.status = 'Notified';
    }
    req.updatedAt = new Date().toISOString();
    notify();
    return { request: req, donor };
  }

  function notifyMatchingDonors(requestId) {
    const req = state.requests.find((r) => r.id === requestId);
    if (!req || req.status === 'Fulfilled') return null;

    const matched = findMatchingDonors(req.bloodGroup, true, true);
    if (!Array.isArray(req.notifiedDonorIds)) req.notifiedDonorIds = [];
    matched.forEach((d) => {
      if (!req.notifiedDonorIds.includes(d.id)) {
        req.notifiedDonorIds.push(d.id);
      }
    });
    req.notifiedCount = req.notifiedDonorIds.length;
    if (req.status === 'Pending' && matched.length > 0) {
      req.status = 'Notified';
    }
    req.updatedAt = new Date().toISOString();
    notify();
    return { request: req, matchedCount: matched.length };
  }

  function acceptEmergencyRequest(requestId, responder) {
    const req = state.requests.find((r) => r.id === requestId);
    if (!req || req.status === 'Fulfilled') return null;

    req.status = 'Accepted';
    req.acceptedBy = responder || {
      type: 'donor',
      id: 'VOL',
      name: 'Registered Volunteer Donor',
      contact: req.contact,
      note: 'Accepted via Emergency Coordination Hub.'
    };
    req.updatedAt = new Date().toISOString();
    notify();
    return req;
  }

  function fulfillEmergencyRequest(requestId, deductHospitalId) {
    const req = state.requests.find((r) => r.id === requestId);
    if (!req) return null;

    if (deductHospitalId) {
      const hosp = state.hospitals.find((h) => h.id === deductHospitalId);
      if (hosp && hosp.stock && Number(hosp.stock[req.bloodGroup] || 0) > 0) {
        const deduct = Math.min(Number(hosp.stock[req.bloodGroup]), req.unitsNeeded);
        hosp.stock[req.bloodGroup] = Math.max(0, Number(hosp.stock[req.bloodGroup]) - deduct);
        if (!req.acceptedBy) {
          req.acceptedBy = {
            type: 'hospital',
            id: hosp.id,
            name: `${hosp.name} Stock`,
            contact: hosp.phone,
            note: `${deduct} unit(s) of ${req.bloodGroup} issued from hospital inventory.`
          };
        }
      }
    }

    req.status = 'Fulfilled';
    req.updatedAt = new Date().toISOString();
    notify();
    return req;
  }

  // Hospital Actions
  function adjustHospitalStock(hospitalId, bloodGroup, delta) {
    const hosp = state.hospitals.find((h) => h.id === hospitalId);
    if (!hosp || !hosp.stock) return null;
    const current = Number(hosp.stock[bloodGroup] || 0);
    hosp.stock[bloodGroup] = Math.max(0, current + delta);
    notify();
    return hosp.stock[bloodGroup];
  }

  function addHospital(payload) {
    const id = nextId('H-', state.hospitals, 1);
    const stock = {};
    Data.BLOOD_GROUPS.forEach((bg) => {
      const val = payload.stock && payload.stock[bg] !== undefined ? Number(payload.stock[bg]) : 0;
      stock[bg] = Math.max(0, isNaN(val) ? 0 : val);
    });
    const newHosp = {
      id,
      name: payload.name.trim(),
      parentOrg: (payload.parentOrg || payload.name).trim(),
      area: payload.area.trim(),
      address: (payload.address || `${payload.area.trim()}, Hassan, Karnataka`).trim(),
      license: (payload.license || 'Registered Blood Bank / Hospital').trim(),
      phone: payload.phone.trim(),
      type: (payload.type || 'Registered Hospital / Blood Bank').trim(),
      stock
    };
    state.hospitals.unshift(newHosp);
    state.session.activeHospitalId = newHosp.id;
    state.session.role = 'hospital';
    notify();
    return newHosp;
  }

  BloodPortal.Store = {
    REQUEST_STATUSES,
    getState,
    subscribe,
    clearAllData,
    resetDemoData: clearAllData,
    setRole,
    setActiveDonor,
    setActivePatient,
    setActiveHospital,
    setRegisterTab,
    setSearchFilters,
    findMatchingDonors,
    findMatchingHospitalUnits,
    getSummaryMetrics,
    registerDonor,
    toggleDonorAvailability,
    registerPatient,
    createEmergencyRequest,
    notifyDonorForRequest,
    notifyMatchingDonors,
    acceptEmergencyRequest,
    fulfillEmergencyRequest,
    adjustHospitalStock,
    addHospital
  };
})(window);
