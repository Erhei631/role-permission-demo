import type { CategoryId } from "./SelectStepModal";
import { CategoryIcon, categoryLabelForId } from "./SelectStepModal";
import "./WorkflowSlackStepCard.css";

export type WorkflowSlackStepCardProps = {
  categoryId: CategoryId;
  stepName: string;
  /** After Apply: formatted Execution Rules; null/undefined ⇒ "Always Run" pill */
  runWhenSummary?: string | null;
  isSelected?: boolean;
  onMenuClick?: () => void;
  /** Fire when clicking the card (not on nested buttons) — e.g. reopen settings panel */
  onCardActivate?: () => void;
  /** Opens the same “Select Step” flow as Set Triggers */
  onAddStep?: () => void;
};

function IconMore() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function WorkflowSlackStepCard({
  categoryId,
  stepName,
  runWhenSummary,
  isSelected = false,
  onMenuClick,
  onCardActivate,
  onAddStep,
}: WorkflowSlackStepCardProps) {
  const alwaysRun = !runWhenSummary;
  const categoryTitle = categoryLabelForId(categoryId);
  return (
    <article
      className={`workflow-slack-card${isSelected ? " workflow-slack-card--selected" : ""}`}
      aria-label={categoryTitle}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const t = e.target as HTMLElement | null;
        if (t?.closest("button")) return;
        onCardActivate?.();
      }}
    >
      <header className="workflow-slack-card__head">
        <div className="workflow-slack-card__brand">
          <span
            className={`workflow-slack-card__category-icon workflow-slack-card__category-icon--${categoryId}`}
            aria-hidden
          >
            <CategoryIcon categoryId={categoryId} className="workflow-slack-card__category-icon-svg" />
          </span>
          <h2 className="workflow-slack-card__title">{categoryTitle}</h2>
        </div>
        <button
          type="button"
          className="workflow-slack-card__menu"
          aria-label="More options"
          onClick={onMenuClick}
        >
          <IconMore />
        </button>
      </header>

      <div className="workflow-slack-card__rows">
        <div className="workflow-slack-card__row">
          <span className="workflow-slack-card__label">Step Name:</span>
          <span className="workflow-slack-card__value">{stepName}</span>
        </div>
        <div
          className={`workflow-slack-card__row${alwaysRun ? "" : " workflow-slack-card__row--run-when-rules"}`}
        >
          <span className="workflow-slack-card__label">Run when:</span>
          {alwaysRun ? (
            <span className="workflow-slack-card__tag">Always Run</span>
          ) : (
            <span className="workflow-slack-card__run-when-value">{runWhenSummary}</span>
          )}
        </div>
      </div>

      <p className="workflow-slack-card__foot">Each step can have its own rules.</p>

      {onAddStep ? (
        <div className="workflow-slack-card__add-anchor">
          <button
            type="button"
            className="workflow-slack-card__add-step"
            aria-label="Add Step"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onAddStep();
            }}
          >
            <IconPlus />
          </button>
          <span className="workflow-slack-card__add-tooltip" role="tooltip">
            Add Step
          </span>
        </div>
      ) : null}
    </article>
  );
}

export function WorkflowStepConnector() {
  return (
    <div className="workflow-step-connector" aria-hidden>
      {/* Shaft grows so the link touches the previous node’s right edge through to the arrow head */}
      <span className="workflow-step-connector__shaft" />
      <svg
        className="workflow-step-connector__arrow"
        viewBox="0 0 12 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M1 8 L10 12 L1 16"
          stroke="#9db0c2"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
