import { Alert } from '../../../shared/schemas/alert.schema';
import { BodyFields } from '../../../shared/types/owned-document.types';

export const ALERT_FIELDS: BodyFields<Alert> = {
  name: 'string',
  searchId: 'string',
  channels: 'stringArray',
  active: 'boolean',
  lastTriggered: 'string',
  hitsLast24Hours: 'number',
};

export const ALERT_REQUIRED: (keyof Alert)[] = ['name', 'searchId'];
