/**
 * Guard function to protect server routes.
 * Reads the Bearer token from the Authorization header,
 * verifies it and returns the decoded JWT payload.
 *
 * Usage in a route handler:
 *   const payload = requireAuth(event)
 *   // payload.sub = userId, payload.email, payload.name
 *
 * @param {import('h3').H3Event} event
 * @returns {{ sub: number, email: string, name: string, iat: number, exp: number }}
 */
export const requireAuth = (event) => {
  const authHeader = getHeader(event, 'authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    throw createError({
      statusCode: 401,
      message: 'Unauthorized: no token provided',
    });
  }

  const token = authHeader.substring(7);

  try {
    return verifyAccessToken(token);
  } catch {
    throw createError({
      statusCode: 401,
      message: 'Unauthorized: token is invalid or expired',
    });
  }
};
