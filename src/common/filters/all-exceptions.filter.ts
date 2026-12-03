import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";

import type { Request, Response } from "express";

type RequestWithId = Request & {
requestId?: string;
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
catch(exception: unknown, host: ArgumentsHost): void {
const context = host.switchToHttp();

const request = context.getRequest<RequestWithId>();
const response = context.getResponse<Response>();
let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;

let message: string | string[] = "Internal server error";

if (exception instanceof HttpException) {
    statusCode = exception.getStatus();

    const exceptionResponse = exception.getResponse();

    if (typeof exceptionResponse === "string") {
    message = exceptionResponse;
    } else if (
    typeof exceptionResponse === "object" &&
    exceptionResponse !== null &&
    "message" in exceptionResponse
    ) {
    const errorMessage = exceptionResponse.message;

    if (typeof errorMessage === "string" || Array.isArray(errorMessage)) {
        message = errorMessage;
    } else {
        message = exception.message;
    }
    } else {
    message = exception.message;
    }
}

const requestId = request.requestId;

if (statusCode >= 500) {
    console.error(`[${requestId ?? "unknown"}]`, exception);
}

response.status(statusCode).json({
    statusCode,
    message,
    requestId,
    timestamp: new Date().toISOString(),
});
}
}
