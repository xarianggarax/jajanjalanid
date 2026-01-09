import { NextRequest, NextResponse } from 'next/server'
import { UserRepository } from '@/lib/db/userRepository'
import { WarungRepository } from '@/lib/db/warungRepository'
import { JWTService } from '@/lib/services/jwt'

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.split(' ')[1]
    const decoded = JWTService.verifyAccessToken(token)

    if (!decoded || decoded.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      )
    }

    // Get all users with role 'warung'
    const allWarungUsers = await UserRepository.findAll({ role: 'warung' as any })

    // Get users who already have warung
    const usersWithWarung = await Promise.all(
      allWarungUsers.map(async (user) => {
        const warung = await WarungRepository.findByOwnerId(user.id)
        return warung ? user.id : null
      })
    )

    // Filter out users who already have warung
    const userIdsWithWarung = usersWithWarung.filter(id => id !== null)
    const availableUsers = allWarungUsers.filter(
      user => !userIdsWithWarung.includes(user.id) && user.status === 'active'
    )

    // Map to simplified format
    const users = availableUsers.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone
    }))

    return NextResponse.json({
      success: true,
      data: users,
    })
  } catch (error: any) {
    console.error('Error fetching available users:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch users' },
      { status: 500 }
    )
  }
}
