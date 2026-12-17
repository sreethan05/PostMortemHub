import mongoose from 'mongoose';
import { isGitHubCodeLink } from '../services/githubLinks.js';
import { incidentSearchIndex, incidentSearchIndexOptions } from '../services/searchIndex.js';

const timelineEventSchema = new mongoose.Schema({
  kind: {
    type: String,
    enum: ['created', 'status', 'note', 'assigned', 'resolved', 'edited', 'linked', 'action'],
    default: 'note',
  },
  message: { type: String, required: true, trim: true, maxlength: 1200 },
  actor: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const correctiveActionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 140 },
    owner: { type: String, required: true, trim: true, maxlength: 100 },
    dueDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid due date.'],
    },
    status: { type: String, enum: ['Open', 'In Progress', 'Done'], default: 'Open' },
    createdBy: { type: String, required: true },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 140 },
    description: { type: String, required: true, trim: true, minlength: 15, maxlength: 5000 },
    service: { type: String, required: true, trim: true, maxlength: 80 },
    severity: { type: String, enum: ['Critical', 'High', 'Medium', 'Low'], default: 'Medium' },
    status: {
      type: String,
      enum: ['Open', 'Investigating', 'Mitigated', 'Resolved'],
      default: 'Open',
    },
    assignee: { type: String, default: 'Unassigned', trim: true, maxlength: 100 },
    reportedBy: { type: String, required: true },
    rootCause: { type: String, default: '', trim: true, maxlength: 5000 },
    impact: { type: String, default: '', trim: true, maxlength: 5000 },
    contributingFactors: { type: String, default: '', trim: true, maxlength: 5000 },
    fix: { type: String, default: '', trim: true, maxlength: 5000 },
    recordType: { type: String, enum: ['workspace', 'public'], default: 'workspace', index: true },
    sourceLabel: { type: String, default: '', trim: true, maxlength: 160 },
    sourceUrl: { type: String, default: '', trim: true, maxlength: 500 },
    codeLinkUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
      validate: {
        validator: (value) => !value || isGitHubCodeLink(value),
        message: 'Use a GitHub issue or pull request URL.',
      },
    },
    openedAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
    timeline: { type: [timelineEventSchema], default: [] },
    correctiveActions: { type: [correctiveActionSchema], default: [] },
  },
  { timestamps: true },
);

incidentSchema.index({ status: 1, severity: 1, service: 1, openedAt: -1 });
incidentSchema.index(incidentSearchIndex, incidentSearchIndexOptions);

export default mongoose.model('Incident', incidentSchema);
