import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { AccessControlAdminDemo } from "./AccessControlAdminDemo";
import { ROLE_OPTIONS, ROLE_REQUEST_PERMISSIONS, type RoleId } from "./accessControlTypes";

type AssignedRoleRow = {
  id: string;
  roleId: RoleId;
  roleName: string;
  permissions: string[];
  /** Collapsed “+N more” pill (Figma +2) */
  extraCount?: number;
};

type PendingRow = {
  id: string;
  roleId: RoleId;
  roleName: string;
  permissions: string[];
  requestedAt: string;
};

const PROFILE = {
  name: "Alex Chen",
  email: "alex@bacca.demo",
};

const INITIAL_ASSIGNED: AssignedRoleRow[] = [
  {
    id: "a1",
    roleId: "viewer",
    roleName: "Viewer",
    permissions: ["View services"],
  },
  {
    id: "a2",
    roleId: "org_editor",
    roleName: "Organization Editor",
    permissions: [
      "View services",
      "Edit organization settings",
      "Manage organization metadata",
      "Manage billing accounts",
      "Export organization audit package",
    ],
  },
];

const ASSIGNED_PERM_PREVIEW = 3;

const INITIAL_PENDING: PendingRow[] = [
  {
    id: "p1",
    roleId: "viewer",
    roleName: "Viewer",
    permissions: ["View services"],
    requestedAt: new Date("2025-07-29T16:00:01").toISOString(),
  },
];

function formatRequestedAt(iso: string): string {
  try {
    const d = new Date(iso);
    const mo = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]!;
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${mo} ${d.getDate()}, ${d.getFullYear()},${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  } catch {
    return iso;
  }
}

