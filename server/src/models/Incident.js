import mongoose from 'mongoose';

const timelineEventSchema = new mongoose.Schema({
  kind: { type: String, enum: ['created', 'status', 'note', 'assigned', 'resolved', 'edited'], default: 'note' },
  message: { type: String, required: true, trim: true, maxlength: 1200 },
  actor: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const incidentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 5, maxlength: 140 },
  description: { type: String, required: true, trim: true, minlength: 15, maxlength: 5000 },
  service: { type: String, required: true, trim: true, maxlength: 80 },
  severity: { type: String, enum: ['Critical', 'High', 'Medium', 'Low'], default: 'Medium' },
  status: { type: String, enum: ['Open', 'Investigating', 'Mitigated', 'Resolved'], default: 'Open' },
  assignee: { type: String, default: 'Unassigned', trim: true, maxlength: 100 },
  reportedBy: { type: String, required: true },
  rootCause: { type: String, default: '' },
  impact: { type: String, default: '', trim: true, maxlength: 5000 },
  contributingFactors: { type: String, default: '', trim: true, maxlength: 5000 },
  fix: { type: String, default: '' },
  recordType: { type: String, enum: ['workspace', 'public'], default: 'workspace', index: true },
  sourceLabel: { type: String, default: '', trim: true, maxlength: 160 },
  sourceUrl: { type: String, default: '', trim: true, maxlength: 500 },
  openedAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null },
  timeline: { type: [timelineEventSchema], default: [] },
}, { timestamps: true });

incidentSchema.index({ status: 1, severity: 1, service: 1, openedAt: -1 });
incidentSchema.index({ title: 'text', description: 'text', service: 'text' });

export default mongoose.model('Incident', incidentSchema);
