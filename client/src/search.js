const removeWords = /\b(show|find|search|tell|me|about|any|all|the|our|my|incidents?|issues?|reports?|history|similar|previous|past|before|have|we|seen|what|are|with|for|please|fix(?:es)?|root|cause)\b/gi;

export function parseIncidentPrompt(value) {
  const text = String(value || '').trim();
  const severity = text.match(/\b(critical|high|medium|low)\b/i)?.[1];
  const status = text.match(/\b(open|investigating|mitigated|resolved)\b/i)?.[1];
  const query = text
    .replace(/\b(critical|high|medium|low|open|investigating|mitigated|resolved)\b/gi, ' ')
    .replace(removeWords, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return {
    query,
    severity: severity ? severity[0].toUpperCase() + severity.slice(1).toLowerCase() : '',
    status: status ? status[0].toUpperCase() + status.slice(1).toLowerCase() : '',
  };
}
