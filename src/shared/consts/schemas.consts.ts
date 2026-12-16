import { SchemaOptions } from 'mongoose';

/**
 * Options of every schema of the read-only database. Undeclared fields still pass through, so documents are read
 * exactly as the collector wrote them. On the real database the collector's team owns the indexes; locally the seed
 * creates them so queries behave the same.
 */
export const READ_ONLY_SCHEMA_OPTIONS: SchemaOptions = { strict: false, strictQuery: false, versionKey: false };
