import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { JWTService } from '@/lib/services/jwt'

export async function GET(request: NextRequest) {
  try {
    // Verify JWT token
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.split(' ')[1]
    const decoded = JWTService.verifyAccessToken(token)

    if (!decoded || decoded.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin only' },
        { status: 403 }
      )
    }

    const client = await clientPromise
    const db = client.db('JajanJalanId')

    // Get warung_id from query if specified
    const { searchParams } = new URL(request.url)
    const warungId = searchParams.get('warung_id')

    if (warungId) {
      console.log('Fetching menus for warung_id:', warungId)

      // Get menus for specific warung
      const menus = await db.collection('menus')
        .find({ warung_id: warungId })
        .toArray()

      console.log('Found menus:', menus.length)

      return NextResponse.json({
        success: true,
        data: menus
      })
    } else {
      // Get all warungs with menu count
      const warungs = await db.collection('warungs')
        .find({})
        .toArray()

      const warungsWithMenuCount = await Promise.all(
        warungs.map(async (warung: any) => {
          const menuCount = await db.collection('menus')
            .countDocuments({ warung_id: warung.id })

          return {
            id: warung.id,
            name: warung.name,
            category: warung.category,
            village: warung.village,
            menuCount: menuCount,
            is_active: warung.is_active
          }
        })
      )

      return NextResponse.json({
        success: true,
        data: warungsWithMenuCount
      })
    }

  } catch (error: any) {
    console.error('Error fetching warung/menus:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch data'
      },
      { status: 500 }
    )
  }
}


export async function POST(request: NextRequest) {
  try {
    // Verify JWT token
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.split(' ')[1]
    const decoded = JWTService.verifyAccessToken(token)

    if (!decoded || decoded.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin only' },
        { status: 403 }
      )
    }

    const formData = await request.formData()
    const warung_id = formData.get('warung_id') as string
    const name = formData.get('name') as string
    const price = formData.get('price') as string
    const stock = formData.get('stock') as string
    const description = formData.get('description') as string
    const image = formData.get('image') as File | null

    if (!warung_id || !name || !price) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    let image_url = ''

    // Handle Image Upload
    if (image && image.size > 0) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'] // Limiting to basic types for now
      if (allowedTypes.includes(image.type)) {
        // Validate file size (max 2MB)
        if (image.size <= 2 * 1024 * 1024) {
          const { mkdir, writeFile } = await import('fs/promises')
          const { existsSync } = await import('fs')
          const path = await import('path')
          const { v4: uuidv4 } = await import('uuid')

          // Setup directory
          const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'menus')
          if (!existsSync(uploadDir)) {
            await mkdir(uploadDir, { recursive: true })
          }

          // Generate filename
          const fileExtension = image.name.split('.').pop()
          const uniqueFilename = `${uuidv4()}.${fileExtension}`
          const filePath = path.join(uploadDir, uniqueFilename)

          // Save file
          const bytes = await image.arrayBuffer()
          const buffer = Buffer.from(bytes)
          await writeFile(filePath, buffer)

          image_url = `/uploads/menus/${uniqueFilename}`
        }
      }
    }

    // Import dynamically to avoid circular dependencies if any, mostly for cleanness
    const { MenuRepository } = await import('@/lib/db/menuRepository')

    const newMenu = await MenuRepository.create({
      warung_id,
      name,
      price: parseFloat(price),
      stock: stock ? parseInt(stock) : 10, // Default stock 10
      description: description || '',
      image_url: image_url,
      is_active: true
    })

    return NextResponse.json({
      success: true,
      data: newMenu,
      message: 'Menu created successfully'
    })

  } catch (error: any) {
    console.error('Error creating menu:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to create menu'
      },
      { status: 500 }
    )
  }
}
