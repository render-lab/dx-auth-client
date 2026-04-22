export const buildLoginUrl = (authBaseUrl, returnTo) => {
    const url = new URL("/login", authBaseUrl);
    url.searchParams.set("returnTo", returnTo);
    return url.toString();
};
export const getCodeFromUrl = (urlValue) => {
    const url = new URL(urlValue);
    return url.searchParams.get("dx_code");
};
export const getErrorFromUrl = (urlValue) => {
    const url = new URL(urlValue);
    return url.searchParams.get("dx_error");
};
export const exchangeCode = async (authBaseUrl, code) => {
    const response = await fetch(new URL("/exchange", authBaseUrl), {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ code }),
    });
    if (!response.ok) {
        const body = (await response.json().catch(() => null));
        throw new Error(body?.error ?? `Code exchange failed with status ${response.status}`);
    }
    return (await response.json());
};
export const introspectToken = async (authBaseUrl, token) => {
    const response = await fetch(new URL("/introspect", authBaseUrl), {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ token }),
    });
    return (await response.json());
};
export const createDxAuthMiddleware = (input) => {
    const resolveToken = input.tokenResolver ??
        ((request) => {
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
//# sourceMappingURL=index.js.map