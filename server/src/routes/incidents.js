import { Router } from 'express';
import Incident from '../models/Incident.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { averageResolutionHours, repeatedRootCauseSummary } from '../services/analytics.js';
import { isGitHubCodeLink } from '../services/githubLinks.js';
import { findSimilar } from '../services/similarity.js';

const router = Router();
const allowedStatus = ['Open', 'Investigating', 'Mitigated', 'Resolved'];

function isJsonObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

router.use(requireAuth);

router.get('/', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const filter = {};
  for (const key of ['status', 'severity', 'service']) {
    if (typeof req.query[key] === 'string' && req.query[key].trim()) {
      filter[key] = req.query[key].trim();
    }
  }
  if (['workspace', 'public'].includes(req.query.recordType)) {
    filter.recordType = req.query.recordType;
  }
  if (query) filter.$text = { $search: query };

  const requestedPage = Number.parseInt(req.query.page, 10) || 1;
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 12;
  const page = Math.max(1, requestedPage);
  const limit = Math.min(50, Math.max(1, requestedLimit));
  const [items, total] = await Promise.all([
    Incident.find(filter)
      .sort(query ? { score: { $meta: 'textScore' }, openedAt: -1 } : { openedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

router.get('/facets', async (_req, res) => {
  const services = await Incident.distinct('service');
  res.json({ services: services.filter((service) => typeof service === 'string').sort() });
});

router.get('/metrics', async (_req, res) => {
  const workspace = { recordType: 'workspace' };
  const [open, critical, services, workspaceIncidents] = await Promise.all([
    Incident.countDocuments({ ...workspace, status: { $ne: 'Resolved' } }),
    Incident.countDocuments({ ...workspace, status: { $ne: 'Resolved' }, severity: 'Critical' }),
    Incident.aggregate([
      { $match: { ...workspace, status: { $ne: 'Resolved' } } },
      { $group: { _id: '$service' } },
    ]),
    Incident.find(workspace)
      .select('openedAt resolvedAt status service rootCause recordType')
      .lean(),
  ]);
  const repeatedCauses = repeatedRootCauseSummary(workspaceIncidents);

  res.json({
    open,
    critical,
    services: services.length,
    avgResolutionHours: averageResolutionHours(workspaceIncidents),
    ...repeatedCauses,
  });
});

router.post('/', async (req, res) => {
  if (!isJsonObject(req.body))
    return res.status(400).json({ error: 'Request body must be a JSON object.' });

  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  const service = typeof req.body.service === 'string' ? req.body.service.trim() : '';
  const severity = req.body.severity || 'Medium';
  const codeLinkUrl = typeof req.body.codeLinkUrl === 'string' ? req.body.codeLinkUrl.trim() : '';

  if (title.length < 5)
    return res.status(400).json({ error: 'Title must be at least 5 characters.' });
  if (description.length < 15) {
    return res.status(400).json({ error: 'Description must be at least 15 characters.' });
  }
  if (!service) return res.status(400).json({ error: 'Select a service.' });
  if (!['Critical', 'High', 'Medium', 'Low'].includes(severity)) {
    return res.status(400).json({ error: 'Choose a valid severity.' });
  }
  if (req.body.codeLinkUrl !== undefined && typeof req.body.codeLinkUrl !== 'string') {
    return res.status(400).json({ error: 'GitHub issue or pull request URL must be text.' });
  }
  if (codeLinkUrl && !isGitHubCodeLink(codeLinkUrl)) {
    return res
      .status(400)
      .json({ error: 'Use a valid https://github.com owner/repo issue or pull request URL.' });
  }

  const timeline = [{ kind: 'created', message: 'Incident reported', actor: req.user.name }];
  if (codeLinkUrl) {
    timeline.push({
      kind: 'linked',
      message: 'Linked GitHub issue or pull request',
      actor: req.user.name,
    });
  }

  const incident = await Incident.create({
    title,
    description,
    service,
    severity,
    codeLinkUrl,
    reportedBy: req.user.name,
    timeline,
  });
  res.status(201).json({ incident });
});

router.get('/:id/similar', async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) return res.status(404).json({ error: 'Incident not found.' });
  res.json({ suggestions: await findSimilar(incident) });
});

router.get('/:id', async (req, res) => {
  const incident = await Incident.findById(req.params.id).lean();
  if (!incident) return res.status(404).json({ error: 'Incident not found.' });
  res.json({ incident });
});

router.patch('/:id', async (req, res) => {
  if (!isJsonObject(req.body))
    return res.status(400).json({ error: 'Request body must be a JSON object.' });

  const incident = await Incident.findById(req.params.id);
  if (!incident) return res.status(404).json({ error: 'Incident not found.' });
  if (incident.recordType === 'public') {
    return res.status(403).json({ error: 'Public reference records are read-only.' });
  }

  const { status, assignee, note, rootCause, fix } = req.body;
  const actor = req.user.name;
  if (assignee !== undefined && typeof assignee !== 'string') {
    return res.status(400).json({ error: 'Incident owner must be text.' });
  }
  if (typeof assignee === 'string' && assignee.trim().length > 100) {
    return res.status(400).json({ error: 'Incident owner must be 100 characters or fewer.' });
  }
  if (note !== undefined && typeof note !== 'string') {
    return res.status(400).json({ error: 'Investigation update must be text.' });
  }
  if (typeof note === 'string' && note.length > 1200) {
    return res
      .status(400)
      .json({ error: 'Investigation update must be 1,200 characters or fewer.' });
  }
  for (const [field, label] of [
    [rootCause, 'Root cause'],
    [fix, 'Fix and remediation'],
  ]) {
    if (field !== undefined && typeof field !== 'string') {
      return res.status(400).json({ error: `${label} must be text.` });
    }
    if (typeof field === 'string' && field.length > 5000) {
      return res.status(400).json({ error: `${label} must be 5,000 characters or fewer.` });
    }
  }
  if (status && !allowedStatus.includes(status)) {
    return res.status(400).json({ error: 'Choose a valid status.' });
  }

  const nextCause = typeof rootCause === 'string' ? rootCause : incident.rootCause;
  const nextFix = typeof fix === 'string' ? fix : incident.fix;
  const nextStatus = status || incident.status;
  if (nextStatus === 'Resolved' && (!nextCause.trim() || !nextFix.trim())) {
    return res.status(400).json({ error: 'A resolved incident needs a root cause and fix.' });
  }

  if (req.body.codeLinkUrl !== undefined) {
    if (typeof req.body.codeLinkUrl !== 'string') {
      return res.status(400).json({ error: 'GitHub issue or pull request URL must be text.' });
    }
    const nextCodeLink = req.body.codeLinkUrl.trim();
    if (nextCodeLink && !isGitHubCodeLink(nextCodeLink)) {
      return res
        .status(400)
        .json({ error: 'Use a valid https://github.com owner/repo issue or pull request URL.' });
    }
    if (nextCodeLink !== incident.codeLinkUrl) {
      incident.codeLinkUrl = nextCodeLink;
      incident.timeline.push({
        kind: 'linked',
        message: nextCodeLink
          ? 'Linked GitHub issue or pull request'
          : 'Removed GitHub issue or pull request link',
        actor,
      });
    }
  }

  if (status && status !== incident.status) {
    incident.status = status;
    incident.timeline.push({
      kind: status === 'Resolved' ? 'resolved' : 'status',
      message: `Status changed to ${status}`,
      actor,
    });
    if (status === 'Resolved') incident.resolvedAt = new Date();
    if (incident.status !== 'Resolved') incident.resolvedAt = null;
  }
  if (assignee !== undefined) {
    incident.assignee = String(assignee).trim() || 'Unassigned';
    incident.timeline.push({
      kind: 'assigned',
      message: `Assigned to ${incident.assignee}`,
      actor,
    });
  }
  if (rootCause !== undefined) incident.rootCause = String(rootCause).trim();
  if (fix !== undefined) incident.fix = String(fix).trim();
  if (typeof note === 'string' && note.trim()) {
    incident.timeline.push({ kind: 'note', message: note.trim(), actor });
  }

  await incident.save();
  res.json({ incident });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) return res.status(404).json({ error: 'Incident not found.' });
  if (incident.recordType === 'public') {
    return res.status(403).json({ error: 'Public reference records cannot be deleted.' });
  }
  await incident.deleteOne();
  res.json({ ok: true });
});

export default router;
