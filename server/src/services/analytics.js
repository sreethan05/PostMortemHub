const millisecondsPerHour = 3_600_000;

export function averageResolutionHours(incidents = []) {
  const durations = incidents
    .filter(
      (incident) =>
        incident.recordType === 'workspace' &&
        incident.status === 'Resolved' &&
        incident.resolvedAt,
    )
    .map((incident) => new Date(incident.resolvedAt) - new Date(incident.openedAt))
    .filter((duration) => Number.isFinite(duration) && duration >= 0);

  if (!durations.length) return 0;
  const average = durations.reduce((sum, duration) => sum + duration, 0) / durations.length;
  return Math.round((average / millisecondsPerHour) * 10) / 10;
}

function normalizeRootCause(value = '') {
  return String(value)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function repeatedRootCauseSummary(incidents = []) {
  const groups = new Map();

  for (const incident of incidents) {
    if (
      incident.recordType !== 'workspace' ||
      incident.status !== 'Resolved' ||
      !String(incident.service || '').trim() ||
      !String(incident.rootCause || '').trim()
    ) {
      continue;
    }

    const service = String(incident.service).trim().toLocaleLowerCase();
    const cause = normalizeRootCause(incident.rootCause);
    if (!cause) continue;
    const key = `${service}\u0000${cause}`;
    groups.set(key, (groups.get(key) || 0) + 1);
  }

  const repeatedGroups = [...groups.values()].filter((count) => count > 1);
  return {
    repeatRootCauses: repeatedGroups.length,
    incidentsWithRepeatRootCause: repeatedGroups.reduce((sum, count) => sum + count, 0),
  };
}
