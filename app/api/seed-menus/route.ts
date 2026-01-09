import { NextRequest, NextResponse } from 'next/server'
import { MenuRepository } from '@/lib/db/menuRepository'
import { WarungRepository } from '@/lib/db/warungRepository'

export async function POST(request: NextRequest) {
  try {
    // Get all warungs
    const warungs = await WarungRepository.findAll()

    if (warungs.length === 0) {
      return NextResponse.json(
        { error: 'No warungs found. Please create warungs first.' },
        { status: 400 }
      )
    }

    // Sample menu data
    const sampleMenus = [
      // Menu untuk warung pertama (Makanan)
      {
        name: 'Nasi Liwet Komplit',
        description: 'Nasi liwet dengan lauk lengkap: ayam, teri, tahu, tempe, dan sambal',
        price: 15000,
        image_url: '/menu/nasi-liwet.jpg',
        is_active: true
      },
      {
        name: 'Sayur Asem',
        description: 'Sayur asem segar dengan jagung, labu, kacang panjang, dan melinjo',
        price: 8000,
        image_url: '/menu/sayur-asem.jpg',
        is_active: true
      },
      {
        name: 'Pepes Ikan',
        description: 'Ikan segar dibumbui rempah dan dikukus dalam daun pisang',
        price: 12000,
        image_url: '/menu/pepes-ikan.jpg',
        is_active: true
      },
      {
        name: 'Ayam Goreng Kampung',
        description: 'Ayam kampung goreng dengan bumbu tradisional',
        price: 15000,
        image_url: '/menu/ayam-goreng.jpg',
        is_active: false
      },
      {
        name: 'Sambal Terasi',
        description: 'Sambal terasi pedas khas daerah',
        price: 5000,
        image_url: '/menu/sambal-terasi.jpg',
        is_active: true
      },
      {
        name: 'Tahu Tempe Goreng',
        description: 'Tahu dan tempe goreng renyah',
        price: 8000,
        image_url: '/menu/tahu-tempe.jpg',
        is_active: true
      }
    ]

    const menuPromises = []

    // Add menus to first 2 warungs
    for (let i = 0; i < Math.min(2, warungs.length); i++) {
      const warung = warungs[i]
      
      for (const menuData of sampleMenus) {
        menuPromises.push(
          MenuRepository.create({
            warung_id: warung.id,
            ...menuData
          })
        )
      }
    }

    await Promise.all(menuPromises)

    return NextResponse.json({
      message: 'Sample menus seeded successfully',
      count: menuPromises.length
    })
  } catch (error: any) {
    console.error('Error seeding menus:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to seed menus' },
      { status: 500 }
    )
  }
}
