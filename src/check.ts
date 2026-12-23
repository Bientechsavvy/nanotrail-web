export type Finding = { title: string; meaning: string; source: string; level: string; checked: boolean };
export type Result = { ref: string; status: string; level: string; summary: string; advice: string[]; findings: Finding[]; kind: string; value: string; time: string; hash: string };
const API = import.meta.env.VITE_API_URL as string | undefined;
export const live = Boolean(API);

export async function check(input: string): Promise<Result> {
  const value = input.trim();
  const wallet = /^0x[0-9a-fA-F]{40}$/.test(value);
  let host = '';
  if (!wallet) {
    try { host = new URL(value.includes('://') ? value : `https://${value}`).hostname; } catch { throw new Error('bad'); }
    if (!host.includes('.') || /\s/.test(value)) throw new Error('bad');
  }
  if (API) {
    const r = await fetch(`${API}/api/check`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ value }) });
    if (!r.ok) throw new Error(r.status === 422 ? 'bad' : 'down');
    return r.json();
  }
  // Preview mode: only the address text is examined, in the browser.
  const findings: Finding[] = [];
  const add = (title: string, meaning: string) => findings.push({ title, meaning, source: 'Address text', level: 'caution', checked: true });
  if (/^http:\/\//i.test(value)) add('The connection is not encrypted', 'Others on the network could read or change what you send.');
  if (/^[\d.]+$/.test(host)) add('Numbers instead of a name', 'Real organisations normally use a name, not a string of numbers.');
  if (host.includes('xn--')) add('Look-alike letters possible', 'A fake name may look like a real one.');
  if (!wallet && /^([a-z]+:\/\/)?[^/?#]*@/i.test(value)) add('Misleading @ sign', 'The real destination is what comes after the @ sign.');
  const warn = findings.length > 0;
  findings.push({ title: 'Public sources: not checked', meaning: 'This preview is not connected to the Nanotrail server.', source: 'None', level: 'info', checked: false });
  const time = new Date().toISOString();
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify({ value, time, findings })));
  const hash = [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
  return { kind: wallet ? 'Wallet' : 'Link', value, time, hash, findings, ref: `NT-${hash.slice(0, 6).toUpperCase()}`,
    level: warn ? 'caution' : 'unknown', status: wallet ? 'Wallet address recognised' : warn ? 'Be careful' : 'Not enough checked to judge',
    summary: warn ? 'The address has warning signs. They do not prove it is a scam.' : 'This does not mean it is safe.',
    advice: ['Do not enter passwords or send money until you have confirmed it through a channel you trust.'] };
}
