/*! ST2 Privacy Widget 1.0.1 | (c) 2026 ST2 Studio | Licensed copy, see LICENSE.txt
 * Load st2-privacy-config.js and then this file, both WITHOUT async/defer, as the first scripts in <head>. */
(function () {
  'use strict';
  if (window.ST2Privacy) return;
  var C = window.ST2_PRIVACY || {};
  var KEY = 'st2_privacy', VER = String(C.version || '1');
  var LANGS = (C.languages && C.languages.length ? C.languages : ['en']).filter(function (l) { return T_()[l]; });
  if (!LANGS.length) LANGS = ['en'];
  var lang = LANGS.indexOf((document.documentElement.lang || '').slice(0, 2)) > -1 ? document.documentElement.lang.slice(0, 2) : LANGS[0];
  function T_() {
    return {
      en: { name: 'English', bar: 'We use analytics or advertising tools that collect data about your visit. They stay off unless you allow them.', yes: 'Allow', no: 'Reject', notice: 'Read the notice', choices: 'Privacy choices', title: 'Privacy notice', collect: 'What we collect and why', data: 'Data', why: 'Purpose', tracking: 'Analytics and advertising tools', on: 'On', off: 'Off', turnOff: 'Turn off', turnOn: 'Allow', withdraw: 'Withdraw consent', withdrawText: 'To withdraw consent for details you sent us, or to see, correct or erase them, contact', board: 'You can also complain to the Data Protection Board of India.', close: 'Close', agree: 'I agree that {business} may use the details in this form {purpose}.', need: 'Please tick this box to continue.', full: 'Full privacy policy', purpose: 'to reply to my enquiry', order: 'to process my order' },
      hi: { name: 'हिन्दी', bar: 'हम ऐसे एनालिटिक्स या विज्ञापन टूल इस्तेमाल करते हैं जो आपकी विज़िट का डेटा इकट्ठा करते हैं। आपकी अनुमति के बिना ये बंद रहते हैं।', yes: 'अनुमति दें', no: 'अस्वीकार करें', notice: 'सूचना पढ़ें', choices: 'गोपनीयता विकल्प', title: 'गोपनीयता सूचना', collect: 'हम क्या जानकारी लेते हैं और क्यों', data: 'जानकारी', why: 'उद्देश्य', tracking: 'एनालिटिक्स और विज्ञापन टूल', on: 'चालू', off: 'बंद', turnOff: 'बंद करें', turnOn: 'अनुमति दें', withdraw: 'सहमति वापस लें', withdrawText: 'अपनी दी हुई जानकारी के लिए सहमति वापस लेने, या उसे देखने, सुधारने या मिटाने के लिए संपर्क करें:', board: 'आप भारतीय डेटा संरक्षण बोर्ड में भी शिकायत कर सकते हैं।', close: 'बंद करें', agree: 'मैं सहमत हूँ कि {business} इस फ़ॉर्म की जानकारी का उपयोग {purpose} कर सकता है।', need: 'जारी रखने के लिए इस बॉक्स पर टिक करें।', full: 'पूरी गोपनीयता नीति', purpose: 'मेरी पूछताछ का जवाब देने के लिए', order: 'मेरा ऑर्डर पूरा करने के लिए' }
    };
  }
  function t(k) { var o = C.text && C.text[lang]; return (o && o[k]) || T_()[lang][k]; }
  function pick(v) { return v == null ? '' : typeof v === 'string' ? v : v[lang] || v.en || ''; }
  function fill(s, f) { return s.replace('{business}', function () { return C.business || location.hostname; }).replace('{purpose}', function () { return pick(C.formPurpose) || t(f && /checkout/i.test(f.className) ? 'order' : 'purpose'); }); }

  // ---- choice storage (stays in the visitor's browser; nothing is sent to ST2) ----
  var mem = null;
  function read() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === VER) return s; } catch (e) {} return mem; }
  function write(c) { mem = { v: VER, tracking: c, at: new Date().toISOString() }; try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  function granted() { var s = read(); return !!s && s.tracking === 'granted'; }

  // ---- tracker blocking ----
  var TRACK = /googletagmanager\.com|google-analytics\.com|googleadservices\.com|doubleclick\.net|googlesyndication\.com|connect\.facebook\.net|clarity\.ms|hotjar\.com|snap\.licdn\.com|static\.ads-twitter\.com|analytics\.tiktok\.com|bat\.bing\.com|cdn\.mxpnl\.com|cdn\.segment\.com|smartlook\.com|mouseflow\.com|fullstory\.com|s\.pinimg\.com|clevertap|moengage|webengage/i;
  var extra = (C.blockAlso || []).map(String).filter(Boolean);
  function isTracker(src) { return TRACK.test(src) || extra.some(function (x) { return src.indexOf(x) > -1; }); }
  var on = C.trackers !== false, held = [];
  function hold(n) {
    if (!on || !n || n.nodeName !== 'SCRIPT' || granted()) return false;
    var src = n.src || n.getAttribute('src') || '';
    if (!src || !isTracker(src)) return false;
    held.push(n); return true;
  }
  var ins = Node.prototype.insertBefore, app = Node.prototype.appendChild;
  if (on) {
    Node.prototype.insertBefore = function (n, ref) { return hold(n) ? n : ins.call(this, n, ref); };
    Node.prototype.appendChild = function (n) { return hold(n) ? n : app.call(this, n); };
    ['append', 'prepend'].forEach(function (m) {
      var o = Element.prototype[m];
      Element.prototype[m] = function () { return o.apply(this, [].filter.call(arguments, function (n) { return !hold(n); })); };
    });
  }
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  function signal(kind, ok) {
    var v = ok ? 'granted' : 'denied', o = { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v };
    if (kind === 'default' && !ok) o.wait_for_update = 500;
    gtag('consent', kind, o);
  }
  if (on) signal('default', granted());
  function release() {
    held.splice(0).forEach(function (n) { app.call(document.head || document.documentElement, n); });
    [].forEach.call(document.querySelectorAll('script[type="text/plain"][data-st2-consent]'), function (old) {
      var s = document.createElement('script');
      [].forEach.call(old.attributes, function (a) { if (a.name !== 'type' && a.name !== 'data-st2-consent') s.setAttribute(a.name, a.value); });
      s.async = false; s.text = old.text;
      ins.call(old.parentNode, s, old); old.parentNode.removeChild(old);
    });
  }
  function clearCookies() {
    var parts = location.hostname.split('.');
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl|_fbp|_fbc|_clck|_clsk|_hj|_uet)/.test(n)) return;
      var kill = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
      document.cookie = kill;
      for (var i = 0; i < parts.length - 1; i++) document.cookie = kill + ';domain=.' + parts.slice(i).join('.');
    });
  }
  function choose(ok) {
    var was = granted();
    write(ok ? 'granted' : 'denied');
    if (ok && !was) { signal('update', true); release(); }
    if (!ok) clearCookies();
    if (!ok && was) { signal('update', false); location.reload(); return; }
    render();
  }

  // ---- interface (shadow DOM, so site styles cannot break it) ----
  var root, dlg, color = /^#[0-9a-f]{3,8}$/i.test(C.color || '') ? C.color : '#1d4ed8';
  function el(tag, text, attrs, kids) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    for (var k in attrs || {}) if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]);
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  var CSS = ':host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Devanagari",sans-serif}.bar{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:640px;margin:0 auto;background:#fff;color:#1c2430;border:1px solid #c9d0db;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.18);padding:16px;font-size:15px;line-height:1.5}.bar p{margin:0 0 12px}.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}button{font-size:15px;min-height:44px;padding:0 18px;border-radius:8px;border:2px solid var(--c);background:var(--c);color:#fff;font-weight:600;cursor:pointer}button.link{background:none;border:0;color:var(--c);text-decoration:underline;padding:0 6px;font-weight:500}button:focus-visible,a:focus-visible,select:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}.tab{position:fixed;left:12px;bottom:12px;z-index:2147482999;font-size:13px;min-height:32px;padding:0 12px;background:#fff;color:#1c2430;border:1px solid #c9d0db}dialog{border:0;border-radius:12px;max-width:600px;width:calc(100% - 24px);max-height:88vh;overflow:auto;padding:22px;color:#1c2430;font-size:15px;line-height:1.55}dialog::backdrop{background:rgba(15,23,42,.55)}h2{font-size:21px;margin:0 0 12px}h3{font-size:16px;margin:20px 0 6px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:8px 8px 8px 0;border-bottom:1px solid #e3e7ee;vertical-align:top}a{color:var(--c)}select{font-size:15px;min-height:36px;margin-bottom:12px}';
  function langPicker() {
    if (LANGS.length < 2) return null;
    var s = el('select', '', { 'aria-label': 'Language', onchange: function () { lang = s.value; if (dlg) { closeDlg(); open(); } render(); refreshForms(); } });
    LANGS.forEach(function (l) { var o = el('option', T_()[l].name, { value: l }); if (l === lang) o.selected = true; s.appendChild(o); });
    return s;
  }
  function closeDlg() { if (dlg) { dlg.remove(); dlg = null; } }
  function open() {
    if (!root) return;
    closeDlg();
    var rows = (C.data || []).map(function (d) { return el('tr', '', {}, [el('td', pick(d.item)), el('td', pick(d.purpose))]); });
    var mail = C.contactEmail || '', ok = granted();
    var mailto = 'mailto:' + mail + '?subject=' + encodeURIComponent('Withdraw consent: ' + (C.business || location.hostname));
    dlg = el('dialog', '', { 'aria-labelledby': 'st2-t', lang: lang, onclose: closeDlg }, [
      el('h2', t('title') + (C.business ? ': ' + C.business : ''), { id: 'st2-t' }), langPicker(),
      rows.length ? el('h3', t('collect')) : null,
      rows.length ? el('table', '', {}, [el('thead', '', {}, [el('tr', '', {}, [el('th', t('data'), { scope: 'col' }), el('th', t('why'), { scope: 'col' })])]), el('tbody', '', {}, rows)]) : null,
      on ? el('h3', t('tracking') + ': ' + (ok ? t('on') : t('off'))) : null,
      on ? el('button', ok ? t('turnOff') : t('turnOn'), { type: 'button', onclick: function () { closeDlg(); choose(!ok); } }) : null,
      el('h3', t('withdraw')),
      el('p', t('withdrawText') + ' ' + (C.contactName ? C.contactName + ', ' : ''), {}, mail ? [el('a', mail, { href: mailto })] : []),
      /^https:\/\//.test(C.boardUrl || '') ? el('p', t('board') + ' ', {}, [el('a', C.boardUrl, { href: C.boardUrl, rel: 'noopener', target: '_blank' })]) : null,
      C.privacyUrl ? el('p', '', {}, [el('a', t('full'), { href: C.privacyUrl })]) : null,
      el('button', t('close'), { type: 'button', onclick: closeDlg })
    ]);
    root.appendChild(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function render() {
    if (!root) return;
    [].forEach.call(root.querySelectorAll('.bar,.tab'), function (n) { n.remove(); });
    if (on && !read()) {
      root.appendChild(el('div', '', { 'class': 'bar', role: 'region', 'aria-label': t('choices'), lang: lang }, [
        el('p', t('bar')),
        el('div', '', { 'class': 'row' }, [
          el('button', t('yes'), { type: 'button', onclick: function () { choose(true); } }),
          el('button', t('no'), { type: 'button', onclick: function () { choose(false); } }),
          el('button', t('notice'), { type: 'button', 'class': 'link', onclick: open })
        ])
      ]));
    } else if (C.button !== false) root.appendChild(el('button', t('choices'), { type: 'button', 'class': 'tab', lang: lang, onclick: open }));
  }

  // ---- form notice + unticked consent box ----
  var FIELD = /e-?mail|phone|mobile|mob[ _.-]?(no|num)|whats ?app|contact.?(no|num)/i;
  function skipped(f) { try { return !!C.skipForms && f.matches(C.skipForms); } catch (e) { return false; } }
  function wants(f) {
    if (f.hasAttribute('data-st2-skip') || f.getAttribute('role') === 'search' || skipped(f) || f.querySelector('.st2-consent')) return false;
    var i = [].filter.call(f.querySelectorAll('input,textarea'), function (x) { return !/^(hidden|submit|button|image|reset)$/.test(x.type); });
    if (i.some(function (x) { return x.type === 'password'; }) && i.length <= 3) return false; // login forms
    return i.some(function (x) { return x.type === 'email' || x.type === 'tel' || FIELD.test((x.name || '') + ' ' + (x.id || '') + ' ' + (x.placeholder || '')); });
  }
  var n = 0;
  function addTo(f) {
    if (!wants(f)) return;
    var state = f._st2 || (f._st2 = {}), first = !state.box; // sites such as WooCommerce redraw part of a form, so the box can be added again
    var id = 'st2-consent-' + (++n);
    var box = el('input', '', { type: 'checkbox', id: id, required: '', 'aria-describedby': id + '-e', style: 'width:20px;height:20px;margin:2px 10px 0 0;flex:none;appearance:auto;-webkit-appearance:checkbox;opacity:1;position:static' });
    var keep = C.record !== false && f.querySelector('input[type=hidden][name=privacy_consent]');
    if (C.record !== false && !keep) box.name = 'privacy_consent';
    var label = el('label', fill(t('agree'), f), { 'for': id, style: 'display:inline;font-weight:400;margin:0' });
    var link = el('button', t('notice'), { type: 'button', style: 'background:none;border:0;padding:0 0 0 4px;margin:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;width:auto;min-height:0', onclick: open });
    var err = el('div', '', { id: id + '-e', role: 'alert', style: 'color:#b42318;font-size:14px' });
    var wrap = el('div', '', { 'class': 'st2-consent', lang: lang, style: 'display:flex;align-items:flex-start;margin:12px 0;font-size:15px;line-height:1.5;text-align:left;width:100%' }, [box, el('div', '', { style: 'flex:1' }, [label, link, err])]);
    box.addEventListener('change', function () { state.value = box.value = 'yes; notice ' + VER + '; ' + new Date().toISOString(); if (keep) keep.value = box.checked ? box.value : ''; err.textContent = ''; });
    if (!first && state.box.checked) { box.checked = true; box.value = state.value; if (keep) keep.value = box.value; }
    state.box = box; state.err = err;
    if (first) {
      var stop = function (e) { if (!state.box.checked) { e.preventDefault(); e.stopImmediatePropagation(); state.err.textContent = t('need'); state.box.focus(); } };
      f.addEventListener('submit', stop, true);
      // Buttons with an onclick can call form.submit(), which skips the submit event.
      f.addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('button,input'); if (x && x.type === 'submit' && x.hasAttribute('onclick')) stop(e); }, true);
    }
    var b = f.querySelectorAll('button[type=submit],input[type=submit],input[type=image],button:not([type])'), last = b[b.length - 1];
    // In a one-line form (field and button side by side) go below the line, so the layout holds.
    var line = null;
    for (var p = last && last.parentNode; p; p = p.parentNode) { var g = getComputedStyle(p); if (/flex/.test(g.display) && !/column/.test(g.flexDirection) && p.querySelector('input:not([type=hidden]):not([type=submit]),textarea')) line = p; if (p === f) break; }
    if (line === f) { f.style.flexWrap = 'wrap'; wrap.style.flex = '1 0 100%'; app.call(f, wrap); }
    else if (line) ins.call(line.parentNode, wrap, line.nextSibling);
    else if (last) ins.call(last.parentNode, wrap, last); else app.call(f, wrap);
  }
  function scan() { if (C.forms !== false) [].forEach.call(document.querySelectorAll('form'), addTo); }
  function refreshForms() { [].forEach.call(document.querySelectorAll('.st2-consent'), function (w) { w.lang = lang; w.querySelector('label').textContent = fill(t('agree'), w.closest('form')); w.querySelector('button').textContent = t('notice'); }); }

  function start() {
    var host = el('div', '', { id: 'st2-privacy' });
    host.style.setProperty('--c', color);
    host.style.setProperty('display', 'block', 'important'); // some themes hide empty divs
    root = host.attachShadow({ mode: 'open' });
    root.appendChild(el('style', CSS));
    app.call(document.body, host);
    if (!on || granted()) release();
    render(); scan();
    var q = 0;
    new MutationObserver(function () { if (!q) q = setTimeout(function () { q = 0; scan(); }, 150); }).observe(document.body, { childList: true, subtree: true });
  }
  window.ST2Privacy = { open: open, allow: function () { choose(true); }, reject: function () { choose(false); }, status: read, version: '1.0.1' };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
