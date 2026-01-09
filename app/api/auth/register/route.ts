import { NextRequest, NextResponse } from 'next/server'
import { UserRepository } from '@/lib/db/userRepository'
import { PasswordService } from '@/lib/services/password'
import { registerSchema } from '@/lib/validations/auth'
import { UserStatus } from '@/types/user'
import { ZodError } from 'zod'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const validatedData = registerSchema.parse(body)

    // Check if email already exists
    const existingUser = await UserRepository.findByEmail(validatedData.email)
    if (existingUser) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Email sudah terdaftar',
          field: 'email'
        },
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await PasswordService.hash(validatedData.password)

    // Create user
    const user = await UserRepository.create({
      name: validatedData.name,
      email: validatedData.email,
      phone: validatedData.phone,
      password: hashedPassword,
      role: validatedData.role,
      status: UserStatus.ACTIVE,
    })

    // Remove sensitive data from response
    const { Password, _id, ...userResponse } = user

    return NextResponse.json(
      {
        success: true,
        message: 'Registrasi berhasil',
        user: userResponse,
      },
      { status: 201 }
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
