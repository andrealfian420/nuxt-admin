/**
 * Runs once on the client when the app boots.
 * Restores the auth session from localStorage before any page renders,
 * so protected routes can check `authStore.isLoggedIn` synchronously.
 */
export default defineNuxtPlugin(async () => {
  const authStore = useAuthStore();
  await authStore.initAuth();
});
