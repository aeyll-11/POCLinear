import { FEATURE_LABEL, type IssueNode, type Leaf, LEAF_LABELS } from "./plan.ts";

const ENDPOINT = "https://api.linear.app/graphql";

export type Linear = ReturnType<typeof linearClient>;

export function linearClient(apiKey: string) {
  async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: apiKey },
      body: JSON.stringify({ query, variables }),
    });
    const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
    if (!res.ok || body.errors?.length || !body.data) {
      throw new Error(`Linear ${res.status}: ${body.errors?.map((e) => e.message).join("; ") ?? "no data"}`);
    }
    return body.data;
  }

  async function openFeatures(teamKey: string): Promise<IssueNode[]> {
    const out: IssueNode[] = [];
    let after: string | null = null;
    do {
      type Page = {
        issues: {
          nodes: {
            id: string;
            identifier: string;
            title: string;
            team: { id: string };
            labels: { nodes: { name: string }[] };
            children: { nodes: { labels: { nodes: { name: string }[] } }[] };
          }[];
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
        };
      };
      const data: Page = await gql<Page>(
        `query($teamKey: String!, $feature: String!, $after: String) {
          issues(first: 100, after: $after, filter: {
            team: { key: { eq: $teamKey } }
            labels: { some: { name: { eq: $feature } } }
            state: { type: { nin: ["completed", "canceled"] } }
          }) {
            nodes {
              id identifier title team { id }
              labels { nodes { name } }
              children(first: 250) { nodes { labels { nodes { name } } } }
            }
            pageInfo { hasNextPage endCursor }
          }
        }`,
        { teamKey, feature: FEATURE_LABEL, after },
      );
      for (const n of data.issues.nodes) {
        out.push({
          id: n.id,
          identifier: n.identifier,
          title: n.title,
          teamId: n.team.id,
          labels: n.labels.nodes.map((l) => l.name),
          children: n.children.nodes.map((c) => ({ labels: c.labels.nodes.map((l) => l.name) })),
        });
      }
      after = data.issues.pageInfo.hasNextPage ? data.issues.pageInfo.endCursor : null;
    } while (after);
    return out;
  }

  async function leafLabelIds(teamId: string): Promise<Record<Leaf, string>> {
    const names = Object.values(LEAF_LABELS);
    const found = await gql<{ issueLabels: { nodes: { id: string; name: string }[] } }>(
      `query($names: [String!]) { issueLabels(filter: { name: { in: $names } }) { nodes { id name } } }`,
      { names },
    );
    const ids = {} as Record<Leaf, string>;
    for (const [leaf, name] of Object.entries(LEAF_LABELS) as [Leaf, string][]) {
      const existing = found.issueLabels.nodes.find((l) => l.name === name);
      ids[leaf] = existing
        ? existing.id
        : (
            await gql<{ issueLabelCreate: { issueLabel: { id: string } } }>(
              `mutation($name: String!, $teamId: String!) {
                issueLabelCreate(input: { name: $name, teamId: $teamId }) { issueLabel { id } }
              }`,
              { name, teamId },
            )
          ).issueLabelCreate.issueLabel.id;
    }
    return ids;
  }

  async function createChild(input: {
    teamId: string;
    parentId: string;
    title: string;
    labelId: string;
    description: string;
  }): Promise<string> {
    const data = await gql<{ issueCreate: { issue: { identifier: string } } }>(
      `mutation($teamId: String!, $parentId: String!, $title: String!, $labelId: String!, $description: String!) {
        issueCreate(input: {
          teamId: $teamId, parentId: $parentId, title: $title,
          labelIds: [$labelId], description: $description
        }) { issue { identifier } }
      }`,
      input,
    );
    return data.issueCreate.issue.identifier;
  }

  async function diagnose(teamKey: string) {
    return gql<unknown>(
      `query($teamKey: String!, $feature: String!) {
        viewer { name }
        teams { nodes { key name } }
        all: issues(first: 50, filter: { team: { key: { eq: $teamKey } } }) {
          nodes { identifier state { type } labels { nodes { name } } }
        }
        labeled: issues(first: 50, filter: {
          team: { key: { eq: $teamKey } }
          labels: { some: { name: { eq: $feature } } }
        }) { nodes { identifier } }
      }`,
      { teamKey, feature: FEATURE_LABEL },
    );
  }

  async function setStatus(identifier: string, status: string): Promise<string> {
    const found = await gql<{
      issue: { id: string; state: { name: string }; team: { states: { nodes: { id: string; name: string }[] } } };
    }>(
      `query($id: String!) {
        issue(id: $id) { id state { name } team { states { nodes { id name } } } }
      }`,
      { id: identifier },
    );
    const state = found.issue.team.states.nodes.find((s) => s.name === status);
    if (!state) throw new Error(`${identifier}: no status named ${status}`);
    if (found.issue.state.name !== status) {
      await gql(
        `mutation($id: String!, $stateId: String!) { issueUpdate(id: $id, input: { stateId: $stateId }) { success } }`,
        { id: found.issue.id, stateId: state.id },
      );
    }
    return found.issue.state.name;
  }

  return { openFeatures, leafLabelIds, createChild, diagnose, setStatus };
}
