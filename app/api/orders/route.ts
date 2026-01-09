import { NextRequest, NextResponse } from 'next/server'
import { OrderRepository } from '@/lib/db/orderRepository'
import { CreateOrderInput } from '@/types/order'
import { z } from 'zod'

const createOrderSchema = z.object({
  customer_name: z.string().min(2, 'Nama minimal 2 karakter'),
  warung_id: z.string().min(1, 'Warung ID required'),
  note: z.string().optional(),
  delivery_method: z.enum(['diantar', 'diambil']),
  delivery_address: z.string().optional(),
  pickup_time: z.string().optional(),
  items: z.array(z.object({
    menu_id: z.string(),
    menu_name: z.string().min(1, 'Nama menu required'),
    qty: z.number().int().positive(),
    price: z.number().nonnegative(),
  })).min(1, 'Minimal 1 item'),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    
    // Validate input
    const validatedData = createOrderSchema.parse(body)

    // Additional validation based on delivery method
    if (validatedData.delivery_method === 'diantar' && !validatedData.delivery_address) {
      return NextResponse.json(
        { success: false, error: 'Alamat pengiriman wajib diisi untuk metode diantar' },
        { status: 400 }
      )
    }

    if (validatedData.delivery_method === 'diambil' && !validatedData.pickup_time) {
      return NextResponse.json(
        { success: false, error: 'Jam pengambilan wajib diisi untuk metode diambil' },
        { status: 400 }
      )
    }

    // Create order
    const order = await OrderRepository.create(validatedData as CreateOrderInput)

    return NextResponse.json({
      success: true,
      message: 'Order berhasil dibuat',
      data: order,
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating order:', error)
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create order' },
      { status: 500 }
    )
  }
}
