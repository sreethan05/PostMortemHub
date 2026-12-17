export function normalizeImportedResolution(item, recordNumber = 1) {
  const status = item.status || 'Resolved';
  if (!['Open', 'Investigating', 'Mitigated', 'Resolved'].includes(status)) {
    throw new Error(`Record ${recordNumber} has an invalid status.`);
  }

  for (const field of ['rootCause', 'fix']) {
    if (item[field] !== undefined && typeof item[field] !== 'string') {
      throw new Error(`Record ${recordNumber} has an invalid ${field}.`);
    }
  }

  const rootCause = item.rootCause?.trim() || '';
  const fix = item.fix?.trim() || '';
  if (status === 'Resolved' && (!rootCause || !fix)) {
    throw new Error(`Record ${recordNumber} is resolved and needs a root cause and fix.`);
  }

  return {
    status,
    rootCause,
    fix,
  };
}
