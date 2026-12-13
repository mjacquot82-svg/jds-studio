// A manually verified preview result, not a live API call or a general rank.
const victorLair = Object.freeze({
  title: 'Mentioned in ChatGPT Search',
  date: 'Dec. 12, 2026',
  prompt: 'Where can I buy an engagement ring or get one custom designed in Walkerton, Ontario?',
  summary: 'One unbranded search named Victor Lair Jewellers as a local option and used the shop’s own website. The address and phone matched the official contact page.',
  source: 'https://victorlair.com/pages/contact-us',
});

export function aiVisibilityExample(raw) {
  if (typeof raw !== 'string') return null;
  const input = raw.trim();
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : 'https://' + input);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    return ['victorlair.com', 'www.victorlair.com'].includes(url.hostname) ? victorLair : null;
  } catch {
    return null;
  }
}
