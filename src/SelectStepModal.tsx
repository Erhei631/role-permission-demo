import { useCallback, useEffect, useState, type FC } from "react";

const PLACEHOLDER =
  "This should be a brief introduction, this should be a brief introduction.";

export type CategoryId = "slack" | "notifications" | "people" | "incident" | "context";

type StepItem = { id: string; title: string; description: string };

const STEPS_BY_CATEGORY: Record<CategoryId, StepItem[]> = {
  slack: [
    {
      id: "create-rename",
      title: "Create or Rename Incident Slack Channel",
      description: PLACEHOLDER,
    },
    {
      id: "invite",
      title: "Invite To Incident Slack Channel",
      description: PLACEHOLDER,
    },
    {
      id: "archive",
      title: "Archive Incident Slack Channel",
      description: PLACEHOLDER,
    },
  ],
  notifications: [
    {
      id: "notify-1",
      title: "Send Summary Notification",
      description: PLACEHOLDER,
    },
    {
      id: "notify-2",
      title: "Digest To Stakeholders",
      description: PLACEHOLDER,
    },
  ],
  people: [
    { id: "people-1", title: "Assign Incident Commander", description: PLACEHOLDER },
    { id: "people-2", title: "Rotate On-Call Role", description: PLACEHOLDER },
  ],
  incident: [
    { id: "life-1", title: "Declare Incident Severity", description: PLACEHOLDER },
    { id: "life-2", title: "Resolve And Close Incident", description: PLACEHOLDER },
  ],
  context: [
    { id: "ctx-1", title: "Enrich From Runbooks", description: PLACEHOLDER },
    { id: "ctx-2", title: "Attach Timeline Context", description: PLACEHOLDER },
  ],
};

