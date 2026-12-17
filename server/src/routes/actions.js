import { Router } from 'express';
import Incident from '../models/Incident.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const allowedStatuses = ['Open', 'In Progress', 'Done'];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.use(requireAuth);

router.get('/', async (req, res) => {
  for (const key of ['q', 'status', 'due', 'page', 'limit']) {
    if (req.query[key] !== undefined && typeof req.query[key] !== 'string') {
      return res.status(400).json({ error: `${key} must be a single text value.` });
    }
  }

  const query = (req.query.q || '').trim();
  const status = (req.query.status || '').trim();
  const due = (req.query.due || '').trim();
  if (query.length > 100) {
    return res.status(400).json({ error: 'Search must be 100 characters or fewer.' });
  }
  if (status && !allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Choose a valid corrective action status.' });
  }
  if (due && due !== 'overdue') {
    return res.status(400).json({ error: 'Choose a valid due-date filter.' });
  }

  const requestedPage = Number.parseInt(req.query.page, 10) || 1;
  const requestedLimit = Number.parseInt(req.query.limit, 10) || 10;
  const page = Math.max(1, requestedPage);
  const limit = Math.min(50, Math.max(1, requestedLimit));
  const conditions = [];

  if (status) conditions.push({ 'correctiveActions.status': status });
  if (due === 'overdue') {
    conditions.push(
      { 'correctiveActions.status': { $ne: 'Done' } },
      { 'correctiveActions.dueDate': { $lt: new Date().toISOString().slice(0, 10) } },
    );
  }
  if (query) {
    const search = new RegExp(escapeRegex(query), 'i');
    conditions.push({
      $or: [
        { 'correctiveActions.title': search },
        { 'correctiveActions.owner': search },
        { title: search },
        { service: search },
      ],
    });
  }

  const pipeline = [
    { $match: { recordType: 'workspace' } },
    { $unwind: '$correctiveActions' },
    ...(conditions.length ? [{ $match: { $and: conditions } }] : []),
    {
      $facet: {
        items: [
          {
            $addFields: {
              actionDoneSort: {
                $cond: [{ $eq: ['$correctiveActions.status', 'Done'] }, 1, 0],
              },
            },
          },
          {
            $sort: {
              actionDoneSort: 1,
              'correctiveActions.dueDate': 1,
              'correctiveActions.createdAt': -1,
            },
          },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              _id: '$correctiveActions._id',
              title: '$correctiveActions.title',
              owner: '$correctiveActions.owner',
              dueDate: '$correctiveActions.dueDate',
              status: '$correctiveActions.status',
              completedAt: '$correctiveActions.completedAt',
              createdAt: '$correctiveActions.createdAt',
              incident: {
                _id: '$_id',
                title: '$title',
                service: '$service',
                severity: '$severity',
                status: '$status',
              },
            },
          },
        ],
        metadata: [{ $count: 'total' }],
      },
    },
  ];

  const [result] = await Incident.aggregate(pipeline);
  const total = result?.metadata[0]?.total || 0;
  res.json({
    items: result?.items || [],
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

export default router;
