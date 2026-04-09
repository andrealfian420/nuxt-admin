import { z } from 'zod';

const schema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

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

  // Delete refresh token from DB. If token does not exist, no error is thrown
  // (idempotent logout — safe to call multiple times)
  await db.refreshToken.deleteMany({
    where: { token: result.data.refreshToken },
  });

  return { message: 'Logged out successfully' };
});
