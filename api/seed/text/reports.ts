import type { ReportReason } from "rukun-contract";

export const REPORT_NOTES: Record<ReportReason, readonly string[]> = {
  spam: ["Third time I've seen this today.", "They only ever sell things, it has nothing to do with this group.", "The same post is in other groups too."],
  unkind: ["This is aimed at another member and it spoils the mood.", "Not the kind of language we use here."],
  false_info: ["I asked the head of our block and this isn't true.", "The schedule is wrong, it changed last month.", "No idea where this comes from."],
  off_topic: ["Belongs in a buy-and-sell group.", "This has nothing to do with our topic.", "Maybe posted in the wrong group?"],
  other: ["You can read somebody else's phone number in the picture.", "The person in this picture doesn't know it was posted."],
};
