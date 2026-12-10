/* ==========================================================================
   js/app.js — Minimal Router, Role Selector & Delegated Event Wiring
   ========================================================================== */

(function (global) {
  'use strict';

  const BloodPortal = (global.BloodPortal = global.BloodPortal || {});
  const Store = BloodPortal.Store;
  const UI = BloodPortal.UI;
  const Pages = BloodPortal.Pages;
  const esc = UI.esc;

  const VALID_ROUTES = ['home', 'find-blood', 'requests', 'register', 'hospital'];

  function resolveRoute() {
    const raw = (global.location.hash || '#home').replace(/^#/, '');
    if (raw === 'donor') {
      if (Store.getState().session.registerTab !== 'donor') {
        Store.setRegisterTab('donor');
      }
      return 'register';
    }
    if (raw === 'patient') {
      if (Store.getState().session.registerTab !== 'patient') {
        Store.setRegisterTab('patient');
      }
      return 'register';
    }
    return VALID_ROUTES.includes(raw) ? raw : 'home';
  }

  function updateNavbar(route) {
    document.querySelectorAll('.nav-link[data-nav]').forEach((link) => {
      link.classList.toggle('active', link.getAttribute('data-nav') === route);
    });

    const metrics = Store.getSummaryMetrics();
    const badge = document.getElementById('navActiveReqCount');
    if (badge) badge.textContent = String(metrics.activeRequests);

    const roleSelect = document.getElementById('roleSelect');
    if (roleSelect) {
      roleSelect.value = Store.getState().session.role || 'guest';
    }
  }

  function renderCurrentView() {
    const route = resolveRoute();
    const main = document.getElementById('appMain');
    if (!main) return;

    const renderer = Pages[route] || Pages.home;
    renderer(main);
    updateNavbar(route);
  }

  function setupDelegatedActions() {
    const main = document.getElementById('appMain');
    if (!main) return;

    main.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;

      const action = btn.getAttribute('data-action');
      const state = Store.getState();

      if (action === 'contact-donor') {
        const donor = state.donors.find((d) => d.id === btn.getAttribute('data-donor-id'));
        if (donor) UI.showDonorContactModal(donor);
        return;
      }

      const req = state.requests.find((r) => r.id === btn.getAttribute('data-request-id'));
      if (!req) return;

      if (action === 'notify-single-donor') {
        const res = Store.notifyDonorForRequest(req.id, btn.getAttribute('data-donor-id'));
        if (res) {
          UI.showToast(`Alert sent to <strong>${esc(res.donor.name)}</strong> (${esc(res.donor.bloodGroup)}).`);
        }
      } else if (action === 'accept-as-donor') {
        const donor = state.donors.find((d) => d.id === btn.getAttribute('data-donor-id'));
        if (!donor) return;
        Store.acceptEmergencyRequest(req.id, {
          type: 'donor',
          id: donor.id,
          name: `${donor.name} (${donor.bloodGroup})`,
          contact: donor.phone
        });
        UI.showToast(`<strong>${esc(donor.name)}</strong> accepted request <strong>${esc(req.id)}</strong>.`);
      } else if (action === 'notify-donors') {
        const result = Store.notifyMatchingDonors(req.id);
        if (result) {
          UI.showToast(`Notified <strong>${result.matchedCount}</strong> compatible donor(s).`);
        }
      } else if (action === 'accept-request') {
        UI.showAcceptRequestModal(req);
      } else if (action === 'fulfill-request') {
        UI.showFulfillRequestModal(req);
      }
    });
  }

  function setupChromeInteractions() {
    const roleSelect = document.getElementById('roleSelect');
    if (roleSelect) {
      roleSelect.addEventListener('change', (e) => {
        const role = e.target.value;
        Store.setRole(role);

        if (role === 'donor') {
          Store.setRegisterTab('donor');
          global.location.hash = '#register';
        } else if (role === 'patient') {
          global.location.hash = '#requests';
        } else if (role === 'hospital') {
          global.location.hash = '#hospital';
        } else {
          global.location.hash = '#home';
        }
        UI.showToast(`Role switched to <strong>${esc(role)}</strong>.`);
      });
    }

    const resetBtn = document.getElementById('resetDemoBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        UI.openModal(
          'Clear All Portal Data',
          `
            <p style="margin-bottom:16px; font-size:0.92rem;">
              This will clear all registered donors, patients, hospitals, blood stock, and emergency requests from your browser.
            </p>
            <div style="display:flex; justify-content:flex-end; gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" id="cancelResetBtn">Cancel</button>
              <button type="button" class="btn btn-primary btn-sm" id="confirmResetBtn">Clear All Data</button>
            </div>
          `,
          (bodyEl, close) => {
            bodyEl.querySelector('#cancelResetBtn').addEventListener('click', close);
            bodyEl.querySelector('#confirmResetBtn').addEventListener('click', () => {
              Store.clearAllData();
              close();
              UI.showToast('All saved data cleared.');
            });
          }
        );
      });
    }

    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    if (navToggle && navMenu) {
      navToggle.addEventListener('click', () => {
        const open = navMenu.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', String(open));
      });
      navMenu.addEventListener('click', (e) => {
        if (e.target.closest('.nav-link')) {
          navMenu.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    const modalRoot = document.getElementById('modalRoot');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', UI.closeModal);
    if (modalRoot) {
      modalRoot.addEventListener('click', (e) => {
        if (e.target === modalRoot) UI.closeModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') UI.closeModal();
    });
  }

  function init() {
    setupChromeInteractions();
    setupDelegatedActions();
    Store.subscribe(renderCurrentView);
    global.addEventListener('hashchange', () => {
      renderCurrentView();
      global.scrollTo({ top: 0, behavior: 'smooth' });
    });
    renderCurrentView();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
