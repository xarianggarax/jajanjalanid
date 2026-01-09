import { NextResponse } from 'next/server'
import { withWarung, AuthenticatedRequest } from '@/lib/middleware/auth'
import { UserRepository } from '@/lib/db/userRepository'
import { PasswordService } from '@/lib/services/password'
import { z } from 'zod'

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Password saat ini wajib diisi'),
  newPassword: z
    .string()
    .min(8, 'Password baru minimal 8 karakter')
    .regex(/[A-Z]/, 'Password harus mengandung huruf kapital')
    .regex(/[a-z]/, 'Password harus mengandung huruf kecil')
    .regex(/[0-9]/, 'Password harus mengandung angka'),
  confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Konfirmasi password tidak cocok',
  path: ['confirmPassword'],
})

async function handler(req: AuthenticatedRequest) {
  try {
    const body = await req.json()
    const validatedData = updatePasswordSchema.parse(body)

    const userId = req.user?.userId
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID tidak ditemukan' },
        { status: 401 }
      )
    }

    // Get current user data
    const user = await UserRepository.findById(userId)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User tidak ditemukan' },
        { status: 404 }
      )
    }

    // Verify current password
    const isPasswordValid = await PasswordService.verify(
      validatedData.currentPassword,
      user.Password
    )

    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, error: 'Password saat ini salah' },
        { status: 400 }
      )
    }

    // Hash new password
    const hashedPassword = await PasswordService.hash(validatedData.newPassword)

    // Update password
    await UserRepository.update(userId, {
      password: hashedPassword,
    })

    return NextResponse.json({
      success: true,
      message: 'Password berhasil diubah',
    })
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      )
    }

    console.error('Error updating password:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal mengubah password' },
      { status: 500 }
    )
  }
}

export const PUT = withWarung(handler)
