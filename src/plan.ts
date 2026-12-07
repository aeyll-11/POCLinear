export const FEATURE_LABEL = "Feature";
export const LEAF_LABELS = { dev: "type:dev", doc: "type:doc", qa: "type:qa" } as const;
export const LEAF_TITLE_PREFIX = { dev: "Dev", doc: "Doc", qa: "QA" } as const;

export type Leaf = keyof typeof LEAF_LABELS;
export type Kind = "feature" | Leaf;
export const LEAVES = Object.keys(LEAF_LABELS) as Leaf[];

export type IssueNode = {
  id: string;
  identifier: string;
  title: string;
  teamId: string;
  labels: string[];
  children: { labels: string[] }[];
};

export type ChildToCreate = {
  parentId: string;
  parentIdentifier: string;
  teamId: string;
  leaf: Leaf;
  title: string;
};

export function kindOf(labels: string[]): Kind | null {
  for (const leaf of LEAVES) if (labels.includes(LEAF_LABELS[leaf])) return leaf;
  return labels.includes(FEATURE_LABEL) ? "feature" : null;
}

export function plan(issues: IssueNode[]): ChildToCreate[] {
  return issues
    .filter((issue) => kindOf(issue.labels) === "feature")
    .flatMap((issue) => {
      const present = new Set(issue.children.map((child) => kindOf(child.labels)));
      return LEAVES.filter((leaf) => !present.has(leaf)).map((leaf) => ({
        parentId: issue.id,
        parentIdentifier: issue.identifier,
        teamId: issue.teamId,
        leaf,
        title: `${LEAF_TITLE_PREFIX[leaf]}: ${issue.title}`,
      }));
    });
}
