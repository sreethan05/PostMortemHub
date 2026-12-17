import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import { normalizeImportedResolution } from '../services/importValidation.js';

dotenv.config();
const inputPath = process.argv[2];
if (!inputPath)
  throw new Error('Usage: npm run import --workspace server -- <sanitized-incidents.json>');
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env first.');
const absolutePath = path.resolve(process.cwd(), inputPath);
const parsed = JSON.parse(await fs.readFile(absolutePath, 'utf8'));
const records = Array.isArray(parsed) ? parsed : parsed.incidents;
if (!Array.isArray(records) || records.length === 0)
  throw new Error('Expected a JSON array of incidents, or an object with an incidents array.');
if (records.length > 1000)
  throw new Error('Import is limited to 1,000 incident records at a time.');

const required = ['title', 'description', 'service'];
const normalized = records.map((item, index) => {
  for (const key of required) {
    if (typeof item[key] !== 'string' || item[key].trim().length === 0)
      throw new Error(`Record ${index + 1} is missing ${key}.`);
  }
  const resolution = normalizeImportedResolution(item, index + 1);
  return {
    title: item.title.trim(),
    description: item.description.trim(),
    service: item.service.trim(),
    severity: item.severity || 'Medium',
    status: resolution.status,
    assignee: item.assignee || 'Unassigned',
    reportedBy: item.reportedBy || 'Imported workspace record',
    rootCause: resolution.rootCause,
    impact: item.impact || '',
    contributingFactors: item.contributingFactors || '',
    fix: resolution.fix,
    codeLinkUrl: item.codeLinkUrl || '',
    recordType: 'workspace',
    sourceLabel: 'Imported workspace incident',
    openedAt: item.openedAt ? new Date(item.openedAt) : new Date(),
    resolvedAt: item.resolvedAt ? new Date(item.resolvedAt) : null,
    timeline: Array.isArray(item.timeline)
      ? item.timeline
      : [
          {
            kind: 'created',
            message: 'Imported from sanitized workspace data',
            actor: item.reportedBy || 'Import',
          },
        ],
  };
});
for (const [index, incident] of normalized.entries()) {
  if (Number.isNaN(incident.openedAt.getTime()))
    throw new Error(`Record ${index + 1} has an invalid openedAt date.`);
  if (incident.resolvedAt && Number.isNaN(incident.resolvedAt.getTime()))
    throw new Error(`Record ${index + 1} has an invalid resolvedAt date.`);
}

await mongoose.connect(process.env.MONGODB_URI);
try {
  for (const incident of normalized) {
    await Incident.findOneAndUpdate(
      {
        title: incident.title,
        service: incident.service,
        openedAt: incident.openedAt,
        recordType: 'workspace',
      },
      incident,
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true },
    );
  }
  console.log(
    `Imported or updated ${normalized.length} workspace incident records from a local JSON file.`,
  );
} finally {
  await mongoose.disconnect();
}
