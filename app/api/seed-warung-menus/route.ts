import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { v4 as uuidv4 } from 'uuid'

// Data menu untuk setiap warung
const warungMenus: { [warungName: string]: { name: string; price: number; description: string }[] } = {
  "Ikan Bakar Wiro Sableng": [
    { name: "Ikan Nila Bakar Biasa", price: 18000, description: "Ikan nila bakar dengan bumbu khas" },
    { name: "Ikan Nila Bakar Pedas", price: 20000, description: "Ikan nila bakar dengan sambal pedas" },
    { name: "Ikan Gurame", price: 30000, description: "Ikan gurame bakar segar" },
    { name: "Ikan Lele", price: 15000, description: "Ikan lele bakar gurih" },
    { name: "Ikan Mujair", price: 17000, description: "Ikan mujair bakar bumbu spesial" },
    { name: "Tahu Tempe", price: 8000, description: "Tahu dan tempe goreng renyah" },
    { name: "Nasi Putih", price: 5000, description: "Nasi putih hangat" },
    { name: "Sambel Terasi", price: 5000, description: "Sambal terasi pedas khas" },
    { name: "Sambel Bawang", price: 5000, description: "Sambal bawang segar" },
    { name: "Es Teh", price: 3000, description: "Es teh manis segar" },
    { name: "Es Jeruk", price: 5000, description: "Es jeruk peras segar" },
    { name: "Air Es", price: 2000, description: "Air putih dingin" }
  ],
  "Bakso Inyong": [
    { name: "Bakso Beranak", price: 20000, description: "Bakso jumbo berisi bakso kecil di dalamnya" },
    { name: "Bakso Urat", price: 13000, description: "Bakso dengan tekstur urat kenyal" },
    { name: "Nasi Goreng + Telur", price: 15000, description: "Nasi goreng spesial dengan telur mata sapi" },
    { name: "Nasi Goreng", price: 12000, description: "Nasi goreng bumbu khas" },
    { name: "Mie Tek-Tek", price: 13000, description: "Mie goreng tek-tek dengan sayuran" },
    { name: "Nasi Ayam Penyet", price: 12000, description: "Ayam goreng penyet dengan sambal" },
    { name: "Nasi Ayam Bakar", price: 22000, description: "Ayam bakar bumbu dengan nasi" },
    { name: "Nasi Soto Ayam", price: 22000, description: "Soto ayam kuah bening dengan nasi" },
    { name: "Sop Buah / Es Campur", price: 15000, description: "Es campur segar dengan buah-buahan" },
    { name: "Aneka Minuman", price: 6000, description: "Pilihan minuman segar" }
  ],
  "Seblak Tumpeh 2": [
    { name: "Paket Hemat", price: 8000, description: "Kerupuk, mie, makaroni, telur" },
    { name: "Paket Kenyang", price: 12000, description: "Kerupuk, mie, makaroni, sosis, telur" },
    { name: "Paket Komplit", price: 15000, description: "Kerupuk, mie, makaroni, sosis, bakso, telur" },
    { name: "Paket Seafood", price: 18000, description: "Kerupuk, mie, makaroni, crab stick, bakso ikan, telur" },
    { name: "Paket Tumpah", price: 20000, description: "Kerupuk, mie, makaroni, sosis, bakso, ceker, telur" }
  ],
  "Sate Madura Agung": [
    { name: "Sate Ayam", price: 15000, description: "Sate ayam bumbu kacang khas Madura" },
    { name: "Sate Kambing", price: 25000, description: "Sate kambing empuk bumbu kecap" },
    { name: "Sop Ayam", price: 12000, description: "Sop ayam kuah bening hangat" },
    { name: "Nasi Putih", price: 5000, description: "Nasi putih hangat" },
    { name: "Es Teh", price: 3000, description: "Es teh manis segar" }
  ],
  "Saung Kuring": [
    { name: "Nasi Goreng", price: 10000, description: "Nasi goreng bumbu khas Sunda" },
    { name: "Sate Kambing", price: 25000, description: "Sate kambing empuk bumbu kecap" },
    { name: "Sate Ayam", price: 15000, description: "Sate ayam bumbu kacang" },
    { name: "Sop Kambing", price: 20000, description: "Sop kambing kuah gurih" },
    { name: "Sop Ayam", price: 12000, description: "Sop ayam kuah bening" },
    { name: "Nasi Putih", price: 4000, description: "Nasi putih hangat" },
    { name: "Nasi Soto", price: 18000, description: "Soto dengan nasi hangat" },
    { name: "Kopi Susu", price: 5000, description: "Kopi susu hangat atau dingin" },
    { name: "Teh Manis", price: 3000, description: "Teh manis hangat atau dingin" }
  ],
  "Martabak Bangka Syafaqilla": [
    { name: "Martabak Kacang", price: 15000, description: "Martabak manis topping kacang" },
    { name: "Martabak Coklat", price: 15000, description: "Martabak manis topping coklat" },
    { name: "Martabak Strawberry", price: 15000, description: "Martabak manis topping strawberry" },
    { name: "Martabak Blueberry", price: 15000, description: "Martabak manis topping blueberry" },
    { name: "Martabak Nanas", price: 15000, description: "Martabak manis topping nanas" },
    { name: "Martabak Wijen", price: 15000, description: "Martabak manis topping wijen" },
    { name: "Martabak Ketan", price: 15000, description: "Martabak manis topping ketan" },
    { name: "Martabak Keju", price: 18000, description: "Martabak manis topping keju" },
    { name: "Martabak Spesial", price: 25000, description: "Martabak manis dengan topping lengkap" }
  ],
  "Hauzz!!": [
    { name: "Caramel", price: 7000, description: "Minuman caramel segar" },
    { name: "Cappucino", price: 7000, description: "Minuman cappucino dingin" },
    { name: "Coklat", price: 7000, description: "Minuman coklat dingin" },
    { name: "Oreo", price: 7000, description: "Minuman oreo blend" },
    { name: "Hazelnut", price: 7000, description: "Minuman hazelnut segar" },
    { name: "Vanila", price: 7000, description: "Minuman vanila dingin" },
    { name: "Strawberry", price: 7000, description: "Minuman strawberry segar" },
    { name: "Milk Tea", price: 7000, description: "Milk tea segar" },
    { name: "Mangga", price: 7000, description: "Jus mangga segar" },
    { name: "Green Tea", price: 7000, description: "Minuman green tea dingin" },
    { name: "Taro", price: 7000, description: "Minuman taro segar" },
    { name: "Red Velvet", price: 7000, description: "Minuman red velvet" },
    { name: "Bubble Gum", price: 7000, description: "Minuman bubble gum" }
  ],
  "Bakso Begal Indah": [
    { name: "Begal Super", price: 22000, description: "Bakso begal porsi super besar" },
    { name: "Begal Sadis", price: 20000, description: "Bakso begal dengan level pedas sadis" },
    { name: "Begal Ceker", price: 18000, description: "Bakso begal dengan ceker ayam" },
    { name: "Bakso Iga Sadis", price: 25000, description: "Bakso iga sapi dengan level pedas" },
    { name: "Bakso Kosong", price: 10000, description: "Bakso kuah tanpa mie" },
    { name: "Bakso Tahu", price: 12000, description: "Bakso dengan tahu goreng" },
    { name: "Bakso Mercon", price: 15000, description: "Bakso dengan sambal mercon pedas" },
    { name: "Es Teh Manis", price: 3000, description: "Es teh manis segar" },
    { name: "Air Mineral", price: 3000, description: "Air mineral dingin" }
  ],
  "Seblak Prasmanan Gemoy": [
    { name: "Seblak Original", price: 8000, description: "Seblak original dengan bumbu khas" },
    { name: "Seblak Pedas Manis", price: 10000, description: "Seblak dengan bumbu pedas manis" },
    { name: "Seblak Asam Manis", price: 10000, description: "Seblak dengan bumbu asam manis" },
    { name: "Sosis Oseng Pedas", price: 10000, description: "Sosis oseng dengan sambal pedas" },
    { name: "Seafood Oseng Pedas", price: 15000, description: "Seafood oseng dengan sambal pedas" },
    { name: "Sosis Goreng", price: 8000, description: "Sosis goreng renyah" }
  ],
  "Kantin Ibu Rusdha": [
    { name: "Tanglor Isi 5 Tusuk", price: 5000, description: "Tahu bulat goreng isi 5 tusuk" },
    { name: "Aneka Keripik", price: 17000, description: "Berbagai pilihan keripik" },
    { name: "Piscok", price: 1500, description: "Pisang coklat goreng" },
    { name: "Tahu Isi", price: 1500, description: "Tahu isi sayuran goreng" },
    { name: "Tempe Goreng", price: 1500, description: "Tempe goreng renyah" },
    { name: "Pisang Goreng", price: 1500, description: "Pisang goreng crispy" },
    { name: "Martabak Telor", price: 3000, description: "Martabak telur mini" },
    { name: "Es Coklat Royal", price: 10000, description: "Es coklat royal premium" },
    { name: "Es Coklat Creamy", price: 8000, description: "Es coklat creamy lembut" },
    { name: "Es Coklat Delfi", price: 12000, description: "Es coklat Delfi premium" },
    { name: "Es Coklat Oreo", price: 10000, description: "Es coklat dengan oreo" }
  ],
  "RM Taliwang": [
    { name: "Paket Ayam Bakar", price: 22000, description: "Ayam bakar khas Taliwang dengan nasi dan lalapan" },
    { name: "Paket Ikan Nila Bakar", price: 25000, description: "Ikan nila bakar dengan nasi dan sambal" },
    { name: "Paket Pepes Ikan Patin", price: 17000, description: "Pepes ikan patin dengan nasi" },
    { name: "Air Es", price: 1000, description: "Air putih dingin" },
    { name: "Es Teh", price: 3000, description: "Es teh manis segar" },
    { name: "Teh Hangat", price: 2000, description: "Teh manis hangat" }
  ],
  "Kedai Mba Jiah": [
    { name: "Seblak", price: 5000, description: "Seblak pedas khas" },
    { name: "Sempol", price: 1000, description: "Sempol ayam goreng" },
    { name: "Bakso Sapi", price: 10000, description: "Bakso sapi kuah" },
    { name: "Bakso Mangkok", price: 20000, description: "Bakso porsi mangkok besar" },
    { name: "Mie Ayam Biasa", price: 10000, description: "Mie ayam original" },
    { name: "Mie Ayam Mangkok", price: 20000, description: "Mie ayam porsi mangkok besar" },
    { name: "Es Lumut", price: 5000, description: "Es lumut segar" },
    { name: "Es Jeruk", price: 5000, description: "Es jeruk peras segar" },
    { name: "Pop Ice", price: 5000, description: "Minuman pop ice dingin" }
  ],
  "Sate Dan Tongseng Rafano": [
    { name: "Sate Ayam", price: 10000, description: "Sate ayam bumbu kacang" },
    { name: "Sate Kambing", price: 20000, description: "Sate kambing empuk bumbu kecap" },
    { name: "Tongseng", price: 18000, description: "Tongseng kambing kuah kental" },
    { name: "Nasi", price: 5000, description: "Nasi putih hangat" },
    { name: "Es Teh", price: 3000, description: "Es teh manis segar" }
  ],
  "Lesehan Bali B2": [
    { name: "Bakso B2", price: 15000, description: "Bakso khas B2" },
    { name: "Sate B2", price: 20000, description: "Sate khas B2 bumbu spesial" },
    { name: "Bakso Bakar B2", price: 2000, description: "Bakso bakar per tusuk" },
    { name: "Nasi Goreng", price: 12000, description: "Nasi goreng bumbu khas" },
    { name: "Es Campur", price: 8000, description: "Es campur segar" }
  ],
  "Sate Mba Mar": [
    { name: "Sate Ayam", price: 13000, description: "Sate ayam bumbu kacang" },
    { name: "Ayam Rica-rica", price: 10000, description: "Ayam rica-rica pedas khas Manado" },
    { name: "Ayam Goreng", price: 15000, description: "Ayam goreng renyah" },
    { name: "Es Teh", price: 3000, description: "Es teh manis segar" },
    { name: "Pop Ice", price: 5000, description: "Minuman pop ice dingin" }
  ],
  "Pecel Mbah Ti": [
    { name: "Pecel Sayur", price: 7000, description: "Pecel sayur dengan bumbu kacang" },
    { name: "Pecel Sayur + Telur", price: 10000, description: "Pecel sayur dengan telur" },
    { name: "Aneka Gorengan", price: 1500, description: "Berbagai gorengan renyah" }
  ],
  "Bakso Ambar": [
    { name: "Bakso Jumbo Lava", price: 25000, description: "Bakso jumbo dengan isian kuah pedas" },
    { name: "Bakso Jumbo Original", price: 20000, description: "Bakso jumbo original" },
    { name: "Bakso Urat", price: 10000, description: "Bakso dengan tekstur urat" },
    { name: "Bakso Telur", price: 10000, description: "Bakso dengan isian telur" },
    { name: "Mie Ayam", price: 8000, description: "Mie ayam original" },
    { name: "Mie Ayam Bakso", price: 15000, description: "Mie ayam dengan bakso" },
    { name: "Mie Ayam Ceker", price: 10000, description: "Mie ayam dengan ceker" },
    { name: "Mie Ayam Ampela", price: 12000, description: "Mie ayam dengan ampela" },
    { name: "Es Teh", price: 5000, description: "Es teh manis segar" },
    { name: "Pop Ice", price: 5000, description: "Minuman pop ice dingin" },
    { name: "Jus Buah Naga", price: 5000, description: "Jus buah naga segar" },
    { name: "Jus Jeruk", price: 5000, description: "Jus jeruk segar" },
    { name: "Jus Semangka", price: 5000, description: "Jus semangka segar" },
    { name: "Extra Joss Susu", price: 5000, description: "Minuman extra joss dengan susu" }
  ],
  "Angkringan 87": [
    { name: "Nasi Bakar", price: 8000, description: "Nasi bakar isi ayam suwir" },
    { name: "Tiwul Bakar", price: 7000, description: "Tiwul bakar khas" },
    { name: "Bakso Kuah Mercon", price: 10000, description: "Bakso kuah dengan sambal mercon" },
    { name: "Mie Goreng Telur", price: 8000, description: "Mie goreng dengan telur" },
    { name: "Mie Kuah Telur", price: 8000, description: "Mie kuah dengan telur" },
    { name: "Aneka Sate Bakaran", price: 2500, description: "Berbagai sate bakaran per tusuk" },
    { name: "Es Teh", price: 3000, description: "Es teh manis segar" },
    { name: "Es Jeruk", price: 5000, description: "Es jeruk peras segar" },
    { name: "Pop Ice", price: 6000, description: "Minuman pop ice dingin" },
    { name: "Vietnam Drip", price: 10000, description: "Kopi vietnam drip" },
    { name: "Kopi Tubruk", price: 5000, description: "Kopi tubruk tradisional" }
  ]
}

