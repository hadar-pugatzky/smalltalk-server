import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Response } from 'express';
import { map, Observable } from 'rxjs';

/** Nest sends a `null` result as an empty body; the API promises the JSON `null`. */
@Injectable()
export class NullBodyInterceptor implements NestInterceptor {
  public intercept(context: ExecutionContext, next: CallHandler<unknown>): Observable<unknown> {
    return next.handle().pipe(
      map((body) => {
        if (body !== null) {
          return body;
        }
        context.switchToHttp().getResponse<Response>().type('application/json');
        return 'null';
      }),
    );
  }
}
