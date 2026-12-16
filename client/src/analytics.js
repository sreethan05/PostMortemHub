export function formatElapsed(openedAt, resolvedAt = null, now = Date.now()) {
  const started = new Date(openedAt).getTime();
  const ended = resolvedAt ? new Date(resolvedAt).getTime() : now;
  if (!Number.isFinite(started) || !Number.isFinite(ended)) return '—';

  const totalMinutes = Math.max(0, Math.round((ended - started) / 60_000));
  if (totalMinutes < 60) return `${totalMinutes}m`;

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) return `${totalHours}h ${totalMinutes % 60}m`;

  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return hours ? `${days}d ${hours}h` : `${days}d`;
}
