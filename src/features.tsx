import { FormEvent, useState } from 'react';

export const Sample = () => <em className="tag">Sample data</em>;

export const sample = {
  Link: [['Domain age', '12 days'], ['Registrar', 'Example Registrar Ltd'], ['Hosting', '192.0.2.44'], ['Reputation lists', '1 of 3 reports phishing']],
  Wallet: [['Network', 'Ethereum'], ['Balance', '2.418 ETH'], ['Received 14 Dec', '1.200 ETH'], ['Sent 17 Dec', '0.350 ETH']],
};

export const Rows = ({ rows }: { rows: string[][] }) =>
  <dl>{rows.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>;

function Copy({ text, label }: { text: string; label: string }) {
  const [msg, setMsg] = useState('');
  return <><button className="ghost" onClick={() => navigator.clipboard.writeText(text).then(() => setMsg('Copied'), () => setMsg('Copying is blocked here'))}>{label}</button> <span role="status">{msg}</span></>;
}

const note = `# example-donate.test (sample)

- Classification: Unverified lead
- Source: Sample source
- Related: [[192.0.2.44]], [[Sample campaign]]
`;

function Board() {
  const [items, setItems] = useState([
    ['Fake donation page copying a charity', 'Corroborated finding'],
    ['Wallet shared in a suspicious message', 'Unverified lead'],
  ]);
  const [title, setTitle] = useState('');
  function add(e: FormEvent) {
    e.preventDefault();
    if (title.trim()) { setItems([[title.trim(), 'Unverified lead'], ...items]); setTitle(''); }
  }
  return <>
    <h2>Shared findings <Sample /></h2>
    <form onSubmit={add}><input aria-label="Finding" value={title} onChange={e => setTitle(e.target.value)} placeholder="Describe a finding" /><button>Add finding</button></form>
    <p className="note">Demo only: findings stay on this screen and are not shared or saved.</p>
    <Rows rows={items} />
  </>;
}

function Contact() {
  const [done, setDone] = useState(false);
  return <>
    <p>Email: hello@example.org <Sample /></p>
    <form className="stack" onSubmit={e => { e.preventDefault(); setDone(true); }}>
      <input required aria-label="Name" placeholder="Your name" />
      <input required type="email" aria-label="Email" placeholder="Your email" />
      <textarea required aria-label="Message" placeholder="Your message" rows={4} />
      <button>Send message</button>
    </form>
    {done && <p role="status">Demo form: your message was not sent.</p>}
  </>;
}

export function Feature({ route }: { route: string }) {
  if (route === 'osint') return <><h2>Case NT-SAMPLE-001 <Sample /></h2><Rows rows={[
    ['Domain registered 12 days ago', 'Verified observation'], ['Page reported by two sources', 'Corroborated finding'],
    ['Same hosting as another campaign', 'Analytical inference'], ['Message forwarded by a user', 'Unverified lead']]} /></>;
  if (route === 'obsidian') return <><h2>Note export <Sample /></h2><pre>{note}</pre><Copy text={note} label="Copy Markdown" /></>;
  if (route === 'methodology') return <><h2>Workflow</h2><ol><li>Collect from a lawful public source.</li><li>Record the source and retrieval time.</li><li>Verify against independent sources.</li><li>Classify and analyse.</li><li>Have a person review before sharing.</li></ol></>;
  if (route === 'collaboration') return <Board />;
  if (route === 'contact') return <Contact />;
  if (route === 'careers') return <><h2>Volunteer roles <Sample /></h2><Rows rows={[['Security researcher', 'Remote, part time'], ['Front-end contributor', 'Remote, part time'], ['Translator', 'Remote, flexible']]} /></>;
  if (route === 'media') return <><h2>Accounts <Sample /></h2><Rows rows={[['X', 'Handle to be added'], ['LinkedIn', 'Page to be added'], ['GitHub', 'Repository to be added']]} /></>;
  return null;
}
