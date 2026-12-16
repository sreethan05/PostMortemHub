export function errorHandler(err, req, res, next) {
  if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors).map(x => x.message).join(' ') });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid record identifier.' });
  if (err.code === 11000) return res.status(409).json({ error: 'That record already exists.' });
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong. Please try again.' });
}
