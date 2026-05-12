import { useCallback, useEffect, useLayoutEffect, useRef, useState, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import type { ExecState, ExecutionRule, Junction } from "./slackExecutionTypes";
import "./SlackStepSettingsPanel.css";

export type SlackStepSettingsPanelProps = {
  /** When true, panel is absolutely positioned on the right inside the canvas */
  floating?: boolean;
  /** Control visibility without unmounting — preserves internal state */
  visible?: boolean;
  stepName: string;
  description: string;
  onStepNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onReset: () => void;
  onApply: () => void;
  /** Sync canvas card "Run when" — called on Apply with formatted rules, or null when none */
  onRunWhenApply?: (summary: string | null) => void;
  /** Restore Execution Rules UI when switching steps */
  initialExec?: ExecState | null;
  /** Persist rules to the workflow node as the user edits (keeps cards in sync) */
  onExecChange?: (exec: ExecState) => void;
};

export const TRIGGER_SOURCE_OPTIONS: { value: string; label: string }[] = [
  { value: "assigned_teams", label: "Assigned Teams" },
  { value: "attached_runbooks", label: "Attached Runbooks" },
  { value: "current_milestone", label: "Current Milestone" },
  { value: "current_severity", label: "Current Severity" },
  { value: "executed_runbook_steps", label: "Executed Runbook Steps" },
  { value: "impacted_entities", label: "Impacted Entities" },
  { value: "impacted_organization", label: "Impacted Organization" },
  { value: "impacted_services", label: "Impacted Services" },
];

const OPERATOR_OPTIONS = ["contain any of", "contain all of", "is any of", "is none of"];

const TARGET_OPTIONS = [
  "Bacca Team",
  "Platform Team",
  "SRE Team",
  "Security Team",
  "On-call",
];

export type { ExecState, ExecutionRule, Junction } from "./slackExecutionTypes";

function cloneExec(s: ExecState | null | undefined): ExecState {
  if (!s) return { rules: [], junctions: [] };
  return {
    rules: s.rules.map((r) => ({ ...r, targets: [...r.targets] })),
    junctions: [...s.junctions],
  };
}

/** Human-readable line for the workflow card; null ⇒ show "Always Run" */
export function formatExecutionRulesForCard(exec: ExecState): string | null {
  const { rules, junctions } = exec;
  const included: { idx: number; text: string }[] = [];
  for (let i = 0; i < rules.length; i++) {
    const r = rules[i];
    if (!r.source || r.targets.length === 0) continue;
    const label = TRIGGER_SOURCE_OPTIONS.find((o) => o.value === r.source)?.label ?? r.source;
    included.push({ idx: i, text: `${label} ${r.operator} ${r.targets.join(", ")}` });
  }
  if (included.length === 0) return null;
  if (included.length === 1) return included[0].text;
  let out = included[0].text;
  for (let k = 1; k < included.length; k++) {
    const prevIdx = included[k - 1].idx;
    const currIdx = included[k].idx;
    let joiner = "and";
    if (currIdx === prevIdx + 1 && junctions[prevIdx] !== undefined) {
      joiner = junctions[prevIdx];
    }
    out += ` ${joiner} ${included[k].text}`;
  }
  return out;
}

function newRuleId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `rule-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function IconChevron({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`slack-step-panel__chevron${expanded ? " is-open" : ""}`}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconReset() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M21 12a9 9 0 01-9 9 9 9 0 01-9-9 9 9 0 019-9 9 9 0 016.36 2.64"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M21 3v6h-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconChevronSmall() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type ConditionTargetMultiSelectProps = {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
};

function ConditionTargetMultiSelect({ options, selected, onChange }: ConditionTargetMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0 });

  const syncMenuPos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setMenuPos({ top: r.bottom + 4, left: r.left, width: r.width });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    syncMenuPos();
  }, [open, syncMenuPos]);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => syncMenuPos();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, syncMenuPos]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const toggle = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((x) => x !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  const summary =
    selected.length === 0 ? "Select targets" : selected.length <= 2
      ? selected.join(", ")
      : `${selected.slice(0, 2).join(", ")} +${selected.length - 2}`;

  const menu = open ? (
    <div
      ref={menuRef}
      className="slack-step-multiselect__menu"
      style={{
        position: "fixed",
        top: menuPos.top,
        left: menuPos.left,
        width: menuPos.width,
        zIndex: 10050,
      }}
      role="listbox"
      aria-multiselectable
    >
      {options.map((opt) => (
        <label key={opt} className="slack-step-multiselect__option">
          <input
            type="checkbox"
            className="slack-step-multiselect__checkbox"
            checked={selected.includes(opt)}
            onChange={() => toggle(opt)}
          />
          <span>{opt}</span>
        </label>
      ))}
    </div>
  ) : null;

  return (
    <div className="slack-step-multiselect">
      <button
        ref={triggerRef}
        type="button"
        className="slack-step-multiselect__trigger"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          setOpen((o) => !o);
        }}
      >
        <span
          className={`slack-step-multiselect__value${selected.length === 0 ? " slack-step-multiselect__value--placeholder" : ""}`}
        >
          {summary}
        </span>
      </button>
      {typeof document !== "undefined" ? createPortal(menu, document.body) : null}
    </div>
  );
}

export function SlackStepSettingsPanel({
  floating = false,
  visible = true,
  stepName,
  description,
  onStepNameChange,
  onDescriptionChange,
  onReset,
  onApply,
  onRunWhenApply,
  initialExec = null,
  onExecChange,
}: SlackStepSettingsPanelProps) {
  const [basicsOpen, setBasicsOpen] = useState(true);
  const [rulesOpen, setRulesOpen] = useState(true);
  const [exec, setExecState] = useState<ExecState>(() => cloneExec(initialExec));
  const { rules, junctions } = exec;

  const setExec = useCallback(
    (next: SetStateAction<ExecState>) => {
      setExecState((prev) => {
        const resolved = typeof next === "function" ? (next as (p: ExecState) => ExecState)(prev) : next;
        onExecChange?.(resolved);
        return resolved;
      });
    },
    [onExecChange]
  );

  const handleResetAll = useCallback(() => {
    setExec({ rules: [], junctions: [] });
    onReset();
  }, [onReset, setExec]);

  const addRule = useCallback(() => {
    setExec((s) => {
      const nextRule: ExecutionRule = {
        id: newRuleId(),
        source: "",
        operator: "contain any of",
        targets: [],
      };
      const rulesNext = [...s.rules, nextRule];
      const junctionsNext =
        s.rules.length > 0 ? [...s.junctions, "and" as Junction] : s.junctions;
      return { rules: rulesNext, junctions: junctionsNext };
    });
  }, [setExec]);

  const removeRule = useCallback((id: string) => {
    setExec((s) => {
      const idx = s.rules.findIndex((r) => r.id === id);
      if (idx < 0) return s;
      const n = s.rules.length;
      const rulesNext = s.rules.filter((r) => r.id !== id);
      let junctionsNext: Junction[] = [];
      if (n > 1) {
        const j = [...s.junctions];
        if (idx === 0) j.shift();
        else if (idx === n - 1) j.pop();
        else j.splice(idx, 1);
        junctionsNext = j;
      }
      return { rules: rulesNext, junctions: junctionsNext };
    });
  }, [setExec]);

  const updateRule = useCallback((id: string, patch: Partial<ExecutionRule>) => {
    setExec((s) => ({
      ...s,
      rules: s.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, [setExec]);

  const cycleJunction = useCallback((index: number) => {
    setExec((s) => {
      const next = [...s.junctions];
      next[index] = next[index] === "and" ? "or" : "and";
      return { ...s, junctions: next };
    });
  }, [setExec]);

  return (
    <aside
      className={`slack-step-panel${floating ? " slack-step-panel--floating" : ""}${!visible ? " slack-step-panel--hidden" : ""}`}
      aria-label="Step settings"
      aria-hidden={!visible}
    >
      <h2 className="slack-step-panel__title">Step Setting</h2>

      <div className="slack-step-panel__scroll">
        <section className="slack-step-panel__section">
          <button
            type="button"
            className="slack-step-panel__section-head"
            onClick={() => setBasicsOpen((o) => !o)}
            aria-expanded={basicsOpen}
          >
            <span className="slack-step-panel__section-label">Basics</span>
            <IconChevron expanded={basicsOpen} />
          </button>
          {basicsOpen ? (
            <div className="slack-step-panel__section-body">
              <label className="slack-step-panel__field">
                <span className="slack-step-panel__label">Step Name</span>
                <input
                  className="slack-step-panel__input"
                  type="text"
                  value={stepName}
                  onChange={(e) => onStepNameChange(e.target.value)}
                  autoComplete="off"
                />
              </label>
              <label className="slack-step-panel__field">
                <span className="slack-step-panel__label">Description (optional)</span>
                <input
                  className="slack-step-panel__input"
                  type="text"
                  value={description}
                  onChange={(e) => onDescriptionChange(e.target.value)}
                  placeholder="Input description"
                  autoComplete="off"
                />
              </label>
            </div>
          ) : null}
        </section>

        <section className="slack-step-panel__section">
          <button
            type="button"
            className="slack-step-panel__section-head"
            onClick={() => setRulesOpen((o) => !o)}
            aria-expanded={rulesOpen}
          >
            <span className="slack-step-panel__section-label">Execution Rules</span>
            <IconChevron expanded={rulesOpen} />
          </button>
          {rulesOpen ? (
            <div className="slack-step-panel__section-body slack-step-panel__section-body--rules">
              {rules.map((rule, ruleIndex) => (
                <div key={rule.id} className="slack-step-rule-stack">
                  <div className="slack-step-rule-card">
                    <button
                      type="button"
                      className="slack-step-rule-card__remove"
                      aria-label="Remove condition"
                      onClick={() => removeRule(rule.id)}
                    >
                      ×
                    </button>

                    {/* Always render the same structure — avoid branch-swap that triggers panel close */}
                    <label className="slack-step-rule-card__field slack-step-rule-card__field--control">
                      <span className="slack-step-rule-card__label">Trigger Condition Source</span>
                      <select
                        className="slack-step-panel__select"
                        value={rule.source}
                        onChange={(e) => {
                          const v = e.target.value;
                          updateRule(rule.id, { source: v, targets: [] });
                        }}
                      >
                        <option value="">Select a condition</option>
                        {TRIGGER_SOURCE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    {rule.source ? (
                      <>
                        <label className="slack-step-rule-card__field slack-step-rule-card__field--control">
                          <span className="slack-step-rule-card__label">Condition Operator</span>
                          <select
                            className="slack-step-panel__select"
                            value={rule.operator}
                            onChange={(e) => updateRule(rule.id, { operator: e.target.value })}
                          >
                            {OPERATOR_OPTIONS.map((op) => (
                              <option key={op} value={op}>
                                {op}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="slack-step-rule-card__field slack-step-rule-card__field--control">
                          <span className="slack-step-rule-card__label">Condition Target</span>
                          <ConditionTargetMultiSelect
                            options={TARGET_OPTIONS}
                            selected={rule.targets}
                            onChange={(next) => updateRule(rule.id, { targets: next })}
                          />
                        </div>
                      </>
                    ) : null}
                  </div>

                  {ruleIndex < rules.length - 1 ? (
                    <div className="slack-step-rule-junction">
                      <button
                        type="button"
                        className="slack-step-rule-junction__btn"
                        onClick={() => cycleJunction(ruleIndex)}
                        aria-label={`Change junction from ${junctions[ruleIndex] ?? "and"}; click to toggle`}
                      >
                        {junctions[ruleIndex] ?? "and"}
                        <IconChevronSmall />
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}

              <button type="button" className="slack-step-panel__add-new" onClick={addRule}>
                <span>Add New</span>
                <span className="slack-step-panel__add-icon" aria-hidden>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M12 5v14M5 12h14"
                      stroke="currentColor"
                      strokeWidth="2.75"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </button>
            </div>
          ) : null}
        </section>
      </div>

      <footer className="slack-step-panel__footer">
        <button type="button" className="slack-step-panel__btn-reset" onClick={handleResetAll}>
          <IconReset />
          Reset
        </button>
        <button
          type="button"
          className="slack-step-panel__btn-apply"
          onClick={() => {
            onRunWhenApply?.(formatExecutionRulesForCard(exec));
            onApply();
          }}
        >
          Apply
        </button>
      </footer>
    </aside>
  );
}
