import { SavedSearch } from '../../../shared/schemas/saved-search.schema';
import { OwnedDto } from '../../../shared/types/owned-document.types';

/** A saved search as the client gets it. */
export type SavedSearchDto = OwnedDto<SavedSearch>;
