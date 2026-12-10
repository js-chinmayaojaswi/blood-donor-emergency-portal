/* ==========================================================================
   js/ui.js — Minimal, Uncluttered UI Components
   ========================================================================== */

(function (global) {
  'use strict';

  const BloodPortal = (global.BloodPortal = global.BloodPortal || {});
  const Data = BloodPortal.Data;
  const Store = BloodPortal.Store;

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 180ms ease';
      setTimeout(() => toast.remove(), 200);
    }, 3200);
  }

  function openModal(title, bodyHtml, onMount) {
    const root = document.getElementById('modalRoot');
    const titleEl = document.getElementById('modalTitle');
    const bodyEl = document.getElementById('modalBody');
    if (!root || !titleEl || !bodyEl) return;

    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    root.classList.remove('hidden');

    if (typeof onMount === 'function') {
      onMount(bodyEl, closeModal);
    }
  }

  function closeModal() {
    const root = document.getElementById('modalRoot');
    if (root) root.classList.add('hidden');
  }

  function statusPill(status) {
    switch (status) {
      case 'Pending':
        return '<span class="pill pill--pending">Pending</span>';
      case 'Notified':
        return '<span class="pill pill--notified">Notified</span>';
      case 'Accepted':
        return '<span class="pill pill--accepted">Accepted</span>';
      case 'Fulfilled':
        return '<span class="pill pill--fulfilled">Fulfilled</span>';
      default:
        return `<span class="pill pill--standard">${esc(status)}</span>`;
    }
  }

  function urgencyPill(urgency) {
    switch (urgency) {
      case 'Critical':
        return '<span class="pill pill--critical">Critical</span>';
      case 'High':
        return '<span class="pill pill--high">High</span>';
      default:
        return '<span class="pill pill--standard">Standard</span>';
    }
  }

  function availabilityPill(available) {
    return available
      ? '<span class="pill pill--available">Available</span>'
      : '<span class="pill pill--unavailable">Unavailable</span>';
  }

  /* Clean Donor Card: Name, Blood Group, Area, Availability status, 1 primary action */
  function renderDonorCard(donor) {
    return `
      <article class="donor-item" data-donor-id="${esc(donor.id)}">
        <div class="donor-item__left">
          <span class="blood-badge">${esc(donor.bloodGroup)}</span>
          <div>
            <div class="donor-item__name">${esc(donor.name)}</div>
            <div class="donor-item__area">${esc(donor.area)}</div>
          </div>
        </div>
        <div class="donor-item__right">
          ${availabilityPill(donor.available)}
          <button type="button" class="btn btn-outline btn-sm" data-action="contact-donor" data-donor-id="${esc(donor.id)}">
            Contact
          </button>
        </div>
      </article>
    `;
  }

  /* Clean Request Card with 4-step status indicator & matching registered donors */
  function renderRequestCard(req) {
    const statuses = Store.REQUEST_STATUSES;
    const currentIdx = statuses.indexOf(req.status);
    const isFulfilled = req.status === 'Fulfilled';
    const matchedDonors = Store.findMatchingDonors(req.bloodGroup, true, true);
    const notifiedIds = Array.isArray(req.notifiedDonorIds) ? req.notifiedDonorIds : [];

    const stepperHtml = statuses
      .map((step, idx) => {
        let cls = 'req-step';
        if (isFulfilled) {
          cls += ' is-fulfilled';
        } else if (idx < currentIdx) {
          cls += ' is-done';
        } else if (idx === currentIdx) {
          cls += ' is-current';
        }
        return `<div class="${cls}">${esc(step)}</div>`;
      })
      .join('');

    const matchedHtml = !isFulfilled
      ? `
        <div class="matched-box">
          <div class="matched-box__head">
            <span>Matching Registered Donors (${matchedDonors.length})</span>
            ${
              matchedDonors.length
                ? `<button type="button" class="btn btn-primary btn-sm" data-action="notify-donors" data-request-id="${esc(req.id)}">Send Alert to All</button>`
                : ''
            }
          </div>
          ${
            matchedDonors.length
              ? `<div class="list-stack" style="gap:8px;">
                  ${matchedDonors
                    .map((d) => {
                      const alerted = notifiedIds.includes(d.id);
                      return `
                        <div class="matched-row">
                          <div style="display:flex; align-items:center; gap:10px;">
                            <span class="blood-badge blood-badge--sm">${esc(d.bloodGroup)}</span>
                            <span><strong>${esc(d.name)}</strong> &bull; ${esc(d.area)} &bull; ${esc(d.phone)}</span>
                          </div>
                          <div style="display:flex; align-items:center; gap:6px;">
                            ${
                              alerted
                                ? '<span class="pill pill--notified">Alerted</span>'
                                : `<button type="button" class="btn btn-outline btn-sm" data-action="notify-single-donor" data-request-id="${esc(req.id)}" data-donor-id="${esc(d.id)}">Send Alert</button>`
                            }
                            ${
                              req.status !== 'Accepted'
                                ? `<button type="button" class="btn btn-success btn-sm" data-action="accept-as-donor" data-request-id="${esc(req.id)}" data-donor-id="${esc(d.id)}">Accept</button>`
                                : ''
                            }
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
              : `<p style="font-size:0.84rem; color:var(--text-muted);">No matching available donors registered yet. <a href="#register">Register a donor</a>.</p>`
          }
        </div>
      `
      : '';

    return `
      <article class="request-card" data-request-id="${esc(req.id)}">
        <div class="request-card__top">
          <div class="request-card__info">
            <span class="blood-badge">${esc(req.bloodGroup)}</span>
            <div>
              <div class="request-card__title">${esc(req.patientName)} &bull; ${esc(req.unitsNeeded)} unit(s)</div>
              <div class="request-card__meta">${esc(req.hospitalName)}, ${esc(req.area)} &bull; ${esc(req.contact)}</div>
            </div>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            ${urgencyPill(req.urgency)}
            ${statusPill(req.status)}
          </div>
        </div>

        <div class="req-steps" aria-label="Request progress">${stepperHtml}</div>

        ${matchedHtml}

        ${
          req.acceptedBy
            ? `<div style="font-size:0.85rem; color:var(--teal); background:var(--teal-bg); padding:8px 12px; border-radius:6px;">
                <strong>Accepted by:</strong> ${esc(req.acceptedBy.name)} (${esc(req.acceptedBy.contact)})
              </div>`
            : ''
        }

        ${
          !isFulfilled
            ? `<div class="request-card__foot">
                <span style="font-size:0.8rem; color:var(--text-muted);">Request ID: ${esc(req.id)}</span>
                <div style="display:flex; gap:8px;">
                  ${
                    req.status !== 'Accepted'
                      ? `<button type="button" class="btn btn-success btn-sm" data-action="accept-request" data-request-id="${esc(req.id)}">Mark Accepted</button>`
                      : ''
                  }
                  <button type="button" class="btn btn-blue btn-sm" data-action="fulfill-request" data-request-id="${esc(req.id)}">Mark Fulfilled</button>
                </div>
              </div>`
            : ''
        }
      </article>
    `;
  }

  function showDonorContactModal(donor) {
    const elig = Data.isEligibleByInterval(donor.lastDonationDate);
    openModal(
      donor.name,
      `
        <div style="display:flex; align-items:center; gap:12px; margin-bottom:16px;">
          <span class="blood-badge">${esc(donor.bloodGroup)}</span>
          <div>
            <div style="font-weight:600; color:var(--text-main);">${esc(donor.area)}</div>
            <div style="font-size:0.84rem; color:var(--text-muted);">${esc(elig.label)}</div>
          </div>
          <div style="margin-left:auto;">${availabilityPill(donor.available)}</div>
        </div>
        <p style="margin-bottom:16px; font-size:0.92rem;">
          <strong>Phone:</strong> <a href="tel:${esc(donor.phone)}">${esc(donor.phone)}</a>
        </p>
        <div style="display:flex; gap:8px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline btn-sm" id="copyDonorPhoneBtn">Copy Phone</button>
          <a href="tel:${esc(donor.phone)}" class="btn btn-primary btn-sm">Call Donor</a>
        </div>
      `,
      (bodyEl) => {
        const copyBtn = bodyEl.querySelector('#copyDonorPhoneBtn');
        if (copyBtn) {
          copyBtn.addEventListener('click', () => {
            if (navigator.clipboard) navigator.clipboard.writeText(donor.phone).catch(() => {});
            showToast(`Copied <strong>${esc(donor.phone)}</strong>.`);
          });
        }
      }
    );
  }

  function showAcceptRequestModal(req) {
    const state = Store.getState();
    const compatibleDonors = Store.findMatchingDonors(req.bloodGroup, true, true);
    const donorOptions = compatibleDonors
      .map((d) => `<option value="donor:${esc(d.id)}">${esc(d.name)} (${esc(d.bloodGroup)})</option>`)
      .join('');
    const hospOptions = state.hospitals
      .map((h) => `<option value="hospital:${esc(h.id)}">${esc(h.name)} Blood Bank</option>`)
      .join('');

    openModal(
      `Accept Request (${req.id})`,
      `
        <form id="acceptReqModalForm" style="display:flex; flex-direction:column; gap:14px;">
          <div class="form-group">
            <label class="form-label" for="responderSelect">Responding Donor or Hospital</label>
            <select id="responderSelect" class="form-control">
              ${donorOptions}
              ${hospOptions}
              <option value="custom">Direct Volunteer Responder</option>
            </select>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="cancelAcceptBtn">Cancel</button>
            <button type="submit" class="btn btn-success btn-sm">Confirm</button>
          </div>
        </form>
      `,
      (bodyEl, close) => {
        bodyEl.querySelector('#cancelAcceptBtn').addEventListener('click', close);
        bodyEl.querySelector('#acceptReqModalForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const val = bodyEl.querySelector('#responderSelect').value;
          let responder = { type: 'donor', id: 'VOL', name: 'Volunteer Donor', contact: req.contact };
          if (val.startsWith('donor:')) {
            const d = state.donors.find((x) => x.id === val.split(':')[1]);
            if (d) responder = { type: 'donor', id: d.id, name: `${d.name} (${d.bloodGroup})`, contact: d.phone };
          } else if (val.startsWith('hospital:')) {
            const h = state.hospitals.find((x) => x.id === val.split(':')[1]);
            if (h) responder = { type: 'hospital', id: h.id, name: h.name, contact: h.phone };
          }
          Store.acceptEmergencyRequest(req.id, responder);
          close();
          showToast(`Request <strong>${esc(req.id)}</strong> marked <strong>Accepted</strong>.`);
        });
      }
    );
  }

  function showFulfillRequestModal(req) {
    const state = Store.getState();
    const hospOptions = state.hospitals
      .map((h) => {
        const count = Number((h.stock && h.stock[req.bloodGroup]) || 0);
        return `<option value="${esc(h.id)}">${esc(h.name)} (${count} units of ${esc(req.bloodGroup)})</option>`;
      })
      .join('');

    openModal(
      `Fulfill Request (${req.id})`,
      `
        <form id="fulfillModalForm" style="display:flex; flex-direction:column; gap:14px;">
          <div class="form-group">
            <label class="form-label" for="deductHospitalSelect">Hospital Stock Adjustment (Optional)</label>
            <select id="deductHospitalSelect" class="form-control">
              <option value="">Direct donor replacement (no stock change)</option>
              ${hospOptions}
            </select>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="cancelFulfillBtn">Cancel</button>
            <button type="submit" class="btn btn-blue btn-sm">Mark Fulfilled</button>
          </div>
        </form>
      `,
      (bodyEl, close) => {
        bodyEl.querySelector('#cancelFulfillBtn').addEventListener('click', close);
        bodyEl.querySelector('#fulfillModalForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const hospId = bodyEl.querySelector('#deductHospitalSelect').value || null;
          Store.fulfillEmergencyRequest(req.id, hospId);
          close();
          showToast(`Request <strong>${esc(req.id)}</strong> marked <strong>Fulfilled</strong>.`);
        });
      }
    );
  }

  BloodPortal.UI = {
    esc,
    showToast,
    openModal,
    closeModal,
    statusPill,
    urgencyPill,
    availabilityPill,
    renderDonorCard,
    renderRequestCard,
    showDonorContactModal,
    showAcceptRequestModal,
    showFulfillRequestModal
  };
})(window);
