import { z } from 'zod';
import { randomBytes } from 'crypto';

const schema = z.object({
  email: z.string().email('Invalid email format'),
});

// Reset token is valid for 1 hour
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  const result = schema.safeParse(body);
  if (!result.success) {
    throw createError({ statusCode: 422, message: 'Invalid email format' });
  }

  const { email } = result.data;

  // Always return a success response to prevent user enumeration attacks
  // (attackers should not be able to determine whether the email is registered or not)
  const user = await db.user.findUnique({ where: { email } });

  if (user && user.isEmailVerified) {
    // Delete old unused reset tokens
    await db.passwordResetToken.deleteMany({ where: { userId: user.id } });

    const token = randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await db.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt },
    });

    await sendPasswordResetEmail({ name: user.name, email: user.email }, token);
  }

  return {
    message:
      'If your email is registered, you will receive password reset instructions.',
  };
});
