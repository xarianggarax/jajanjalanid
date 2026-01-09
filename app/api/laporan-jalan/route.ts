import { NextRequest, NextResponse } from 'next/server'
import { RoadReportRepository } from '@/lib/db/roadReportRepository'
import { CreateRoadReportInput, ReportStatus } from '@/types/roadReport'

// GET - Get all road reports
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url)
        const status = searchParams.get('status') as ReportStatus | null
        const withStats = searchParams.get('withStats') === 'true'

        // Get user ID from token if available (optional for public access)
        let userId: string | undefined
        try {
            const authHeader = req.headers.get('authorization')
            if (authHeader && authHeader.startsWith('Bearer ')) {
                const token = authHeader.split(' ')[1]
                // TODO: Decode JWT to get userId if needed
                // For now, we'll skip this for public access
            }
        } catch (error) {
            // Ignore auth errors for public access
        }

        const filter = status ? { status } : {}

        let reports
        if (withStats) {
            reports = await RoadReportRepository.findAllWithStats(filter, userId)
        } else {
            reports = await RoadReportRepository.findAll(filter)
        }

        return NextResponse.json({
            success: true,
            data: reports,
        })
    } catch (error: any) {
        console.error('Error fetching road reports:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to fetch road reports',
            },
            { status: 500 }
        )
    }
}

// POST - Create new road report
export async function POST(req: NextRequest) {
    try {
        const body = await req.json()

        // Validate required fields
        if (!body.title || !body.description || !body.location_text) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Title, description, and location are required',
                },
                { status: 400 }
            )
        }

        // Get user ID from token if available (optional for guest reports)
        let reporterUserId: string | null = null
        try {
            const authHeader = req.headers.get('authorization')
            if (authHeader && authHeader.startsWith('Bearer ')) {
                const token = authHeader.split(' ')[1]
                // TODO: Decode JWT to get userId
                // For now, we'll allow guest reports
            }
        } catch (error) {
            // Allow guest reports
        }

        const input: CreateRoadReportInput = {
            title: body.title,
            description: body.description,
            location_text: body.location_text,
            lat: body.lat,
            lng: body.lng,
            photo_url: body.photo_url,
            reporter_user_id: reporterUserId,
        }

        const report = await RoadReportRepository.create(input)

        return NextResponse.json(
            {
                success: true,
                message: 'Road report created successfully',
                data: report,
            },
            { status: 201 }
        )
    } catch (error: any) {
        console.error('Error creating road report:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to create road report',
            },
            { status: 500 }
        )
    }
}
