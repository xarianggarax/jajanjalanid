import { NextRequest, NextResponse } from 'next/server'
import { UserRepository } from '@/lib/db/userRepository'
import { CreateUserInput, UserRole, UserStatus } from '@/types/user'

// GET: Fetch all users or single user by ID
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const role = searchParams.get('role')
    const status = searchParams.get('status')

    if (id) {
      const user = await UserRepository.findById(id)
      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }
      return NextResponse.json({ user })
    }

    const filter: any = {}
    if (role) filter.role = role
    if (status) filter.status = status

    const users = await UserRepository.findAll(filter)
    return NextResponse.json({ users })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST: Create new user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const input: CreateUserInput = {
      name: body.name,
      email: body.email,
      phone: body.phone,
      password: body.password,
      role: body.role || UserRole.WARUNG,
      status: body.status || UserStatus.ACTIVE,
    }

    // Basic validation
    if (!input.name || !input.email || !input.password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    const user = await UserRepository.create(input)

    // Remove Password from response
    const { Password, ...userWithoutPassword } = user
    
    return NextResponse.json({ user: userWithoutPassword }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

// PATCH: Update user
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 })
    }

    const body = await request.json()
    const user = await UserRepository.update(id, body)

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Remove Password from response
    const { Password, ...userWithoutPassword } = user

    return NextResponse.json({ user: userWithoutPassword })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

// DELETE: Delete user
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 })
    }

    const deleted = await UserRepository.delete(id)

    if (!deleted) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'User deleted successfully' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
