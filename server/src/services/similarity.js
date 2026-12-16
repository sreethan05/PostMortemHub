import Incident from '../models/Incident.js';
const ignoredWords = new Set('about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves incident incidents service services system systems problem problems issue issues report reports outage outages failure failures affected customer customers user users request requests error errors production'.split(' '));

export function tokenize(value = '') {
  return new Set((value.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter((word) => !ignoredWords.has(word)));
}

export function similarityScore(a, b) {
  const aa = tokenize(`${a.title} ${a.description} ${a.service}`);
  const bb = tokenize(`${b.title} ${b.description} ${b.service}`);
  if (!aa.size || !bb.size) return 0;
  const common = [...aa].filter((word) => bb.has(word)).length;
  if (common < 2) return 0;
  return common / new Set([...aa, ...bb]).size;
}
export async function findSimilar(incident, limit = 3) { const resolved = await Incident.find({ status: 'Resolved', _id: { $ne: incident._id } }).lean(); return resolved.map(item => ({ incident: item, score: similarityScore(incident, item) })).filter(row => row.score > 0).sort((a,b) => b.score - a.score).slice(0, limit); }
