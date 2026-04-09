import { z } from 'zod';
import { randomBytes } from 'crypto';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email format'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must not exceed 100 characters'),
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

  const { name, email, password } = result.data;

  const existingUser = await db.user.findUnique({ where: { email } });
  if (existingUser) {
    throw createError({
      statusCode: 409,
      message: 'Email is already registered',
    });
  }

  const hashedPassword = await hashPassword(password);

  const user = await db.user.create({
    data: { name, email, password: hashedPassword },
  });

  // Create email verification token (valid for 24 hours)
  const token = randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await db.emailVerificationToken.create({
    data: { token, userId: user.id, expiresAt },
  });

  await sendVerificationEmail({ name: user.name, email: user.email }, token);

  return {
    message:
      'Registration successful. Please check your email to verify your account.',
  };
});
