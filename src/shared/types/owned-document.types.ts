import { Types } from 'mongoose';

/** A document of ours that belongs to one user. */
export type OwnedDocument = { ownerEmail: string };

/** A lean document as Mongo returns it. */
export type StoredDocument<T> = T & { _id: Types.ObjectId };

/** What the client gets: `id` instead of `_id`, `mine` instead of the owner's email. */
export type OwnedDto<T extends OwnedDocument> = Omit<T, 'ownerEmail'> & { id: string; mine: boolean };
