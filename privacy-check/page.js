import { inspect } from './check.js';
const API = 'https://st2-privacy-check.swaraj-throw.workers.dev/?site=';
const $ = (i) => document.getElementById(i), out = $('out'), say = (t) => { $('s').textContent = t; };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const link = (text, href) => { const a = el('a', text); a.href = href; return a; };
function row(title, state, ...lines) {
  const d = el('div', '', 'res'), h = el('h3');
  h.append(el('span', { gap: 'To fix', good: 'Looks fine', na: 'Not checked' }[state], 'tag ' + state), title); d.append(h);
  lines.filter(Boolean).forEach((l) => d.append(el('p', l))); return d;
}
function show(r, name, pasted) {
  const gap = (id) => r.findings.includes(id), n = r.findings.length, many = r.trackers.length > 1;
  out.replaceChildren(el('h2', `${n ? n + (n > 1 ? ' things' : ' thing') + ' to fix' : 'Nothing obvious to fix'} on ${name}`));
  const names = r.trackers.join(' and ');
  out.append(gap('trackers') ? row('Trackers', 'gap', `${names} ${many ? 'are' : 'is'} set to load for every visitor, and we couldn't see a consent banner.`, 'Fix: hold trackers until the visitor agrees, and make it as easy to reject as to allow. WordPress, Wix and Shopify all have free consent plugins.')
    : r.trackers.length ? row('Trackers', 'good', `We found ${names}, and signs of a consent tool. We can't tell whether it holds trackers back, so test it in a private window.`)
      : row('Trackers', 'good', 'We found none of the common trackers we look for.'));
  out.append(gap('form') ? row('Forms', 'gap', "A form asks for an email or phone number, and we couldn't see a privacy notice or consent box beside it.", 'Fix: next to the form, say what you use the details for and link to your privacy policy. If you rely on consent, add a box that starts unticked.')
    : r.formPage ? row('Forms', 'good', 'The form has a privacy notice or consent wording near it.')
      : row('Forms', 'na', `We found no form asking for an email or phone number${pasted ? ' in this code' : ' on the pages we read'}.`));
  out.append(gap('policy') ? row('Privacy policy', 'gap', "We couldn't find a link to a privacy policy.", 'Fix: publish one that says what you collect, why, and how to contact you about it. Link to it from every page.')
    : r.policy ? row('Privacy policy', 'good', 'The site mentions a privacy policy. We don\'t check what it says.')
      : row('Privacy policy', 'na', "We saw no link to a privacy policy. You may not need one if the site collects nothing, but it's worth checking."));
  if (gap('trackers') || gap('form')) {
    const p = el('p'); p.append('You can fix these yourself with the notes above. If you want one tool for both trackers and forms, our ', link('privacy widget', '/privacy-widget.html'), ' does that for a one-time ₹1,499.'); out.append(p);
  }
  if (pasted) out.append(el('p', "Pasted code shows less than a live check: we couldn't look inside Tag Manager or the site's own scripts for a consent banner."));
  say(''); out.focus();
}
const ERR = { address: 'That doesn\'t look like a public website address. Try something like example.in.', busy: 'That\'s a lot of checks in a short time. Wait a minute and try again.' };
$('f').addEventListener('submit', async (e) => {
  e.preventDefault(); const b = $('go'); b.disabled = true; out.replaceChildren(); say('Reading the site. This can take up to 30 seconds.');
  try {
    const r = await fetch(API + encodeURIComponent($('u').value.trim()), { signal: AbortSignal.timeout(60000) }).then((x) => x.json());
    if (r.ok) show(r, new URL(r.url).hostname.replace(/^www\./, ''));
    else { say(ERR[r.error] || "We couldn't read that site. It may be down, slow, or blocking automated checks. You can paste its code below instead."); if (!r.error) $('d').open = true; }
  } catch { say('The checker isn\'t responding. Try again in a minute, or paste the page code below.'); $('d').open = true; }
  b.disabled = false;
});
$('p').addEventListener('submit', (e) => {
  e.preventDefault(); const a = inspect($('h').value), findings = [];
  if (a.trackers.length && !a.cmp) findings.push('trackers');
  if (a.forms && !a.formConsent) findings.push('form');
  if (a.forms && !a.policy) findings.push('policy');
  show({ ...a, formPage: a.forms > 0, findings }, 'this page', true);
});
