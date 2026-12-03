import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";

import type { Request } from "express";

import { Observable, finalize } from "rxjs";

type RequestWithId = Request & {
requestId?: string;
};

@Injectable()
export class RequestTimeInterceptor implements NestInterceptor {
intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
const request = context.switchToHttp().getRequest<RequestWithId>();

const startTime = Date.now();

return next.handle().pipe(
    finalize(() => {
    const duration = Date.now() - startTime;

    console.log(
        `[${request.requestId ?? "unknown"}]`,
        `${request.method} ${request.originalUrl}`,
        `completed in ${duration}ms`,
    );
    }),
);
}
}
