import { v4 as uuidv4 } from 'uuid'
import clientPromise from '@/lib/mongodb'
import { RoadReportModel, RoadReportDocument, ReportStatus } from '@/models/RoadReport'
import { ReportVoteModel } from '@/models/ReportVote'
import { ReportCommentModel } from '@/models/ReportComment'
import { RoadReport, CreateRoadReportInput, UpdateRoadReportInput, RoadReportWithStats } from '@/types/roadReport'

export class RoadReportRepository {
    private static async getCollection() {
        const client = await clientPromise
        const db = client.db('JajanJalanId')
        return RoadReportModel.getCollection(db)
    }

    private static async getVotesCollection() {
        const client = await clientPromise
        const db = client.db('JajanJalanId')
        return ReportVoteModel.getCollection(db)
    }

    private static async getCommentsCollection() {
        const client = await clientPromise
        const db = client.db('JajanJalanId')
        return ReportCommentModel.getCollection(db)
    }

    static async create(input: CreateRoadReportInput): Promise<RoadReport> {
        const collection = await this.getCollection()

        const reportDocument: RoadReportDocument = {
            id: uuidv4(),
            reporter_user_id: input.reporter_user_id || null,
            title: input.title,
            description: input.description,
            lat: input.lat || null,
            lng: input.lng || null,
            location_text: input.location_text,
            photo_url: input.photo_url || null,
            status: ReportStatus.PENDING,
            moderated_by: null,
            moderated_at: null,
            reject_reason: null,
            created_at: new Date(),
            updated_at: new Date(),
        }

        RoadReportModel.validateReport(reportDocument)
        await collection.insertOne(reportDocument)

        const { _id, ...report } = reportDocument as any
        return report as RoadReport
    }

    static async findById(id: string): Promise<RoadReport | null> {
        const collection = await this.getCollection()
        const reportDoc = await collection.findOne({ id })

        if (!reportDoc) {
            return null
        }

        const { _id, ...report } = reportDoc as any
        return report as RoadReport
    }

    static async findAll(filter: { status?: ReportStatus } = {}): Promise<RoadReport[]> {
        const collection = await this.getCollection()
        const reports = await collection
            .find(filter)
            .sort({ created_at: -1 })
            .toArray()

        return reports.map(({ _id, ...report }) => report as RoadReport)
    }

    static async findAllWithStats(filter: { status?: ReportStatus } = {}, userId?: string): Promise<RoadReportWithStats[]> {
        const collection = await this.getCollection()
        const votesCollection = await this.getVotesCollection()
        const commentsCollection = await this.getCommentsCollection()

        const reports = await collection
            .find(filter)
            .sort({ created_at: -1 })
            .toArray()

        const reportsWithStats = await Promise.all(
            reports.map(async (report) => {
                // Count votes
                const voteCount = await votesCollection.countDocuments({ report_id: report.id })

                // Count comments
                const commentCount = await commentsCollection.countDocuments({ report_id: report.id })

                // Check if user has voted
                let userHasVoted = false
                if (userId) {
                    const vote = await votesCollection.findOne({
                        report_id: report.id,
                        voter_user_id: userId,
                    })
                    userHasVoted = !!vote
                }

                const { _id, ...reportData } = report as any
                return {
                    ...reportData,
                    vote_count: voteCount,
                    comment_count: commentCount,
                    user_has_voted: userHasVoted,
                } as RoadReportWithStats
            })
        )

        return reportsWithStats
    }

    static async update(id: string, input: UpdateRoadReportInput): Promise<boolean> {
        const collection = await this.getCollection()

        const updateData: any = {
            ...input,
            updated_at: new Date(),
        }

        // If status is being updated and moderated_by is provided, set moderated_at
        if (input.status && input.moderated_by) {
            updateData.moderated_at = new Date()
        }

        const result = await collection.updateOne({ id }, { $set: updateData })

        return result.matchedCount > 0
    }

    static async delete(id: string): Promise<boolean> {
        const collection = await this.getCollection()
        const votesCollection = await this.getVotesCollection()
        const commentsCollection = await this.getCommentsCollection()

        // Delete all votes for this report
        await votesCollection.deleteMany({ report_id: id })

        // Delete all comments for this report
        await commentsCollection.deleteMany({ report_id: id })

        // Delete the report
        const result = await collection.deleteOne({ id })
        return result.deletedCount > 0
    }

    static async getStats() {
        const collection = await this.getCollection()

        const totalReports = await collection.countDocuments()
        const pendingReports = await collection.countDocuments({ status: ReportStatus.PENDING })
        const processingReports = await collection.countDocuments({ status: ReportStatus.PROCESSING })
        const completedReports = await collection.countDocuments({ status: ReportStatus.COMPLETED })

        return {
            total: totalReports,
            pending: pendingReports,
            processing: processingReports,
            completed: completedReports,
        }
    }
}
