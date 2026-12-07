import assert from "node:assert/strict";
import { test } from "node:test";
import { type IssueNode, kindOf, plan } from "../src/plan.ts";

const issue = (id: string, labels: string[], children: string[][] = []): IssueNode => ({
  id,
  identifier: id,
  title: `title ${id}`,
  teamId: "team",
  labels,
  children: children.map((labels) => ({ labels })),
});

test("a feature with no children gets one QA and one Doc child", () => {
  assert.deepEqual(
    plan([issue("A", ["Feature"])]).map((c) => [c.parentId, c.leaf, c.title]),
    [
      ["A", "qa", "QA: title A"],
      ["A", "doc", "Doc: title A"],
    ],
  );
});

test("a feature that already has both children gets nothing", () => {
  assert.deepEqual(plan([issue("A", ["Feature"], [["type:qa"], ["type:doc"], ["Feature"]])]), []);
});

test("only the missing child is planned", () => {
  assert.deepEqual(
    plan([issue("A", ["Feature"], [["type:qa"]])]).map((c) => c.leaf),
    ["doc"],
  );
});

test("every nested sub-feature gets its own QA and Doc", () => {
  const tree = [
    issue("root", ["Feature"], [["Feature"], ["type:qa"], ["type:doc"]]),
    issue("child", ["Feature"], [["Feature"]]),
    issue("grandchild", ["Feature"]),
  ];
  assert.deepEqual(
    plan(tree).map((c) => `${c.parentId}:${c.leaf}`),
    ["child:qa", "child:doc", "grandchild:qa", "grandchild:doc"],
  );
});

test("QA and Doc issues are leaves even if someone also tags them Feature", () => {
  assert.equal(kindOf(["Feature", "type:qa"]), "qa");
  assert.deepEqual(plan([issue("Q", ["Feature", "type:qa"]), issue("D", ["type:doc", "Feature"])]), []);
});

test("planning the result of a plan creates nothing more", () => {
  const before = [issue("A", ["Feature"])];
  const created = plan(before).map((c) => [`type:${c.leaf}`]);
  assert.deepEqual(plan([issue("A", ["Feature"], created)]), []);
});
