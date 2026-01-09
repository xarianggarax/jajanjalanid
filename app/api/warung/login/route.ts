import { NextRequest, NextResponse } from 'next/server'
import { UserRepository } from '@/lib/db/userRepository'
import { PasswordService } from '@/lib/services/password'
import { JWTService } from '@/lib/services/jwt'
import { loginSchema } from '@/lib/validations/login'
import { UserRole, UserStatus } from '@/types/user'
import { ZodError } from 'zod'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const validatedData = loginSchema.parse(body)

    // Find user by email
    const user = await UserRepository.findByEmail(validatedData.email)

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Email atau password salah',
        },
        { status: 401 }
      )
    }

    // Check if user is warung owner
    if (user.role !== UserRole.WARUNG) {
      return NextResponse.json(
        {
          success: false,
          error: 'Akses ditolak. Endpoint ini hanya untuk pemilik warung',
        },
        { status: 403 }
      )
    }

    // Check user status
    if (user.status === UserStatus.SUSPENDED) {
      return NextResponse.json(
        {
          success: false,
          error: 'Akun Anda telah di-suspend. Hubungi administrator',
        },
        { status: 403 }
      )
    }

    if (user.status === UserStatus.INACTIVE) {
      return NextResponse.json(
        {
          success: false,
          error: 'Akun Anda tidak aktif. Silakan hubungi administrator',
        },
        { status: 403 }
      )
    }

    // Verify password
    const isPasswordValid = await PasswordService.verify(validatedData.password, user.Password)

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          error: 'Email atau password salah',
        },
        { status: 401 }
      )
    }

    // Generate JWT tokens
    const tokens = JWTService.generateTokenPair({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      warung_id: user.warung_id,
    })

    // Return success response
    return NextResponse.json(
      {
        success: true,
        message: 'Login berhasil',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          warung_id: user.warung_id,
        },
        tokens,
      },
      { status: 200 }
    )
  } catch (error: any) {
    // Handle validation errors
    if (error instanceof ZodError) {
      const fieldErrors = error.errors.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }))

      return NextResponse.json(
        {
          success: false,
          error: 'Validasi gagal',
          errors: fieldErrors,
        },
        { status: 400 }
      )
    }

    // Handle other errors
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Terjadi kesalahan pada server',
      },
      { status: 500 }
    )
  }
}
