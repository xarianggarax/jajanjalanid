import { Db, Collection } from 'mongodb'

export enum ReportStatus {
    PENDING = 'Pending',
    PROCESSING = 'Pengajuan',
    COMPLETED = 'Selesai'
}

export interface RoadReportDocument {
    id: string
    reporter_user_id: string | null
    title: string
    description: string
    lat: number | null
    lng: number | null
    location_text: string
    photo_url: string | null
    status: ReportStatus
    moderated_by: string | null
    moderated_at: Date | null
    reject_reason: string | null
    created_at: Date
    updated_at: Date
}

export class RoadReportModel {
    static collectionName = 'reports'

    static getCollection(db: Db): Collection<RoadReportDocument> {
        return db.collection<RoadReportDocument>(this.collectionName)
    }

    static async createIndexes(db: Db) {
        const collection = this.getCollection(db)

        // Create unique index for id
        await collection.createIndex({ id: 1 }, { unique: true })

        // Create index for reporter_user_id
        await collection.createIndex({ reporter_user_id: 1 })

        // Create index for status
        await collection.createIndex({ status: 1 })

        // Create index for created_at (for sorting)
        await collection.createIndex({ created_at: -1 })

        // Create index for moderated_by
        await collection.createIndex({ moderated_by: 1 })
    }

    static validateReport(report: Partial<RoadReportDocument>): void {
        if (report.title && report.title.length < 5) {
            throw new Error('Title must be at least 5 characters long')
        }

        if (report.description && report.description.length < 10) {
            throw new Error('Description must be at least 10 characters long')
        }

        if (report.location_text && report.location_text.length < 5) {
            throw new Error('Location must be at least 5 characters long')
        }

        if (report.status && !Object.values(ReportStatus).includes(report.status)) {
            throw new Error('Invalid report status')
        }
    }
}
