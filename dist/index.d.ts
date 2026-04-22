import type { MiddlewareHandler } from "hono";
export type DxUser = {
    sub: string;
    login: string;
    avatar_url: string;
    org: string;
    exp: number;
    iat: number;
};
export type ExchangeResponse = {
    accessToken: string;
    user: {
        sub: string;
        login: string;
        avatar_url: string;
        org: string;
    };
    expiresAt: number;
};
export type IntrospectionResponse = {
    active: true;
    user: DxUser;
} | {
    active: false;
    error?: string;
};
export declare const buildLoginUrl: (authBaseUrl: string, returnTo: string) => string;
export declare const getCodeFromUrl: (urlValue: string) => string | null;
export declare const getErrorFromUrl: (urlValue: string) => string | null;
export declare const exchangeCode: (authBaseUrl: string, code: string) => Promise<ExchangeResponse>;
export declare const introspectToken: (authBaseUrl: string, token: string) => Promise<IntrospectionResponse>;
export declare const createDxAuthMiddleware: (input: {
    authBaseUrl: string;
    tokenResolver?: (request: Request) => string | null | Promise<string | null>;
    onUnauthorized?: (request: Request) => Response | null | Promise<Response | null>;
}) => MiddlewareHandler;
//# sourceMappingURL=index.d.ts.map