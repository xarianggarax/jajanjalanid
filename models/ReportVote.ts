import { Db, Collection } from 'mongodb'

export interface ReportVoteDocument {
    id: string
    report_id: string
    voter_user_id: string | null
    created_at: Date
}

export class ReportVoteModel {
    static collectionName = 'report_votes'

    static getCollection(db: Db): Collection<ReportVoteDocument> {
        return db.collection<ReportVoteDocument>(this.collectionName)
    }

    static async createIndexes(db: Db) {
        const collection = this.getCollection(db)

        // Create unique index for id
        await collection.createIndex({ id: 1 }, { unique: true })

        // Create index for report_id
        await collection.createIndex({ report_id: 1 })

        // Create index for voter_user_id
        await collection.createIndex({ voter_user_id: 1 })

        // Create unique compound index to prevent duplicate votes
        await collection.createIndex(
            { report_id: 1, voter_user_id: 1 },
            { unique: true, sparse: true }
        )
    }
}
