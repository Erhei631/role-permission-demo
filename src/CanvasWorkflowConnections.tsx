import { useLayoutEffect, useState, type RefObject } from "react";
import "./CanvasWorkflowConnections.css";

const STROKE = "#9db0c2";
const STROKE_W = 2;
const GUTTER_BEFORE_CARD = 8;
const ENTRY_OFFSET = 1;
const BUS_GAP = 24;
const MIN_BUS_CLEARANCE = 14;

function arrowHeadPath(xTip: number, y: number) {
  return `M ${xTip - 7.5} ${y - 3.5} L ${xTip} ${y} L ${xTip - 7.5} ${y + 3.5} Z`;
}

type Attach = { x: number; y: number };

/** One parent card → one or more child row entry points (first card in each nested row) */
type ParentChildBundle = {
  pr: number;
  py: number;
  attach: Attach[];
};

type Geom = {
  w: number;
  h: number;
  /** Trigger card right edge X in block coords */
  tr: number;
  /** Trigger vertical center Y */
  ty: number;
  attach: Attach[];
  /** Nested “Add step” links: each parent card → its child column */
  parentBundles: ParentChildBundle[];
};

type Scale = { x: number; y: number };

function getScale(block: HTMLDivElement, B: DOMRect): Scale {
  const baseW = block.clientWidth || block.offsetWidth || B.width || 1;
  const baseH = block.clientHeight || block.offsetHeight || B.height || 1;
  return {
    x: B.width / baseW || 1,
    y: B.height / baseH || 1,
  };
}

function toLocalX(screenX: number, baseLeft: number, scaleX: number) {
  return (screenX - baseLeft) / scaleX;
}

function toLocalY(screenY: number, baseTop: number, scaleY: number) {
  return (screenY - baseTop) / scaleY;
}

function busXFor(startX: number, attach: Attach[]) {
  const minAttachX = Math.min(...attach.map((a) => a.x));
  return Math.min(startX + BUS_GAP, minAttachX - MIN_BUS_CLEARANCE);
}

function addBusLinks(
  parts: JSX.Element[],
  keyPrefix: string,
  startX: number,
  startY: number,
  attach: Attach[]
) {
  if (attach.length === 0) return;

  const busX = busXFor(startX, attach);
  const minY = Math.min(startY, ...attach.map((a) => a.y));
  const maxY = Math.max(startY, ...attach.map((a) => a.y));

  // One quiet trunk plus one short branch per target keeps nested workflows readable.
  parts.push(
    <path
      key={`${keyPrefix}-stem`}
      d={`M ${startX + ENTRY_OFFSET} ${startY} L ${busX} ${startY}`}
      stroke={STROKE}
      strokeWidth={STROKE_W}
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
    />
  );

  if (attach.length > 1 || startY !== attach[0].y) {
    parts.push(
      <path
        key={`${keyPrefix}-bus`}
        d={`M ${busX} ${minY} L ${busX} ${maxY}`}
        stroke={STROKE}
        strokeWidth={STROKE_W}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    );
  }

  attach.forEach((a, i) => {
    parts.push(
      <path
        key={`${keyPrefix}-branch-${i}`}
        d={`M ${busX} ${a.y} L ${a.x} ${a.y}`}
        stroke={STROKE}
        strokeWidth={STROKE_W}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    );
    parts.push(<path key={`${keyPrefix}-arr-${i}`} d={arrowHeadPath(a.x + 1, a.y)} fill={STROKE} stroke="none" />);
  });
}

function measureChildAttachesForRow(nestedRow: HTMLElement, B: DOMRect, scale: Scale): Attach | null {
  const card = nestedRow.querySelector<HTMLElement>(".workflow-slack-card");
  if (!card) return null;
  const C = card.getBoundingClientRect();
  return {
    x: toLocalX(C.left, B.left, scale.x) - GUTTER_BEFORE_CARD,
    y: toLocalY(C.top + C.height / 2, B.top, scale.y),
  };
}

function collectParentChildBundles(block: HTMLDivElement, B: DOMRect, scale: Scale): ParentChildBundle[] {
  const bundles: ParentChildBundle[] = [];
  const cells = block.querySelectorAll<HTMLElement>(".canvas-step-card-cell");

  cells.forEach((cell) => {
    const column = cell.querySelector<HTMLElement>(":scope > .canvas-child-rows-column");
    if (!column) return;

    const parentCard = cell.querySelector<HTMLElement>(":scope > .workflow-slack-card");
    if (!parentCard) return;

    const P = parentCard.getBoundingClientRect();
    const pr = toLocalX(P.right, B.left, scale.x);
    const py = toLocalY(P.top + P.height / 2, B.top, scale.y);

    const attach: Attach[] = [];
    column.querySelectorAll<HTMLElement>(":scope > .canvas-step-row--nested").forEach((row) => {
      const a = measureChildAttachesForRow(row, B, scale);
      if (a) attach.push(a);
    });

    if (attach.length === 0) return;

    attach.sort((a, b) => a.y - b.y);
    bundles.push({ pr, py, attach });
  });

  return bundles;
}

function measure(block: HTMLDivElement): Geom | null {
  const B = block.getBoundingClientRect();
  const scale = getScale(block, B);
  const trigger = block.querySelector<HTMLElement>(".trigger-card");
  if (!trigger) return null;

  const T = trigger.getBoundingClientRect();
  const tr = toLocalX(T.right, B.left, scale.x);
  const ty = toLocalY(T.top + T.height / 2, B.top, scale.y);

  const rows = block.querySelectorAll<HTMLElement>(".canvas-trigger-branch > .canvas-step-row");
  const attach: Attach[] = [];
  rows.forEach((row) => {
    const card = row.querySelector<HTMLElement>(".workflow-slack-card");
    if (!card) return;
    const C = card.getBoundingClientRect();
    attach.push({
      x: toLocalX(C.left, B.left, scale.x) - GUTTER_BEFORE_CARD,
      y: toLocalY(C.top + C.height / 2, B.top, scale.y),
    });
  });

  const parentBundles = collectParentChildBundles(block, B, scale);

  if (attach.length === 0 && parentBundles.length === 0) return null;
  attach.sort((a, b) => a.y - b.y);

  // Use unscaled local geometry; the parent transform scales both cards and links together.
  const w = block.clientWidth || block.offsetWidth || B.width;
  const h = block.clientHeight || block.offsetHeight || B.height;
  return { w, h, tr, ty, attach, parentBundles };
}

export type CanvasWorkflowConnectionsProps = {
  blockRef: RefObject<HTMLDivElement | null>;
  layoutKey: string;
};

export function CanvasWorkflowConnections({ blockRef, layoutKey }: CanvasWorkflowConnectionsProps) {
  const [geom, setGeom] = useState<Geom | null>(null);

  useLayoutEffect(() => {
    const block = blockRef.current;
    if (!block) {
      setGeom(null);
      return;
    }
    const update = () => setGeom(measure(block));

    update();
    const ro = new ResizeObserver(() => update());
    ro.observe(block);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [blockRef, layoutKey]);

  if (!geom) return null;

  const { w, h, tr, ty, attach, parentBundles } = geom;
  const parts: JSX.Element[] = [];

  addBusLinks(parts, "trigger", tr, ty, attach);

  parentBundles.forEach((bundle, bi) => {
    addBusLinks(parts, `parent-${bi}`, bundle.pr, bundle.py, bundle.attach);
  });

  return (
    <svg
      className="canvas-workflow-connections"
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden
    >
      {parts}
    </svg>
  );
}
