// Map configuration for Kecamatan Banjit
export const MAP_CONFIG = {
    // Center coordinates for Kecamatan Banjit, Waykanan, Lampung
    DEFAULT_CENTER: {
        lat: -4.7943875,
        lng: 104.4890156
    },
    DEFAULT_ZOOM: 13,
    MIN_ZOOM: 10,
    MAX_ZOOM: 18,

    // Banjit area bounds (approximate)
    BOUNDS: {
        north: -4.7,
        south: -4.9,
        east: 104.6,
        west: 104.3
    },

    // Marker colors by status
    MARKER_COLORS: {
        pending: '#FFA500',      // Orange
        approved: '#FFA500',     // Orange  
        in_progress: '#3B82F6',  // Blue
        completed: '#10B981',    // Green
        rejected: '#EF4444'      // Red
    },

    // Tile layer
    TILE_LAYER: {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }
}
