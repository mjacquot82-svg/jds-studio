import React, { useState } from 'react';

const tiers = [
  { name: 'Business Info Cleanup', copy: 'Get your contact details, hours and key public listings straight. I confirm what’s correct with you, make the agreed updates and check what’s live.' },
  { name: 'Website & AI Visibility Audit', copy: 'Get a private report on website health, public listings and the AI answers customers see for a few real questions. It includes evidence and a prioritized fix list.' },
  { name: 'Audit, Fix & Recheck', copy: 'I do the audit, make the changes we agree on and repeat the checks so you can see what changed. You keep control of your accounts.' },
];

export default function SearchVisibility() {
  const [website, setWebsite] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  async function runCheck(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch('/api/website-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ website }),
        signal: AbortSignal.timeout(9000),
      });
      if (response.status === 429) {
        setResult({ error: 'Too many checks just now. Give it a minute and try again.' });
      } else if (!response.ok && response.status !== 400) {
        throw Error('unavailable');
      } else {
        setResult(await response.json());
      }
    } catch {
      setResult({ error: 'The checker isn’t available right now. Try again in a moment.' });
    } finally {
      setBusy(false);
    }
  }
  return (
    <section id="website-check" className="visibility-section section-shell">
      <div className="visibility-intro">
        <p className="eyebrow"><span className="small-dot" /> Website health &amp; AI search</p>
        <h2>Can customers find the right information about your business?</h2>
        <p>Someone looking for a local business might ask an AI assistant who serves their town, what you offer, or how to reach you. Clear information on your website and public listings helps people check those answers. A mention in any particular AI answer is never guaranteed.</p>
        <a className="text-link" href="https://developers.google.com/search/docs/fundamentals/ai-optimization-guide">Read Google’s guidance on AI search <span aria-hidden="true">↗</span></a>
      </div>
      <div className="visibility-check">
        <h3>Free website check</h3>
        <p id="website-check-help">A quick look at whether your homepage loads securely and includes basic search information. No account or email required.</p>
        <p className="visibility-scope"><strong>Test version:</strong> Try jdsstudio.ca or townsy.ca.</p>
        <form className="visibility-form" onSubmit={runCheck}>
          <label htmlFor="jds-check-input">Your website address</label>
          <div>
            <input id="jds-check-input" type="text" inputMode="url" autoComplete="url" placeholder="yourbusiness.ca" maxLength={2048} required value={website} onChange={event => { setWebsite(event.target.value); if (!busy) setResult(null); }} disabled={busy} aria-describedby="website-check-help" />
            <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Checking…' : 'Check my website'}</button>
          </div>
        </form>
        <div className="visibility-result" role="status">
          {result?.error && <p>{result.error}</p>}
          {result?.status === 'reached' && <p><strong>Homepage reached over HTTPS.</strong> {result.basics === 'present' ? 'Basic search information was found.' : result.basics === 'review' ? 'The homepage’s search information could use a closer look.' : 'Search information could not be checked.'}</p>}
          {result?.status === 'not-checked' && <p><strong>Couldn’t verify this homepage.</strong> The site may be blocking automated checks. This does not mean your site is down.</p>}
        </div>
        <p className="visibility-scope">This preview doesn’t test listings, contact forms or AI answers. Those are part of the paid review.</p>
      </div>
      <div className="visibility-tiers">
        {tiers.map((tier, index) => <article key={tier.name}>
          <p className="eyebrow">0{index + 1}</p><h3>{tier.name}</h3><p>{tier.copy}</p>
        </article>)}
      </div>
      <p className="visibility-next">We agree on the scope and price before work starts. <a className="text-link" href="#contact">Talk to Marc <span aria-hidden="true">↗</span></a></p>
    </section>
  );
}
