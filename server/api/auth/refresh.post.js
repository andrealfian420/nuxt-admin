import { z } from 'zod';
import { randomBytes } from 'crypto';

const schema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// Refresh token is valid for 30 days
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  const result = schema.safeParse(body);
  if (!result.success) {
    throw createError({
      statusCode: 422,
      message:
        result.error.flatten().fieldErrors.refreshToken?.[0] ??
        'Validation failed',
    });
  }

  const { refreshToken } = result.data;

  const storedToken = await db.refreshToken.findUnique({
    where: { token: refreshToken },
    include: { user: true },
  });

  if (!storedToken) {
    throw createError({ statusCode: 401, message: 'Invalid refresh token' });
  }

  // Check if the refresh token has expired
  if (storedToken.expiresAt < new Date()) {
    await db.refreshToken.delete({ where: { id: storedToken.id } });
    throw createError({
      statusCode: 401,
      message: 'Session has expired. Please log in again.',
    });
  }

  const { user } = storedToken;

  // Rotate refresh token: delete the old one, issue a new one
  // This prevents refresh token reuse attacks
  const newRefreshToken = randomBytes(40).toString('hex');
  const newExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  await db.refreshToken.update({
    where: { id: storedToken.id },
    data: { token: newRefreshToken, expiresAt: newExpiresAt },
  });

  const accessToken = generateAccessToken({
    sub: user.id,
    email: user.email,
    name: user.name,
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
    expiresIn: 86400,
  };
});
