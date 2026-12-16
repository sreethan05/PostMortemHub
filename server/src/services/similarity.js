import Incident from '../models/Incident.js';
export function tokenize(value = '') { return new Set(value.toLowerCase().match(/[a-z0-9]{3,}/g) || []); }
export function similarityScore(a, b) { const aa = tokenize(`${a.title} ${a.description} ${a.service}`); const bb = tokenize(`${b.title} ${b.description} ${b.service}`); if (!aa.size || !bb.size) return 0; let common = 0; for (const word of aa) if (bb.has(word)) common++; return common / new Set([...aa, ...bb]).size; }
export async function findSimilar(incident, limit = 3) { const resolved = await Incident.find({ status: 'Resolved', _id: { $ne: incident._id } }).lean(); return resolved.map(item => ({ incident: item, score: similarityScore(incident, item) })).filter(row => row.score > 0).sort((a,b) => b.score - a.score).slice(0, limit); }
