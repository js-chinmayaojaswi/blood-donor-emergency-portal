/* ==========================================================================
   js/data.js — Blood Compatibility Rules & Domain Constants (Zero Fake Data)
   ========================================================================== */

(function (global) {
  'use strict';

  const BloodPortal = (global.BloodPortal = global.BloodPortal || {});

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  // Area suggestions for Hassan, Karnataka (used only as form input suggestions)
  const HASSAN_AREAS = [
    'Krishnaraja Pura',
    'Shankar Mutt Rd',
    'Salagame Rd',
    'Vidyanagar',
    'BM Road',
    'Hemavathi Nagar',
    'Race Course Rd',
    'Channapatna Layout',
    'Hassan City Centre'
  ];

  // Standard RBC Compatibility: For a patient of blood group X, which donor blood types are compatible?
  const COMPATIBLE_DONORS = {
    'O-': ['O-'],
    'O+': ['O-', 'O+'],
    'A-': ['O-', 'A-'],
    'A+': ['O-', 'O+', 'A-', 'A+'],
    'B-': ['O-', 'B-'],
    'B+': ['O-', 'O+', 'B-', 'B+'],
    'AB-': ['O-', 'A-', 'B-', 'AB-'],
    'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
  };

  function getCompatibleDonorTypes(patientGroup) {
    return COMPATIBLE_DONORS[patientGroup] || [patientGroup];
  }

  function isDonorCompatible(donorGroup, patientGroup) {
    return getCompatibleDonorTypes(patientGroup).includes(donorGroup);
  }

  function daysSince(dateStr) {
    if (!dateStr) return 999;
    const then = new Date(dateStr);
    if (isNaN(then.getTime())) return 999;
    const diffMs = Date.now() - then.getTime();
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  }

  function isEligibleByInterval(lastDonationDate) {
    if (!lastDonationDate) return { eligible: true, days: null, label: 'First-time / Eligible' };
    const days = daysSince(lastDonationDate);
    if (days >= 90) {
      return { eligible: true, days, label: `${days} days ago (Eligible)` };
    }
    const wait = 90 - days;
    return { eligible: false, days, label: `${days} days ago (Wait ${wait}d)` };
  }

  BloodPortal.Data = {
    BLOOD_GROUPS,
    HASSAN_AREAS,
    COMPATIBLE_DONORS,
    getCompatibleDonorTypes,
    isDonorCompatible,
    isEligibleByInterval
  };
})(window);
