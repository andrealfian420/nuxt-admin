import { defineStore } from 'pinia';

/**
 * Decode a JWT payload (base64url) without verifying the signature.
 * Works seamlessly in both browser and Nuxt SSR environment.
 */
const decodeJwtPayload = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
};

/**
 * Returns true if the JWT access token is missing or within 30 s of expiry.
 */
const isTokenExpired = (token) => {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return true;
  return Date.now() >= (payload.exp - 30) * 1000;
};

export const useAuthStore = defineStore('auth', {
  state: () => ({
    /** Authenticated user object { id, name, email, isEmailVerified, createdAt } */
    user: null,
    /** JWT access token (short-lived, 1 day) */
    accessToken: null,
    /** Opaque refresh token (long-lived, 30 days, stored in DB) */
    refreshToken: null,
  }),

  getters: {
    /** True when an access token exists and has not expired */
    isLoggedIn: (state) =>
      !!state.accessToken && !isTokenExpired(state.accessToken),

    /** Bearer auth header for $fetch calls */
    authHeaders: (state) =>
      state.accessToken ? { Authorization: `Bearer ${state.accessToken}` } : {},
  },

  actions: {
    /**
     * Authenticate with email + password.
     * Persistedstate plugin automatically saves the new tokens and user data.
     */
    async login(email, password) {
      const data = await $fetch('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });

      this._setTokens(data.accessToken, data.refreshToken);
      await this.fetchUser();
    },

    /**
     * Invalidate the session on server and clear local state.
     * Persistedstate plugin automatically deletes the cookies/storage when state is cleared.
     */
    async logout() {
      try {
        if (this.refreshToken) {
          await $fetch('/api/auth/logout', {
            method: 'POST',
            body: { refreshToken: this.refreshToken },
          });
        }
      } catch {
        // Proceed with local logout even if the server call fails
      }

      this._clearAuth();
      await navigateTo('/admin');
    },

    /**
     * Exchange the stored refresh token for a fresh access + refresh pair.
     * Returns true on success, false on failure.
     */
    async refresh() {
      // Because of the plugin, this.refreshToken is automatically populated from Cookie/Storage when the app loads
      if (!this.refreshToken) return false;

      try {
        const data = await $fetch('/api/auth/refresh', {
          method: 'POST',
          body: { refreshToken: this.refreshToken },
        });

        this._setTokens(data.accessToken, data.refreshToken);
        return true;
      } catch {
        this._clearAuth();
        return false;
      }
    },

    /**
     * Fetch the current user profile from the server using the access token.
     */
    async fetchUser() {
      try {
        const data = await $fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${this.accessToken}` },
        });
        this.user = data.user;
      } catch {
        this.user = null;
      }
    },

    /**
     * Called once on app boot (e.g. in App.vue or a plugin).
     * State is ALREADY populated by the plugin before this runs.
     * We just need to check expiry and refresh if needed.
     */
    async initAuth() {
      if (!this.refreshToken) return;

      if (this.accessToken && !isTokenExpired(this.accessToken)) {
        // Tokens are still valid.
        // We fetch user again just in case data changed in backend,
        // or skip it if this.user is already hydrated and you want to save API calls.
        if (!this.user) {
          await this.fetchUser();
        }
        return;
      }

      // Access token expired — attempt silent refresh
      const refreshed = await this.refresh();
      if (refreshed) {
        await this.fetchUser();
      }
    },

    // ─── Private helpers ─────────────────────────────────────────────────────

    _setTokens(accessToken, refreshToken) {
      this.accessToken = accessToken;
      this.refreshToken = refreshToken;
    },

    _clearAuth() {
      this.user = null;
      this.accessToken = null;
      this.refreshToken = null;
    },
  },

  persist: true,
});
