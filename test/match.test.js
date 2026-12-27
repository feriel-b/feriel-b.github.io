import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findSkills, buildEvidence, matchJob } from '../src/scripts/match.js';
import { buildKnowledge } from '../src/scripts/knowledge.js';

const load = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url)));
const data = Object.fromEntries(['profile', 'projects', 'experience', 'certifications', 'awards'].map((n) => [n, load(n)]));

test('short and ambiguous names only match as skills', () => {
  assert.deepEqual(findSkills('Our R&D team. Acme SAS au capital de 10 000 euros. We excel. Go further. Rusty.'), []);
  assert.deepEqual(findSkills("L'équipe R&D de Société Dupont SAS recrute"), []);
  assert.deepEqual(findSkills('Python, R, SAS'), ['Python', 'R', 'SAS']);
  assert.deepEqual(findSkills('Maîtrise de R et SAS'), ['R', 'SAS']);
  assert.deepEqual(findSkills('JavaScript'), ['JavaScript']);
  assert.deepEqual(findSkills('C# and C++'), ['C/C++', 'C#']);
  assert.deepEqual(findSkills('tableau de bord'), []);
});

test('French wording works', () => {
  assert.deepEqual(findSkills('Apprentissage automatique, IA générative, intégration continue, anglais courant'),
    ['Machine learning', 'Generative AI', 'CI/CD', 'English']);
});

test('splits a job into shown, listed and missing skills', () => {
  const r = matchJob('RAG with Python, Kubernetes, Airflow', buildEvidence(data));
  assert.deepEqual(r.strong.map((s) => s.name), ['Python', 'RAG']);
  assert.deepEqual(r.listed.map((s) => s.name), ['Kubernetes']);
  assert.deepEqual(r.gaps, ['Airflow']);
  assert.equal(r.total, 4);
});

test('knowledge base covers every project and leaks no phone number or CV-only metric', () => {
  const kb = buildKnowledge(data);
  data.projects.forEach((p) => assert.ok(kb.includes(p.title)));
  assert.doesNotMatch(kb, /\+\d{2,3}[\s\d]{7,}|500K|92 ?%|undefined/);
});
