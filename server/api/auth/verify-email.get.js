export default defineEventHandler(async (event) => {
  const { token } = getQuery(event);

  if (!token || typeof token !== 'string') {
    throw createError({
      statusCode: 400,
      message: 'Verification token is required',
    });
  }

  const verificationToken = await db.emailVerificationToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!verificationToken) {
    throw createError({
      statusCode: 400,
      message: 'Invalid or already used token',
    });
  }

  if (verificationToken.expiresAt < new Date()) {
    await db.emailVerificationToken.delete({
      where: { id: verificationToken.id },
    });
    throw createError({
      statusCode: 400,
      message: 'Token has expired. Please register again.',
    });
  }

  if (verificationToken.user.isEmailVerified) {
    return { message: 'Your email has already been verified. Please log in.' };
  }

  // Mark email as verified and delete the token in a single transaction
  await db.$transaction([
    db.user.update({
      where: { id: verificationToken.userId },
      data: { isEmailVerified: true },
    }),
    db.emailVerificationToken.delete({
      where: { id: verificationToken.id },
    }),
  ]);

  return { message: 'Email verified successfully. Please log in.' };
});
