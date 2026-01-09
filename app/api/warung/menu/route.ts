import { NextRequest, NextResponse } from 'next/server'
import { withWarung, AuthenticatedRequest } from '@/lib/middleware/auth'
import { MenuRepository } from '@/lib/db/menuRepository'
import { WarungRepository } from '@/lib/db/warungRepository'

// GET - List all menus for logged in warung
async function getHandler(req: AuthenticatedRequest) {
  try {
    const userId = req.user?.userId

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get warung for this user
    const warung = await WarungRepository.findByOwnerId(userId)

    if (!warung) {
      return NextResponse.json(
        { error: 'Warung not found' },
        { status: 404 }
      )
    }

    // Get all menus for this warung
    const menus = await MenuRepository.findByWarungId(warung.id)

    return NextResponse.json({ success: true, data: menus })
  } catch (error) {
    console.error('Error fetching menus:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch menus' },
      { status: 500 }
    )
  }
}

// POST - Create new menu
async function postHandler(req: AuthenticatedRequest) {
  try {
    const userId = req.user?.userId

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get warung for this user
    const warung = await WarungRepository.findByOwnerId(userId)

    if (!warung) {
      return NextResponse.json(
        { error: 'Warung not found' },
        { status: 404 }
      )
    }

    const body = await req.json()
    const { name, description, price, image_url, stock, is_active } = body

    if (!name || !description || price === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: name, description, price' },
        { status: 400 }
      )
    }

    const menu = await MenuRepository.create({
      warung_id: warung.id,
      name,
      description,
      price: Number(price),
      image_url: image_url || '',
      stock: stock !== undefined ? Number(stock) : 0,
      is_active: is_active ?? true
    })

    return NextResponse.json(
      { 
        success: true,
        message: 'Menu created successfully',
        data: menu 
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error creating menu:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create menu' },
      { status: 500 }
    )
  }
}

// PUT - Update menu
async function putHandler(req: AuthenticatedRequest) {
  try {
    const userId = req.user?.userId

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get warung for this user
    const warung = await WarungRepository.findByOwnerId(userId)

    if (!warung) {
      return NextResponse.json(
        { error: 'Warung not found' },
        { status: 404 }
      )
    }

    const body = await req.json()
    const { id, name, description, price, image_url, stock, is_active } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Missing menu ID' },
        { status: 400 }
      )
    }

    // Verify menu belongs to this warung
    const menu = await MenuRepository.findById(id)
    if (!menu || menu.warung_id !== warung.id) {
      return NextResponse.json(
        { error: 'Menu not found or unauthorized' },
        { status: 404 }
      )
    }

    const updated = await MenuRepository.update(id, {
      ...(name && { name }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price: Number(price) }),
      ...(image_url !== undefined && { image_url }),
      ...(stock !== undefined && { stock: Number(stock) }),
      ...(is_active !== undefined && { is_active })
    })

    if (!updated) {
      return NextResponse.json(
        { error: 'Failed to update menu' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Menu updated successfully'
    })
  } catch (error: any) {
    console.error('Error updating menu:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update menu' },
      { status: 500 }
    )
  }
}

// DELETE - Delete menu
async function deleteHandler(req: AuthenticatedRequest) {
  try {
    const userId = req.user?.userId

    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get warung for this user
    const warung = await WarungRepository.findByOwnerId(userId)

    if (!warung) {
      return NextResponse.json(
        { error: 'Warung not found' },
        { status: 404 }
      )
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Missing menu ID' },
        { status: 400 }
      )
    }

    // Verify menu belongs to this warung
    const menu = await MenuRepository.findById(id)
    if (!menu || menu.warung_id !== warung.id) {
      return NextResponse.json(
        { error: 'Menu not found or unauthorized' },
        { status: 404 }
      )
    }

    const deleted = await MenuRepository.delete(id)

    if (!deleted) {
      return NextResponse.json(
        { error: 'Failed to delete menu' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Menu deleted successfully'
    })
  } catch (error: any) {
    console.error('Error deleting menu:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete menu' },
      { status: 500 }
    )
  }
}

export const GET = withWarung(getHandler)
export const POST = withWarung(postHandler)
export const PUT = withWarung(putHandler)
export const DELETE = withWarung(deleteHandler)
