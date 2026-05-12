import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FC } from "react";
import { resolveStepForCanvas, SelectStepModal, type CategoryId } from "./SelectStepModal";
import { CanvasWorkflowConnections } from "./CanvasWorkflowConnections";
import { SlackStepSettingsPanel, formatExecutionRulesForCard } from "./SlackStepSettingsPanel";
import type { ExecState } from "./slackExecutionTypes";
import { WorkflowSlackStepCard, WorkflowStepConnector } from "./WorkflowSlackStepCard";
import {
  appendChildRow,
  findNodeInForest,
  forestLayoutKey,
  listChain,
  mapNodeInForest,
  type WorkflowSlackStepNode,
} from "./workflowChain";
import "./App.css";
import { AccessControlPage } from "./AccessControlPage";
import { SettingsPage } from "./SettingsPage";

type SelectStepIntent = { kind: "trigger" } | { kind: "after"; afterId: string };

function newStepId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `step-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

type NavId =
  | "home"
  | "alerts"
  | "incidents"
  | "insights"
  | "monitors"
  | "access"
  | "settings";

/** Primary rail — Access Control is default; also reachable from Settings menu. */
const MAIN_NAV: { id: Exclude<NavId, "access" | "settings">; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "alerts", label: "Alerts" },
  { id: "incidents", label: "Incidents" },
  { id: "insights", label: "Insights" },
  { id: "monitors", label: "Monitors" },
];

function IconHome({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9.5z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconRadar({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 5a7 7 0 017 7M12 19a7 7 0 01-7-7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconIncident({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 4l8 14H4l8-14z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 10v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconChart({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 19V5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M4 19h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M8 15l3-4 3 2 4-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconMonitor({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="4" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 20h8M12 16v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconSettings({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 15a3 3 0 100-6 3 3 0 000 6z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M19.4 15a1.8 1.8 0 00.36 1.98l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.8 1.8 0 00-1.98-.36 1.8 1.8 0 00-1.1 1.64V21a2 2 0 01-4 0v-.09A1.8 1.8 0 007.6 19a1.8 1.8 0 00-1.98.36l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.8 1.8 0 00.36-1.98 1.8 1.8 0 00-1.64-1.1H3a2 2 0 010-4h.09A1.8 1.8 0 004.6 7a1.8 1.8 0 00-.36-1.98l-.06-.06a2 2 0 012.83-2.83l.06.06a1.8 1.8 0 001.98.36H9a1.8 1.8 0 001.1-1.64V3a2 2 0 014 0v.09a1.8 1.8 0 001.1 1.64 1.8 1.8 0 001.98-.36l.06-.06a2 2 0 012.83 2.83l-.06.06a1.8 1.8 0 00-.36 1.98V9c.48.2.9.54 1.1 1.64H21a2 2 0 010 4h-.09a1.8 1.8 0 00-1.64 1.1z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconEdit({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L8 18l-4 1 1-4L16.5 3.5z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPlus({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Same stroke weight as workflow step “Add step” control */
function IconAddStepPlus() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function IconMinus({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconFit({ className }: { className?: string }) {
  return (
    <svg className={className} width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 3H5a2 2 0 00-2 2v4M21 9V5a2 2 0 00-2-2h-4M15 21h4a2 2 0 002-2v-4M3 15v4a2 2 0 002 2h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type MainNavId = Exclude<NavId, "access">;

const navIcon: Record<MainNavId, FC<{ className?: string }>> = {
  home: IconHome,
  alerts: IconRadar,
  incidents: IconIncident,
  insights: IconChart,
  monitors: IconMonitor,
  settings: IconSettings,
};

function isEditableElement(t: EventTarget | null): boolean {
  if (!t || !(t instanceof HTMLElement)) return false;
  const tag = t.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (t.isContentEditable) return true;
  if (t.closest("[contenteditable='true']")) return true;
  return false;
}

function shouldBlockCanvasPan(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return true;
  if (target.closest(".zoom-rail, .slack-step-panel")) return true;
  if (target.closest(".trigger-card, .workflow-slack-card")) return true;
  if (target.closest("button, a, input, textarea, select, [contenteditable='true']")) return true;
  return false;
}

type BranchChainProps = {
  rowHead: WorkflowSlackStepNode;
  activeStepId: string | null;
  showToast: (msg: string) => void;
  onActivateStep: (id: string) => void;
  onAddAfterStep: (afterId: string) => void;
};

function WorkflowBranchChain({ rowHead, activeStepId, showToast, onActivateStep, onAddAfterStep }: BranchChainProps) {
  const nodes = listChain(rowHead);
  return (
    <>
      {nodes.map((node, idx) => (
        <Fragment key={node.id}>
          {idx > 0 ? <WorkflowStepConnector /> : null}
          <div className="canvas-step-card-cell">
            <WorkflowSlackStepCard
              categoryId={node.categoryId}
              stepName={node.slackStepName}
              runWhenSummary={node.slackRunWhenApplied}
              isSelected={activeStepId === node.id}
              onMenuClick={() => showToast("Step options (demo)")}
              onCardActivate={() => {
                onActivateStep(node.id);
              }}
              onAddStep={() => {
                onAddAfterStep(node.id);
              }}
            />
            {(node.childRows ?? []).length > 0 ? (
              <div className="canvas-child-rows-column">
                {(node.childRows ?? []).map((childHead) => (
                  <div key={childHead.id} className="canvas-step-row canvas-step-row--nested">
                    <WorkflowBranchChain
                      rowHead={childHead}
                      activeStepId={activeStepId}
                      showToast={showToast}
                      onActivateStep={onActivateStep}
                      onAddAfterStep={onAddAfterStep}
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </Fragment>
      ))}
    </>
  );
}

export default function App() {
  const [nav, setNav] = useState<NavId>("access");
  const [zoom, setZoom] = useState(100);
  const [toast, setToast] = useState<string | null>(null);
  const [selectStepOpen, setSelectStepOpen] = useState(false);
  /** How the modal will insert: from trigger bar (“Set Triggers”) vs after a specific card (“Add step”) */
  const [selectIntent, setSelectIntent] = useState<SelectStepIntent>({ kind: "trigger" });
  /** Each entry is the head of one horizontal row; multiple rows = siblings from Set Triggers, stacked vertically */
  const [triggerBranch, setTriggerBranch] = useState<WorkflowSlackStepNode[]>([]);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  /** Controlled fields for the settings panel (synced from selected node) */
  const [slackStepName, setSlackStepName] = useState("");
  const [slackDescription, setSlackDescription] = useState("");
  const [slackSettingsOpen, setSlackSettingsOpen] = useState(false);

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const spaceHeldRef = useRef(false);
  const selectStepOpenRef = useRef(false);
  const panStartRef = useRef({ clientX: 0, clientY: 0, panX: 0, panY: 0 });
  const panDraggingRef = useRef(false);
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const branchColumnRef = useRef<HTMLDivElement>(null);
  const workflowBlockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    spaceHeldRef.current = spaceHeld;
  }, [spaceHeld]);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  useEffect(() => {
    selectStepOpenRef.current = selectStepOpen;
  }, [selectStepOpen]);

  useEffect(() => {
    if (!selectedStepId) return;
    const n = findNodeInForest(triggerBranch, selectedStepId);
    if (!n) return;
    setSlackStepName(n.slackStepName);
    setSlackDescription(n.slackDescription);
  }, [selectedStepId, triggerBranch]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      if (selectStepOpenRef.current) return;
      if (isEditableElement(e.target)) return;
      if (e.repeat) return;
      e.preventDefault();
      setSpaceHeld(true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      setSpaceHeld(false);
      panDraggingRef.current = false;
      setIsPanning(false);
    };

    const onBlur = () => {
      setSpaceHeld(false);
      panDraggingRef.current = false;
      setIsPanning(false);
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2000);
  }, []);

  const zoomIn = () => setZoom((z) => Math.min(200, z + 10));
  const zoomOut = () => setZoom((z) => Math.max(50, z - 10));
  const zoomReset = () => setZoom(100);

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      if (!spaceHeldRef.current) return;
      if (shouldBlockCanvasPan(e.target)) return;
      e.preventDefault();
      panDraggingRef.current = true;
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      setIsPanning(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [pan.x, pan.y]
  );

  const handleCanvasPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!panDraggingRef.current) return;
    const s = panStartRef.current;
    setPan({
      x: s.panX + (e.clientX - s.clientX),
      y: s.panY + (e.clientY - s.clientY),
    });
  }, []);

  const handleCanvasPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!panDraggingRef.current) return;
    panDraggingRef.current = false;
    setIsPanning(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }, []);

  /** Pinch (touch) + trackpad pinch (ctrl+wheel) need non-passive native listeners — React touch handlers are often passive. */
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;

    const pointers = new Map<number, { x: number; y: number }>();
    type Pinch = {
      initialDistance: number;
      startZoom: number;
      startPan: { x: number; y: number };
      anchor: { x: number; y: number };
    };
    let pinch: Pinch | null = null;

    const clampZoom = (z: number) => Math.max(50, Math.min(200, z));

    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      Math.hypot(a.x - b.x, a.y - b.y);

    const panForZoom = (
      anchor: { x: number; y: number },
      startZoom: number,
      startPan: { x: number; y: number },
      nextZoom: number
    ) => {
      const s0 = startZoom / 100;
      const s1 = nextZoom / 100;
      const wx = (anchor.x - startPan.x) / s0;
      const wy = (anchor.y - startPan.y) / s0;
      return { x: anchor.x - wx * s1, y: anchor.y - wy * s1 };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest(".zoom-rail, .slack-step-panel")) return;

      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d0 = dist(a, b);
        if (d0 < 4) return;
        const rect = el.getBoundingClientRect();
        pinch = {
          initialDistance: d0,
          startZoom: zoomRef.current,
          startPan: { ...panRef.current },
          anchor: {
            x: (a.x + b.x) / 2 - rect.left,
            y: (a.y + b.y) / 2 - rect.top,
          },
        };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (!pinch || pointers.size < 2) return;
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        e.preventDefault();
      }

      const [a, b] = [...pointers.values()];
      const d = dist(a, b);
      if (d < 4) return;
      const nextZoom = clampZoom(pinch.startZoom * (d / pinch.initialDistance));
      const nextPan = panForZoom(pinch.anchor, pinch.startZoom, pinch.startPan, nextZoom);
      setZoom(nextZoom);
      setPan(nextPan);
    };

    const onPointerEnd = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      const t = e.target;
      if (!(t instanceof Node) || !el.contains(t)) return;
      if (t instanceof Element && t.closest(".slack-step-panel, .zoom-rail")) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const anchor = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      const startZ = zoomRef.current;
      const startP = panRef.current;
      const factor = e.deltaY < 0 ? 1.06 : 1 / 1.06;
      const nextZoom = clampZoom(startZ * factor);
      const nextPan = panForZoom(anchor, startZ, startP, nextZoom);
      setZoom(nextZoom);
      setPan(nextPan);
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove, { passive: false });
    el.addEventListener("pointerup", onPointerEnd);
    el.addEventListener("pointercancel", onPointerEnd);
    el.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerEnd);
      el.removeEventListener("pointercancel", onPointerEnd);
      el.removeEventListener("wheel", onWheel);
    };
  }, []);

  const handleCanvasWrapPointerDownCapture = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      if (triggerBranch.length === 0 || !slackSettingsOpen) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      // body/html as target means an OS-native control (e.g. <select> popup) fired the event
      if (target === document.body || target === document.documentElement) return;
      if (target.closest(".slack-step-panel")) return;
      if (target.closest(".zoom-rail")) return;
      if (target.closest(".workflow-slack-card")) return;
      // Coordinate fallback: if click lands inside panel bounding rect, keep it open
      const panelEl = document.querySelector(".slack-step-panel--floating");
      if (panelEl) {
        const r = panelEl.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          return;
        }
      }
      setSlackSettingsOpen(false);
    },
    [triggerBranch.length, slackSettingsOpen]
  );

  const handleSelectStepContinue = useCallback(
    (payload: { categoryId: CategoryId; stepId: string }) => {
      const resolved = resolveStepForCanvas(payload.categoryId, payload.stepId);
      if (!resolved) {
        showToast("Could not add step");
        return;
      }

      const id = newStepId();
      const newNode: WorkflowSlackStepNode = {
        id,
        categoryId: payload.categoryId,
        categoryLabel: resolved.categoryLabel,
        stepId: payload.stepId,
        stepTitle: resolved.stepTitle,
        slackStepName: resolved.stepTitle,
        slackDescription: "",
        slackRunWhenApplied: null,
        slackExecState: null,
        next: null,
        childRows: [],
      };

      if (selectIntent.kind === "trigger") {
        setTriggerBranch((rows) => [...rows, newNode]);
      } else {
        setTriggerBranch((rows) => {
          if (!findNodeInForest(rows, selectIntent.afterId)) {
            queueMicrotask(() => showToast("Could not attach step"));
            return rows;
          }
          return appendChildRow(rows, selectIntent.afterId, newNode);
        });
      }
      setSelectedStepId(id);
      setSlackStepName(resolved.stepTitle);
      setSlackDescription("");
      setSlackSettingsOpen(true);
    },
    [showToast, selectIntent]
  );

  const selectedNode = useMemo(
    () => (selectedStepId ? findNodeInForest(triggerBranch, selectedStepId) : undefined),
    [triggerBranch, selectedStepId]
  );

  const syncExecToNode = useCallback(
    (exec: ExecState) => {
      if (!selectedStepId) return;
      const summary = formatExecutionRulesForCard(exec);
      setTriggerBranch((rows) =>
        mapNodeInForest(rows, selectedStepId, (step) => ({
          ...step,
          slackExecState: exec,
          slackRunWhenApplied: summary,
        }))
      );
    },
    [selectedStepId]
  );

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary">
        <div className="sidebar-logo" />
        <nav className="sidebar-nav">
          {MAIN_NAV.map(({ id, label }) => {
            const Icon = navIcon[id];
            const active = nav === id;
            return (
              <button
                key={id}
                type="button"
                className={`nav-item${active ? " active" : ""}`}
                title={label}
                onClick={() => setNav(id)}
              >
                <span className="nav-icon">
                  <Icon />
                </span>
                <span className="nav-label">{label}</span>
              </button>
            );
          })}
          <div className="nav-settings-wrap">
            <button
              type="button"
              className={`nav-item${nav === "settings" || nav === "access" ? " active" : ""}`}
              title="Settings"
              onClick={() => setNav("settings")}
            >
              <span className="nav-icon">
                <IconSettings />
              </span>
              <span className="nav-label">Settings</span>
            </button>
            <div className="settings-flyout" role="menu" aria-label="Settings menu">
              <button
                type="button"
                role="menuitem"
                className="settings-flyout-item"
                onClick={() => showToast("Run books (demo)")}
              >
                Run books
              </button>
              <button
                type="button"
                role="menuitem"
                className="settings-flyout-item"
                onClick={() => showToast("Configurations (demo)")}
              >
                Configurations
              </button>
              <button
                type="button"
                role="menuitem"
                className="settings-flyout-item"
                onClick={() => setNav("home")}
              >
                Workflows
              </button>
              <button
                type="button"
                role="menuitem"
                className="settings-flyout-item"
                onClick={() => showToast("Integrations (demo)")}
              >
                Integrations
              </button>
              <button type="button" role="menuitem" className="settings-flyout-item" onClick={() => setNav("access")}>
                Access Control
              </button>
            </div>
          </div>
        </nav>
        <div className="sidebar-footer">
          <div className="avatar" title="Account">
            E
          </div>
        </div>
      </aside>

      <div className="main">
        {nav === "access" ? (
          <div className="workspace catalogs-workspace access-control-workspace access-control-workspace--flush">
            <AccessControlPage showToast={showToast} />
          </div>
        ) : nav === "settings" ? (
          <SettingsPage onOpenAccessControl={() => setNav("access")} />
        ) : (
          <>
        <header className="topbar">
          <div className="topbar-title-row">
            <span className="topbar-workflows">Workflows</span>
            <span className="topbar-name">Workflow Name</span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Rename workflow"
              onClick={() => showToast("Rename (demo)")}
            >
              <IconEdit />
            </button>
          </div>
          <button
            type="button"
            className="save-btn"
            onClick={() => showToast("Saved (demo)")}
          >
            Save
          </button>
        </header>

        <div className="workspace">
          <div
            ref={canvasWrapRef}
            className={`canvas-wrap${spaceHeld ? " canvas-wrap--space" : ""}${isPanning ? " canvas-wrap--panning" : ""}`}
            onPointerDownCapture={handleCanvasWrapPointerDownCapture}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
          >
            <div className="zoom-rail">
              <button type="button" className="zoom-btn" aria-label="Zoom in" onClick={zoomIn}>
                <IconPlus />
              </button>
              <button type="button" className="zoom-btn" aria-label="Zoom out" onClick={zoomOut}>
                <IconMinus />
              </button>
              <button
                type="button"
                className="zoom-btn"
                aria-label="Reset zoom"
                onClick={zoomReset}
                title="100%"
              >
                <IconFit />
              </button>
            </div>

            <div
              className="canvas-pan"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px)`,
                transition: isPanning ? "none" : undefined,
              }}
            >
              <div className="canvas-dots" aria-hidden />
              <div
                className="canvas-scaled"
                style={{
                  transform: `scale(${zoom / 100})`,
                  transition: isPanning ? "none" : undefined,
                }}
              >
              <div className="canvas-flow">
                <div className="canvas-workflow-block" ref={workflowBlockRef}>
                <section className="trigger-card" aria-label="Workflow triggers">
                  <div className="trigger-card-header">
                    <div className="trigger-accent" aria-hidden />
                    <h2 className="trigger-title">Workflow Triggers</h2>
                  </div>
                  <div className="trigger-body">
                    <div className="trigger-panel">
                      <div className="set-triggers-btn">
                        <img
                          className="set-triggers-icon"
                          src="/trigger-icon.png"
                          alt=""
                          width={16}
                          height={16}
                          decoding="async"
                        />
                        Set Triggers
                      </div>
                      <p className="trigger-hint">
                        Workflow triggers decide whether the whole workflow runs.
                      </p>
                    </div>
                  </div>
                  <div className="trigger-card__add-anchor">
                    <button
                      type="button"
                      className="trigger-card__add-step"
                      aria-label="Add Step"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectIntent({ kind: "trigger" });
                        setSelectStepOpen(true);
                      }}
                    >
                      <IconAddStepPlus />
                    </button>
                    <span className="trigger-card__add-tooltip" role="tooltip">
                      Add Step
                    </span>
                  </div>
                </section>

                {triggerBranch.length > 0 ? (
                  <>
                    <div className="canvas-children-wrap">
                      <div className="canvas-branch-rail-spacer" aria-hidden />
                      <div className="canvas-trigger-branch" ref={branchColumnRef}>
                        {triggerBranch.map((rowHead) => (
                          <div key={rowHead.id} className="canvas-step-row">
                            <WorkflowBranchChain
                              rowHead={rowHead}
                              activeStepId={slackSettingsOpen ? selectedStepId : null}
                              showToast={showToast}
                              onActivateStep={(id) => {
                                setSelectedStepId(id);
                                setSlackSettingsOpen(true);
                              }}
                              onAddAfterStep={(afterId) => {
                                setSelectIntent({ kind: "after", afterId });
                                setSelectStepOpen(true);
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    <CanvasWorkflowConnections
                      blockRef={workflowBlockRef}
                      layoutKey={forestLayoutKey(triggerBranch)}
                    />
                  </>
                ) : null}
                </div>
              </div>
              </div>
            </div>

            {triggerBranch.length > 0 && selectedStepId ? (
              <SlackStepSettingsPanel
                key={selectedStepId}
                floating
                visible={slackSettingsOpen}
                initialExec={selectedNode?.slackExecState ?? null}
                onExecChange={syncExecToNode}
                stepName={slackStepName}
                description={slackDescription}
                onStepNameChange={(v) => {
                  setSlackStepName(v);
                  if (!selectedStepId) return;
                  setTriggerBranch((rows) =>
                    mapNodeInForest(rows, selectedStepId, (step) => ({ ...step, slackStepName: v }))
                  );
                }}
                onDescriptionChange={(v) => {
                  setSlackDescription(v);
                  if (!selectedStepId) return;
                  setTriggerBranch((rows) =>
                    mapNodeInForest(rows, selectedStepId, (step) => ({ ...step, slackDescription: v }))
                  );
                }}
                onReset={() => {
                  if (!selectedStepId) return;
                  setTriggerBranch((rows) => {
                    const n = findNodeInForest(rows, selectedStepId);
                    if (n) {
                      queueMicrotask(() => {
                        setSlackStepName(n.stepTitle);
                        setSlackDescription("");
                      });
                    }
                    return mapNodeInForest(rows, selectedStepId, (step) => ({
                      ...step,
                      slackStepName: step.stepTitle,
                      slackDescription: "",
                      slackRunWhenApplied: null,
                      slackExecState: null,
                    }));
                  });
                }}
                onRunWhenApply={(summary) => {
                  if (!selectedStepId) return;
                  setTriggerBranch((rows) =>
                    mapNodeInForest(rows, selectedStepId, (step) => ({
                      ...step,
                      slackRunWhenApplied: summary,
                      slackStepName,
                      slackDescription,
                    }))
                  );
                }}
                onApply={() => showToast("Settings applied")}
              />
            ) : null}
          </div>
        </div>
          </>
        )}
      </div>

      <div className={`toast${toast ? " visible" : ""}`} role="status">
        {toast ?? ""}
      </div>

      <SelectStepModal
        open={selectStepOpen}
        onClose={() => setSelectStepOpen(false)}
        onContinue={handleSelectStepContinue}
      />
    </div>
  );
}
