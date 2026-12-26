// Browser userscript that automates unsending your own Instagram DMs (English/German UI)
// To run, paste this script into your browser's console


(async () => {
  const CONFIG = {
    username: '',
    maxUnsends: 0,      // 0 = unlimited
    minDelay: 4000,     // ms
    maxDelay: 9000,
    maxEmptyScrolls: 15,
  };

  const UNSEND = /^(unsend|senden rückgängig machen|nicht (mehr )?senden|zurückrufen|zurücknehmen|senden zurücknehmen)$/i;

  let stop = false;
  let running = false;
  let paused = false;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function waitIfPaused() {
    while (paused && !stop) {
      status.textContent = 'Paused';
      await sleep(100);
    }
  }

  // Wait responsively, checking for pause or stop about every 100 ms.
  // Time spent paused is not subtracted from the wait.
  async function responsiveWait(ms) {
    let remaining = ms;

    while (remaining > 0 && !stop) {
      await waitIfPaused();
      if (stop) return false;

      const started = Date.now();
      await sleep(Math.min(100, remaining));

      if (!paused) {
        remaining -= Date.now() - started;
      }
    }

    return !stop;
  }

  // Random delay before attempting each message.
  const pause = async () => {
    let min, max, remaining;

    while (!stop) {
      await waitIfPaused();
      if (stop) return;

      // Pick a delay at the start, and again if min or max changed
      if (min !== CONFIG.minDelay || max !== CONFIG.maxDelay) {
        min = CONFIG.minDelay;
        max = CONFIG.maxDelay;
        remaining = min + Math.random() * (max - min);
        log(`Waiting ${(remaining / 1000).toFixed(1)}s`);
      }

      if (remaining <= 0) break;

      status.textContent = `Next in ${Math.ceil(remaining / 1000)}s`;

      const started = Date.now();
      await sleep(Math.min(100, remaining));

      if (!paused) {
        remaining -= Date.now() - started;
      }
    }

    if (!stop) {
      status.textContent = 'Next in 0s';
      await sleep(150);
    }
  };

  const visible = (el) => el.getClientRects().length > 0;
  const pane = () => document.querySelector('[role="main"]') || document.body;

  function scroller() {
    const list = [...pane().querySelectorAll('div')].filter((el) =>
      el.scrollHeight > el.clientHeight + 50 &&
      /(auto|scroll)/.test(getComputedStyle(el).overflowY)
    );

    return list.sort(
      (a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight
    )[0];
  }

  function detectUsername() {
    const links = [...document.querySelectorAll('a[href]')]
      .filter((a) => !a.closest('[role="main"], #rminsta-panel'))
      .map((a) => ({
        a,
        user: a.getAttribute('href').match(/^\/([A-Za-z0-9._]+)\/$/)?.[1],
      }))
      .filter((l) => l.user);

    const hit =
      links.find((l) => /^(profil|profile)$/i.test(l.a.textContent.trim())) ||
      links.find((l) => l.a.querySelector('img[alt*="profil" i]'));

    return hit ? hit.user : '';
  }

  const labels = () => [
    `Sieh dir mehr Optionen für die Nachricht von ${CONFIG.username} an`,
    `See more options for message from ${CONFIG.username}`,
  ];

  const ownButtons = () => [...pane().querySelectorAll('[aria-label]')]
    .filter((el) => labels().includes(el.getAttribute('aria-label')));

  function hover(el) {
    const r = el.getBoundingClientRect();
    const o = {
      bubbles: true,
      clientX: r.x + r.width / 2,
      clientY: r.y + r.height / 2,
    };

    el.dispatchEvent(new PointerEvent('pointerover', o));
    el.dispatchEvent(new MouseEvent('mouseover', o));
    el.dispatchEvent(new MouseEvent('mousemove', o));
  }

  const texts = () => [...document.querySelectorAll('[role="dialog"] *, [role="menu"] *')]
    .filter((el) => !el.children.length && visible(el))
    .map((el) => el.textContent.trim())
    .filter(Boolean);

  async function findUnsend(root = document, tries = 10) {
    for (let i = 0; i < tries; i++) {
      await waitIfPaused();
      if (stop) return null;

      const hit = [...root.querySelectorAll('span, div, button')].reverse()
        .find((el) =>
          visible(el) &&
          !el.children.length &&
          UNSEND.test(el.textContent.trim())
        );

      if (hit) return hit.closest('[role="button"], [role="menuitem"], button') || hit;
      await responsiveWait(200);
    }

    return null;
  }

  const escape = () => document.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      keyCode: 27,
      bubbles: true,
    })
  );

  async function unsend(icon) {
    await waitIfPaused();
    if (stop) return false;

    icon.scrollIntoView({ block: 'center' });
    if (!(await responsiveWait(400))) return false;

    await waitIfPaused();
    if (stop) return false;

    hover(icon);
    if (!(await responsiveWait(300))) return false;

    await waitIfPaused();
    if (stop) return false;

    (icon.closest('[role="button"], button') || icon.parentElement)
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const item = await findUnsend();
    if (!item) {
      if (!stop) warn(`No unsend entry. Menu shows: ${JSON.stringify(texts())}`);
      escape();
      return false;
    }

    await waitIfPaused();
    if (stop) return false;

    item.click();
    if (!(await responsiveWait(900))) return false;

    await waitIfPaused();
    if (stop) return false;

    const dialog = document.querySelector('[role="dialog"]');
    if (dialog) {
      const confirm = await findUnsend(dialog);
      if (!confirm) {
        if (!stop) warn(`No confirm button. Dialog shows: ${JSON.stringify(texts())}`);
        escape();
        return false;
      }

      await waitIfPaused();
      if (stop) return false;

      confirm.click();
    }

    if (!(await responsiveWait(800))) return false;
    return true;
  }

  // ---- Control panel ----
  document.getElementById('rminsta-panel')?.remove();
  window.stopUnsend?.();

  const make = (tag, css = '', text = '') => {
    const el = document.createElement(tag);
    el.style.cssText = css;
    el.textContent = text;
    return el;
  };

  const panel = make(
    'div',
    'position:fixed;top:16px;right:16px;z-index:2147483647;width:240px;' +
    'padding:14px;border-radius:12px;background:#1c1c1e;color:#fff;font:13px sans-serif;' +
    'box-shadow:0 8px 30px rgba(0,0,0,.4)'
  );
  panel.id = 'rminsta-panel';

  const title = make(
    'div',
    'font-weight:700;margin-bottom:10px;cursor:move;user-select:none;text-align:center',
    'rminsta'
  );
  panel.append(title);

  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;

  title.addEventListener('pointerdown', (e) => {
    dragging = true;
    const rect = panel.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    title.setPointerCapture(e.pointerId);
  });

  title.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    panel.style.left = `${e.clientX - offsetX}px`;
    panel.style.top = `${e.clientY - offsetY}px`;
    panel.style.right = 'auto';
  });

  title.addEventListener('pointerup', () => {
    dragging = false;
  });

  title.addEventListener('pointercancel', () => {
    dragging = false;
  });

  function field(label, value) {
    const row = make(
      'label',
      'display:flex;justify-content:space-between;align-items:center;margin:6px 0;gap:8px',
      label
    );

    const input = make(
      'input',
      'width:100px;padding:3px 6px;border-radius:6px;border:1px solid #555;' +
      'background:#2c2c2e;color:#fff'
    );

    input.type = 'number';
    input.value = value;
    row.append(input);
    panel.append(row);
    return input;
  }

  const inCount = field('Max messages', CONFIG.maxUnsends);
  inCount.min = 0;
  inCount.previousSibling.textContent = 'Max messages ';
  inCount.parentElement.insertBefore(
    make('small', 'color:#888;margin-right:auto', '(0 = ∞)'),
    inCount
  );

  const inMin = field('Min delay (s)', CONFIG.minDelay / 1000);
  const inMax = field('Max delay (s)', CONFIG.maxDelay / 1000);

  const buttons = make('div', 'display:flex;gap:6px;margin-top:10px');

  const button = (text, color) => {
    const b = make(
      'button',
      `flex:1;padding:6px;border:0;border-radius:6px;cursor:pointer;` +
      `color:#fff;background:${color}`,
      text
    );
    buttons.append(b);
    return b;
  };

  const startBtn = button('Start', '#0095f6');
  const pauseBtn = button('Pause', '#aebb33');
  const closeBtn = button('Close', '#555');

  const status = make(
    'div',
    'margin-top:10px;color:#bbb',
    detectUsername() ? `Logged in as ${detectUsername()}.` : 'Ready.'
  );

  panel.append(buttons, status);
  document.body.append(panel);
  panel.addEventListener('keydown', (e) => e.stopPropagation());

  const logBox = make(
    'div',
    'position:absolute;top:calc(100% + 6px);left:0;box-sizing:border-box;' +
    'overflow-y:auto;padding:8px;border-radius:12px;background:#1c1c1e;color:#bbb;' +
    'font:11px monospace;overflow-wrap:anywhere;box-shadow:0 8px 30px rgba(0,0,0,.4)'
  );

  logBox.style.width = `${panel.offsetWidth}px`;
  logBox.style.height = `${Math.round(panel.offsetHeight / 3)}px`;
  panel.append(logBox);

  function log(text, color = '#bbb') {
    logBox.append(make(
      'div',
      `margin-bottom:3px;color:${color}`,
      `${new Date().toLocaleTimeString()} ${text}`
    ));

    while (logBox.childElementCount > 200) logBox.firstChild.remove();
    logBox.scrollTop = logBox.scrollHeight;
  }

  function warn(text) {
    log(text, '#ffb340');
    console.warn(text);
  }

  function say(text) {
    status.textContent = text;
    log(text);
    console.log(text);
  }

  function updateControls() {
    startBtn.textContent = paused ? 'Resume' : 'Start';
    startBtn.disabled = running && !paused;
    startBtn.style.opacity = startBtn.disabled ? '0.45' : '1';
    startBtn.style.cursor = startBtn.disabled ? 'not-allowed' : 'pointer';

    pauseBtn.disabled = !running || paused;
    pauseBtn.style.opacity = pauseBtn.disabled ? '0.45' : '1';
    pauseBtn.style.cursor = pauseBtn.disabled ? 'not-allowed' : 'pointer';
  }

  window.stopUnsend = () => {
    stop = true;
    paused = false;
  };

    function applySettings() {
    const min = Number(inMin.value);
    const max = Number(inMax.value);
    const n = Math.floor(Number(inCount.value));

    if (!(min >= 1) || !(max >= min)) {
      say('Min must be 1s or more, max at least min.');
      return false;
    }
    if (inCount.value === '' || !(n >= 0)) {
      say('Max messages: enter 0 (unlimited) or more.');
      return false;
    }

    Object.assign(CONFIG, {
      minDelay: min * 1000,
      maxDelay: max * 1000,
      maxUnsends: n || Infinity,
    });
    return true;
  }

  [inCount, inMin, inMax].forEach((input) =>
    input.addEventListener('change', applySettings)
  );
  startBtn.onclick = async () => {
    if (running) {
      if (paused && applySettings()) {
        paused = false;
        updateControls();
        say('Resumed.');
      }
      return;
    }

    const username = detectUsername();
    if (!username) return say('Could not detect your username. Is the left sidebar visible?');
    if (!applySettings()) return;
    CONFIG.username = username;

    running = true;
    stop = false;
    paused = false;
    updateControls();
    say(`Running as ${username}...`);

    try {
      await run();
    } catch (e) {
      console.error(e);
      warn(String(e));
      say('Error, see log.');
    }

    running = false;
    paused = false;
    updateControls();
  };

  pauseBtn.onclick = () => {
    if (!running || paused) return;
    paused = true;
    updateControls();
    say('Pausing…');
  };

  closeBtn.onclick = () => {
    stop = true;
    paused = false;
    panel.remove();
  };

  updateControls();

  async function run() {
    const tried = new WeakSet();
    let count = 0;
    let empty = 0;
    let failures = 0;

    while (!stop && count < CONFIG.maxUnsends && empty < CONFIG.maxEmptyScrolls) {
      await waitIfPaused();
      if (stop) break;

      const box = scroller();

      if (!box && !ownButtons().some((el) => !tried.has(el))) {
        if (count) break;
        say('No chat found. Open a conversation first.');
        return;
      }

      const msg = ownButtons().reverse().find((el) => !tried.has(el));

      if (!msg) {
        empty++;
        box?.scrollBy(0, -box.clientHeight * 0.8);
        await responsiveWait(1500);
        continue;
      }

      empty = 0;
      tried.add(msg);

      // Wait before attempting this message.
      await pause();
      if (stop) break;

      if (await unsend(msg)) {
        count++;
        failures = 0;
        say(`Unsent ${count}`);
      } else if (!stop && ++failures >= 3) {
        say('3 misses in a row. Check the log.');
        return;
      }
    }

    say(`${stop ? 'Stopped' : 'Done'}. Unsent ${count}.`);
  }
})();
