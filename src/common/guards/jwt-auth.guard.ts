import { Injectable, UnauthorizedException } from "@nestjs/common";

import { AuthGuard } from "@nestjs/passport";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
    handleRequest<TUser = any>(err: unknown, user: TUser | false | null, info: unknown): TUser {
    if (err) {
        throw err;
    }

    if (!user) {
        throw new UnauthorizedException("You are not authorized to access this resource");
    }

    return user;
    }
}
