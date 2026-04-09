/**
 * Guest middleware — for pages that should only be accessible when NOT logged in
 * (login, forgot-password, etc.).
 * Redirects already-authenticated users to the dashboard.
 */
export default defineNuxtRouteMiddleware(() => {
  const authStore = useAuthStore();

  if (authStore.isLoggedIn) {
    return navigateTo('/admin/dashboard');
  }
});
