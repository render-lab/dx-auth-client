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

export type IntrospectionResponse =
  | {
      active: true;
      user: DxUser;
    }
  | {
      active: false;
      error?: string;
    };

export const buildLoginUrl = (authBaseUrl: string, returnTo: string) => {
  const url = new URL("/login", authBaseUrl);
  url.searchParams.set("returnTo", returnTo);
  return url.toString();
};

export const getCodeFromUrl = (urlValue: string) => {
  const url = new URL(urlValue);
  return url.searchParams.get("dx_code");
};

export const getErrorFromUrl = (urlValue: string) => {
  const url = new URL(urlValue);
  return url.searchParams.get("dx_error");
};

export const exchangeCode = async (
  authBaseUrl: string,
  code: string,
): Promise<ExchangeResponse> => {
  const response = await fetch(new URL("/exchange", authBaseUrl), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ code }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Code exchange failed with status ${response.status}`);
  }

  return (await response.json()) as ExchangeResponse;
};

export const introspectToken = async (
  authBaseUrl: string,
  token: string,
): Promise<IntrospectionResponse> => {
  const response = await fetch(new URL("/introspect", authBaseUrl), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token }),
  });

  return (await response.json()) as IntrospectionResponse;
};

export const createDxAuthMiddleware = (input: {
  authBaseUrl: string;
  tokenResolver?: (request: Request) => string | null | Promise<string | null>;
  onUnauthorized?: (request: Request) => Response | null | Promise<Response | null>;
}): MiddlewareHandler => {
  const resolveToken =
    input.tokenResolver ??
    ((request: Request) => {
      const header = request.headers.get("authorization");

      if (!header?.startsWith("Bearer ")) {
        return null;
      }

      return header.slice("Bearer ".length).trim() || null;
    });

  return async (c, next) => {
    const token = await resolveToken(c.req.raw);

    if (!token) {
      const unauthorizedResponse = await input.onUnauthorized?.(c.req.raw);

      if (unauthorizedResponse) {
        return unauthorizedResponse;
      }

      return c.json({ error: "Unauthorized." }, 401);
    }

    const introspection = await introspectToken(input.authBaseUrl, token);

    if (!introspection.active) {
      const unauthorizedResponse = await input.onUnauthorized?.(c.req.raw);

      if (unauthorizedResponse) {
        return unauthorizedResponse;
      }

      return c.json({ error: "Unauthorized." }, 401);
    }

    c.set("dxUser", introspection.user);
    await next();
  };
};
