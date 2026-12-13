# JDS Website & AI Search: preview and release checks

This candidate adds the website checker and three packages to the existing
JDS homepage. It does not change the contact form, the Dec. 10 AEO engine,
email settings, or production.

The free preview checks the HTTPS homepage and reports broad signals only.
It uses no AI API, no lead capture, and no mail. AI-answer checks are performed
as part of the paid audit, separately from the automated website preview.
Prices are not published until scope and price are agreed.

Verified locally: production build, lint, all ten Node tests, and browser UI
with representative simulated responses at 390px and 1360px. This environment
could open the public JDS site through normal web access, but the checker's
direct DNS resolution for the live domain could not complete here.

Before publishing, test the exact code on the hosting platform in a non-live
deploy: try JDS and a second authorized public domain, verify real HTTP
results and the rate limit, confirm hosting/network behavior, and use the
official rollback facility if the homepage or existing contact path regresses.
Do not disable network safeguards to make the preview work.

The draft preview only checks JDS, Townsy and the owner-supplied Victor Lair example, including redirect destinations.
It is not the launch version. Keep this PR unmerged. General public input
requires a separate rollout decision and validation of resource and abuse
limits beyond the restricted preview.

The preview reports only the count of five passed homepage checks and never
assigns a score to an unverifiable homepage. It is not an AI visibility test.

On Dec. 12, 2026 (Toronto), a fresh signed-out ChatGPT Search had a real,
unbranded engagement-ring question. The answer named Victor Lair Jewellers,
linked the official site and used the address and phone confirmed on its
contact page. The test result is saved and dated for that exact example.
It is not rerun on page visits, is not a rank or wider visibility claim,
and is never copied to other domains. No provider key or spend was added.

## Public pilot
The homepage and AI checks are separate. The first public pilot supports three
fixed domains. The public Canner route accepts one fixed buyer question per
supported domain, not visitor-provided prompt text. It returns a fresh or
explicitly cached result, or the older labelled example where available.
Canner is the only holder of the OpenAI key. No AI hit is a ranking or a score.

Release order: verify the Canner SQL guard and fresh/cached behavior first,
then verify the real Netlify deploy preview and publish the JDS commit.
For immediate rollback, restore the previous Netlify deployment. Independently,
the Canner endpoint can be disabled with JDS_VISIBILITY_DISABLED=1 and a
redeploy or by restoring the predecessor release. Keep saved data intact.
