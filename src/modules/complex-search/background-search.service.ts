import { randomUUID } from 'node:crypto';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Observable, ReplaySubject } from 'rxjs';
import { FullVerifiedToken } from '../../shared/auth/types/auth.types';
import { ComplexSearchService } from './complex-search.service';
import {
  BIG_SEARCH_FAILED,
  BIG_SEARCH_NOT_FOUND,
  FINISHED_SEARCH_LIFETIME_MILLISECONDS,
} from './consts/complex-search.consts';
import { BigSearchEvent, SearchScope } from './types/complex-search.types';

type BackgroundSearch = { ownerEmail: string; events: ReplaySubject<BigSearchEvent>; isStopped: boolean };

/**
 * Big searches that run in the background. They live in this process's memory, so a stream must reach the server that
 * started the search. Only the user who started a search may stream or stop it.
 *
 * The API reference does not describe the events. Ours: `row` (a big-search row) and `progress`
 * (`{ rows, confirmedMessageCount }` so far) for each chatroom, then one of `done` (`{ totalCount }`), `stopped` or
 * `error` (`{ message }`).
 */
@Injectable()
export class BackgroundSearchService {
  private readonly _logger = new Logger(BackgroundSearchService.name);
  private readonly _searches = new Map<string, BackgroundSearch>();

  public constructor(private readonly _complexSearchService: ComplexSearchService) {}

  /** Starts a search and returns its id. */
  public start(scope: SearchScope, token: FullVerifiedToken): string {
    const searchId = randomUUID();
    const search: BackgroundSearch = { ownerEmail: token.email, events: new ReplaySubject(), isStopped: false };
    this._searches.set(searchId, search);
    void this._run(search, scope, token).finally(() => {
      search.events.complete();
      setTimeout(() => this._searches.delete(searchId), FINISHED_SEARCH_LIFETIME_MILLISECONDS).unref();
    });
    return searchId;
  }

  /** Everything the search sent so far, then the rest as it comes. */
  public stream(searchId: string, token: FullVerifiedToken): Observable<BigSearchEvent> {
    return this._search(searchId, token).events.asObservable();
  }

  public stop(searchId: string, token: FullVerifiedToken): void {
    this._search(searchId, token).isStopped = true;
  }

  private _search(searchId: string, token: FullVerifiedToken): BackgroundSearch {
    const search = this._searches.get(searchId);
    if (!search || search.ownerEmail !== token.email) {
      throw new NotFoundException(BIG_SEARCH_NOT_FOUND);
    }
    return search;
  }

  private async _run(search: BackgroundSearch, scope: SearchScope, token: FullVerifiedToken): Promise<void> {
    const sent = { rows: 0, confirmedMessageCount: 0 };
    const rows = this._complexSearchService.bigSearchRows(scope, token);
    const sendNext = async (): Promise<void> => {
      const next = search.isStopped ? null : await rows.next();
      if (!next || search.isStopped) {
        await rows.return(undefined);
        search.events.next({ type: 'stopped', data: {} });
        return;
      }
      if (next.done) {
        search.events.next({ type: 'done', data: { totalCount: sent.rows } });
        return;
      }
      sent.rows += 1;
      sent.confirmedMessageCount += next.value.confirmedMessageCount;
      search.events.next({ type: 'row', data: next.value });
      search.events.next({ type: 'progress', data: { ...sent } });
      return sendNext();
    };
    try {
      await sendNext();
    } catch (error) {
      this._logger.error(error);
      search.events.next({ type: 'error', data: { message: BIG_SEARCH_FAILED } });
    }
  }
}
