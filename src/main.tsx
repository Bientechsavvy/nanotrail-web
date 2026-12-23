import { FormEvent, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { check, live, Result } from './check';
import { nav, foot, pages } from './pages';
import { Feature } from './features';
import './styles.css';

const cards = [
  ['suspicious-link', 'Suspicious link', 'Spot warning signs before you click.'],
  ['blockchain', 'Blockchain transparency', 'Understand public wallet activity without guessing who owns it.'],
  ['osint', 'Accessible intelligence', 'Organise public information with its source.'],
  ['collaboration', 'Collaboration', 'Share findings and verify them together.'],
];

function Home({ title = true }) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setResult(null); setCopied('');
    try { setResult(await check(input)); }
    catch (err) { setError((err as Error).message === 'bad' ? 'That is not a link or an Ethereum address. Try something like example.org.' : 'The check service did not respond. Nothing was checked. Please try again.'); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(JSON.stringify(result, null, 2)); setCopied('Record copied'); }
    catch { setCopied('Copying is blocked in this browser'); }
  }
  async function copyNote() {
    if (!result) return;
    const text = [`# ${result.ref}`, '', `Checked: \`${result.value}\``, `Result: ${result.status}`, `Time: ${result.time}`, `SHA-256: ${result.hash}`, '', ...result.findings.map(f => `- ${f.title} (source: [[${f.source}]])`)].join('\n');
    try { await navigator.clipboard.writeText(text); setCopied('Note copied'); } catch { setCopied('Copying is blocked in this browser'); }
  }
  const form = <>
    <form onSubmit={submit}>
      <label className="sr" htmlFor="q">Link or wallet address</label>
      <input id="q" value={input} onChange={e => setInput(e.target.value)} placeholder="Paste a link or wallet address" autoComplete="off" spellCheck={false} />
      <button>Check</button>
    </form>
    <p className="note">{live ? 'What you enter is sent to our server and public security sources. Do not paste links containing passwords or personal data.' : 'Preview: only the address text is examined, in your browser. Public sources are not connected here.'}</p>
  </>;
  return <>
    {title ? <section className="hero"><h1>Nanotrail</h1>
      <p className="tagline">Open intelligence. Verifiable evidence.</p>
      <p className="lead">Check a suspicious link or wallet address before you trust it, and keep a record of what you found.</p>{form}</section> : <div className="embed">{form}</div>}
    <div className={title ? 'wrap' : ''}>
    {error && <p className="error" role="alert">{error}</p>}
    {result && <section className={`result ${result.level}`} aria-live="polite">
      <h2>{result.status}</h2><p className="summary">{result.summary}</p>
      <h3>What to do now</h3><ul>{result.advice.map(x => <li key={x}>{x}</li>)}</ul>
      <h3>What we looked at, in plain words</h3>
      <ol className="trail">{result.findings.map((f, i) => <li key={i} className={f.checked ? '' : 'off'}><b>{f.title}</b><span className="break">{f.meaning}</span><span>Source: {f.source}</span></li>)}</ol>
      <details><summary>Evidence record {result.ref}</summary><p className="break">{result.time}<br />SHA-256 {result.hash}</p></details>
      <button className="ghost" onClick={copy}>Copy record</button> <button className="ghost" onClick={copyNote}>Copy Obsidian note</button> <span role="status">{copied}</span>
    </section>}
    {title && <>
      <h2 className="heading">What you can do</h2>
      <div className="cards">{cards.map(([id, name, text]) => <a key={id} href={`#${id}`}><h3>{name}</h3><p>{text}</p></a>)}</div>
      <h2 className="heading">How a check works</h2>
      <ol className="steps">
        <li><h3>Paste</h3><p>Enter a link or wallet address. The link is never opened.</p></li>
        <li><h3>Review</h3><p>Read each finding and whether it was really checked.</p></li>
        <li><h3>Record</h3><p>Copy an evidence record with its time and SHA-256 hash.</p></li>
      </ol>
    </>}
    </div>
  </>;
}

function App() {
  const read = () => location.hash.slice(1);
  const [route, setRoute] = useState(read);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => { setRoute(read()); setOpen(false); window.scrollTo(0, 0); };
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on);
  }, []);
  const page = pages[route];
  return <>
    <header>
      <button className="menu" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /><i /></button>
      <a className="brand" href="#home"><svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M6 22 12 10l10-4" fill="none" stroke="currentColor" strokeWidth="2.5"/><circle cx="6" cy="22" r="4"/><circle cx="12" cy="10" r="3"/><circle cx="22" cy="6" r="4"/></svg>Nanotrail</a>
      <nav className={open ? 'open' : ''} aria-label="Main"><ol>{nav.map(([id, full, short]) =>
        <li key={id}><a href={`#${id}`} aria-current={route === id ? 'page' : undefined}>
          <span className="full">{full}</span><span className="short">{short ?? full}</span></a></li>)}</ol></nav>
    </header>
    <main>{page ? <article><section className="pagehead"><h1>{page[0]}</h1><p>{page[1][0]}</p></section>
      <div className="wrap">{page[1].slice(1).map(p => <p key={p}>{p}</p>)}
        {(route === 'suspicious-link' || route === 'blockchain') && <Home key={route} title={false} />}
        <Feature route={route} />
        <p><a href="#home">Back to home</a></p></div></article> : <Home />}</main>
    <footer>
      <ul>{foot.map(([id, name]) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul>
      <p><b>Caution</b> Complete security and privacy reviews before handling high-risk investigations.</p>
      <button className="top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
    </footer>
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
