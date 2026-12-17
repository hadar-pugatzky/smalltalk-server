import { Request } from 'express';

/** The signed-in user, decoded from the JWT the gateway already verified (it also checks the API key). */
export type FullVerifiedToken = {
  username: string;
  fullName: string;
  email: string;
  groups: string[];
  firstName: string;
  lastName: string;
  displayName: string;
  uniqueId: string;
  /** ids (hex ObjectId strings) of the applications the user may see */
  allowedApps: string[];
};

/** A request after `AuthGuard` ran. */
export type AuthenticatedRequest = Request & { token: FullVerifiedToken };
