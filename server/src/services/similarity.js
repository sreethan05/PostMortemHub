import Incident from '../models/Incident.js';

const ignoredWords = new Set(
  'about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves incident incidents service services system systems problem problems issue issues report reports outage outages failure failures affected customer customers user users request requests error errors production'.split(' '),
);

export const minimumRelatedScore = 0.08;
export const maximumSimilarityCandidates = 500;

export function isEligibleRelatedMatch(evidence) {
  return Number(evidence?.score) >= minimumRelatedScore;
}

export function tokenize(value = '') {
  return new Set(
    (String(value).toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(
      (word) => !ignoredWords.has(word),
    ),
  );
}

function searchableText(incident = {}) {
  return [
    incident.title,
    incident.description,
    incident.rootCause,
    incident.contributingFactors,
    incident.fix,
  ]
    .filter(Boolean)
    .join(' ');
}

function normalizedService(value = '') {
  return String(value).trim().toLocaleLowerCase();
}

export function similarityEvidence(a, b) {
  const aTokens = tokenize(searchableText(a));
  const bTokens = tokenize(searchableText(b));
  const sharedTerms = [...aTokens].filter((word) => bTokens.has(word)).sort();
  const unionSize = new Set([...aTokens, ...bTokens]).size;
  const sameService = Boolean(
    normalizedService(a.service) && normalizedService(a.service) === normalizedService(b.service),
  );

  if (sharedTerms.length < 2 || unionSize === 0) {
    return { score: 0, sharedTerms: [], sameService, reasons: [] };
  }

  const score = Math.min(1, sharedTerms.length / unionSize + (sameService ? 0.15 : 0));
  const reasons = [];
  if (sameService) reasons.push(`Same service: ${String(a.service).trim()}`);

  const symptomTokens = tokenize(`${a.title || ''} ${a.description || ''}`);
  const priorSolutionTokens = tokenize(`${b.rootCause || ''} ${b.fix || ''}`);
  const solutionTerms = sharedTerms.filter(
    (word) => symptomTokens.has(word) && priorSolutionTokens.has(word),
  );
  const symptomTerms = sharedTerms.filter((word) => symptomTokens.has(word));

  if (symptomTerms.length) reasons.push(`Shared symptoms: ${symptomTerms.slice(0, 5).join(', ')}`);
  if (solutionTerms.length) {
    reasons.push(`Past cause or fix mentions: ${solutionTerms.slice(0, 5).join(', ')}`);
  }

  return { score, sharedTerms, sameService, reasons };
}

export function similarityScore(a, b) {
  return similarityEvidence(a, b).score;
}

export async function findSimilar(incident, limit = 3) {
  const filter = { status: 'Resolved' };
  if (incident._id) filter._id = { $ne: incident._id };

  const resolved = await Incident.find(filter)
    .sort({ resolvedAt: -1 })
    .limit(maximumSimilarityCandidates)
    .lean();

  return resolved
    .map((item) => ({ incident: item, ...similarityEvidence(incident, item) }))
    .filter(isEligibleRelatedMatch)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
