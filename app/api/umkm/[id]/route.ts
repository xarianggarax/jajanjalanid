import { NextRequest, NextResponse } from 'next/server'
import { WarungRepository } from '@/lib/db/warungRepository'
import { MenuRepository } from '@/lib/db/menuRepository'
import { UserRepository } from '@/lib/db/userRepository'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Get warung data
    const warung = await WarungRepository.findById(id)

    if (!warung) {
      return NextResponse.json(
        { error: 'Warung not found' },
        { status: 404 }
      )
    }

    // Get owner data
    const owner = await UserRepository.findById(warung.owner_user_id)

    // Get menus for this warung (only active menus for public view)
    const menus = await MenuRepository.findByWarungId(id, { is_active: true })

    // Filter out menus with stock = 0
    const availableMenus = menus.filter(menu => menu.stock > 0)

    // Construct response
    const warungDetail = {
      id: warung.id,
      name: warung.name,
      category: warung.category,
      description: warung.description,
      address: warung.address,
      village: warung.address,
      phone: warung.whatsapp_number,
      hours: warung.open_hours,
      image: warung.logo_url,
      status: warung.is_active ? 'Buka' : 'Tutup',
      is_active: warung.is_active,
      owner: {
        name: owner?.name || 'Unknown',
        email: owner?.email || '',
      },
      menus: availableMenus.map(menu => ({
        id: menu.id,
        name: menu.name,
        description: menu.description,
        price: menu.price,
        image_url: menu.image_url,
        stock: menu.stock,
        available: menu.is_active && menu.stock > 0
      }))
    }

    return NextResponse.json({ data: warungDetail })
  } catch (error) {
    console.error('Error fetching warung detail:', error)
    return NextResponse.json(
      { error: 'Failed to fetch warung detail' },
      { status: 500 }
    )
  }
}
