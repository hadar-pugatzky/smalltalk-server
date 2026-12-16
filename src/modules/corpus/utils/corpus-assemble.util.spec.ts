import { assembleCorpus } from './corpus-assemble.util';
import { buildCorpus } from '../../../seed/generators/corpus.builder';
import { capsulesSearch } from '../../../seed/generators/capsules.db';
import { buildSeedDocuments } from '../../../seed/seed-documents';
import { CorpusDto } from '../types/corpus.types';

describe('assembleCorpus', () => {
  const corpus = JSON.parse(JSON.stringify(buildCorpus())) as CorpusDto;
  const documents = buildSeedDocuments(corpus, capsulesSearch(''));

  it('rebuilds exactly what the old mock sent from the stored collections', () => {
    expect(assembleCorpus(documents)).toEqual(corpus);
  });

  it('returns null when the corpus is not seeded', () => {
    expect(assembleCorpus({ ...documents, settings: [] })).toBeNull();
  });
});
