/* Shared by every app. No network calls, no tracking. Everything saved stays in this browser.
   Other pages share this web address, so every saved key starts with "small-apps:". */
'use strict';
const Lab = (() => {
  const PRE = 'small-apps:';
  const esc = t => String(t ?? '').replace(/[&<>"'`]/g, c => `&#${c.charCodeAt(0)};`);
  const read = (k, d = null) => { try { const v = JSON.parse(localStorage.getItem(PRE + k)); return v ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(PRE + k, JSON.stringify(v)); return true; } catch { return false; } };
  const drop = k => { try { localStorage.removeItem(PRE + k); } catch { } };
  const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const sayDay = v => { const [y, m, d] = String(v).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Links that carry data travel after the #, which browsers do not send to the web host. Encoded, not locked.
  const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = x => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  const link = o => location.href.split('#')[0].split('?')[0] + '#' + pack(o);

  const showText = (btn, text) => { let p = btn.nextElementSibling; if (!p || !p.matches('textarea.copyme')) { p = document.createElement('textarea'); p.className = 'copyme'; p.readOnly = true; p.setAttribute('aria-label', 'Text to copy'); btn.after(p); } p.value = text; p.focus(); p.select(); };
  const copy = async (btn, text) => { const was = btn.textContent; try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = was; }, 1800); } catch { showText(btn, text); } };
  const share = async (btn, text) => { if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(btn, text); };

  // Keeps the screen on while something is running. Quietly does nothing where unsupported.
  let lock = null, wantLock = false;
  const awake = async on => { wantLock = on; try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { await lock.release(); lock = null; } } catch { } };
  document.addEventListener('visibilitychange', () => { if (wantLock && !document.hidden) awake(true); });

  let ctx = null;   // call sound() from a tap the first time, or phones stay silent
  const sound = () => { try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); try { navigator.audioSession.type = 'playback'; } catch { } } catch { } return ctx; };
  const beep = (freq = 660, secs = .18, when = 0, vol = .25) => { const c = sound(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + secs); o.connect(g).connect(c.destination); o.start(t); o.stop(t + secs); };

  // Reads aloud using only voices stored on the device, so nothing is sent away. say() resolves false if there is no such voice.
  const voices = () => new Promise(ok => { const sy = window.speechSynthesis; if (!sy) return ok([]); const v = sy.getVoices(); if (v.length) return ok(v); const t = setTimeout(() => ok(sy.getVoices()), 1200); sy.addEventListener('voiceschanged', () => { clearTimeout(t); ok(sy.getVoices()); }, { once: true }); });
  const voiceFor = async lang => { const all = (await voices()).filter(v => v.localService), want = lang.toLowerCase().replace('_', '-'), norm = v => v.lang.toLowerCase().replace('_', '-'); return all.find(v => norm(v) === want) || all.find(v => norm(v).split('-')[0] === want.split('-')[0] && !/-(hk|mo)|yue/.test(norm(v))) || null; };
  const speak = async (text, lang = 'en-GB', rate = 1) => { const v = await voiceFor(lang); if (!v) return false; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = rate; speechSynthesis.speak(u); return true; } catch { return false; } };
  const hush = () => { try { speechSynthesis.cancel(); } catch { } };

  const reactions = () => { const r = read('reactions', {}); return r && typeof r === 'object' && !Array.isArray(r) ? r : {}; };
  const react = (id, v) => { const r = reactions(); if (r[id] === v) delete r[id]; else r[id] = v; write('reactions', r); };

  /* Lab.app({
       id, title,
       about: 'one or two sentences: what this tries, and how to tell if it helped',
       fresh: () => ({ v:'start', ... }),            // plain JSON state. s.v names the view on screen
       views: { start: s => `html`, ... },           // escape anything typed or loaded with Lab.esc
       actions: { name(s, arg, button, event) {} },  // <button data-a="name" data-i="arg">. Return false to skip redraw
       open(data, s) {},                             // optional: a link made with Lab.link(data) was opened. Validate it all
       drawn(s, root) {},                            // optional: after each draw, for canvas or timers
       fix(s) {},                                    // optional: repair saved state after load
       leave() {},                                   // optional: stop timers and sound before Start fresh
       wipe() {},                                    // optional: remove anything saved outside the main state, such as photos
       words: s => ({ unsaved, clear, sure })        // optional: the shared warning and clear buttons in another language, shown before the English
     })
     For screens in steps, keep the position in s.step: a change of s.v or s.step scrolls to the top.
     Actions that call Lab.share or Lab.copy must return false, or the redraw removes the button's message.
     Inputs with data-f="field" save themselves into s.field while typing, with no redraw. Give every input an id. */
  const app = def => {
    const root = document.getElementById('app'), key = 'app:' + def.id;
    let s = def.fresh();
    let behind = false, mine = null;   // what this tab last saved. If another tab has saved since, start from that and don't overwrite it.
    const also = k => { const x = def.words?.(s)?.[k]; return x ? x + ' / ' : ''; };   // the same words in the language chosen in the app
    const save = () => {
      try { if (behind || (mine !== null && document.hidden && localStorage.getItem(PRE + key) !== mine)) return; } catch { }   // a tab in the background, or about to reload, never overwrites newer work
      const raw = JSON.stringify(s), kept = write(key, s); if (kept) mine = raw;
      let w = document.getElementById('unsaved'); if (kept) return w?.remove();
      if (!w) { w = document.createElement('p'); w.id = 'unsaved'; w.className = 'unsaved'; w.setAttribute('role', 'alert'); root.before(w); }
      w.textContent = also('unsaved') + 'This browser isn’t saving. It may be full or in private mode, so what you do here could be lost when you close the page.';
    };
    const catchUp = () => { if (document.hidden || mine === null) return; try { if (localStorage.getItem(PRE + key) !== mine) { behind = true; location.reload(); } } catch { } };
    document.addEventListener('visibilitychange', catchUp); addEventListener('focus', catchUp); addEventListener('pageshow', e => { if (e.persisted) catchUp(); });
    const draw = (toTop = false) => {
      const f = document.activeElement, id = f && root.contains(f) ? f.id : '', a = f?.dataset?.a, i = f?.dataset?.i;
      const reset = document.querySelector('.about [data-reset]'); if (reset && def.words && !reset.dataset.sure) reset.textContent = also('clear') + 'Clear this app and start fresh';
      root.innerHTML = (Object.hasOwn(def.views, s.v) ? def.views[s.v] : def.views.start)(s);
      save(); def.drawn?.(s, root);
      if (toTop) { scrollTo(0, 0); const h = root.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
      else { const el = id ? document.getElementById(id) : a ? [...root.querySelectorAll('[data-a]')].find(b => b.dataset.a === a && b.dataset.i === i) : null; el?.focus({ preventScroll: true }); }
    };
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled || !def.actions[b.dataset.a]) return;
      const at = () => s.v + '|' + (s.step ?? ''), was = at(); if (def.actions[b.dataset.a](s, b.dataset.i, b, e) === false) { save(); return; }
      draw(at() !== was);
    });
    root.addEventListener('input', e => { const f = e.target.dataset.f; if (!f) return; s[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' || e.target.type === 'number' ? Number(e.target.value) : e.target.value; save(); if (def.typed) { def.typed(s, f, e.target); save(); } });
    root.addEventListener('submit', e => { e.preventDefault(); if (!e.submitter) e.target.querySelector('[data-a]')?.click(); });
    const fromLink = () => {
      const h = location.hash.slice(1); if (!h || !def.open) return false;
      try { history.replaceState(null, '', location.href.split('#')[0]); } catch { }
      let data = null; try { data = unpack(h); } catch { }
      const before = structuredClone(s);  // data is null when the link was cut short
      try { def.open(data, s); } catch (err) { for (const k in s) delete s[k]; Object.assign(s, before); def.open(null, s); }
      return true;
    };
    const old = read(key);
    if (old && typeof old === 'object' && Object.hasOwn(def.views, old.v)) s = { ...s, ...old };
    try { def.fix?.(s); fromLink(); draw(); } catch (err) { console.warn('Saved state could not be used; starting fresh.', err); s = def.fresh(); draw(); }
    addEventListener('hashchange', () => { if (fromLink()) draw(true); });

    const foot = document.createElement('details'); foot.className = 'about';
    const paint = () => { const r = reactions()[def.id]; foot.innerHTML = `<summary>About this one</summary><p>${esc(def.about)}</p><p>What you type here stays in this browser${def.open ? ', unless you send a link' : ''}. It runs without AI.</p><p id="react-q"><b>Worth keeping?</b></p><div class="chips" role="group" aria-labelledby="react-q">${['Keep', 'Maybe', 'No'].map(v => `<button data-r="${v}" aria-pressed="${r === v}">${v}</button>`).join('')}</div><button class="plain" data-reset>${esc(also('clear'))}Clear this app and start fresh</button>`; };
    foot.addEventListener('click', e => {
      const r = e.target.closest('[data-r]'), x = e.target.closest('[data-reset]');
      if (r) { react(def.id, r.dataset.r); paint(); foot.querySelector(`[data-r="${r.dataset.r}"]`).focus(); }
      if (x) { if (x.dataset.sure) { def.leave?.(); def.wipe?.(); drop(key); s = def.fresh(); paint(); draw(true); } else { x.dataset.sure = 1; x.textContent = also('sure') + 'Tap again to clear what you typed here'; } }
    });
    paint(); root.after(foot);
    const top = document.createElement('div'); top.className = 'top'; top.innerHTML = `<a href="../">← All the apps</a><span>${esc(def.title)}</span>`; root.before(top);
    return { get state() { return s; }, draw, save };
  };
  return { app, esc, read, write, drop, today, sayDay, shuffle, pack, unpack, link, copy, share, awake, sound, beep, speak, voiceFor, hush, reactions, react };
})();
