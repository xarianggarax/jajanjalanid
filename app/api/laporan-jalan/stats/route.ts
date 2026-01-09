import { NextResponse } from 'next/server'
import { RoadReportRepository } from '@/lib/db/roadReportRepository'

export async function GET() {
    try {
        const stats = await RoadReportRepository.getStats()

        return NextResponse.json({
            success: true,
            data: stats,
        })
    } catch (error: any) {
        console.error('Error fetching road report stats:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to fetch statistics',
            },
            { status: 500 }
        )
    }
}
