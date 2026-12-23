export const nav = [
  ['osint', 'OSINT (Accessible intelligence)', 'OSINT'], ['suspicious-link', 'Suspicious link'],
  ['blockchain', 'Blockchain transparency'], ['obsidian', 'Obsidian'],
  ['methodology', 'Methodology'], ['collaboration', 'Collaboration'],
];
export const foot = [['info', 'Info'], ['contact', 'Contact'], ['careers', 'Careers'], ['media', 'Media handles'], ['team', 'Team']];
export const pages: Record<string, [string, string[]]> = {
  osint: ['OSINT (Accessible intelligence)', ['Nanotrail helps you find and organise relevant public information, with the source and retrieval time kept beside each finding.']],
  'suspicious-link': ['Suspicious link', ["Identify, analyse and assess potentially malicious links before you interact with them.", "Nanotrail explains what it finds in plain words, to help you avoid phishing, financial fraud, identity theft and other online threats. A result never guarantees that a link is safe."]],
  blockchain: ['Blockchain transparency', ["Make blockchain activity understandable, so you can independently examine on-chain activity, trace digital assets and spot potential financial threats.", "Public blockchain data should be accessible, understandable and independently verifiable without compromising privacy or misrepresenting who owns a wallet."]],
  obsidian: ['Obsidian', ["Obsidian is a note-taking and knowledge-management tool for organising research, connecting information, building knowledge graphs and keeping a personal research database.", "After a check, copy the result as a note and paste it into Obsidian."]],
  methodology: ['Methodology', ["Standard procedures for collecting, examining, verifying, analysing and documenting intelligence.", "They help keep investigations consistent, reproducible and evidence-based."]],
  collaboration: ['Collaboration', ["An open ecosystem where researchers, investigators, cybersecurity professionals, blockchain analysts, organisations and public-interest institutions work together.", "Contribute knowledge, share verified findings and understand digital threats together."]],
  info: ['About Nanotrail', ['An open-source digital investigation and evidence tool for human rights defenders, journalists and activists. Nanotrail is not yet a registered entity.']],
  contact: ['Contact', ['Questions, corrections and security reports.']],
  careers: ['Volunteer and contribute', ['There are no paid openings at present.']],
  media: ['Media handles', ['Where to follow Nanotrail.']],
  team: ['Team', ['Soji Waliu, Founder and Project Lead.', 'Bienvenu Gbeti, Co-founder and Research Director.']],
};
