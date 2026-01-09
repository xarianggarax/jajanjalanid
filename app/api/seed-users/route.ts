import { NextRequest, NextResponse } from 'next/server'
import { UserRepository } from '@/lib/db/userRepository'
import { UserRole, UserStatus, CreateUserInput } from '@/types/user'
import { PasswordService } from '@/lib/services/password'

const dummyUsers: CreateUserInput[] = [
  // Admin
  {
    name: 'Administrator',
    email: 'admin@jajanjalan.id',
    phone: '081234567890',
    password: 'admin123',
    role: UserRole.ADMIN,
    status: UserStatus.ACTIVE,
  },
  // Warung Owners
  {
    name: 'Bu Siti',
    email: 'siti@warung.id',
    phone: '081234567891',
    password: 'warung123',
    role: UserRole.WARUNG,
    status: UserStatus.ACTIVE,
  },
  {
    name: 'Pak Ahmad',
    email: 'ahmad@kedai.id',
    phone: '081234567892',
    password: 'warung123',
    role: UserRole.WARUNG,
    status: UserStatus.ACTIVE,
  },
  {
    name: 'Ibu Ani',
    email: 'ani@depot.id',
    phone: '081234567893',
    password: 'warung123',
    role: UserRole.WARUNG,
    status: UserStatus.ACTIVE,
  },
  {
    name: 'Pak Budi',
    email: 'budi@warung.id',
    phone: '081234567894',
    password: 'warung123',
    role: UserRole.WARUNG,
    status: UserStatus.ACTIVE,
  },
  {
    name: 'Mak Ijah',
    email: 'ijah@warung.id',
    phone: '081234567895',
    password: 'warung123',
    role: UserRole.WARUNG,
    status: UserStatus.ACTIVE,
  },
  {
    name: 'Mas Anto',
    email: 'anto@kedai.id',
    phone: '081234567896',
    password: 'warung123',
    role: UserRole.WARUNG,
    status: UserStatus.INACTIVE,
  },
]

export async function POST(request: NextRequest) {
  try {
    const results = {
      success: [] as string[],
      failed: [] as { email: string; error: string }[],
    }

    for (const userData of dummyUsers) {
      try {
        // Check if user already exists
        const existingUser = await UserRepository.findByEmail(userData.email)
        if (existingUser) {
          results.failed.push({
            email: userData.email,
            error: 'User already exists',
          })
          continue
        }

        // Hash password before creating user
        const hashedPassword = await PasswordService.hash(userData.password)

        await UserRepository.create({
          ...userData,
          password: hashedPassword,
        })
        results.success.push(userData.email)
      } catch (error: any) {
        results.failed.push({
          email: userData.email,
          error: error.message,
        })
      }
    }

    return NextResponse.json({
      message: 'Seeding completed',
      total: dummyUsers.length,
      inserted: results.success.length,
      failed: results.failed.length,
      results,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// GET endpoint to view dummy data without inserting
export async function GET() {
  return NextResponse.json({
    message: 'Dummy users data',
    total: dummyUsers.length,
    users: dummyUsers.map(u => ({
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
    })),
  })
}
