import { Db, Collection } from 'mongodb'

export interface ReportCommentDocument {
    id: string
    report_id: string
    user_id: string | null
    content: string
    created_at: Date
}

export class ReportCommentModel {
    static collectionName = 'report_comments'

    static getCollection(db: Db): Collection<ReportCommentDocument> {
        return db.collection<ReportCommentDocument>(this.collectionName)
    }

    static async createIndexes(db: Db) {
        const collection = this.getCollection(db)

        // Create unique index for id
        await collection.createIndex({ id: 1 }, { unique: true })

        // Create index for report_id
        await collection.createIndex({ report_id: 1 })

        // Create index for user_id
        await collection.createIndex({ user_id: 1 })

        // Create index for created_at (for sorting)
        await collection.createIndex({ created_at: -1 })
    }

    static validateComment(comment: Partial<ReportCommentDocument>): void {
        if (comment.content && comment.content.length < 3) {
            throw new Error('Comment must be at least 3 characters long')
        }

        if (comment.content && comment.content.length > 1000) {
            throw new Error('Comment must not exceed 1000 characters')
        }
    }
}
