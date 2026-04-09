import { z } from 'zod';

const schema = z
  .object({
    token: z.string().min(1, 'Token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100, 'Password must not exceed 100 characters'),
    passwordConfirmation: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: 'Password confirmation does not match',
    path: ['passwordConfirmation'],
  });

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

  const { token, password } = result.data;

  const resetToken = await db.passwordResetToken.findUnique({
    where: { token },
  });

  if (!resetToken) {
    throw createError({
      statusCode: 400,
      message: 'Invalid or already used token',
    });
  }

  if (resetToken.expiresAt < new Date()) {
    await db.passwordResetToken.delete({ where: { id: resetToken.id } });
    throw createError({
      statusCode: 400,
      message: 'Token has expired. Please request a new password reset.',
    });
  }

  const hashedPassword = await hashPassword(password);

  // Update password, delete reset token, and invalidate all active sessions
  // in a single transaction (logs out from all devices)
  await db.$transaction([
    db.user.update({
      where: { id: resetToken.userId },
      data: { password: hashedPassword },
    }),
    db.passwordResetToken.delete({ where: { id: resetToken.id } }),
    db.refreshToken.deleteMany({ where: { userId: resetToken.userId } }),
  ]);

  return {
    message:
      'Password reset successfully. Please log in with your new password.',
  };
});
