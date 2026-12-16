import { Request } from 'express';

/** The signed-in user, decoded from the JWT the gateway already verified. */
export type AuthUser = {
  email: string;
  /** ids (hex ObjectId strings) of the applications the user may see */
  allowedApps: string[];
};

/** A request after `AuthGuard` ran. */
export type AuthenticatedRequest = Request & { user: AuthUser };
