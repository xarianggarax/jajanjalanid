/**
 * Client-side Authentication Utilities
 * Handles token storage and retrieval in browser
 */

const TOKEN_KEY = 'accessToken'
const REFRESH_TOKEN_KEY = 'refreshToken'
const USER_KEY = 'user'

export const AuthClient = {
  /**
   * Save authentication tokens to localStorage
   */
  saveTokens(accessToken: string, refreshToken: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, accessToken)
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    }
  },

  /**
   * Get access token from localStorage
   */
  getAccessToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(TOKEN_KEY)
    }
    return null
  },

  /**
   * Alias for getAccessToken
   */
  getToken(): string | null {
    return this.getAccessToken()
  },

  /**
   * Get refresh token from localStorage
   */
  getRefreshToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(REFRESH_TOKEN_KEY)
    }
    return null
  },

  /**
   * Save user data to localStorage
   */
  saveUser(user: any) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    }
  },

  /**
   * Get user data from localStorage
   */
  getUser(): any | null {
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem(USER_KEY)
      if (userStr) {
        try {
          return JSON.parse(userStr)
        } catch {
          return null
        }
      }
    }
    return null
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.getAccessToken()
  },

  /**
   * Clear all authentication data
   */
  logout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(REFRESH_TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    }
  },

  /**
   * Get user role from stored user data
   */
  getUserRole(): 'admin' | 'warung' | null {
    const user = this.getUser()
    return user?.role || null
  },

  /**
   * Get warung_id from stored user data
   */
  getWarungId(): string | null {
    const user = this.getUser()
    return user?.warung_id || null
  },
}
