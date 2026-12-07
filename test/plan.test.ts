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

test("a feature with no children gets one Dev, one Doc and one QA child", () => {
  assert.deepEqual(
    plan([issue("A", ["Feature"])]).map((c) => [c.parentId, c.leaf, c.title]),
    [
      ["A", "dev", "Dev: title A"],
      ["A", "doc", "Doc: title A"],
      ["A", "qa", "QA: title A"],
    ],
  );
});

test("a feature that already has all three children gets nothing", () => {
  assert.deepEqual(plan([issue("A", ["Feature"], [["type:dev"], ["type:qa"], ["type:doc"], ["Feature"]])]), []);
});

test("only the missing child is planned", () => {
  assert.deepEqual(
    plan([issue("A", ["Feature"], [["type:qa"], ["type:doc"]])]).map((c) => c.leaf),
    ["dev"],
  );
});

test("every nested sub-feature gets its own Dev, Doc and QA", () => {
  const tree = [
    issue("root", ["Feature"], [["Feature"], ["type:dev"], ["type:doc"], ["type:qa"]]),
    issue("child", ["Feature"], [["Feature"]]),
    issue("grandchild", ["Feature"]),
  ];
  assert.deepEqual(
    plan(tree).map((c) => `${c.parentId}:${c.leaf}`),
    ["child:dev", "child:doc", "child:qa", "grandchild:dev", "grandchild:doc", "grandchild:qa"],
  );
});

test("Dev, Doc and QA issues are leaves even if someone also tags them Feature", () => {
  assert.equal(kindOf(["Feature", "type:dev"]), "dev");
  assert.equal(kindOf(["Feature", "type:qa"]), "qa");
  assert.deepEqual(
    plan([issue("V", ["Feature", "type:dev"]), issue("Q", ["Feature", "type:qa"]), issue("D", ["type:doc", "Feature"])]),
    [],
  );
});

test("planning the result of a plan creates nothing more", () => {
  const before = [issue("A", ["Feature"])];
  const created = plan(before).map((c) => [`type:${c.leaf}`]);
  assert.deepEqual(plan([issue("A", ["Feature"], created)]), []);
});
