export function buildPostmortemReport(item) {
  const timeline = (item.timeline || []).map(
    (event) => `- ${new Date(event.createdAt).toLocaleString()} — ${event.actor}: ${event.message}`,
  );
  const actions = (item.correctiveActions || []).map((action) => {
    const completed = action.completedAt
      ? `; completed ${new Date(action.completedAt).toLocaleString()}`
      : '';
    return `- [${action.status === 'Done' ? 'x' : ' '}] ${action.title} — Owner: ${action.owner}; due: ${action.dueDate}; status: ${action.status}${completed}`;
  });

  const lines = [
    `# Postmortem: ${item.title}`,
    '',
    `- Service: ${item.service}`,
    `- Severity: ${item.severity}`,
    `- Reported by: ${item.reportedBy}`,
    `- Opened: ${new Date(item.openedAt).toLocaleString()}`,
    `- Resolved: ${item.resolvedAt ? new Date(item.resolvedAt).toLocaleString() : '—'}`,
  ];

  if (item.codeLinkUrl) lines.push(`- GitHub issue or pull request: ${item.codeLinkUrl}`);
  lines.push('', '## Summary', item.description);
  if (item.impact) lines.push('', '## Impact', item.impact);
  if (item.rootCause) lines.push('', '## Root cause', item.rootCause);
  if (item.contributingFactors) lines.push('', '## Contributing factors', item.contributingFactors);
  lines.push('', '## Fix and remediation', item.fix || 'Not recorded');
  if (actions.length) lines.push('', '## Corrective actions', ...actions);
  lines.push('', '## Investigation timeline', ...timeline);
  if (item.sourceUrl) {
    lines.push('', '## Original source', `${item.sourceLabel}: ${item.sourceUrl}`);
  }

  return lines.join('\n');
}
