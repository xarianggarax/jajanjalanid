import { NextRequest, NextResponse } from 'next/server'
import { RoadReportRepository } from '@/lib/db/roadReportRepository'

export async function GET(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const report = await RoadReportRepository.findById(params.id)

        if (!report) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Report not found',
                },
                { status: 404 }
            )
        }

        return NextResponse.json({
            success: true,
            data: report,
        })
    } catch (error: any) {
        console.error('Error fetching road report:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to fetch road report',
            },
            { status: 500 }
        )
    }
}

export async function PATCH(
    req: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    let id: string | undefined;

    try {
        const params = await props.params;
        id = params.id;

        console.log(`[PATCH] Attempting to update report ${id}`);

        if (!id) {
            return NextResponse.json(
                { success: false, error: 'ID is missing' },
                { status: 400 }
            );
        }

        const body = await req.json()
        console.log(`[PATCH] Update body for ${id}:`, body);

        // Debug: Check if report exists first
        const existing = await RoadReportRepository.findById(id);
        if (!existing) {
            console.error(`[PATCH] Report ${id} NOT FOUND before update`);
            return NextResponse.json(
                { success: false, error: 'Report not found before update' },
                { status: 404 }
            )
        }
        console.log(`[PATCH] Found existing report ${id}, status: ${existing.status}`);

        const updateResult = await RoadReportRepository.update(id, body)
        console.log(`[PATCH] Update result for ${id}:`, updateResult);

        if (!updateResult) {
            console.error(`[PATCH] Update failed for ID ${id}. DB update returned false.`);
            return NextResponse.json(
                {
                    success: false,
                    error: 'Failed to update report (DB returned no match)',
                },
                { status: 500 }
            )
        }

        const updatedReport = await RoadReportRepository.findById(id)

        return NextResponse.json({
            success: true,
            message: 'Report updated successfully',
            data: updatedReport,
        })
    } catch (error: any) {
        console.error('Error updating road report:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to update road report',
            },
            { status: 500 }
        )
    }
}
