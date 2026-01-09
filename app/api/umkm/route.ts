import { NextRequest, NextResponse } from 'next/server'
import { WarungRepository } from '@/lib/db/warungRepository'
import { UserRepository } from '@/lib/db/userRepository'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const search = searchParams.get('search')

    // Get all active warungs
    const warungs = await WarungRepository.findAll({ is_active: true })

    // Get owner data for each warung and filter by active owner
    const warungList = await Promise.all(
      warungs.map(async (warung) => {
        const owner = await UserRepository.findById(warung.owner_user_id)
        
        // Only return warung if owner is active
        if (!owner || owner.status !== 'active') {
          return null
        }
        
        return {
          id: warung.id,
          name: warung.name,
          category: warung.category,
          description: warung.description,
          address: warung.address,
          village: warung.address, // Using address as village for now
          image: warung.logo_url,
          status: 'Buka',
          is_active: warung.is_active,
          owner_status: owner.status
        }
      })
    )
    
    // Filter out null values (warungs with inactive owners)
    const activeWarungList = warungList.filter(w => w !== null)

    // Filter by category if provided
    let filteredWarungs = activeWarungList
    if (category && category !== 'semua') {
      filteredWarungs = activeWarungList.filter(w => 
        w.category?.toLowerCase().includes(category.toLowerCase())
      )
    }

    // Filter by search query if provided
    if (search) {
      const searchLower = search.toLowerCase()
      filteredWarungs = filteredWarungs.filter(w =>
        w.name.toLowerCase().includes(searchLower) ||
        w.category?.toLowerCase().includes(searchLower) ||
        w.description?.toLowerCase().includes(searchLower)
      )
    }

    return NextResponse.json({ data: filteredWarungs })
  } catch (error) {
    console.error('Error fetching warungs:', error)
    return NextResponse.json(
      { error: 'Failed to fetch warungs' },
      { status: 500 }
    )
  }
}
