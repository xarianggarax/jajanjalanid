export interface Menu {
  id: string
  warung_id: string
  name: string
  description: string
  price: number
  image_url: string
  stock: number
  is_active: boolean
  created_at: Date
  updated_at: Date
}

export interface CreateMenuInput {
  warung_id: string
  name: string
  description: string
  price: number
  image_url?: string
  stock?: number
  is_active?: boolean
}

export interface UpdateMenuInput {
  name?: string
  description?: string
  price?: number
  image_url?: string
  stock?: number
  is_active?: boolean
}