function IconClose() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconHashCircle({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10.5 7.5L9 16.5M15 7.5l-1.5 9M7.5 10.5h9M7.5 13.5h9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconChatLines({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 6h16v10H9l-4 4v-4H4V6z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M8 10h8M8 13h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function IconPerson({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M6 19c0-3.5 2.5-5 6-5s6 1.5 6 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconIncidentOutline({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5l7 12H5l7-12z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 10v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="16" r="0.9" fill="currentColor" />
    </svg>
  );
}

function IconAtom({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="12" cy="12" rx="9" ry="4" stroke="currentColor" strokeWidth="1.3" />
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="4"
        stroke="currentColor"
        strokeWidth="1.3"
        transform="rotate(60 12 12)"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="4"
        stroke="currentColor"
        strokeWidth="1.3"
        transform="rotate(-60 12 12)"
      />
    </svg>
  );
}

const CATEGORIES: {
  id: CategoryId;
  label: string;
  Icon: FC<{ className?: string }>;
}[] = [
  { id: "slack", label: "Channel & Slack Ops", Icon: IconHashCircle },
  { id: "notifications", label: "Notifications & Summaries", Icon: IconChatLines },
  { id: "people", label: "People & Roles", Icon: IconPerson },
  { id: "incident", label: "Incident Lifecycle", Icon: IconIncidentOutline },
  { id: "context", label: "Context & Enrichment", Icon: IconAtom },
];

/** Same label as the Select Step sidebar — use on canvas cards so title + category stay aligned */
export function categoryLabelForId(categoryId: CategoryId): string {
  return CATEGORIES.find((c) => c.id === categoryId)?.label ?? "";
}

/** Same icon as the Select Step category row */
export function CategoryIcon({ categoryId, className }: { categoryId: CategoryId; className?: string }) {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return null;
  const Icon = cat.Icon;
  return <Icon className={className} />;
}

export function resolveStepForCanvas(
  categoryId: CategoryId,
  stepId: string
): { categoryLabel: string; stepTitle: string } | null {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  const step = STEPS_BY_CATEGORY[categoryId]?.find((s) => s.id === stepId);
  if (!cat || !step) return null;
  return { categoryLabel: cat.label, stepTitle: step.title };
}

function SlackGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#E01E5A"
        d="M5.042 15.165a2.528 2.528 0 01-2.52 2.523A2.528 2.528 0 01.005 15.165a2.527 2.527 0 012.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 012.522-2.52 2.527 2.527 0 012.523 2.52v6.313A2.528 2.528 0 018.835 24a2.528 2.528 0 01-2.523-2.522v-6.313z"
      />
      <path
        fill="#36C5F0"
        d="M8.835 5.042a2.528 2.528 0 01-2.523-2.52A2.528 2.528 0 018.835.005a2.528 2.528 0 012.522 2.522v2.52H8.835V5.042zm0 1.273a2.528 2.528 0 012.522 2.523 2.528 2.528 0 01-2.522 2.522H2.522A2.528 2.528 0 010 8.838a2.528 2.528 0 012.522-2.523h6.313z"
      />
      <path
        fill="#2EB67D"
        d="M18.958 8.838a2.528 2.528 0 012.522-2.523A2.528 2.528 0 0124 8.838a2.528 2.528 0 01-2.522 2.523h-2.522V8.838zm-1.268 0a2.528 2.528 0 01-2.523 2.523 2.528 2.528 0 01-2.522-2.523V2.522A2.528 2.528 0 0115.167.005a2.528 2.528 0 012.523 2.522v6.311z"
      />
      <path
        fill="#ECB22E"
        d="M15.167 18.958a2.528 2.528 0 012.523 2.522A2.528 2.528 0 0115.167 24a2.528 2.528 0 01-2.522-2.522v-2.522h2.522zm0-1.268a2.528 2.528 0 01-2.522-2.523 2.528 2.528 0 012.522-2.522h6.311A2.528 2.528 0 0124 15.167a2.528 2.528 0 01-2.522 2.523h-6.311z"
      />
    </svg>
  );
}

export type SelectStepModalProps = {
  open: boolean;
  onClose: () => void;
  onContinue?: (payload: { categoryId: CategoryId; stepId: string }) => void;
};

export function SelectStepModal({ open, onClose, onContinue }: SelectStepModalProps) {
  const [category, setCategory] = useState<CategoryId>("slack");
  const [selectedStepId, setSelectedStepId] = useState<string>("archive");

  useEffect(() => {
    if (!open) return;
    setCategory("slack");
    setSelectedStepId("archive");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const selectCategory = useCallback((id: CategoryId) => {
    setCategory(id);
    const first = STEPS_BY_CATEGORY[id][0];
    if (first) setSelectedStepId(first.id);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleContinue = useCallback(() => {
    onContinue?.({ categoryId: category, stepId: selectedStepId });
    onClose();
  }, [category, selectedStepId, onContinue, onClose]);

  if (!open) return null;

  const steps = STEPS_BY_CATEGORY[category];

  return (
    <div className="select-step-overlay" role="presentation" onClick={onClose}>
      <div
        className="select-step-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="select-step-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="select-step-header">
          <h2 id="select-step-title" className="select-step-title">
            Select Step
          </h2>
          <button type="button" className="select-step-close" aria-label="Close" onClick={onClose}>
            <IconClose />
          </button>
        </header>

        <div className="select-step-body">
          <nav className="select-step-sidebar" aria-label="Step categories">
            {CATEGORIES.map(({ id, label, Icon }) => {
              const active = category === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`select-step-nav-item${active ? " is-active" : ""}`}
                  onClick={() => selectCategory(id)}
                >
                  <Icon className="select-step-nav-icon" />
                  <span className="select-step-nav-label">{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="select-step-main">
            <div className="select-step-grid">
              {steps.map((step) => {
                const selected = selectedStepId === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`select-step-card${selected ? " is-selected" : ""}`}
                    onClick={() => setSelectedStepId(step.id)}
                  >
                    <span className="select-step-card-icon-wrap" aria-hidden>
                      <SlackGlyph />
                    </span>
                    <span className="select-step-card-title">{step.title}</span>
                    <span className="select-step-card-desc">{step.description}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <footer className="select-step-footer">
          <button type="button" className="select-step-btn-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="select-step-btn-continue" onClick={handleContinue}>
            Continue
          </button>
        </footer>
      </div>
    </div>
  );
}
