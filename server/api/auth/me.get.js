export default defineEventHandler(async (event) => {
  const payload = requireAuth(event);

  const user = await db.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      isEmailVerified: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw createError({ statusCode: 404, message: 'User not found' });
  }

  return { user };
});
