/** What a visitor's browser is asked to do on a site, from its HTML only. Reports only what the code shows. */
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; ST2-SiteCheck/1.0; +https://swarajt2.github.io/privacy-widget.html)' };
const TOOLS = [['Google Analytics or Tag Manager', /googletagmanager\.com\/(gtag|gtm)|google-analytics\.com\/(analytics|ga)\.js/i], ['Meta Pixel', /connect\.facebook\.net\/[^"']*fbevents\.js/i], ['Microsoft Clarity', /clarity\.ms\/tag/i], ['Hotjar', /static\.hotjar\.com/i]];
const CMP = /cookieyes|cookiebot|onetrust|cookielaw|cookie-?law-?info|complianz|cmplz|iubenda|termly|osano|usercentrics|didomi|quantcast|consentmanager|consent-?manager|cookie-?(consent|notice|banner|bar|policy-?popup)|gdpr|dpdp|moove|real-cookie|borlabs|st2-privacy|consent_mode|['"]consent['"]\s*,\s*['"]default/i;
const NOTICE = /privacy (notice|policy|statement)[^.]{0,40}(appl|agree|accept)|(uses?|using|process|handle|collect|store)s? your (details|data|information|email)|(details|data|information|email|number)[^.]{0,40}\b(is|are|will be) (only |securely )?(used|stored|processed|shared)|by (submitting|signing up|subscribing|clicking|continuing)|you (agree|consent)/i;
export async function get(url, ms = 12000, fetch = globalThis.fetch) {
  try {
    const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(ms) });
    if (!r.ok || !/html/i.test(r.headers.get('content-type') || '')) return null;
    return { html: (await r.text()).slice(0, 2_000_000), url: r.url };
  } catch { return null; }
}
export function inspect(html) {
  html = html.replace(/\s*=\s*(["'])/g, '=$1'); // href = "x" is valid HTML
  const live = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<noscript\b[\s\S]*?<\/noscript>/gi, '').replace(/<script\b[^>]*type=["']text\/plain["'][\s\S]*?<\/script>/gi, '');
  const forms = [...live.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)].filter(([, a, b]) => !/role=["']search["']/i.test(a) && !/type=["']password["']/i.test(b)
    && [...b.matchAll(/<input\b[^>]*>/gi)].some(([i]) => !/type=["']hidden["']/i.test(i) && (/type=["'](email|tel)["']/i.test(i) || /name=["'][^"']*(e-?mail|phone|mobile)/i.test(i))));
  // Notices are often placed just after the form, so read the visible words that follow it too.
  const after = forms.some((m) => NOTICE.test(live.slice(m.index + m[0].length, m.index + m[0].length + 6000).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300)));
  const enquiry = forms.some(([, , b]) => /<textarea/i.test(b.replace(/<textarea\b[^>]*(honeypot|_hp_|g-recaptcha)[^>]*>/gi, '')) || (/type=["']tel["']|name=["'][^"']*(phone|mobile)/i.test(b) && /name=["'][^"']*name/i.test(b)));
  return {
    enquiry,
    trackers: TOOLS.filter(([, re]) => re.test(live)).map(([n]) => n), cmp: CMP.test(html), forms: forms.length,
    formConsent: forms.some(([, , b]) => /type=["']checkbox["'][\s\S]{0,600}(agree|accept|consent|privacy|terms)|(agree|accept|consent|privacy|terms)[\s\S]{0,600}type=["']checkbox["']/i.test(b) || /privacy/i.test(b) || NOTICE.test(b.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '))) || after,
    policy: /privacy|data[ -]protection/i.test(live), // conservative: any mention counts, so we never claim one is missing when it isn't
  };
}
/** opts.fetch lets the hosted checker supply a guarded, size-limited fetch. */
export async function checkSite(url, { fetch = globalThis.fetch } = {}) {
  const home = await get(url, 12000, fetch);
  if (!home || home.html.length < 500) return { ok: false };
  const a = inspect(home.html);
  let formPage = a.forms ? home.url : null, f = a;
  if (!a.forms) {
    const m = [...home.html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)].map((x) => x[1]).find((h) => /contact|enquir|inquir|quote/i.test(h) && !/^(mailto|tel|javascript|whatsapp)/i.test(h));
    try { const u = m && new URL(m, home.url); if (u && u.host === new URL(home.url).host) { const p = await get(u.href, 9000, fetch); if (p) { f = inspect(p.html); if (f.forms) formPage = p.url; } } } catch {}
  }
  // A consent banner can be loaded from inside a Google Tag Manager container, so look there before saying there isn't one.
  let inGtm = false;
  if (a.trackers.length && !a.cmp && !f.cmp) {
    const ids = [...new Set(home.html.match(/\bGTM-[A-Z0-9]{4,10}\b/g) || [])].slice(0, 3);
    const got = await Promise.all(ids.map((id) => fetch(`https://www.googletagmanager.com/gtm.js?id=${id}`, { headers: UA, signal: AbortSignal.timeout(9000) }).then((r) => (r.ok ? r.text() : '')).catch(() => 'cookieyes')));
    inGtm = got.some((t) => /cookieyes|cookiebot|onetrust|cookielaw|complianz|iubenda|termly|osano|usercentrics|didomi|consentmanager|cookie-?consent|cookie-?banner/i.test(t)); // unreachable counts as "might have one"
  }
  // Or built by one of the site's own script files.
  let inJs = false;
  if (a.trackers.length && !a.cmp && !f.cmp && !inGtm) {
    const host = (h) => h.replace(/^www\./, '');
    const own = [...home.html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((m) => { try { return new URL(m[1], home.url); } catch { return null; } })
      .filter((u) => u && host(u.host) === host(new URL(home.url).host) && !/jquery|bootstrap|swiper|slick|owl\.|elementor|wp-includes/i.test(u.pathname));
    const js = await Promise.all([...new Set(own.map((u) => u.href))].slice(0, 15).map((u) => fetch(u, { headers: UA, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : '')).catch(() => '')));
    inJs = own.some((u) => /cookie-?(policy|consent|notice|banner|bar)/i.test(u.pathname)) || js.some((t) => /cookie[-_ ]?(consent|banner|notice|popup)|(accept|allow|reject|decline)[-_ ]?(all)?[-_ ]?cookies|we use cookies/i.test(t.slice(0, 1_500_000)));
  }
  const cmp = a.cmp || f.cmp || inGtm || inJs, findings = [];
  let policy = a.policy || f.policy;
  // A policy page can exist without a link we can see. If one is there, say nothing.
  if (formPage && !policy) {
    const got = await Promise.all(['privacy-policy', 'privacy', 'privacy-policy.html', 'privacy-policy.php'].map((p) => get(new URL(`/${p}`, home.url).href, 8000, fetch)));
    policy = got.some((p) => p && (p.html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').match(/privacy/gi) || []).length >= 3);
  }
  if (a.trackers.length && !cmp) findings.push({ id: 'trackers', text: `${a.trackers.join(' and ')} ${a.trackers.length > 1 ? 'are' : 'is'} set to load for every visitor, and I couldn't see a way to say no first` });
  if (formPage && !f.formConsent) findings.push({ id: 'form', text: f.enquiry ? 'the enquiry form asks for contact details, and I couldn\'t see a privacy notice or consent box beside it' : 'the sign-up form asks for contact details, and I couldn\'t see a privacy notice or consent box beside it' });
  if (formPage && !policy) findings.push({ id: 'policy', text: "I couldn't find a link to a privacy policy" });
  return { ok: true, url: home.url, formPage, trackers: a.trackers, cmp, policy, findings };
}
if (globalThis.process?.argv?.[1]?.endsWith('privacy_check.mjs')) console.log(JSON.stringify(await checkSite(process.argv[2]), null, 1));
