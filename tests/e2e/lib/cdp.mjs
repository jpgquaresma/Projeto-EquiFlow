import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';

export const DEFAULT_EDGE_PATH =
  process.env.E2E_EDGE_PATH ||
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const activeSessions = new Set();
let exitHookRegistered = false;

export function extractWsUrlFromStderr(text) {
  const match = String(text || '').match(/DevTools listening on (ws:\/\/[^\s\r\n]+)[\r\n]/);
  return match ? match[1].trim() : null;
}

export function parseDevToolsActivePort(content) {
  const lines = String(content || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;
  const port = Number(lines[0]);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null;
  const wsPath = lines[1].startsWith('/') ? lines[1] : `/${lines[1]}`;
  return `ws://127.0.0.1:${port}${wsPath}`;
}

export function resolveTargetUrl(targetUrl, baseUrl) {
  if (!baseUrl) return String(targetUrl);
  return new URL(String(targetUrl), String(baseUrl)).toString();
}

export function rectsOverlap(a, b) {
  if (!a || !b) return false;
  if (a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) {
    return false;
  }
  return (
    a.left < b.right &&
    a.right > b.left &&
    a.top < b.bottom &&
    a.bottom > b.top
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function killProcessTreeSync(pid) {
  if (!pid) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      process.kill(pid, 'SIGKILL');
    }
  } catch {
    // Process may already have exited
  }
}

async function removeDirWithRetry(dirPath, attempts = 8) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      if (fs.existsSync(dirPath)) {
        fs.rmSync(dirPath, { recursive: true, force: true });
      }
      if (!fs.existsSync(dirPath)) return true;
    } catch {
      await sleep(150 * (i + 1));
    }
  }
  return !fs.existsSync(dirPath);
}

function ensureExitHooks() {
  if (exitHookRegistered) return;
  exitHookRegistered = true;

  const cleanupAllSync = () => {
    for (const entry of activeSessions) {
      try {
        entry.ws?.close();
      } catch {}
      killProcessTreeSync(entry.pid);
      try {
        if (entry.userDataDir && fs.existsSync(entry.userDataDir)) {
          fs.rmSync(entry.userDataDir, { recursive: true, force: true });
        }
      } catch {}
    }
    activeSessions.clear();
  };

  process.on('exit', cleanupAllSync);
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      cleanupAllSync();
      process.exit(1);
    });
  }
}

async function discoverWsUrl(proc, userDataDir, timeoutMs = 15000) {
  const activePortFile = path.join(userDataDir, 'DevToolsActivePort');
  let stderrBuffer = '';

  return await new Promise((resolve, reject) => {
    let settled = false;
    const deadline = Date.now() + timeoutMs;

    const finish = (err, wsUrl) => {
      if (settled) return;
      settled = true;
      clearInterval(poller);
      proc.stderr?.off('data', onStderr);
      proc.off('exit', onExit);
      proc.off('error', onError);
      if (err) reject(err);
      else resolve(wsUrl);
    };

    const onStderr = (chunk) => {
      stderrBuffer += chunk.toString('utf8');
      const wsUrl = extractWsUrlFromStderr(stderrBuffer);
      if (wsUrl) finish(null, wsUrl);
    };

    const onExit = (code) => {
      finish(
        new Error(
          `msedge.exe exited before DevTools WS discovery (code=${code}): ${stderrBuffer.slice(0, 400)}`
        )
      );
    };

    const onError = (err) => {
      finish(new Error(`Failed to spawn msedge.exe: ${err?.message || err}`));
    };

    proc.stderr?.on('data', onStderr);
    proc.once('exit', onExit);
    proc.once('error', onError);

    const poller = setInterval(() => {
      if (fs.existsSync(activePortFile)) {
        try {
          const parsed = parseDevToolsActivePort(
            fs.readFileSync(activePortFile, 'utf8')
          );
          if (parsed) {
            finish(null, parsed);
            return;
          }
        } catch {
          // Wait until file is completely written
        }
      }
      if (Date.now() > deadline) {
        finish(
          new Error(
            `Timed out waiting for Edge DevTools WebSocket URL (${timeoutMs}ms). stderr=${stderrBuffer.slice(0, 300)}`
          )
        );
      }
    }, 100);
  });
}

