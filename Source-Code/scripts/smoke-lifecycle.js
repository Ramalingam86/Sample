// End-to-end headless Chrome CDP smoke test for approvals, simulated payments,
// return management, damage reports and ratings using seeded local state.
const http = require('http');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

(async () => {
  const targets = await getJson('http://localhost:9222/json');
  const page = targets.find((t) => t.type === 'page' && t.url.includes('8080'));
  if (!page) throw new Error('Chrome page target not found');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails.text));
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push('CONSOLE: ' + msg.params.args.map((a) => a.value || a.description).join(' '));
    } else if (msg.method === 'Page.javascriptDialogOpening') {
      send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
  async function evalJS(expression) {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error('JS error: ' + res.exceptionDetails.text + ' on ' + expression.slice(0, 160));
    return res.result.value;
  }

  await send('Page.enable');
  await send('Runtime.enable');
  const helpers = `
    window.__ts = {
      text() { return document.body.innerText; },
      has(s) { return document.body.innerText.includes(s); },
      click(label) {
        const els = [...document.querySelectorAll('body *')].filter(e => !['SCRIPT','STYLE'].includes(e.tagName) && e.childElementCount === 0 && (e.textContent || '').trim() === label).reverse();
        const isVisible = (el) => {
          let cur = el;
          while (cur && cur !== document.body) {
            const st = getComputedStyle(cur);
            if (st.visibility === 'hidden' || st.display === 'none' || st.opacity === '0') return false;
            cur = cur.parentElement;
          }
          return true;
        };
        for (const el of els) {
          if (!isVisible(el)) continue;
          let cur = el;
          for (let i = 0; i < 8 && cur; i++) {
            if (cur.getAttribute && (cur.getAttribute('role') === 'button' || typeof cur.onclick === 'function')) {
              cur.click(); return true;
            }
            cur = cur.parentElement;
          }
        }
        return false;
      },
      back() {
        const el = [...document.querySelectorAll('[aria-label*="back" i]')].pop();
        if (!el) return false;
        el.click(); return true;
      },
      fill(placeholder, value) {
        const inputs = [...document.querySelectorAll('input, textarea')].filter(i => getComputedStyle(i).visibility !== 'hidden');
        const el = inputs.find(i => (i.placeholder || '').toLowerCase().includes(placeholder.toLowerCase()));
        if (!el) return false;
        const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set;
        setter.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      },
      stored(key) { return JSON.parse(localStorage.getItem(key) || 'null'); },
    };
  `;

  async function reload() {
    await evalJS('window.location.reload()').catch(() => {});
    await sleep(2500);
    await evalJS(helpers);
  }

  const results = [];
  async function check(label, condition) {
    results.push((condition ? 'PASS ' : 'FAIL ') + label);
    if (!condition) throw new Error('Step failed: ' + label + '\nText: ' + (await evalJS('window.__ts.text()')).slice(0, 2500));
  }
  async function step(label, fn) {
    const ok = await fn();
    if (ok === false) throw new Error('Interaction failed: ' + label + '\nText: ' + (await evalJS('window.__ts.text()')).slice(0, 600));
    await sleep(1000);
    results.push('PASS ' + label);
  }

  const today = new Date();
  const iso = (offset) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const owner = { id: 'sample_owner_1', name: 'Priya Sharma', email: 'priya@example.com', phone: '+1 555 100 1000', location: 'Maple Street', password: 'password123' };
  const borrower = { id: 'test_borrower', name: 'Alex Neighbour', email: 'alex@example.com', phone: '+1 555 123 4567', location: 'Maple Street', password: 'password123' };
  const tool = {
    id: 'sample_drill', name: 'Electric Drill', category: 'Power Tools',
    description: 'Corded 650W drill', image: '🪛', ownerId: owner.id, ownerName: owner.name,
    location: owner.location, condition: 'Good', dailyPrice: 8, weekendPrice: 20,
    deposit: 40, available: true, availableDates: [], createdAt: '2026-12-01T09:00:00.000Z',
  };
  const pricing = { days: 2, isWeekend: false, rentalCost: 16, deposit: 40, total: 56 };
  const makeBooking = (id, status, startOffset, endOffset, extra = {}) => ({
    id, toolId: tool.id, toolName: tool.name, toolImage: tool.image,
    ownerId: owner.id, ownerName: owner.name, borrowerId: borrower.id, borrowerName: borrower.name,
    startDate: iso(startOffset), endDate: iso(endOffset), dueDate: iso(endOffset), pricing,
    status, message: '', beforePhotos: [], afterPhotos: [], createdAt: new Date().toISOString(),
    ...extra,
  });
  const bookings = [
    makeBooking('bk_pending', 'pending', 9, 11),
    makeBooking('bk_approved', 'approved', 4, 6),
    makeBooking('bk_active', 'active', -2, -1, {
      payment: { status: 'paid_simulated', mode: 'SIMULATED', simulated: true, transactionId: 'SIM_TEST', deposit: 40, paidAt: new Date().toISOString() },
    }),
    makeBooking('bk_due_today', 'returnSubmitted', -1, 0),
    makeBooking('bk_completed', 'completed', -10, -8),
  ];
  const seed = `(function(){
    localStorage.clear();
    localStorage.setItem('toolshare_users', JSON.stringify(${JSON.stringify([owner, borrower])}));
    localStorage.setItem('toolshare_session', JSON.stringify(${JSON.stringify(owner)}));
    localStorage.setItem('toolshare_seeded', 'true');
    localStorage.setItem('toolshare_tools_community', JSON.stringify(${JSON.stringify([tool])}));
    localStorage.setItem('toolshare_tools_${owner.id}', JSON.stringify(${JSON.stringify([tool])}));
    localStorage.setItem('toolshare_bookings', JSON.stringify(${JSON.stringify(bookings)}));
    localStorage.setItem('toolshare_reviews', '[]');
  })()`;

  try {
    await evalJS(seed);
    await reload();
    await check('Owner session loads', await evalJS("window.__ts.has('Hi, Priya Sharma')"));

    await step('Open My Bookings as owner', () => evalJS("window.__ts.click('My Bookings')"));
    await check('Return deadlines section shows overdue and due today', await evalJS("window.__ts.has('Return deadlines') && window.__ts.has('Overdue by 1 day') && window.__ts.has('Due today')"));
    await check('Approve and Reject actions visible', await evalJS("window.__ts.has('Approve') && window.__ts.has('Reject')"));

    await step('Approve pending booking', () => evalJS("window.__ts.click('Approve')"));
    await check('Approved status persisted', await evalJS("window.__ts.stored('toolshare_bookings').find(b=>b.id==='bk_pending').status === 'approved'"));

    // Confirm return on the due-today returnSubmitted booking
    await step('Open return management for submitted return', () => evalJS("window.__ts.click('Inspect & Confirm Return')"));
    await check('Return management shows condition sections', await evalJS("window.__ts.has('Before borrowing') && window.__ts.has('After returning') && window.__ts.has('Owner inspection')"));
    await step('Submit damage report and confirm return', async () => {
      await evalJS("window.__ts.fill('Describe any damage', 'Scratched casing')");
      return evalJS("window.__ts.click('Confirm Return')");
    });
    await check('Booking completed with disputed deposit', await evalJS("(()=>{const b=window.__ts.stored('toolshare_bookings').find(b=>b.id==='bk_due_today'); return b.status==='completed' && b.depositStatus==='disputed' && b.damageReport.note==='Scratched casing';})()"));

    // Switch to borrower session
    await evalJS(`localStorage.setItem('toolshare_session', JSON.stringify(${JSON.stringify(borrower)}))`);
    await reload();
    await step('Open My Bookings as borrower', () => evalJS("window.__ts.click('My Bookings')"));
    await check('Payment action visible for approved booking', await evalJS("window.__ts.has('Pay Deposit (Simulated)')"));

    await step('Open simulated payment summary', () => evalJS("window.__ts.click('Pay Deposit (Simulated)')"));
    await check('Payment summary clearly labelled SIMULATED', await evalJS("window.__ts.has('SIMULATED PAYMENT') && window.__ts.has('Refundable security deposit') && window.__ts.has('Total amount')"));

    await step('Pay simulated deposit', () => evalJS("window.__ts.click('Pay $56 (Simulated)')"));
    await check('Booking active with simulated payment', await evalJS("(()=>{const b=window.__ts.stored('toolshare_bookings').find(b=>b.id==='bk_approved'); return b.status==='active' && b.payment.mode==='SIMULATED';})()"));
    await check('Redirected to return management', await evalJS("window.__ts.has('Before borrowing') && window.__ts.has('Return Tool')"));

    await step('Submit return', () => evalJS("window.__ts.click('Return Tool')"));
    await check('Return submitted status persisted', await evalJS("window.__ts.stored('toolshare_bookings').find(b=>b.id==='bk_approved').status === 'returnSubmitted'"));

    await step('Back to bookings', () => evalJS('window.__ts.back()'));
    await check('Rate owner action available on completed booking', await evalJS("window.__ts.has('Rate Priya Sharma')"));
    await step('Open rating dialog', () => evalJS("window.__ts.click('Rate Priya Sharma')"));
    await step('Submit 5-star rating', () => evalJS("(()=>{ const star=[...document.querySelectorAll('[aria-label=\"5 stars\"]')].pop(); if(!star) return false; star.click(); return true; })()"));
    await step('Submit rating dialog', () => evalJS("window.__ts.click('Submit Rating')"));
    await check('Review persisted with 5 stars', await evalJS("window.__ts.stored('toolshare_reviews')?.some(r=>r.rating===5 && r.revieweeId==='sample_owner_1')"));

    console.log(results.join('\n'));
    console.log('Runtime errors: ' + errors.length);
    if (errors.length) console.log(errors.join('\n'));
  } catch (err) {
    console.log(results.join('\n'));
    console.log('LIFECYCLE SMOKE FAILED: ' + err.message);
    console.log('Runtime errors: ' + errors.length);
    if (errors.length) console.log(errors.join('\n'));
    process.exitCode = 1;
  } finally {
    ws.close();
  }
})();
