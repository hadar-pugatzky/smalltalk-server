import { ApplicationDto } from '../dto/application.dto';

/** `application/search/count` result; `null` when the application is not permitted. */
export type ApplicationSearchCount = { count: number } | null;

/** `application/:id`: `{}` when it is outside the user's scope, `null` when there is no such application. */
export type ApplicationOne = ApplicationDto | Record<string, never> | null;
