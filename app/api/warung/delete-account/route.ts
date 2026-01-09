import { NextResponse } from 'next/server'
import { withWarung, AuthenticatedRequest } from '@/lib/middleware/auth'
import { UserRepository } from '@/lib/db/userRepository'
import { WarungRepository } from '@/lib/db/warungRepository'
import { UserStatus } from '@/types/user'

async function handler(req: AuthenticatedRequest) {
  try {
    const userId = req.user?.userId

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID tidak ditemukan' },
        { status: 401 }
      )
    }

    // Deactivate warung (set is_active to false)
    const warung = await WarungRepository.findByOwnerId(userId)
    if (warung) {
      await WarungRepository.update(warung.id, {
        is_active: false
      })
    }

    // Deactivate user account (soft delete)
    const updated = await UserRepository.update(userId, {
      status: UserStatus.INACTIVE
    })

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Gagal menonaktifkan akun' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Akun berhasil dinonaktifkan',
    })
  } catch (error: any) {
    console.error('Error deactivating account:', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan saat menonaktifkan akun' },
      { status: 500 }
    )
  }
}

export const DELETE = withWarung(handler)
