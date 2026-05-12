import type { CategoryId } from "./SelectStepModal";
import type { ExecState } from "./slackExecutionTypes";

export type WorkflowSlackStepNode = {
  id: string;
  categoryId: CategoryId;
  categoryLabel: string;
  stepId: string;
  stepTitle: string;
  slackStepName: string;
  slackDescription: string;
  slackRunWhenApplied: string | null;
  /** Execution rules UI state — kept in sync with the settings panel */
  slackExecState: ExecState | null;
  /** Horizontal continuation (same “row” to the right) */
  next: WorkflowSlackStepNode | null;
  /**
   * Added via “Add step” on **this** card: sibling sub-flows, rendered in a vertical column
   * beside this card (each entry is the head of an optional horizontal chain).
   */
  childRows: WorkflowSlackStepNode[];
};

/** Empty subtree shape for new nodes */
export function emptyChildShape(): Pick<WorkflowSlackStepNode, "next" | "childRows"> {
  return { next: null, childRows: [] };
}

export function listChain(root: WorkflowSlackStepNode | null): WorkflowSlackStepNode[] {
  const out: WorkflowSlackStepNode[] = [];
  let n = root;
  while (n) {
    out.push(n);
    n = n.next;
  }
  return out;
}

/** Stable key when any node in the forest changes (for layout measurement). */
export function forestLayoutKey(branches: WorkflowSlackStepNode[]): string {
  const parts: string[] = [];
  const walk = (h: WorkflowSlackStepNode | null) => {
    let n = h;
    while (n) {
      parts.push(n.id);
      for (const c of n.childRows ?? []) walk(c);
      n = n.next;
    }
  };
  for (const b of branches) walk(b);
  return parts.join(",");
}

/** Depth-first: walk horizontal `next` chain and each `childRows` subtree */
export function findInTree(head: WorkflowSlackStepNode | null, id: string): WorkflowSlackStepNode | undefined {
  let n: WorkflowSlackStepNode | null = head;
  while (n) {
    if (n.id === id) return n;
    for (const subHead of n.childRows ?? []) {
      const f = findInTree(subHead, id);
      if (f) return f;
    }
    n = n.next;
  }
  return undefined;
}

export function findNodeInForest(branches: WorkflowSlackStepNode[], id: string): WorkflowSlackStepNode | undefined {
  for (const h of branches) {
    const f = findInTree(h, id);
    if (f) return f;
  }
  return undefined;
}

export function mapInTree(
  head: WorkflowSlackStepNode | null,
  id: string,
  fn: (n: WorkflowSlackStepNode) => WorkflowSlackStepNode
): WorkflowSlackStepNode | null {
  if (!head) return null;
  if (head.id === id) return fn(head);

  const mappedNext = mapInTree(head.next, id, fn);
  const rows = head.childRows ?? [];
  const mappedChildren = rows.map((chHead) => mapInTree(chHead, id, fn) ?? chHead);

  const same =
    mappedNext === head.next &&
    mappedChildren.length === rows.length &&
    mappedChildren.every((c, i) => c === rows[i]);

  if (same) return head;
  return {
    ...head,
    next: mappedNext,
    childRows: mappedChildren,
  };
}

export function mapNodeInForest(
  branches: WorkflowSlackStepNode[],
  id: string,
  fn: (n: WorkflowSlackStepNode) => WorkflowSlackStepNode
): WorkflowSlackStepNode[] {
  return branches.map((h) => mapInTree(h, id, fn) ?? h);
}

function appendChildInTree(
  head: WorkflowSlackStepNode | null,
  parentId: string,
  newNode: WorkflowSlackStepNode
): WorkflowSlackStepNode | null {
  if (!head) return null;
  if (head.id === parentId) {
    const cur = head.childRows ?? [];
    return {
      ...head,
      childRows: [
        ...cur,
        { ...newNode, next: null, childRows: [], slackExecState: newNode.slackExecState ?? null },
      ],
    };
  }

  const mappedNext = appendChildInTree(head.next, parentId, newNode);
  const prevRows = head.childRows ?? [];
  const mappedChildren = prevRows.map((chHead) => appendChildInTree(chHead, parentId, newNode) ?? chHead);

  const same =
    mappedNext === head.next &&
    mappedChildren.every((c, i) => c === prevRows[i]);

  if (same) return head;
  return {
    ...head,
    next: mappedNext,
    childRows: mappedChildren,
  };
}

/** Append a new step beside `parentId`’s card as a sibling in its child column (vertical list). */
export function appendChildRow(
  branches: WorkflowSlackStepNode[],
  parentId: string,
  newNode: WorkflowSlackStepNode
): WorkflowSlackStepNode[] {
  return branches.map((h) => appendChildInTree(h, parentId, newNode) ?? h);
}

export function insertAfterNode(
  root: WorkflowSlackStepNode,
  afterId: string,
  newNode: WorkflowSlackStepNode
): WorkflowSlackStepNode {
  if (root.id === afterId) {
    return {
      ...root,
      next: {
        ...newNode,
        next: root.next,
        childRows: newNode.childRows ?? [],
        slackExecState: newNode.slackExecState ?? null,
      },
    };
  }
  if (!root.next) {
    throw new Error("insertAfterNode: afterId not in chain");
  }
  return { ...root, next: insertAfterNode(root.next, afterId, newNode) };
}

export function appendTail(
  root: WorkflowSlackStepNode,
  newNode: WorkflowSlackStepNode
): WorkflowSlackStepNode {
  if (!root.next)
    return {
      ...root,
      next: {
        ...newNode,
        next: null,
        childRows: newNode.childRows ?? [],
        slackExecState: newNode.slackExecState ?? null,
      },
    };
  return { ...root, next: appendTail(root.next, newNode) };
}
