import { NextResponse } from 'next/server'
import { withAdmin, AuthenticatedRequest } from '@/lib/middleware/auth'

async function handler(req: AuthenticatedRequest) {
  const user = req.user

  return NextResponse.json({
    success: true,
    message: 'Welcome to admin dashboard',
    user: {
      id: user?.userId,
      name: user?.name,
      email: user?.email,
      role: user?.role,
    },
  })
}

export const GET = withAdmin(handler)
