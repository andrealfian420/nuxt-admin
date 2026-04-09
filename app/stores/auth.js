import { defineStore } from 'pinia';

/**
 * Decode a JWT payload (base64url) without verifying the signature.
 * Client-side only — used to read the `exp` claim.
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

const LS_ACCESS_TOKEN = 'auth_access_token';
const LS_REFRESH_TOKEN = 'auth_refresh_token';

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
     * Persists both tokens to localStorage.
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
     * Returns true on success, false on failure (clears auth on failure).
     */
    async refresh() {
      const storedRefreshToken =
        this.refreshToken ?? localStorage.getItem(LS_REFRESH_TOKEN);

      if (!storedRefreshToken) return false;

      try {
        const data = await $fetch('/api/auth/refresh', {
          method: 'POST',
          body: { refreshToken: storedRefreshToken },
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
     * Called once on app boot (client plugin).
     * Restores tokens from localStorage, refreshes if the access token is expired,
     * and hydrates the user object — so the session survives page reloads.
     */
    async initAuth() {
      const storedAccessToken = localStorage.getItem(LS_ACCESS_TOKEN);
      const storedRefreshToken = localStorage.getItem(LS_REFRESH_TOKEN);

      if (!storedRefreshToken) return;

      if (storedAccessToken && !isTokenExpired(storedAccessToken)) {
        // Tokens are still valid — hydrate state directly
        this.accessToken = storedAccessToken;
        this.refreshToken = storedRefreshToken;
        await this.fetchUser();
        return;
      }

      // Access token expired — attempt silent refresh using the refresh token
      this.refreshToken = storedRefreshToken;
      const refreshed = await this.refresh();
      if (refreshed) {
        await this.fetchUser();
      }
    },

    // ─── Private helpers ─────────────────────────────────────────────────────

    _setTokens(accessToken, refreshToken) {
      this.accessToken = accessToken;
      this.refreshToken = refreshToken;
      localStorage.setItem(LS_ACCESS_TOKEN, accessToken);
      localStorage.setItem(LS_REFRESH_TOKEN, refreshToken);
    },

    _clearAuth() {
      this.user = null;
      this.accessToken = null;
      this.refreshToken = null;
      localStorage.removeItem(LS_ACCESS_TOKEN);
      localStorage.removeItem(LS_REFRESH_TOKEN);
    },
  },
});
