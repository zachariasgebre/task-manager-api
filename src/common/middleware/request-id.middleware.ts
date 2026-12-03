import { Injectable, NestMiddleware } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

type RequestWithId = Request & {
    requestId?: string;
};

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
    use(req: RequestWithId, res: Response, next: NextFunction): void {
    const requestId = randomUUID();

    req.requestId = requestId;

    res.setHeader("X-Request-ID", requestId);

    console.log(requestId, req.method, req.originalUrl);

    next();
    }
}
