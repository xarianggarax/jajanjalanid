import { NextRequest, NextResponse } from 'next/server'
import { MenuRepository } from '@/lib/db/menuRepository'

export async function POST(request: NextRequest) {
  try {
    const warungId = '7b5655b5-e6f4-433f-b30c-e6a75cbae811' // Warung Jalan Jalan

    // Data menu sesuai lampiran
    const menus = [
      {
        name: 'Nasi Liwet Komplit',
        description: 'Nasi liwet dengan lauk lengkap: ayam, teri, tahu, tempe, dan sambal',
        price: 15000,
        image_url: '',
        is_active: true
      },
      {
        name: 'Sayur Asem',
        description: 'Sayur asem segar dengan jagung, labu, kacang panjang, dan melinjo',
        price: 8000,
        image_url: '',
        is_active: true
      },
      {
        name: 'Pepes Ikan',
        description: 'Ikan segar dibumbui rempah dan dikukus dalam daun pisang',
        price: 12000,
        image_url: '',
        is_active: true
      },
      {
        name: 'Ayam Goreng Kampung',
        description: 'Ayam kampung goreng dengan bumbu tradisional',
        price: 15000,
        image_url: '',
        is_active: false // Tidak tersedia
      },
      {
        name: 'Sambal Terasi',
        description: 'Sambal terasi pedas khas daerah',
        price: 5000,
        image_url: '',
        is_active: true
      },
      {
        name: 'Tahu Tempe Goreng',
        description: 'Tahu dan tempe goreng renyah',
        price: 8000,
        image_url: '',
        is_active: true
      }
    ]

    const createdMenus = []

    for (const menuData of menus) {
      const menu = await MenuRepository.create({
        warung_id: warungId,
        ...menuData
      })
      createdMenus.push(menu)
    }

    return NextResponse.json({
      success: true,
      message: 'Menu untuk Warung Jalan Jalan berhasil ditambahkan',
      count: createdMenus.length,
      data: createdMenus
    })
  } catch (error: any) {
    console.error('Error seeding menu:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to seed menu' },
      { status: 500 }
    )
  }
}
