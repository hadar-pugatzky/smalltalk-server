import mongoose from 'mongoose';
import { buildCorpus } from './generators/corpus.builder';
import { capsulesSearch } from './generators/capsules.db';
import { buildSeedDocuments } from './seed-documents';
import { CorpusDto, JsonRecord } from '../modules/corpus/types/corpus.types';
import { CapsuleDto } from '../modules/capsules/types/capsules.types';
import { DEFAULT_MONGO_URI } from '../shared/consts/app.consts';
import { CollectionName } from '../shared/consts/collections.consts';
import { COLLECTION_SCHEMAS } from '../shared/schemas/collections.schema';
import { CollectionRepository } from '../shared/repositories/collection.repository';

/** Drops and refills every collection with the generated mock data (a snapshot of today). */
async function seed(): Promise<void> {
  try {
    process.loadEnvFile('.env');
  } catch {
    /* no .env: fall back to the defaults */
  }
  const uri = process.env.MONGO_URI ?? DEFAULT_MONGO_URI;
  await mongoose.connect(uri);
  /* the wire format: plain JSON, exactly what the old in-browser mock sent */
  const corpus = JSON.parse(JSON.stringify(buildCorpus())) as CorpusDto;
  const capsules = JSON.parse(JSON.stringify(capsulesSearch(''))) as CapsuleDto[];
  const documents = buildSeedDocuments(corpus, capsules);

  await Promise.all(
    (Object.keys(documents) as CollectionName[]).map(async (collection) => {
      const model = mongoose.model<JsonRecord>(collection, COLLECTION_SCHEMAS[collection]);
      await new CollectionRepository(model).replaceAll(documents[collection]);
      await model.syncIndexes();
      console.log(`${collection}: ${documents[collection].length}`);
    }),
  );
  console.log(`Seeded ${uri}`);
  await mongoose.disconnect();
}

seed().catch(async (error: unknown) => {
  console.error('Seed failed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
