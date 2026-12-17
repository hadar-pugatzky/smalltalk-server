import { Alert } from '../../../shared/schemas/alert.schema';
import { OwnedDto } from '../../../shared/types/owned-document.types';

/** An alert as the client gets it. */
export type AlertDto = OwnedDto<Alert>;
