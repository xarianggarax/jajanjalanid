export enum ReportStatus {
    PENDING = 'Pending',
    PROCESSING = 'Pengajuan',
    COMPLETED = 'Selesai'
}

export interface RoadReport {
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

export interface CreateRoadReportInput {
    title: string
    description: string
    location_text: string
    lat?: number
    lng?: number
    photo_url?: string
    reporter_user_id?: string | null
}

export interface UpdateRoadReportInput {
    title?: string
    description?: string
    location_text?: string
    lat?: number
    lng?: number
    photo_url?: string
    status?: ReportStatus
    moderated_by?: string
    reject_reason?: string
}

export interface RoadReportWithStats extends RoadReport {
    vote_count: number
    comment_count: number
    user_has_voted?: boolean
}

export interface ReportVote {
    id: string
    report_id: string
    voter_user_id: string | null
    created_at: Date
}

export interface ReportComment {
    id: string
    report_id: string
    user_id: string | null
    content: string
    created_at: Date
}

export interface CreateReportCommentInput {
    report_id: string
    content: string
    user_id?: string | null
}
