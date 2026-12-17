import dotenv from 'dotenv';
import mongoose from 'mongoose';
import {
  incidentSearchIndex,
  incidentSearchIndexOptions,
  previousIncidentSearchIndexName,
} from '../services/searchIndex.js';

dotenv.config();
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env first.');

await mongoose.connect(process.env.MONGODB_URI);
try {
  const database = mongoose.connection.db;
  const collectionExists = await database.listCollections({ name: 'incidents' }).hasNext();
  const collection = database.collection('incidents');
  const indexes = collectionExists ? await collection.indexes() : [];
  const textIndexes = indexes.filter((index) => index.weights || index.key?._fts === 'text');

  if (textIndexes.length > 1) {
    throw new Error('Found multiple incident text indexes; inspect the database before migrating.');
  }

  const existing = textIndexes[0];
  if (existing?.name === incidentSearchIndexOptions.name) {
    console.log(`Incident search index is already current: ${existing.name}.`);
  } else {
    if (existing && existing.name !== previousIncidentSearchIndexName) {
      throw new Error(`Unexpected incident text index ${existing.name}; it was left unchanged.`);
    }
    if (existing) await collection.dropIndex(existing.name);
    await collection.createIndex(incidentSearchIndex, incidentSearchIndexOptions);
    console.log(`Created incident search index: ${incidentSearchIndexOptions.name}.`);
  }
} finally {
  await mongoose.disconnect();
}