/** 16×16: white tile, no stroke; gray check (permission list) */
function IconCheckSmall({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect width="16" height="16" rx="2" fill="#fff" />
      <path
        d="M4 8.25 7 11.25 12 4.75"
        stroke="#a1a0a3"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconSortHeader({ className }: { className?: string }) {
  return (
    <svg className={className} width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M8 6l4-3 4 3M8 18l4 3 4-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconPlusSm({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconWithdraw({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconInfoSmall({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2" />
      <path d="M7 6.2V10M7 4.3v.01" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function IconModalClose({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** Modal permission list: light gray tick (not table tile icon). */
function IconCheckModalLine({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.5 8.25 6.5 11.25 12.5 4.75"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type AccessControlPageProps = {
  showToast: (msg: string) => void;
};

type AccessUiMode = "user" | "admin";

export function AccessControlPage({ showToast }: AccessControlPageProps) {
  const [accessUiMode, setAccessUiMode] = useState<AccessUiMode>("user");
  const [assigned] = useState<AssignedRoleRow[]>(() => INITIAL_ASSIGNED.map((r) => ({ ...r, permissions: [...r.permissions] })));
  const [pending, setPending] = useState<PendingRow[]>(() => INITIAL_PENDING.map((r) => ({ ...r, permissions: [...r.permissions] })));
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestRoleId, setRequestRoleId] = useState<RoleId | "">("");
  const modalTitleId = useId();
  const withdrawModalTitleId = useId();
  const withdrawModalDescId = useId();
  const [withdrawConfirm, setWithdrawConfirm] = useState<{ id: string; roleName: string } | null>(null);
  const [expandedAssignedIds, setExpandedAssignedIds] = useState(() => new Set<string>());

  const assignedRoleIds = useMemo(() => new Set(assigned.map((r) => r.roleId)), [assigned]);
  const pendingRoleIds = useMemo(() => new Set(pending.map((r) => r.roleId)), [pending]);

  const requestableRoles = useMemo(
    () =>
      ROLE_OPTIONS.filter(
        (r) => !assignedRoleIds.has(r.id) && !pendingRoleIds.has(r.id)
      ),
    [assignedRoleIds, pendingRoleIds]
  );

  useEffect(() => {
    if (!requestOpen || requestableRoles.length === 0) return;
    if (requestRoleId !== "" && !requestableRoles.some((r) => r.id === requestRoleId)) {
      setRequestRoleId("");
    }
  }, [requestOpen, requestRoleId, requestableRoles]);

  const openRequest = useCallback(() => {
    if (requestableRoles.length === 0) {
      showToast("No additional roles to request");
      return;
    }
    setRequestRoleId("");
    setRequestOpen(true);
  }, [requestableRoles, showToast]);

  const submitRequest = useCallback(() => {
    if (requestRoleId === "") {
      showToast("Select a role");
      return;
    }
    if (assignedRoleIds.has(requestRoleId) || pendingRoleIds.has(requestRoleId)) {
      showToast("Already assigned or pending");
      return;
    }
    const meta = ROLE_OPTIONS.find((r) => r.id === requestRoleId);
    const perms = [...ROLE_REQUEST_PERMISSIONS[requestRoleId]];
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `p-${Date.now()}`;
    setPending((rows) => [
      ...rows,
      {
        id,
        roleId: requestRoleId,
        roleName: meta?.label ?? requestRoleId,
        permissions: perms,
        requestedAt: new Date().toISOString(),
      },
    ]);
    setRequestOpen(false);
    showToast("Request submitted");
  }, [assignedRoleIds, pendingRoleIds, requestRoleId, showToast]);

  const withdrawPending = useCallback(
    (id: string) => {
      setPending((rows) => rows.filter((r) => r.id !== id));
      showToast("Request withdrawn");
    },
    [showToast]
  );

  const openWithdrawConfirm = useCallback((row: PendingRow) => {
    setRequestOpen(false);
    setWithdrawConfirm({ id: row.id, roleName: row.roleName });
  }, []);

  const confirmWithdrawPending = useCallback(() => {
    if (!withdrawConfirm) return;
    withdrawPending(withdrawConfirm.id);
    setWithdrawConfirm(null);
  }, [withdrawConfirm, withdrawPending]);

  const toggleAssignedPermExpand = useCallback((rowId: string) => {
    setExpandedAssignedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  }, []);

  return (
    <>
      {accessUiMode === "user" ? (
    <div className="acv2-root acv2-access-page">
      <header className="acv2-access-topbar">
        <div className="acv2-access-topbar-inner">
          <h1 className="acv2-access-topbar-title">Access Control</h1>
        </div>
      </header>
      <div className="acv2-access-body">
        <div className="acv2-card">
        <div className="acv2-profile">
          <div className="acv2-profile-text">
            <p className="acv2-profile-name">{PROFILE.name}</p>
            <p className="acv2-profile-email">{PROFILE.email}</p>
          </div>
        </div>

        <section className="acv2-section" aria-labelledby="acv2-assigned-heading">
          <div className="acv2-section-head">
            <h2 id="acv2-assigned-heading" className="acv2-section-title">
              Assigned roles
            </h2>
            <button type="button" className="acv2-request-btn" onClick={openRequest}>
              <IconPlusSm />
              <span>Request Role</span>
            </button>
          </div>

          <div className="acv2-table-border acv2-table-border--assigned" role="table" aria-label="Assigned roles">
            <div className="acv2-table-row acv2-table-row--head">
              <div className="acv2-col-role" role="columnheader">
                <span className="acv2-th-inner">
                  Role
                  <IconSortHeader className="acv2-sort" />
                </span>
              </div>
              <div className="acv2-col-perm" role="columnheader">
                <span className="acv2-th-inner">
                  Permission
                  <IconSortHeader className="acv2-sort" />
                </span>
              </div>
            </div>

            {assigned.map((row) => {
              const extraCount = Math.max(0, row.permissions.length - ASSIGNED_PERM_PREVIEW);
              const expanded = expandedAssignedIds.has(row.id);
              const visiblePerms =
                extraCount > 0 && !expanded
                  ? row.permissions.slice(0, ASSIGNED_PERM_PREVIEW)
                  : row.permissions;

              return (
                <div key={row.id} className="acv2-table-row acv2-table-row--body">
                  <div className="acv2-col-role" role="cell">
                    <span className="acv2-cell-role">{row.roleName}</span>
                  </div>
                  <div className="acv2-col-perm" role="cell">
                    <div className="acv2-perm-stack">
                      {visiblePerms.map((p, i) => (
                        <div key={`${row.id}-perm-${i}-${p}`} className="acv2-perm-line">
                          <IconCheckSmall className="acv2-perm-icon" />
                          <span>{p}</span>
                        </div>
                      ))}
                      {extraCount > 0 && !expanded ? (
                        <button
                          type="button"
                          className="acv2-extra-pill"
                          aria-expanded={false}
                          aria-label={`Show ${extraCount} more permissions`}
                          onClick={() => toggleAssignedPermExpand(row.id)}
                        >
                          +{extraCount}
                        </button>
                      ) : null}
                      {extraCount > 0 && expanded ? (
                        <button
                          type="button"
                          className="acv2-extra-pill acv2-extra-pill--muted"
                          aria-expanded
                          aria-label="Show fewer permissions"
                          onClick={() => toggleAssignedPermExpand(row.id)}
                        >
                          Show less
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {pending.length > 0 ? (
          <section className="acv2-section" aria-labelledby="acv2-pending-heading">
            <h2 id="acv2-pending-heading" className="acv2-section-title acv2-section-title--solo">
              Pending approval
            </h2>

            <div className="acv2-table-border" role="table" aria-label="Pending approval">
              <div className="acv2-table-row acv2-table-row--head acv2-table-row--pending-head">
                <div className="acv2-col-role" role="columnheader">
                  <span className="acv2-th-inner">
                    Role
                    <IconSortHeader className="acv2-sort" />
                  </span>
                </div>
                <div className="acv2-col-perm" role="columnheader">
                  <span className="acv2-th-inner">
                    Permission
                    <IconSortHeader className="acv2-sort" />
                  </span>
                </div>
                <div className="acv2-col-at" role="columnheader">
                  <span className="acv2-th-inner">
                    Requested at
                    <IconSortHeader className="acv2-sort" />
                  </span>
                </div>
                <div className="acv2-col-action" role="columnheader">
                  <span className="acv2-th-inner acv2-th-inner--center">Action</span>
                </div>
              </div>

              {pending.map((row) => (
                <div key={row.id} className="acv2-table-row acv2-table-row--body acv2-table-row--pending">
                  <div className="acv2-col-role" role="cell">
                    <span className="acv2-cell-role">{row.roleName}</span>
                  </div>
                  <div className="acv2-col-perm" role="cell">
                    <div className="acv2-perm-stack">
                      {row.permissions.map((p) => (
                        <div key={p} className="acv2-perm-line">
                          <IconCheckSmall className="acv2-perm-icon" />
                          <span>{p}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="acv2-col-at" role="cell">
                    <span className="acv2-cell-mono">{formatRequestedAt(row.requestedAt)}</span>
                  </div>
                  <div className="acv2-col-action" role="cell">
                    <span className="acv2-action-tooltip-wrap">
                      <button
                        type="button"
                        className="acv2-action-icon-btn"
                        aria-label={`Withdraw request for ${row.roleName}`}
                        onClick={() => openWithdrawConfirm(row)}
                      >
                        <IconWithdraw />
                      </button>
                      <span className="acv2-action-tooltip" role="tooltip">
                        Cancel request
                      </span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}
        </div>
      </div>

      {requestOpen ? (
        <div className="acv2-modal-overlay" role="presentation" onClick={() => setRequestOpen(false)}>
          <div
            className="acv2-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={modalTitleId}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="acv2-modal-header">
              <h3 id={modalTitleId} className="acv2-modal-title">
                Request Role
              </h3>
              <button
                type="button"
                className="acv2-modal-close"
                aria-label="Close"
                onClick={() => setRequestOpen(false)}
              >
                <IconModalClose />
              </button>
            </div>
            <div className="acv2-modal-body">
              <div className="acv2-field acv2-field--modal">
                <span className="acv2-field-label-row">
                  <label htmlFor="acv2-request-role-select">Role</label>
                  <button
                    type="button"
                    className="acv2-info-icon-btn"
                    aria-label="About roles"
                    title="Roles define which permissions you can request."
                    onClick={() => showToast("Roles define which permissions you can request (demo).")}
                  >
                    <IconInfoSmall />
                  </button>
                </span>
                <select
                  id="acv2-request-role-select"
                  className="acv2-modal-select"
                  value={requestRoleId}
                  onChange={(e) => setRequestRoleId((e.target.value || "") as RoleId | "")}
                >
                  <option value="" disabled>
                    Select roles
                  </option>
                  {requestableRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              {requestRoleId !== "" ? (
                <div className="acv2-modal-perm-preview">
                  <p className="acv2-modal-perm-preview-title">
                    {ROLE_OPTIONS.find((r) => r.id === requestRoleId)?.label}
                  </p>
                  <ul className="acv2-modal-perm-list">
                    {ROLE_REQUEST_PERMISSIONS[requestRoleId].map((line) => (
                      <li key={line} className="acv2-modal-perm-line">
                        <IconCheckModalLine className="acv2-modal-perm-icon" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
            <div className="acv2-modal-footer">
              <div className="acv2-modal-actions">
                <button type="button" className="acv2-btn acv2-btn--secondary" onClick={() => setRequestOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="acv2-btn acv2-btn--primary" onClick={submitRequest}>
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {withdrawConfirm ? (
        <div className="acv2-modal-overlay" role="presentation" onClick={() => setWithdrawConfirm(null)}>
          <div
            className="acv2-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={withdrawModalTitleId}
            aria-describedby={withdrawModalDescId}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="acv2-modal-header">
              <h3 id={withdrawModalTitleId} className="acv2-modal-title">
                Withdraw request
              </h3>
              <button
                type="button"
                className="acv2-modal-close"
                aria-label="Close"
                onClick={() => setWithdrawConfirm(null)}
              >
                <IconModalClose />
              </button>
            </div>
            <div className="acv2-modal-body">
              <p id={withdrawModalDescId} className="aca-remove-confirm-text">
                Withdraw your pending request for <strong>{withdrawConfirm.roleName}</strong>? You can submit a new
                request later if you change your mind.
              </p>
            </div>
            <div className="acv2-modal-footer">
              <div className="acv2-modal-actions">
                <button type="button" className="acv2-btn acv2-btn--secondary" onClick={() => setWithdrawConfirm(null)}>
                  Cancel
                </button>
                <button type="button" className="acv2-btn acv2-btn--primary" onClick={confirmWithdrawPending}>
                  Withdraw
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
      ) : (
        <AccessControlAdminDemo showToast={showToast} />
      )}

      <div className="acv2-demo-dock" role="group" aria-label="Demo: switch Access Control view">
        <button
          type="button"
          className="acv2-demo-dock-btn"
          aria-pressed={accessUiMode === "user"}
          onClick={() => setAccessUiMode("user")}
        >
          User
        </button>
        <button
          type="button"
          className="acv2-demo-dock-btn"
          aria-pressed={accessUiMode === "admin"}
          onClick={() => setAccessUiMode("admin")}
        >
          Admin
        </button>
      </div>
    </>
  );
}
