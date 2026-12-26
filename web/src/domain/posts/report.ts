import type { ReportReason } from "rukun-contract";

export const REPORT_REASONS = ["spam", "unkind", "false_info", "off_topic", "other"] as const satisfies readonly ReportReason[];
export const REPORT_NOTE_LIMIT = 500;
