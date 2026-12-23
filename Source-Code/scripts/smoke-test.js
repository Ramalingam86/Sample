// Headless Chrome CDP smoke test for the exported web bundle.
// Exercises welcome -> register -> home -> explore -> details -> borrow -> add tool -> profile.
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
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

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

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const msgId = ++id;
      pending.set(msgId, { resolve, reject });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  async function evalJS(expression) {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error('JS error: ' + res.exceptionDetails.text);
    return res.result.value;
  }

  await send('Page.enable');
  await send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
  await send('Runtime.enable');
  await evalJS('localStorage.clear()');
  await evalJS('window.location.reload()').catch(() => {});
  await sleep(2500);

  await evalJS(`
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
      fill(placeholder, value) {
        const inputs = [...document.querySelectorAll('input, textarea')].filter(i => getComputedStyle(i).visibility !== 'hidden');
        const el = inputs.find(i => (i.placeholder || '').toLowerCase().includes(placeholder.toLowerCase()));
        if (!el) return false;
        const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set;
        setter.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      },
      back() {
        const el = [...document.querySelectorAll('[aria-label*="back" i]')].pop();
        if (!el) return false;
        el.click(); return true;
      },
      stored(key) { return JSON.parse(localStorage.getItem(key) || 'null'); },
    };
  `);

  const results = [];
  async function check(label, condition) {
    results.push((condition ? 'PASS ' : 'FAIL ') + label);
    if (!condition) throw new Error('Step failed: ' + label + '\nText: ' + (await evalJS('window.__ts.text()')).slice(0, 700));
  }
  async function step(label, fn) {
    const ok = await fn();
    if (ok === false) throw new Error('Interaction failed: ' + label + '\nText: ' + (await evalJS('window.__ts.text()')).slice(0, 500));
    await sleep(400);
    results.push('PASS ' + label);
  }

  try {
    await check('Welcome screen renders ToolShare tagline', await evalJS("window.__ts.has('Borrow More, Buy Less')"));
    await step('Navigate to Register', () => evalJS("window.__ts.click('Register')"));
    await check('Register screen renders', await evalJS("window.__ts.has('Join ToolShare')"));

    await step('Fill registration form', async () => {
      await evalJS("window.__ts.fill('Your full name', 'Alex Neighbour')");
      await evalJS("window.__ts.fill('you@example.com', 'alex@example.com')");
      await evalJS("window.__ts.fill('555 123 4567', '+1 555 123 4567')");
      await evalJS("window.__ts.fill('At least 6 characters', 'password123')");
      await evalJS("window.__ts.fill('Re-enter your password', 'password123')");
    });
    await step('Submit registration', () => evalJS("window.__ts.click('Register')"));
    await check('Home screen greets user', await evalJS("window.__ts.has('Hi, Alex Neighbour')"));
    await check('Home shows popular categories', await evalJS("window.__ts.has('Popular categories')"));
    await check('Session persisted in AsyncStorage', await evalJS("window.__ts.stored('toolshare_session')?.name === 'Alex Neighbour'"));

    await step('Open Explore tab', () => evalJS("window.__ts.click('Explore')"));
    await check('Explore shows sample tools', await evalJS("window.__ts.has('Electric Drill')"));

    await step('Open Electric Drill details', () => evalJS("window.__ts.click('Electric Drill')"));
    await check('Tool details shows deposit', await evalJS("window.__ts.has('refundable')"));

    await step('Request to borrow', () => evalJS("window.__ts.click('Request to Borrow')"));
    await check('Booking form calculates total', await evalJS("window.__ts.has('Send Borrow Request') && window.__ts.has('Total')"));

    await step('Send borrow request', () => evalJS("window.__ts.click('Send Borrow Request')"));
    await check('Pending booking persisted', await evalJS("window.__ts.stored('toolshare_bookings')?.some(b => b.status === 'pending' && b.toolName === 'Electric Drill')"));

    await step('Go back to bottom tabs', () => evalJS('window.__ts.back()'));
    await check('Bottom tabs visible again', await evalJS("window.__ts.has('Popular categories')"));

    await step('Open My Bookings tab', () => evalJS("window.__ts.click('My Bookings')"));
    await check('Pending section displays booking', await evalJS("window.__ts.has('Pending') && window.__ts.has('Electric Drill')"));

    await step('Open Add Tool tab', () => evalJS("window.__ts.click('Add Tool')"));
    await check('Add tool form renders', await evalJS("window.__ts.has('List a tool')"));
    await step('Fill add tool form', async () => {
      await evalJS("window.__ts.fill('e.g. Cordless Drill', 'Hedge Shears')");
      await evalJS("window.__ts.click('Gardening')");
      await evalJS("window.__ts.fill('What is it good for', 'Manual shears for trimming hedges')");
      await evalJS("window.__ts.fill('8', '6')");
      await evalJS("window.__ts.fill('20', '14')");
      await evalJS("window.__ts.fill('40', '25')");
    });
    await step('Save new tool', () => evalJS("window.__ts.click('Save Tool')"));
    await check('Tool saved under user-specific storage key', await evalJS("Object.keys(localStorage).some(k => k.startsWith('toolshare_tools_user_') && localStorage.getItem(k).includes('Hedge Shears'))"));

    await step('Open Profile tab', () => evalJS("window.__ts.click('Profile')"));
    await check('Profile shows user details and listed tools', await evalJS("window.__ts.has('Alex Neighbour') && window.__ts.has('My listed tools (1)')"));

    await evalJS('window.location.reload()').catch(() => {});
    await sleep(2500);
    await check('Persistent login session survives reload', await evalJS("document.body.innerText.includes('Hi, Alex Neighbour')"));

    console.log(results.join('\n'));
    console.log('Runtime errors: ' + errors.length);
    if (errors.length) console.log(errors.join('\n'));
  } catch (err) {
    console.log(results.join('\n'));
    console.log('SMOKE TEST FAILED: ' + err.message);
    console.log('Runtime errors: ' + errors.length);
    if (errors.length) console.log(errors.join('\n'));
    process.exitCode = 1;
  } finally {
    ws.close();
  }
})();
