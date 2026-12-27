// Published as /kb.txt at build time; the chat proxy reads it, so the bot always matches the live site.
import profile from '../data/profile.json';
import projects from '../data/projects.json';
import experience from '../data/experience.json';
import certifications from '../data/certifications.json';
import awards from '../data/awards.json';
import { buildKnowledge } from '../scripts/knowledge.js';

export const GET = () => new Response(buildKnowledge({ profile, projects, experience, certifications, awards }), {
  headers: { 'content-type': 'text/plain; charset=utf-8' },
});
