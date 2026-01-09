import { NextRequest, NextResponse } from 'next/server'
import { UserRepository } from '@/lib/db/userRepository'
import { WarungRepository } from '@/lib/db/warungRepository'
import { JWTService } from '@/lib/services/jwt'
import { UserStatus } from '@/types/user'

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

    const { searchParams } = new URL(req.url)
    const role = searchParams.get('role')

    // Get all users
    const users = await UserRepository.findAll()

    // Filter by role if specified
    let filteredUsers = users
    if (role && role !== 'all') {
      filteredUsers = users.filter(user => user.role === role)
    }

    // For warung users, get their warung info
    const usersWithWarung = await Promise.all(
      filteredUsers.map(async (user) => {
        if (user.role === 'warung') {
          const warung = await WarungRepository.findByOwnerId(user.id)
          return {
            ...user,
            warung: warung || null
          }
        }
        return user
      })
    )

    return NextResponse.json({
      success: true,
      data: usersWithWarung,
    })
  } catch (error: any) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch users' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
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

    const body = await req.json()
    const { userId, status } = body

    if (!userId || !status) {
      return NextResponse.json(
        { success: false, error: 'User ID and status are required' },
        { status: 400 }
      )
    }

    // Validate status
    const validStatuses = Object.values(UserStatus)
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status value' },
        { status: 400 }
      )
    }

    // Check if user is warung owner
    const user = await UserRepository.findById(userId)
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // Update user status
    const updated = await UserRepository.updateStatus(userId, status)

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'User not found or not updated' },
        { status: 404 }
      )
    }

    // If user is warung owner, update warung active status based on user status
    if (user.role === 'warung') {
      const warung = await WarungRepository.findByOwnerId(userId)
      if (warung) {
        // If user status is INACTIVE or SUSPENDED, deactivate warung
        // If user status is ACTIVE, activate warung
        const warungIsActive = status === UserStatus.ACTIVE
        await WarungRepository.update(warung.id, { is_active: warungIsActive })
      }
    }

    return NextResponse.json({
      success: true,
      message: 'User status updated successfully',
    })
  } catch (error: any) {
    console.error('Error updating user status:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update user status' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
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

    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await UserRepository.findById(userId)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    // If user is warung owner, also delete their warung
    if (user.role === 'warung') {
      const warung = await WarungRepository.findByOwnerId(userId)
      if (warung) {
        await WarungRepository.delete(warung.id)
      }
    }

    // Delete user
    const deleted = await UserRepository.delete(userId)

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete user' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully',
    })
  } catch (error: any) {
    console.error('Error deleting user:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete user' },
      { status: 500 }
    )
  }
}