import { NotFoundException } from '@nestjs/common';
import { Model, QueryFilter, Types } from 'mongoose';
import { FullVerifiedToken } from '../auth/types/auth.types';
import { OwnedDocument, OwnedDto, StoredDocument } from '../types/owned-document.types';

/** The client's shape of a stored document. */
export function toOwnedDto<T extends OwnedDocument>(
  document: StoredDocument<T>,
  token: FullVerifiedToken,
): OwnedDto<T> {
  const { _id: documentId, ownerEmail, ...fields } = document;
  /* the rest of a stored T is T without its owner */
  return { ...(fields as Omit<T, 'ownerEmail'>), id: documentId.toHexString(), mine: ownerEmail === token.email };
}

/** The user's own document with this id; an id that is not an ObjectId can match nothing, so it is a 404. */
export function ownFilter(id: string, token: FullVerifiedToken): { _id: Types.ObjectId; ownerEmail: string } {
  if (!Types.ObjectId.isValid(id)) {
    throw new NotFoundException('Not found');
  }
  return { _id: new Types.ObjectId(id), ownerEmail: token.email };
}

/** The user's documents plus everyone's shared ones. */
export function visibleFilter(token: FullVerifiedToken): Record<string, unknown> {
  return { $or: [{ ownerEmail: token.email }, { shared: true }] };
}

/**
 * The fields of a body DTO that the request sent. A DTO instance has every declared field (unsent ones are
 * `undefined`); writing those would clear stored values.
 */
export function definedFields<T extends object>(dto: T): Partial<T> {
  return Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined)) as Partial<T>;
}

/** Creates a document owned by the user. */
export async function createOwn<T extends OwnedDocument>(
  model: Model<T>,
  fields: Partial<T>,
  token: FullVerifiedToken,
): Promise<OwnedDto<T>> {
  const created = await model.create({ ...definedFields(fields), ownerEmail: token.email });
  return toOwnedDto(created.toObject<StoredDocument<T>>(), token);
}

/** Updates one of the user's own documents; 404 when the id is not theirs. */
export async function updateOwn<T extends OwnedDocument>(
  model: Model<T>,
  id: string,
  fields: Partial<T>,
  token: FullVerifiedToken,
): Promise<OwnedDto<T>> {
  const updated = await model
    .findOneAndUpdate(ownFilter(id, token) as QueryFilter<T>, { $set: definedFields(fields) }, { new: true })
    .lean<StoredDocument<T>>()
    .exec();
  if (!updated) {
    throw new NotFoundException('Not found');
  }
  return toOwnedDto(updated, token);
}

/** Deletes one of the user's own documents; 404 when the id is not theirs. */
export async function removeOwn<T extends OwnedDocument>(
  model: Model<T>,
  id: string,
  token: FullVerifiedToken,
): Promise<void> {
  const deleted = await model
    .findOneAndDelete(ownFilter(id, token) as QueryFilter<T>)
    .lean()
    .exec();
  if (!deleted) {
    throw new NotFoundException('Not found');
  }
}
