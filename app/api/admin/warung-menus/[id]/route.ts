
import { NextRequest, NextResponse } from 'next/server'
import { JWTService } from '@/lib/services/jwt'
import { MenuRepository } from '@/lib/db/menuRepository'

export async function PUT(
    req: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    try {
        // Verify JWT
        const authHeader = req.headers.get('authorization')
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }
        const token = authHeader.split(' ')[1]
        const decoded = JWTService.verifyAccessToken(token)
        if (!decoded || decoded.role !== 'admin') {
            return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
        }

        const id = params.id
        if (!id) {
            return NextResponse.json({ success: false, error: 'Menu ID required' }, { status: 400 })
        }

        const formData = await req.formData()
        const name = formData.get('name') as string
        const price = formData.get('price') as string
        const stock = formData.get('stock') as string
        const description = formData.get('description') as string
        const image = formData.get('image') as File | null
        const is_active = formData.get('is_active') // 'true' or 'false'

        const updateData: any = {}
        if (name) updateData.name = name
        if (price) updateData.price = parseFloat(price)
        if (stock) updateData.stock = parseInt(stock)
        if (description !== null) updateData.description = description
        if (is_active !== null) updateData.is_active = is_active === 'true'

        // Handle Image Upload if exists
        if (image && image.size > 0) {
            // Validate file type
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png']
            if (allowedTypes.includes(image.type) && image.size <= 2 * 1024 * 1024) {
                const { mkdir, writeFile } = await import('fs/promises')
                const { existsSync } = await import('fs')
                const path = await import('path')
                const { v4: uuidv4 } = await import('uuid')

                const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'menus')
                if (!existsSync(uploadDir)) {
                    await mkdir(uploadDir, { recursive: true })
                }

                const fileExtension = image.name.split('.').pop()
                const uniqueFilename = `${uuidv4()}.${fileExtension}`
                const filePath = path.join(uploadDir, uniqueFilename)

                const bytes = await image.arrayBuffer()
                const buffer = Buffer.from(bytes)
                await writeFile(filePath, buffer)

                updateData.image_url = `/uploads/menus/${uniqueFilename}`
            }
        }

        const updated = await MenuRepository.update(id, updateData)

        if (!updated) {
            return NextResponse.json({ success: false, error: 'Menu not found or not modified' }, { status: 404 })
        }

        return NextResponse.json({ success: true, message: 'Menu updated successfully' })

    } catch (error: any) {
        console.error('Error updating menu:', error)
        return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
}

export async function DELETE(
    req: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params;
    try {
        // Verify JWT
        const authHeader = req.headers.get('authorization')
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }
        const token = authHeader.split(' ')[1]
        const decoded = JWTService.verifyAccessToken(token)
        if (!decoded || decoded.role !== 'admin') {
            return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
        }

        const id = params.id
        if (!id) {
            return NextResponse.json({ success: false, error: 'Menu ID required' }, { status: 400 })
        }

        const deleted = await MenuRepository.delete(id)

        if (!deleted) {
            return NextResponse.json({ success: false, error: 'Menu not found' }, { status: 404 })
        }

        return NextResponse.json({ success: true, message: 'Menu deleted successfully' })

    } catch (error: any) {
        console.error('Error deleting menu:', error)
        return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
}
