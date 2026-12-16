import { rankCapsules } from './capsules-rank.util';
import { capsulesSearch } from '../../../seed/generators/capsules.db';

describe('rankCapsules', () => {
  const capsules = capsulesSearch('');

  it.each(['', '  ', 'כספ', 'תחבורה_ו', 'KX', 'זהב', 'no-such-capsule'])('ranks like the old mock for %p', (query) => {
    expect(rankCapsules(capsules, query)).toEqual(capsulesSearch(query));
  });
});