export async function POST(request: NextRequest) {
  try {
    const client = await clientPromise
    const db = client.db('JajanJalanId')

    const results: { warung: string; status: string; menuCount?: number; error?: string }[] = []

    for (const [warungName, menus] of Object.entries(warungMenus)) {
      try {
        // Find warung by name (case insensitive)
        const warung = await db.collection('warungs').findOne({ 
          name: { $regex: new RegExp(`^${warungName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        })

        if (!warung) {
          results.push({ warung: warungName, status: 'not_found', error: 'Warung tidak ditemukan di database' })
          continue
        }

        // Delete existing menus for this warung (clean insert)
        await db.collection('menus').deleteMany({ warung_id: warung.id })

        // Insert menus
        const menuDocs = menus.map((menu) => ({
          id: uuidv4(),
          warung_id: warung.id,
          name: menu.name,
          description: menu.description,
          price: menu.price,
          stock: 10,
          image_url: `https://placehold.co/400x300/f97316/white?text=${encodeURIComponent(menu.name.substring(0, 12))}`,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        }))

        await db.collection('menus').insertMany(menuDocs)

        results.push({ 
          warung: warungName, 
          status: 'success', 
          menuCount: menus.length 
        })
      } catch (error: any) {
        results.push({ 
          warung: warungName, 
          status: 'error', 
          error: error.message 
        })
      }
    }

    const successCount = results.filter(r => r.status === 'success').length
    const notFoundCount = results.filter(r => r.status === 'not_found').length
    const errorCount = results.filter(r => r.status === 'error').length

    return NextResponse.json({
      success: true,
      message: `Seeding completed: ${successCount} success, ${notFoundCount} not found, ${errorCount} errors`,
      summary: {
        total: results.length,
        success: successCount,
        notFound: notFoundCount,
        errors: errorCount
      },
      details: results
    })

  } catch (error: any) {
    console.error('Error seeding menus:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to seed menus' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: "Use POST method to seed menus data",
    warungs: Object.keys(warungMenus),
    totalWarungs: Object.keys(warungMenus).length,
    totalMenus: Object.values(warungMenus).reduce((sum, menus) => sum + menus.length, 0)
  })
}
