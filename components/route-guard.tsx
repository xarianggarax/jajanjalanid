"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AuthClient } from '@/lib/utils/auth-client'

interface RouteGuardProps {
  children: React.ReactNode
  requiredRole?: 'admin' | 'warung'
  redirectTo?: string
}

/**
 * Route Guard Component
 * Protects routes from unauthenticated access
 * Checks for valid token and redirects if not found
 */
export function RouteGuard({ children, requiredRole, redirectTo }: RouteGuardProps) {
  const router = useRouter()
  const [isAuthorized, setIsAuthorized] = useState(false)

  useEffect(() => {
    // Check authentication
    const checkAuth = () => {
      const token = AuthClient.getAccessToken()
      const user = AuthClient.getUser()

      // No token = not authenticated
      if (!token) {
        const loginPath = requiredRole === 'admin' ? '/admin/login' : '/warung/login'
        router.push(redirectTo || loginPath)
        return
      }

      // Check role if required
      if (requiredRole && user?.role !== requiredRole) {
        // Wrong role - redirect to correct login
        const loginPath = requiredRole === 'admin' ? '/admin/login' : '/warung/login'
        router.push(loginPath)
        return
      }

      // All checks passed
      setIsAuthorized(true)
    }

    checkAuth()
  }, [router, requiredRole, redirectTo])

  // Show nothing while checking
  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Memeriksa autentikasi...</p>
        </div>
      </div>
    )
  }

  // Render children if authorized
  return <>{children}</>
}

/**
 * HOC untuk protect pages
 * Usage: export default withAuth(YourPage, 'admin')
 */
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  requiredRole?: 'admin' | 'warung'
) {
  return function ProtectedRoute(props: P) {
    return (
      <RouteGuard requiredRole={requiredRole}>
        <Component {...props} />
      </RouteGuard>
    )
  }
}