export async function launchEdgeSession(options = {}) {
  ensureExitHooks();

  const {
    baseUrl = '',
    viewport = { width: 1440, height: 900 },
    edgePath = DEFAULT_EDGE_PATH,
    headless = true,
  } = options;

  if (!fs.existsSync(edgePath)) {
    throw new Error(`Microsoft Edge executable not found at: ${edgePath}`);
  }

  const userDataDir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'equiflow-edge-')
  );

  const args = [
    ...(headless ? ['--headless=new'] : []),
    '--remote-debugging-port=0',
    '--remote-allow-origins=*',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    'about:blank',
  ];

  const proc = spawn(edgePath, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const registryEntry = { pid: proc.pid, userDataDir, ws: null };
  activeSessions.add(registryEntry);

  let ws;
  let closed = false;

  const close = async () => {
    if (closed) return;
    closed = true;
    activeSessions.delete(registryEntry);
    try {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    } catch {}
    killProcessTreeSync(proc.pid);
    await removeDirWithRetry(userDataDir);
  };

  try {
    const wsUrl = await discoverWsUrl(proc, userDataDir, 15000);

    ws = new WebSocket(wsUrl);
    registryEntry.ws = ws;

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timed out connecting CDP WebSocket to ${wsUrl}`));
      }, 10000);
      ws.addEventListener(
        'open',
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true }
      );
      ws.addEventListener(
        'error',
        (ev) => {
          clearTimeout(timer);
          reject(
            new Error(
              `CDP WebSocket error connecting to ${wsUrl}: ${ev?.message || 'connection failed'}`
            )
          );
        },
        { once: true }
      );
    });

    let nextId = 1;
    const pending = new Map();
    const consoleErrors = [];
    const pageErrors = [];
    const networkFailures = [];
    const eventListeners = new Map();

    ws.addEventListener('close', () => {
      for (const [id, entry] of pending.entries()) {
        pending.delete(id);
        clearTimeout(entry.timer);
        entry.reject(new Error(`CDP socket closed during ${entry.method}`));
      }
    });

    ws.addEventListener('message', (event) => {
      let msg;
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }

      if (msg.id !== undefined) {
        const entry = pending.get(msg.id);
        if (entry) {
          pending.delete(msg.id);
          clearTimeout(entry.timer);
          if (msg.error) {
            entry.reject(
              new Error(`CDP ${entry.method} failed: ${msg.error.message}`)
            );
          } else {
            entry.resolve(msg.result);
          }
        }
        return;
      }

      if (msg.method === 'Runtime.consoleAPICalled') {
        const p = msg.params;
        if (p?.type === 'error') {
          const text = (p.args || [])
            .map((a) => a.value ?? a.description ?? a.type)
            .join(' ');
          consoleErrors.push(text);
        }
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const details = msg.params?.exceptionDetails;
        const text =
          details?.exception?.description ||
          details?.text ||
          'Uncaught page exception';
        pageErrors.push(text);
      } else if (msg.method === 'Log.entryAdded') {
        const entry = msg.params?.entry;
        if (entry?.level === 'error') {
          consoleErrors.push(entry.text || 'Log error');
        }
      } else if (msg.method === 'Network.loadingFailed') {
        const p = msg.params;
        if (p?.errorText && p.errorText !== 'net::ERR_ABORTED') {
          networkFailures.push({
            type: 'loadingFailed',
            requestId: p.requestId,
            errorText: p.errorText,
          });
        }
      } else if (msg.method === 'Network.responseReceived') {
        const resp = msg.params?.response;
        if (resp && resp.status >= 500) {
          networkFailures.push({
            type: 'http5xx',
            url: resp.url,
            status: resp.status,
          });
        }
      }

      const listeners = eventListeners.get(msg.method);
      if (listeners) {
        for (const fn of listeners) {
          try {
            fn(msg.params, msg.sessionId);
          } catch {}
        }
      }
    });

    const sendCdp = (method, params = {}, targetSessionId = undefined, timeoutMs = 15000) => {
      if (closed || !ws || ws.readyState !== WebSocket.OPEN) {
        return Promise.reject(new Error(`CDP socket closed before ${method}`));
      }
      const id = nextId;
      nextId += 1;
      const payload = { id, method, params };
      if (targetSessionId) payload.sessionId = targetSessionId;

      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`CDP timeout waiting for ${method} (${timeoutMs}ms)`));
        }, timeoutMs);
        pending.set(id, { resolve, reject, timer, method });
        ws.send(JSON.stringify(payload));
      });
    };

    const { targetId } = await sendCdp('Target.createTarget', {
      url: 'about:blank',
    });
    const { sessionId } = await sendCdp('Target.attachToTarget', {
      targetId,
      flatten: true,
    });

    await sendCdp('Page.enable', {}, sessionId);
    await sendCdp('Runtime.enable', {}, sessionId);
    await sendCdp('Log.enable', {}, sessionId);
    await sendCdp('Network.enable', {}, sessionId);
    await sendCdp('DOM.enable', {}, sessionId);

    const setViewport = async (width, height, opts = {}) => {
      const mobile = opts.mobile ?? width < 768;
      const deviceScaleFactor = opts.deviceScaleFactor ?? (mobile ? 2 : 1);
      await sendCdp(
        'Emulation.setDeviceMetricsOverride',
        {
          width,
          height,
          deviceScaleFactor,
          mobile,
        },
        sessionId
      );
    };

    if (viewport?.width && viewport?.height) {
      await setViewport(viewport.width, viewport.height);
    }

    const evaluate = async (expression, opts = {}) => {
      const { awaitPromise = true } = opts;
      const res = await sendCdp(
        'Runtime.evaluate',
        {
          expression: String(expression),
          returnByValue: true,
          awaitPromise,
        },
        sessionId
      );
      if (res?.exceptionDetails) {
        const msg =
          res.exceptionDetails.exception?.description ||
          res.exceptionDetails.text ||
          'Runtime.evaluate failed';
        throw new Error(msg);
      }
      return res?.result?.value;
    };

    const waitFor = async (predicateExprOrFn, opts = {}) => {
      const timeout = opts.timeout ?? 12000;
      const interval = opts.interval ?? 100;
      const deadline = Date.now() + timeout;
      let lastValue;

      while (Date.now() < deadline) {
        if (typeof predicateExprOrFn === 'function') {
          lastValue = await predicateExprOrFn();
        } else {
          lastValue = await evaluate(predicateExprOrFn);
        }
        if (lastValue) return lastValue;
        await sleep(interval);
      }
      throw new Error(
        `Timed out after ${timeout}ms waiting for condition: ${String(predicateExprOrFn).slice(0, 160)}`
      );
    };

    const navigate = async (targetUrl, opts = {}) => {
      const fullUrl = resolveTargetUrl(targetUrl, baseUrl);
      await sendCdp('Page.navigate', { url: fullUrl }, sessionId);
      await waitFor(
        `document.readyState === 'complete' && Boolean(document.body)`,
        { timeout: opts.timeout ?? 15000 }
      );
      await sleep(opts.settleMs ?? 250);
      return await evaluate('window.location.href');
    };

    const waitForSelector = async (selector, opts = {}) => {
      const timeout = opts.timeout ?? 10000;
      const serialized = JSON.stringify(selector);
      await waitFor(
        `(() => {
          const el = document.querySelector(${serialized});
          if (!el) return false;
          const style = window.getComputedStyle(el);
          return style.display !== 'none' && style.visibility !== 'hidden';
        })()`,
        { timeout }
      );
    };

    const waitForText = async (text, opts = {}) => {
      const timeout = opts.timeout ?? 10000;
      const serialized = JSON.stringify(String(text));
      await waitFor(
        `(document.body && (document.body.innerText || '').includes(${serialized}))`,
        { timeout }
      );
    };

    const click = async (selector, opts = {}) => {
      await waitForSelector(selector, opts);
      const serialized = JSON.stringify(selector);
      const ok = await evaluate(`(() => {
        const el = document.querySelector(${serialized});
        if (!el) return false;
        el.scrollIntoView({ block: 'center', inline: 'center' });
        el.click();
        return true;
      })()`);
      if (!ok) throw new Error(`Element not found for click: ${selector}`);
      await sleep(opts.settleMs ?? 80);
    };

    const clickButtonByText = async (text, opts = {}) => {
      const timeout = opts.timeout ?? 10000;
      const exact = opts.exact ?? false;
      const serialized = JSON.stringify(String(text));
      const useExact = JSON.stringify(Boolean(exact));

      await waitFor(
        `(() => {
          const target = ${serialized}.trim();
          const nodes = Array.from(document.querySelectorAll('button, a, [role="button"]'));
          const visible = nodes.filter((el) => {
            const r = el.getBoundingClientRect();
            const s = window.getComputedStyle(el);
            return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
          });
          const match = visible.find((el) => {
            const t = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
            return ${useExact} ? t === target : t === target || t.includes(target);
          });
          if (!match) return false;
          match.scrollIntoView({ block: 'center', inline: 'center' });
          match.click();
          return true;
        })()`,
        { timeout }
      );
      await sleep(opts.settleMs ?? 80);
    };

    const fill = async (selector, value, opts = {}) => {
      await waitForSelector(selector, opts);
      const serializedSel = JSON.stringify(selector);
      const serializedVal = JSON.stringify(String(value));
      const ok = await evaluate(`(() => {
        const el = document.querySelector(${serializedSel});
        if (!el) return false;
        el.scrollIntoView({ block: 'center', inline: 'center' });
        el.focus();
        const proto = el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
        const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
        if (descriptor && descriptor.set) {
          descriptor.set.call(el, ${serializedVal});
        } else {
          el.value = ${serializedVal};
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()`);
      if (!ok) throw new Error(`Input not found for fill: ${selector}`);
      await sleep(opts.settleMs ?? 50);
    };

    const fillByPlaceholder = async (placeholderSubstr, value, opts = {}) => {
      const timeout = opts.timeout ?? 10000;
      const useExact = Boolean(opts.exact);
      const serializedSub = JSON.stringify(String(placeholderSubstr));
      const serializedVal = JSON.stringify(String(value));
      const serializedExact = JSON.stringify(useExact);
      await waitFor(
        `(() => {
          const inputs = Array.from(document.querySelectorAll('input, textarea'));
          const el = inputs.find((node) => {
            const r = node.getBoundingClientRect();
            const ph = node.getAttribute('placeholder') || '';
            if (r.width <= 0 || r.height <= 0) return false;
            return ${serializedExact} ? ph === ${serializedSub} : ph.includes(${serializedSub});
          });
          if (!el) return false;
          el.scrollIntoView({ block: 'center', inline: 'center' });
          el.focus();
          const proto = el.tagName === 'TEXTAREA'
            ? window.HTMLTextAreaElement.prototype
            : window.HTMLInputElement.prototype;
          const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
          if (descriptor && descriptor.set) {
            descriptor.set.call(el, ${serializedVal});
          } else {
            el.value = ${serializedVal};
          }
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        })()`,
        { timeout }
      );
      await sleep(opts.settleMs ?? 50);
    };

    const fillByExactPlaceholder = (placeholderExact, value, opts = {}) =>
      fillByPlaceholder(placeholderExact, value, { ...opts, exact: true });

    const selectByLabel = async (labelOrSelector, value, opts = {}) => {
      const timeout = opts.timeout ?? 10000;
      const serializedKey = JSON.stringify(String(labelOrSelector));
      const serializedVal = JSON.stringify(String(value));
      await waitFor(
        `(() => {
          const key = ${serializedKey};
          let el = null;
          try { el = document.querySelector(key); } catch {}
          if (!el) {
            const labels = Array.from(document.querySelectorAll('label'));
            const matchLabel = labels.find((l) => (l.textContent || '').includes(key));
            if (matchLabel) {
              el = matchLabel.parentElement?.querySelector('select') ||
                (matchLabel.htmlFor ? document.getElementById(matchLabel.htmlFor) : null);
            }
          }
          if (!el || el.tagName !== 'SELECT') return false;
          const descriptor = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value');
          if (descriptor && descriptor.set) {
            descriptor.set.call(el, ${serializedVal});
          } else {
            el.value = ${serializedVal};
          }
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        })()`,
        { timeout }
      );
      await sleep(opts.settleMs ?? 50);
    };

    const pressKey = async (key) => {
      await sendCdp(
        'Input.dispatchKeyEvent',
        { type: 'keyDown', key, text: key.length === 1 ? key : '' },
        sessionId
      );
      await sendCdp(
        'Input.dispatchKeyEvent',
        { type: 'keyUp', key },
        sessionId
      );
      await sleep(50);
    };

    const getRect = async (selector) => {
      const serialized = JSON.stringify(selector);
      return await evaluate(`(() => {
        const el = document.querySelector(${serialized});
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          top: r.top,
          left: r.left,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        };
      })()`);
    };

    const getComputedStyle = async (selector, properties = []) => {
      const serializedSel = JSON.stringify(selector);
      const serializedProps = JSON.stringify(properties);
      return await evaluate(`(() => {
        const el = document.querySelector(${serializedSel});
        if (!el) return null;
        const cs = window.getComputedStyle(el);
        const out = {};
        for (const prop of ${serializedProps}) {
          out[prop] = cs.getPropertyValue(prop) || cs[prop];
        }
        return out;
      })()`);
    };

    const getHref = async (selectorOrText) => {
      const serialized = JSON.stringify(String(selectorOrText));
      return await evaluate(`(() => {
        const key = ${serialized};
        let el = null;
        try { el = document.querySelector(key); } catch {}
        if (!el) {
          const links = Array.from(document.querySelectorAll('a[href]'));
          el = links.find((a) => (a.innerText || a.textContent || '').includes(key));
        }
        return el ? el.getAttribute('href') : null;
      })()`);
    };

    const clearSession = async () => {
      await evaluate(`(async () => {
        try { localStorage.clear(); } catch {}
        try { sessionStorage.clear(); } catch {}
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
        }
      })()`);
    };

    const setOffline = async (offline) => {
      await sendCdp(
        'Network.emulateNetworkConditions',
        {
          offline: Boolean(offline),
          latency: 0,
          downloadThroughput: offline ? 0 : -1,
          uploadThroughput: offline ? 0 : -1,
        },
        sessionId
      );
    };

    const onCdpEvent = (method, fn) => {
      if (!eventListeners.has(method)) eventListeners.set(method, new Set());
      eventListeners.get(method).add(fn);
      return () => eventListeners.get(method)?.delete(fn);
    };

    return {
      pid: proc.pid,
      userDataDir,
      wsUrl,
      sessionId,
      sendCdp,
      onCdpEvent,
      navigate,
      evaluate,
      waitFor,
      waitForSelector,
      waitForText,
      click,
      clickButtonByText,
      fill,
      fillByPlaceholder,
      fillByExactPlaceholder,
      selectByLabel,
      pressKey,
      setViewport,
      getRect,
      getComputedStyle,
      getHref,
      clearSession,
      setOffline,
      getConsoleAndPageErrors: () => ({
        consoleErrors: [...consoleErrors],
        pageErrors: [...pageErrors],
      }),
      getNetworkFailures: () => [...networkFailures],
      clearErrors: () => {
        consoleErrors.length = 0;
        pageErrors.length = 0;
        networkFailures.length = 0;
      },
      close,
    };
  } catch (err) {
    await close();
    throw err;
  }
}
