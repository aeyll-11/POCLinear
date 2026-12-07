export type PrEvent = {
  action: string;
  draft: boolean;
  merged: boolean;
  texts: string[];
};

export type Target = { identifier: string; status: "In Progress" | "In Review" | "Done" };

export function targetStatus(event: Pick<PrEvent, "action" | "draft" | "merged">): Target["status"] | null {
  switch (event.action) {
    case "converted_to_draft":
      return "In Progress";
    case "opened":
    case "reopened":
      return event.draft ? "In Progress" : "In Review";
    case "ready_for_review":
    case "review_requested":
      return event.draft ? null : "In Review";
    case "closed":
      return event.merged ? "Done" : null;
    default:
      return null;
  }
}

export function linearKey(texts: string[], teamKey: string): string | null {
  const pattern = new RegExp(`\\b${teamKey}-(\\d+)\\b`, "i");
  for (const text of texts) {
    const match = text.match(pattern);
    if (match) return `${teamKey.toUpperCase()}-${match[1]}`;
  }
  return null;
}

export function plan(event: PrEvent, teamKey: string): Target | null {
  const status = targetStatus(event);
  const identifier = linearKey(event.texts, teamKey);
  return status && identifier ? { identifier, status } : null;
}
