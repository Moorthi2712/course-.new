/* LearnSpace — Safe Simulated Demo Payment Module (Dummy UPI Only)
 * Zero real bank credentials or live payment processing.
 * Replace processDemoPayment() via setPaymentGatewayHandler() to plug in Razorpay / Stripe later.
 */

window.LearnSpacePayments = (function () {
  const PREFIX = 'learnspace_payments_v1_';
  const DEMO_UPI_PLACEHOLDER = 'learnspace@okaxis';
  const DEMO_UPI_ALTS = ['learnspace@okaxis', 'demo@upi'];
  let customGatewayHandler = null;

  const UPI_APPS = [
    {
      id: 'GPay',
      label: 'GPay',
      sub: 'Google Pay (Demo)',
      badgeBg: '#111111',
      badgeText: '#FFD600',
      iconSvg:
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.3-.2-2H12v3.8h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.5z"/><path fill="#34A853" d="M12 22c2.8 0 5.1-.9 6.8-2.4l-3.3-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.8v2.7A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.2 13.7a6 6 0 0 1 0-3.4V7.6H2.8a10 10 0 0 0 0 8.8l3.4-2.7z"/><path fill="#EA4335" d="M12 6c1.5 0 2.9.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.8 7.6l3.4 2.7C7 7.8 9.3 6 12 6z"/></svg>'
    },
    {
      id: 'PhonePe',
      label: 'PhonePe',
      sub: 'PhonePe UPI (Demo)',
      badgeBg: '#5f259f',
      badgeText: '#FFFFFF',
      iconSvg:
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#5f259f"/><path fill="#FFFFFF" d="M14.7 7.2h-2.1l-2.3-2.1-.9.9 1.5 1.2H7.2v1.6h1.3v3.3c0 2.2 1.2 3.5 3.2 3.5.7 0 1.4-.2 1.9-.5v3.1h1.9V9.8h1.2V8.2h-1.2V7.2h-.8zm-1.1 5.9c-.4.3-.9.5-1.4.5-1 0-1.6-.6-1.6-1.8V8.8h3v4.3z"/></svg>'
    },
    {
      id: 'Navi UPI',
      label: 'Navi UPI',
      sub: 'Navi Instant (Demo)',
      badgeBg: '#0b875b',
      badgeText: '#FFFFFF',
      iconSvg:
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#0b875b"/><path fill="#FFFFFF" d="M6.8 17V7h2.5l5.4 6.5V7h2.5v10h-2.4l-5.5-6.6V17H6.8z"/></svg>'
    }
  ];

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatINR(amount) {
    const n = Number(amount || 0);
    if (n <= 0) return '₹0';
    return '₹' + n.toLocaleString('en-IN');
  }

  function getStudentId() {
    const u = window.LearnSpaceAuth && window.LearnSpaceAuth.getAnyUser && window.LearnSpaceAuth.getAnyUser();
    return u && u.id ? String(u.id) : 'guest';
  }

  function getStudentMeta() {
    const u = window.LearnSpaceAuth && window.LearnSpaceAuth.getAnyUser && window.LearnSpaceAuth.getAnyUser();
    return {
      id: getStudentId(),
      fullName: (u && u.fullName) || 'LearnSpace Student',
      email: (u && u.email) || ''
    };
  }

  function storageKey(studentId = getStudentId()) {
    return `${PREFIX}${studentId}`;
  }

  function getReceipts(studentId = getStudentId()) {
    try {
      const raw = localStorage.getItem(storageKey(studentId));
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveReceipt(receipt, studentId = getStudentId()) {
    const list = getReceipts(studentId).filter((r) => r.courseId !== receipt.courseId);
    list.unshift(receipt);
    try {
      localStorage.setItem(storageKey(studentId), JSON.stringify(list));
    } catch {
      // Ignore quota errors cleanly
    }
    return receipt;
  }

  function getReceiptForCourse(courseId, studentId = getStudentId()) {
    return getReceipts(studentId).find((r) => r.courseId === courseId) || null;
  }

  function isCourseUnlocked(courseId, studentId = getStudentId()) {
    return Boolean(getReceiptForCourse(courseId, studentId));
  }

  function generateMockTransactionId() {
    const digits = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join('');
    return `TXN${digits}`;
  }

  /* Hook for plugging in Razorpay / Stripe / Cashfree in production later */
  function setPaymentGatewayHandler(handler) {
    if (typeof handler === 'function') {
      customGatewayHandler = handler;
    }
  }

  /* Isolated simulated demo payment handler (1.7s verification + mock TXN ID + localStorage receipt) */
  async function processDemoPayment({ course, finalAmount, paymentMethod, upiId }) {
    if (customGatewayHandler) {
      return await customGatewayHandler({ course, finalAmount, paymentMethod, upiId });
    }

    const delayMs = 1500 + Math.floor(Math.random() * 500); // 1.5s – 2.0s realistic simulation
    await new Promise((resolve) => setTimeout(resolve, delayMs));

    const student = getStudentMeta();
    const receipt = {
      transactionId: generateMockTransactionId(),
      courseId: course.id,
      courseTitle: course.title,
      duration: '90-Day Track',
      amount: Number(finalAmount),
      paymentMethod: paymentMethod || 'GPay',
      upiId: String(upiId || DEMO_UPI_PLACEHOLDER).trim() || DEMO_UPI_PLACEHOLDER,
      studentName: student.fullName,
      studentEmail: student.email,
      paidAt: new Date().toISOString(),
      status: 'DEMO_SUCCESS'
    };

    saveReceipt(receipt, student.id);
    return receipt;
  }

  function openReceiptModal(receipt) {
    if (!receipt) return;
    const prev = document.getElementById('pay-receipt-backdrop');
    if (prev) prev.remove();

    const dateLabel = new Date(receipt.paidAt).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const backdrop = document.createElement('div');
    backdrop.id = 'pay-receipt-backdrop';
    backdrop.className = 'pay-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'pay-receipt-title');

    backdrop.innerHTML = `
      <div class="pay-modal">
        <div class="pay-modal__head">
          <div>
            <span class="pay-demo-badge">Demo Receipt · No Real Charge</span>
            <h3 id="pay-receipt-title" class="pay-modal__title">Payment Receipt</h3>
          </div>
          <button type="button" class="pay-modal__close" data-close-receipt aria-label="Close receipt">×</button>
        </div>

        <div class="pay-receipt-card">
          <div class="pay-receipt-row"><span>Transaction ID</span><strong class="pay-mono">${esc(receipt.transactionId)}</strong></div>
          <div class="pay-receipt-row"><span>Course Name</span><strong>${esc(receipt.courseTitle)}</strong></div>
          <div class="pay-receipt-row"><span>Program Duration</span><strong>${esc(receipt.duration || '90-Day Track')}</strong></div>
          <div class="pay-receipt-row"><span>Amount Paid</span><strong style="color:#16a34a;">${formatINR(receipt.amount)}</strong></div>
          <div class="pay-receipt-row"><span>Payment Method</span><strong>${esc(receipt.paymentMethod)}</strong></div>
          ${receipt.upiId ? `<div class="pay-receipt-row"><span>Demo UPI ID</span><strong class="pay-mono">${esc(receipt.upiId)}</strong></div>` : ''}
          <div class="pay-receipt-row"><span>Student</span><strong>${esc(receipt.studentName || 'LearnSpace Student')}</strong></div>
          <div class="pay-receipt-row"><span>Date &amp; Time</span><strong>${esc(dateLabel)}</strong></div>
          <div class="pay-receipt-row"><span>Status</span><span class="badge badge--free">Demo Completed ✓</span></div>
        </div>

        <div class="pay-modal__actions">
          <button type="button" class="btn btn--sm" data-close-receipt>Close</button>
          <button type="button" class="btn btn--sm" id="pay-receipt-print-btn">Print Receipt</button>
          <a href="./learn.html?course=${encodeURIComponent(receipt.courseId)}" class="btn btn--primary btn--sm">Start Learning →</a>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => {
      document.removeEventListener('keydown', onEsc);
      backdrop.remove();
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onEsc);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelectorAll('[data-close-receipt]').forEach((b) => b.addEventListener('click', close));
    backdrop.querySelector('#pay-receipt-print-btn').addEventListener('click', () => window.print());
  }

  function openCheckoutModal({ course, finalAmount, onSuccess }) {
    const prev = document.getElementById('pay-modal-backdrop');
    if (prev) prev.remove();

    let selectedMode = 'app'; // 'app' | 'upi'
    let selectedApp = UPI_APPS[0].id;

    const backdrop = document.createElement('div');
    backdrop.id = 'pay-modal-backdrop';
    backdrop.className = 'pay-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'pay-modal-title');

    const appsHtml = UPI_APPS.map(
      (app) => `
      <button
        type="button"
        class="upi-app-card ${app.id === selectedApp ? 'is-selected' : ''}"
        data-upi-app="${esc(app.id)}"
        aria-pressed="${String(app.id === selectedApp)}"
      >
        <span class="upi-app-card__icon">${app.iconSvg}</span>
        <span class="upi-app-card__text">
          <strong>${esc(app.label)}</strong>
          <span>${esc(app.sub)}</span>
        </span>
      </button>
    `
    ).join('');

    const upiChipsHtml = DEMO_UPI_ALTS.map(
      (u) => `<button type="button" class="upi-chip" data-upi-chip="${esc(u)}">${esc(u)}</button>`
    ).join('');

    backdrop.innerHTML = `
      <div class="pay-modal">
        <div class="pay-modal__head">
          <div>
            <span class="pay-demo-badge">Demo Mode — No real money will be charged</span>
            <h3 id="pay-modal-title" class="pay-modal__title">Demo Checkout</h3>
          </div>
          <button type="button" class="pay-modal__close" data-close-pay aria-label="Close checkout">×</button>
        </div>

        <div class="pay-summary">
          <div>
            <span class="badge badge--cat" style="margin-bottom:0.35rem;">90-Day Track</span>
            <h4 class="pay-summary__course">${esc(course.title)}</h4>
          </div>
          <div class="pay-summary__price">
            <span>Total Payable</span>
            <strong>${formatINR(finalAmount)}</strong>
          </div>
        </div>

        <div id="pay-step-form">
          <div class="pay-method-tabs" role="tablist">
            <button type="button" class="pay-method-tab is-active" data-pay-mode="app">UPI Apps</button>
            <button type="button" class="pay-method-tab" data-pay-mode="upi">Dummy UPI ID</button>
          </div>

          <div id="pay-panel-app" style="display:grid;gap:0.6rem;margin-top:0.85rem;">
            <span class="pay-label">Select Demo UPI App</span>
            <div class="upi-app-grid">${appsHtml}</div>
          </div>

          <div id="pay-panel-upi" hidden style="display:grid;gap:0.55rem;margin-top:0.85rem;">
            <label for="pay-upi-input" class="pay-label">Enter Dummy UPI ID (Testing Only)</label>
            <input
              id="pay-upi-input"
              type="text"
              class="field__input"
              value="${esc(DEMO_UPI_PLACEHOLDER)}"
              placeholder="${esc(DEMO_UPI_PLACEHOLDER)}"
              autocomplete="off"
            />
            <div class="upi-chip-row">
              <span style="font-family:var(--font-mono);font-size:0.68rem;color:var(--ink-muted);">Quick dummy IDs:</span>
              ${upiChipsHtml}
            </div>
            <p id="pay-upi-error" class="field__error" style="margin:0;" hidden></p>
          </div>

          <div class="pay-modal__actions" style="margin-top:1.15rem;">
            <button type="button" class="btn btn--sm" data-close-pay>Cancel</button>
            <button type="button" id="pay-submit-btn" class="btn btn--primary btn--lg">Pay ${formatINR(finalAmount)} →</button>
          </div>
        </div>

        <div id="pay-step-processing" class="pay-state-box" hidden>
          <div class="pay-spinner" aria-hidden="true"></div>
          <h4>Verifying payment...</h4>
          <p>Simulating secure UPI verification in Demo Mode. Please wait a moment.</p>
        </div>

        <div id="pay-step-success" class="pay-state-box pay-state-box--ok" hidden></div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const stepForm = backdrop.querySelector('#pay-step-form');
    const stepProc = backdrop.querySelector('#pay-step-processing');
    const stepOk = backdrop.querySelector('#pay-step-success');
    const panelApp = backdrop.querySelector('#pay-panel-app');
    const panelUpi = backdrop.querySelector('#pay-panel-upi');
    const upiInput = backdrop.querySelector('#pay-upi-input');
    const upiErr = backdrop.querySelector('#pay-upi-error');
    const submitBtn = backdrop.querySelector('#pay-submit-btn');

    let locked = false;
    const close = () => {
      if (locked) return;
      document.removeEventListener('keydown', onEsc);
      backdrop.remove();
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onEsc);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelectorAll('[data-close-pay]').forEach((b) => b.addEventListener('click', close));

    backdrop.querySelectorAll('[data-pay-mode]').forEach((tab) => {
      tab.addEventListener('click', () => {
        selectedMode = tab.getAttribute('data-pay-mode');
        backdrop.querySelectorAll('[data-pay-mode]').forEach((t) => t.classList.toggle('is-active', t === tab));
        panelApp.hidden = selectedMode !== 'app';
        panelUpi.hidden = selectedMode !== 'upi';
      });
    });

    backdrop.querySelectorAll('[data-upi-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedApp = btn.getAttribute('data-upi-app');
        backdrop.querySelectorAll('[data-upi-app]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-selected', active);
          b.setAttribute('aria-pressed', String(active));
        });
      });
    });

    backdrop.querySelectorAll('[data-upi-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        upiInput.value = chip.getAttribute('data-upi-chip');
        upiErr.hidden = true;
      });
    });

    submitBtn.addEventListener('click', async () => {
      upiErr.hidden = true;
      const chosenUpi = selectedMode === 'upi' ? upiInput.value.trim() : DEMO_UPI_PLACEHOLDER;
      if (selectedMode === 'upi' && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(chosenUpi)) {
        upiErr.textContent = 'Enter a valid dummy UPI format (e.g., learnspace@okaxis).';
        upiErr.hidden = false;
        upiInput.focus();
        return;
      }

      locked = true;
      stepForm.hidden = true;
      stepProc.hidden = false;

      const methodLabel = selectedMode === 'upi' ? `UPI ID (${chosenUpi})` : `${selectedApp} (UPI)`;
      try {
        const receipt = await processDemoPayment({
          course,
          finalAmount,
          paymentMethod: methodLabel,
          upiId: chosenUpi
        });

        if (typeof onSuccess === 'function') {
          await onSuccess(receipt);
        }

        if (window.LearnSpaceMotion && window.LearnSpaceMotion.showToast) {
          window.LearnSpaceMotion.showToast(
            'Payment Verified (Demo)!',
            `${course.title} unlocked · ID: ${receipt.transactionId}`
          );
        }

        const dateLabel = new Date(receipt.paidAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        });

        stepProc.hidden = true;
        stepOk.hidden = false;
        stepOk.innerHTML = `
          <div class="pay-check-circle" aria-hidden="true">✓</div>
          <h4>Course Unlocked Successfully!</h4>
          <p style="margin:0;color:var(--ink-muted);font-size:0.88rem;">
            <strong>${esc(receipt.courseTitle)}</strong> is now unlocked in your Student Dashboard.
          </p>
          <div class="pay-receipt-mini">
            <div><span>Transaction ID</span><strong class="pay-mono">${esc(receipt.transactionId)}</strong></div>
            <div><span>Amount</span><strong>${formatINR(receipt.amount)}</strong></div>
            <div><span>Method</span><strong>${esc(receipt.paymentMethod)}</strong></div>
            <div><span>Date</span><strong>${esc(dateLabel)}</strong></div>
          </div>
          <div class="pay-modal__actions" style="width:100%;justify-content:center;margin-top:0.5rem;">
            <button type="button" id="pay-view-receipt-btn" class="btn btn--sm">View Receipt</button>
            <a href="./learn.html?course=${encodeURIComponent(receipt.courseId)}" class="btn btn--primary">Start Learning →</a>
          </div>
        `;
        locked = false;
        stepOk.querySelector('#pay-view-receipt-btn').addEventListener('click', () => {
          close();
          openReceiptModal(receipt);
        });
      } catch (err) {
        locked = false;
        stepProc.hidden = true;
        stepForm.hidden = false;
        upiErr.textContent = (err && err.message) || 'Demo checkout could not complete. Please retry.';
        upiErr.hidden = false;
      }
    });
  }

  return {
    UPI_APPS,
    DEMO_UPI_PLACEHOLDER,
    getReceipts,
    getReceiptForCourse,
    isCourseUnlocked,
    processDemoPayment,
    setPaymentGatewayHandler,
    openCheckoutModal,
    openReceiptModal,
    formatINR
  };
})();
