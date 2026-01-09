import { NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { RoadReportModel } from '@/models/RoadReport'
import { ReportVoteModel } from '@/models/ReportVote'
import { ReportCommentModel } from '@/models/ReportComment'

export async function GET() {
    try {
        const client = await clientPromise
        const db = client.db('JajanJalanId')

        // Create indexes for all collections
        await RoadReportModel.createIndexes(db)
        await ReportVoteModel.createIndexes(db)
        await ReportCommentModel.createIndexes(db)

        return NextResponse.json({
            success: true,
            message: 'Database indexes created successfully for road report system',
            collections: ['reports', 'report_votes', 'report_comments']
        })
    } catch (error: any) {
        console.error('Error creating indexes:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to create indexes',
            },
            { status: 500 }
        )
    }
}
