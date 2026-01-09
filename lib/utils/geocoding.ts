// Geocoding utilities using Nominatim API

interface SearchResult {
    place_id: number
    display_name: string
    lat: string
    lon: string
    address: {
        village?: string
        suburb?: string
        city?: string
        county?: string
        state?: string
    }
}

/**
 * Search location using Nominatim API
 * Focused on Kecamatan Banjit, Waykanan, Lampung area
 */
export async function searchLocation(query: string): Promise<SearchResult[]> {
    if (!query || query.length < 3) {
        return []
    }

    try {
        // Try search with Banjit context first
        let params = new URLSearchParams({
            q: `${query}, Banjit, Waykanan, Lampung, Indonesia`,
            format: 'json',
            addressdetails: '1',
            limit: '5',
            countrycodes: 'id',
            'accept-language': 'id'
        })

        console.log('Searching:', `${query}, Banjit, Waykanan, Lampung, Indonesia`)

        let response = await fetch(
            `https://nominatim.openstreetmap.org/search?${params}`,
            {
                headers: {
                    'User-Agent': 'JajanJalanId/1.0'
                }
            }
        )

        if (!response.ok) {
            console.error(`Geocoding request failed: ${response.status}`)
            throw new Error(`Geocoding request failed: ${response.status}`)
        }

        let results: SearchResult[] = await response.json()
        console.log('Search results:', results)

        // If no results, try broader search (just Lampung)
        if (results.length === 0) {
            console.log('No results, trying broader search...')
            params = new URLSearchParams({
                q: `${query}, Lampung, Indonesia`,
                format: 'json',
                addressdetails: '1',
                limit: '5',
                countrycodes: 'id',
                'accept-language': 'id'
            })

            response = await fetch(
                `https://nominatim.openstreetmap.org/search?${params}`,
                {
                    headers: {
                        'User-Agent': 'JajanJalanId/1.0'
                    }
                }
            )

            if (response.ok) {
                results = await response.json()
                console.log('Broader search results:', results)
            }
        }

        return results
    } catch (error) {
        console.error('Error searching location:', error)
        return []
    }
}

/**
 * Reverse geocode coordinates to address
 */
export async function reverseGeocode(
    lat: number,
    lng: number
): Promise<string> {
    try {
        const params = new URLSearchParams({
            lat: lat.toString(),
            lon: lng.toString(),
            format: 'json',
            addressdetails: '1',
            'accept-language': 'id'
        })

        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?${params}`,
            {
                headers: {
                    'User-Agent': 'JajanJalanId/1.0'
                }
            }
        )

        if (!response.ok) {
            throw new Error('Reverse geocoding failed')
        }

        const result = await response.json()

        // Build address string
        const parts = []
        if (result.address.road) parts.push(result.address.road)
        if (result.address.village) parts.push(result.address.village)
        if (result.address.suburb) parts.push(result.address.suburb)
        if (result.address.county) parts.push(result.address.county)

        return parts.join(', ') || result.display_name
    } catch (error) {
        console.error('Error reverse geocoding:', error)
        return ''
    }
}

/**
 * Check if coordinates are within reasonable distance of Banjit
 */
export function isWithinBanjit(lat: number, lng: number): boolean {
    const BANJIT_CENTER = { lat: -4.7943875, lng: 104.4890156 }
    const MAX_DISTANCE_KM = 50 // 50km radius

    const distance = calculateDistance(
        BANJIT_CENTER.lat,
        BANJIT_CENTER.lng,
        lat,
        lng
    )

    return distance <= MAX_DISTANCE_KM
}

/**
 * Calculate distance between two coordinates in kilometers
 * Using Haversine formula
 */
function calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
): number {
    const R = 6371 // Earth's radius in km
    const dLat = toRad(lat2 - lat1)
    const dLon = toRad(lon2 - lon1)

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
}

function toRad(degrees: number): number {
    return degrees * (Math.PI / 180)
}
