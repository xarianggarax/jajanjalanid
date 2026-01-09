import { NextResponse } from 'next/server'
import { withWarung, AuthenticatedRequest } from '@/lib/middleware/auth'
import { UserRepository } from '@/lib/db/userRepository'
import { WarungRepository } from '@/lib/db/warungRepository'
import { WarungCategory } from '@/types/warung'
import { z } from 'zod'

const updateProfileSchema = z.object({
  // User data
  ownerName: z.string().min(1, 'Nama pemilik tidak boleh kosong'),
  email: z.string().email('Format email tidak valid'),
  phone: z.string().optional(),
  
  // Warung data
  name: z.string().min(1, 'Nama warung tidak boleh kosong'),
  category: z.nativeEnum(WarungCategory).optional(),
  description: z.string().optional(),
  address: z.string().optional(),
  village: z.string().optional(),
  openTime: z.string().optional(),
  closeTime: z.string().optional(),
  whatsappNumber: z.string().optional(),
  logo_url: z.string().optional().nullable(),
})

async function handler(req: AuthenticatedRequest) {
  try {
    const body = await req.json()
    const validatedData = updateProfileSchema.parse(body)

    const userId = req.user?.userId
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID tidak ditemukan' },
        { status: 401 }
      )
    }

    // Check if email is already used by another user
    if (validatedData.email !== req.user?.email) {
      const existingUser = await UserRepository.findByEmail(validatedData.email)
      if (existingUser && existingUser.id !== userId) {
        return NextResponse.json(
          { success: false, error: 'Email sudah digunakan oleh user lain' },
          { status: 400 }
        )
      }
    }

    // Update user profile
    await UserRepository.update(userId, {
      name: validatedData.ownerName,
      email: validatedData.email,
      phone: validatedData.phone,
    })

    // Check if warung exists for this user
    let warung = await WarungRepository.findByOwnerId(userId)
    
    // Combine open hours
    const openHours = validatedData.openTime && validatedData.closeTime 
      ? `${validatedData.openTime}-${validatedData.closeTime}` 
      : undefined

    if (warung) {
      // Update existing warung
      await WarungRepository.update(warung.id, {
        name: validatedData.name,
        category: validatedData.category,
        description: validatedData.description,
        address: validatedData.address,
        village: validatedData.village,
        open_hours: openHours,
        whatsapp_number: validatedData.whatsappNumber,
        logo_url: validatedData.logo_url || undefined,
      })
    } else {
      // Create new warung
      await WarungRepository.create({
        owner_user_id: userId,
        name: validatedData.name,
        category: validatedData.category,
        description: validatedData.description,
        address: validatedData.address,
        village: validatedData.village,
        open_hours: openHours,
        whatsapp_number: validatedData.whatsappNumber,
        logo_url: validatedData.logo_url || undefined,
        is_active: true,
      })
    }

    // Get updated data
    const updatedUser = await UserRepository.findById(userId)
    const updatedWarung = await WarungRepository.findByOwnerId(userId)

    return NextResponse.json({
      success: true,
      message: 'Profil berhasil diperbarui',
      user: {
        id: updatedUser?.id,
        name: updatedUser?.name,
        email: updatedUser?.email,
        phone: updatedUser?.phone,
        role: updatedUser?.role,
      },
      warung: updatedWarung,
    })
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      )
    }

    console.error('Error updating profile:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal memperbarui profil' },
      { status: 500 }
    )
  }
}

export const PUT = withWarung(handler)
