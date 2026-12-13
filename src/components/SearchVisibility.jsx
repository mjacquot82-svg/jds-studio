import React, { useState } from 'react';
import { aiVisibilityExample } from '../data/aiVisibilityExamples.js';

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
        const check = await response.json();
        setResult({ ...check, aiExample: check.status === 'reached' ? aiVisibilityExample(website) : null });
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
        <p id="website-check-help">See your homepage score and an AI search spot-check when a verified example is available. No account or email required.</p>
        <p className="visibility-scope"><strong>Test version:</strong> Try jdsstudio.ca, townsy.ca or victorlair.com.</p>
        <form className="visibility-form" onSubmit={runCheck}>
          <label htmlFor="jds-check-input">Your website address</label>
          <div>
            <input id="jds-check-input" type="text" inputMode="url" autoComplete="url" placeholder="yourbusiness.ca" maxLength={2048} required value={website} onChange={event => { setWebsite(event.target.value); if (!busy) setResult(null); }} disabled={busy} aria-describedby="website-check-help" />
            <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Checking…' : 'Check my website'}</button>
          </div>
        </form>
        {result && <div className="visibility-result" role="status">
          {result.error && <p>{result.error}</p>}
          {result.status === 'reached' && result.score && <div className="visibility-score">
            <p className="eyebrow">Homepage check</p>
            <p className="visibility-score-number"><strong>{result.score.passed} / {result.score.total}</strong> checks passed</p>
            {result.score.passed < result.score.total ? <>
              <p><strong>Worth a closer look.</strong> One or more homepage basics need attention. Marc can confirm what’s worth fixing first and check whether your listings and AI answers tell the same story.</p>
              <a className="button button-primary" href="#contact">Ask Marc what to fix first</a>
            </> : <>
              <p><strong>The basics look good.</strong> This check can’t tell you whether AI names your business, gets your details right, or sends customers to the right place.</p>
              <a className="button button-primary" href="#contact">Ask Marc for an AI visibility review</a>
            </>}
          </div>}
          {result.status === 'reached' && <div className="visibility-ai">
            <p className="eyebrow">AI visibility spot-check</p>
            {result.aiExample ? <>
              <p><strong>{result.aiExample.title}.</strong> {result.aiExample.summary}</p>
              <p><strong>Question tested:</strong> {result.aiExample.prompt}</p>
              <p>Saved result from {result.aiExample.date}. One question, one AI platform. A new AI search isn’t run on refresh. <a href={result.aiExample.source}>Official business details</a>.</p>
            </> : <p><strong>Not run in this preview.</strong> A homepage score doesn’t say whether AI recommends this business.</p>}
          </div>}
          {result.status === 'reached' && !result.score && <p><strong>No score available.</strong> The homepage loaded, but we couldn’t read enough information to score it. <a href="#contact">Ask Marc to review it</a>.</p>}
          {result.status === 'not-checked' && <p><strong>No score available.</strong> We couldn’t verify this homepage. It may block automated checks, so this doesn’t mean your site is down. <a href="#contact">Ask Marc to review it</a>.</p>}
        </div>}
        <p className="visibility-scope">This score covers five homepage basics: HTTPS, title, description, mobile setup and visible indexing instructions. The AI result is separate. The preview doesn’t show the detailed repair list.</p>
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
