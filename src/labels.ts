import type { Label } from "./types";

export interface LabelNode {
  label: Label;
  depth: number;
  path: string;
}

export const labelTree = (labels: Label[], parentId: string | null = null, depth = 0, prefix = ""): LabelNode[] =>
  labels
    .filter((label) => label.parentId === parentId)
    .flatMap((label) => {
      const path = `${prefix}${label.name}`;
      return [{ label, depth, path }, ...labelTree(labels, label.id, depth + 1, `${path}/`)];
    });

export const branchIds = (labels: Label[], id: string): string[] => [
  id,
  ...labelTree(labels, id).map((node) => node.label.id),
];
