/**
 * Auth middleware — protects routes that require authentication.
 * Add `definePageMeta({ middleware: 'auth' })` to any protected page.
 * Redirects unauthenticated users to the login page.
 */
export default defineNuxtRouteMiddleware(() => {
  const authStore = useAuthStore();

  if (!authStore.isLoggedIn) {
    return navigateTo('/admin');
  }
});
