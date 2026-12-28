// Builds the only text the chatbot may answer from. Everything here is already public on the site.
export function buildKnowledge({ profile, projects, experience, certifications, awards }) {
  const out = [];
  const add = (title, lines) => out.push(`## ${title}\n${lines.filter(Boolean).join('\n')}`);
  add('Profile', [
    `${profile.name}. ${profile.headline}. ${profile.status}`,
    profile.about,
    `Spoken languages: ${profile.languages.join(', ')}`,
    `Contact: ${profile.contact.email}, ${profile.contact.linkedin}, ${profile.contact.github}`,
  ]);
  add('Skills', [
    ...profile.skills.map((s) => `${s.group}: ${s.items.join(', ')}`),
    `Also listed on the CV: ${profile.cvSkills.join(', ')}`,
  ]);
  add('Education and path', profile.timeline.map((t) => `- ${t.when}: ${t.what}. ${t.note}`.trim()));
  add('Internships', experience.map((x) => `- ${x.role}, ${x.org} (${x.when}). ${x.summary || 'No further details published.'}`));
  add('Awards', awards.map((a) => `- ${a.title}, ${a.event} (${a.organisers}, ${a.when}). Team project ${a.project}: ${a.summary}`));
  add('Projects', projects.map((p) => [
    `### ${p.title}`,
    `${p.context}.${p.status ? ` Status: ${p.status}; the points below are its scope, not results.` : ''} ${p.pitch}`,
    p.role && `Role: ${p.role}`,
    p.stack.length > 0 && `Stack: ${p.stack.join(', ')}`,
    ...p.did.map((d) => `- ${d}`),
    p.result && `Result: ${p.result.finding} ${p.result.axis}: ${p.result.rows.map((r) => `${r.label} ${r.value} (95% interval ${r.low} to ${r.high})`).join(', ')}. ${p.result.note}`,
    p.note && `Note: ${p.note}`,
  ].filter(Boolean).join('\n')));
  add('Smaller projects', profile.moreWork.map((m) => `- ${m}`));
  add('Certifications', certifications.map((c) => `- ${c.issuer}: ${c.title}`));
  return out.join('\n\n');
}
