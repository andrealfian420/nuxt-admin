import { z } from 'zod';
import { randomBytes } from 'crypto';

const schema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// Refresh token is valid for 30 days (in milliseconds)
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  const result = schema.safeParse(body);
  if (!result.success) {
    throw createError({
      statusCode: 422,
      message: 'Validation failed',
      data: result.error.flatten().fieldErrors,
    });
  }

  const { email, password } = result.data;

  const user = await db.user.findUnique({ where: { email } });

  // Use the same error message for "user not found" and "incorrect password"
  // to prevent user enumeration attacks
  if (!user || !(await comparePassword(password, user.password))) {
    throw createError({
      statusCode: 401,
      message: 'Invalid email or password',
    });
  }

  if (!user.isEmailVerified) {
    throw createError({
      statusCode: 403,
      message: 'Email not verified. Please check your inbox or spam folder.',
    });
  }

  // Access token (JWT, valid for 1 day)
  const accessToken = generateAccessToken({
    sub: user.id,
    email: user.email,
    name: user.name,
  });

  // Refresh token (opaque random string, stored in DB, valid for 30 days)
  const refreshToken = randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  await db.refreshToken.create({
    data: { token: refreshToken, userId: user.id, expiresAt },
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: 86400, // 1 day in seconds, for client reference
  };
});
