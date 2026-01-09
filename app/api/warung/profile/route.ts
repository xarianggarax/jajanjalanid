import { NextResponse } from 'next/server'
import { withWarung, AuthenticatedRequest } from '@/lib/middleware/auth'
import { UserRepository } from '@/lib/db/userRepository'
import { WarungRepository } from '@/lib/db/warungRepository'

async function handler(req: AuthenticatedRequest) {
  const userId = req.user?.userId

  if (!userId) {
    return NextResponse.json(
      { success: false, error: 'User ID tidak ditemukan' },
      { status: 401 }
    )
  }

  // Get user data
  const user = await UserRepository.findById(userId)
  
  // Get warung data
  const warung = await WarungRepository.findByOwnerId(userId)

  return NextResponse.json({
    success: true,
    message: 'Welcome to warung dashboard',
    user: {
      id: user?.id,
      name: user?.name,
      email: user?.email,
      phone: user?.phone,
      role: user?.role,
    },
    warung: warung,
  })
}

export const GET = withWarung(handler)
