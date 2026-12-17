import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Model, QueryFilter, Types } from 'mongoose';
import { AuthUser } from '../auth/types/auth.types';
import { BodyFieldType, BodyFields, OwnedDocument, OwnedDto, StoredDocument } from '../types/owned-document.types';

const isOfType = (value: unknown, fieldType: BodyFieldType): boolean => {
  if (fieldType === 'stringArray') {
    return Array.isArray(value) && value.every((item) => typeof item === 'string');
  }
  if (fieldType === 'object') {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
  return typeof value === fieldType;
};

/** The client's shape of a stored document. */
export function toOwnedDto<T extends OwnedDocument>(document: StoredDocument<T>, user: AuthUser): OwnedDto<T> {
  const { _id: documentId, ownerEmail, ...fields } = document;
  /* the rest of a stored T is T without its owner */
  return { ...(fields as Omit<T, 'ownerEmail'>), id: documentId.toHexString(), mine: ownerEmail === user.email };
}

/** The user's own document with this id; an id that is not an ObjectId can match nothing, so it is a 404. */
export function ownFilter(user: AuthUser, id: string): { _id: Types.ObjectId; ownerEmail: string } {
  if (!Types.ObjectId.isValid(id)) {
    throw new NotFoundException('Not found');
  }
  return { _id: new Types.ObjectId(id), ownerEmail: user.email };
}

/** The user's documents plus everyone's shared ones. */
export function visibleFilter(user: AuthUser): Record<string, unknown> {
  return { $or: [{ ownerEmail: user.email }, { shared: true }] };
}

/**
 * The writable fields of a request body, each checked against its JSON type. Unknown fields (`id`, `ownerEmail`,
 * `mine`…) are dropped; `required` fields must be present.
 */
export function pickBody<T>(body: unknown, fields: BodyFields<T>, required: (keyof T)[] = []): Partial<T> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException('Body must be an object');
  }
  const source = body as Record<string, unknown>;
  const missing = required.filter((field) => source[field as string] === undefined);
  if (missing.length) {
    throw new BadRequestException(`Missing: ${missing.join(', ')}`);
  }
  return (Object.entries(fields) as [string, BodyFieldType][]).reduce<Record<string, unknown>>(
    (picked, [field, fieldType]) => {
      const value = source[field];
      if (value === undefined) {
        return picked;
      }
      if (!isOfType(value, fieldType)) {
        throw new BadRequestException(`${field} must be ${fieldType}`);
      }
      return { ...picked, [field]: value };
    },
    {},
  ) as Partial<T>;
}

/** Creates a document owned by the user. */
export async function createOwn<T extends OwnedDocument>(
  model: Model<T>,
  user: AuthUser,
  fields: Partial<T>,
): Promise<OwnedDto<T>> {
  const created = await model.create({ ...fields, ownerEmail: user.email });
  return toOwnedDto(created.toObject<StoredDocument<T>>(), user);
}

/** Updates one of the user's own documents; 404 when the id is not theirs. */
export async function updateOwn<T extends OwnedDocument>(
  model: Model<T>,
  user: AuthUser,
  id: string,
  fields: Partial<T>,
): Promise<OwnedDto<T>> {
  const updated = await model
    .findOneAndUpdate(ownFilter(user, id) as QueryFilter<T>, { $set: fields }, { new: true })
    .lean<StoredDocument<T>>()
    .exec();
  if (!updated) {
    throw new NotFoundException('Not found');
  }
  return toOwnedDto(updated, user);
}

/** Deletes one of the user's own documents; 404 when the id is not theirs. */
export async function removeOwn<T extends OwnedDocument>(model: Model<T>, user: AuthUser, id: string): Promise<void> {
  const deleted = await model
    .findOneAndDelete(ownFilter(user, id) as QueryFilter<T>)
    .lean()
    .exec();
  if (!deleted) {
    throw new NotFoundException('Not found');
  }
}
