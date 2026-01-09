import { NextRequest, NextResponse } from 'next/server'
import { JWTService, JWTPayload } from '@/lib/services/jwt'
import { UserRole } from '@/types/user'

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload
}

/**
 * JWT Authentication Middleware
 * Validates JWT token from Authorization header
 */
export function withAuth(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
  return async (req: NextRequest) => {
    try {
      // Get token from Authorization header
      const authHeader = req.headers.get('authorization')

      if (!authHeader) {
        return NextResponse.json(
          {
            success: false,
            error: 'Token tidak ditemukan. Silakan login terlebih dahulu',
          },
          { status: 401 }
        )
      }

      // Extract token from "Bearer <token>"
      const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader

      if (!token) {
        return NextResponse.json(
          {
            success: false,
            error: 'Format token tidak valid',
          },
          { status: 401 }
        )
      }

      // Verify token
      const payload = JWTService.verifyAccessToken(token)

      // Attach user data to request
      const authenticatedReq = req as AuthenticatedRequest
      authenticatedReq.user = payload

      // Call the actual handler
      return await handler(authenticatedReq)
    } catch (error: any) {
      return NextResponse.json(
        {
          success: false,
          error: error.message || 'Token tidak valid atau sudah kadaluarsa',
        },
        { status: 401 }
      )
    }
  }
}

/**
 * RBAC Middleware
 * Checks if user has required role(s)
 */
export function withRole(allowedRoles: UserRole[]) {
  return (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return withAuth(async (req: AuthenticatedRequest) => {
      const user = req.user

      if (!user) {
        return NextResponse.json(
          {
            success: false,
            error: 'User tidak terautentikasi',
          },
          { status: 401 }
        )
      }

      // Check if user's role is in allowed roles
      if (!allowedRoles.includes(user.role)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Akses ditolak. Anda tidak memiliki permission untuk mengakses resource ini',
            requiredRoles: allowedRoles,
            userRole: user.role,
          },
          { status: 403 }
        )
      }

      // Call the actual handler
      return await handler(req)
    })
  }
}

/**
 * Admin Only Middleware
 */
export function withAdmin(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
  return withRole([UserRole.ADMIN])(handler)
}

/**
 * Warung Owner Only Middleware
 */
export function withWarung(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
  return withRole([UserRole.WARUNG])(handler)
}

/**
 * Admin or Warung Middleware
 */
export function withAdminOrWarung(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
  return withRole([UserRole.ADMIN, UserRole.WARUNG])(handler)
}
