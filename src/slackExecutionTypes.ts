export type Junction = "and" | "or";

export type ExecutionRule = {
  id: string;
  source: string;
  operator: string;
  targets: string[];
};

export type ExecState = {
  rules: ExecutionRule[];
  junctions: Junction[];
};
