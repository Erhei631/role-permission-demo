import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { ROLE_OPTIONS, ROLE_REQUEST_PERMISSIONS, type RoleId } from "./accessControlTypes";

type AssignedDetailRow = {
  id: string;
  roleName: string;
  permissions: string[];
  extraCount?: number;
};

type PendingDetailRow = {
  id: string;
  roleName: string;
  permissions: string[];
  requestedAt: string;
};

type UserAccessDetail = {
  name: string;
  email: string;
  assigned: AssignedDetailRow[];
  pending: PendingDetailRow[];
};

const DETAIL_BY_USER_ID: Record<string, UserAccessDetail> = {
  u1: {
    name: "Eric Lu",
    email: "eric@bacca.demo",
    assigned: [
      { id: "a1", roleName: "Viewer", permissions: ["View services"] },
      {
        id: "a2",
        roleName: "Organization Editor",
        permissions: ["View services", "Edit organization settings", "Manage organization metadata"],
        extraCount: 2,
      },
    ],
    pending: [
      {
        id: "p1",
        roleName: "Viewer",
        permissions: ["View services"],
        requestedAt: new Date("2025-07-29T16:00:01").toISOString(),
      },
    ],
  },
  u2: {
    name: "Alex Chen",
    email: "alex@bacca.demo",
    assigned: [
      { id: "a1", roleName: "Viewer", permissions: ["View services"] },
      {
        id: "a2",
        roleName: "Organization Editor",
        permissions: ["View services", "Edit organization settings", "Manage organization metadata"],
        extraCount: 2,
      },
    ],
    pending: [
      {
        id: "p1",
        roleName: "Viewer",
        permissions: ["View services"],
        requestedAt: new Date("2025-07-29T16:00:01").toISOString(),
      },
    ],
  },
};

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

function IconRemoveRole({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="8" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5.5 9h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function IconApprove({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="8" fill="#e5fef7" stroke="#19e2b0" strokeWidth="1.2" />
      <path d="M5.5 9l2.5 2.5L12.5 6" stroke="#00a884" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconReject({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="8" fill="#fff0f0" stroke="#f0b4b4" strokeWidth="1.2" />
      <path d="M6 6l6 6M12 6l-6 6" stroke="#c62828" strokeWidth="1.35" strokeLinecap="round" />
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

function roleIdFromLabel(roleName: string): RoleId | undefined {
  return ROLE_OPTIONS.find((r) => r.label === roleName)?.id;
}

export type AccessControlAdminUserDetailProps = {
  userId: string;
  onBack: () => void;
  showToast: (msg: string) => void;
};

export function AccessControlAdminUserDetail({ userId, onBack, showToast }: AccessControlAdminUserDetailProps) {
  const seed = DETAIL_BY_USER_ID[userId];
  const [assigned, setAssigned] = useState<AssignedDetailRow[]>(() => {
    const d = DETAIL_BY_USER_ID[userId];
    return d ? d.assigned.map((r) => ({ ...r, permissions: [...r.permissions] })) : [];
  });
  const [pending, setPending] = useState<PendingDetailRow[]>(() => {
    const d = DETAIL_BY_USER_ID[userId];
    return d ? d.pending.map((r) => ({ ...r, permissions: [...r.permissions] })) : [];
  });
  const [addRoleOpen, setAddRoleOpen] = useState(false);
  const [addRoleId, setAddRoleId] = useState<RoleId | "">("");
  const addRoleModalTitleId = useId();
  const removeRoleModalTitleId = useId();
  const removeRoleModalDescId = useId();
  const [removeConfirm, setRemoveConfirm] = useState<{ id: string; roleName: string } | null>(null);

  const profile = useMemo(() => {
    const d = DETAIL_BY_USER_ID[userId];
    if (d) return { name: d.name, email: d.email };
    return { name: "Unknown user", email: "" };
  }, [userId]);

  const assignedRoleIds = useMemo(() => {
    const s = new Set<RoleId>();
    for (const row of assigned) {
      const id = roleIdFromLabel(row.roleName);
      if (id) s.add(id);
    }
    return s;
  }, [assigned]);

  const pendingRoleIds = useMemo(() => {
    const s = new Set<RoleId>();
    for (const row of pending) {
      const id = roleIdFromLabel(row.roleName);
      if (id) s.add(id);
    }
    return s;
  }, [pending]);

  const requestableRoles = useMemo(
    () => ROLE_OPTIONS.filter((r) => !assignedRoleIds.has(r.id) && !pendingRoleIds.has(r.id)),
    [assignedRoleIds, pendingRoleIds]
  );

  useEffect(() => {
    if (!addRoleOpen || requestableRoles.length === 0) return;
    if (addRoleId !== "" && !requestableRoles.some((r) => r.id === addRoleId)) {
      setAddRoleId("");
    }
  }, [addRoleOpen, addRoleId, requestableRoles]);

  const openAddRole = useCallback(() => {
    if (requestableRoles.length === 0) {
      showToast("No additional roles to add");
      return;
    }
    setAddRoleId("");
    setAddRoleOpen(true);
  }, [requestableRoles, showToast]);

  const submitAddRole = useCallback(() => {
    if (addRoleId === "") {
      showToast("Select a role");
      return;
    }
    if (assignedRoleIds.has(addRoleId) || pendingRoleIds.has(addRoleId)) {
      showToast("Already assigned or pending");
      return;
    }
    const meta = ROLE_OPTIONS.find((r) => r.id === addRoleId);
    const perms = [...ROLE_REQUEST_PERMISSIONS[addRoleId]];
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `a-${Date.now()}`;
    const maxLines = 3;
    const shown = perms.slice(0, maxLines);
    const extraCount = perms.length > maxLines ? perms.length - maxLines : undefined;
    setAssigned((rows) => [
      ...rows,
      {
        id,
        roleName: meta?.label ?? addRoleId,
        permissions: shown,
        extraCount,
      },
    ]);
    setAddRoleOpen(false);
    showToast("Role added (demo)");
  }, [addRoleId, assignedRoleIds, pendingRoleIds, showToast]);

  const removeAssigned = useCallback(
    (id: string) => {
      setAssigned((rows) => rows.filter((r) => r.id !== id));
      showToast("Role removed (demo)");
    },
    [showToast]
  );

  const openRemoveConfirm = useCallback((row: AssignedDetailRow) => {
    setAddRoleOpen(false);
    setRemoveConfirm({ id: row.id, roleName: row.roleName });
  }, []);

  const confirmRemoveAssigned = useCallback(() => {
    if (!removeConfirm) return;
    removeAssigned(removeConfirm.id);
    setRemoveConfirm(null);
  }, [removeConfirm, removeAssigned]);

  const approvePending = useCallback(
    (id: string) => {
      setPending((rows) => rows.filter((r) => r.id !== id));
      showToast("Request approved (demo)");
    },
    [showToast]
  );

  const rejectPending = useCallback(
    (id: string) => {
      setPending((rows) => rows.filter((r) => r.id !== id));
      showToast("Request rejected (demo)");
    },
    [showToast]
  );

  if (!seed) {
    return (
      <div className="aca-detail-fallback">
        <button type="button" className="aca-back-link" onClick={onBack}>
          ← Back
        </button>
        <p>No demo data for this user.</p>
      </div>
    );
  }

  return (
    <div className="acv2-root acv2-access-page aca-detail-wrap">
      <header className="acv2-access-topbar">
        <div className="acv2-access-topbar-inner acv2-access-topbar-inner--with-back">
          <button type="button" className="aca-back-link" onClick={onBack}>
            ← Back
          </button>
          <h1 className="acv2-access-topbar-title">Access Details</h1>
        </div>
      </header>
      <div className="acv2-access-body">
        <div className="acv2-card">
        <div className="acv2-profile">
          <div className="acv2-profile-text">
            <p className="acv2-profile-name">{profile.name}</p>
            <p className="acv2-profile-email">{profile.email}</p>
          </div>
        </div>

        <section className="acv2-section" aria-labelledby="aca-detail-assigned">
          <div className="acv2-section-head">
            <h2 id="aca-detail-assigned" className="acv2-section-title">
              Assigned roles
            </h2>
            <button type="button" className="acv2-request-btn" onClick={openAddRole}>
              <IconPlusSm />
              <span>Add Role</span>
            </button>
          </div>

          <div className="acv2-table-border acv2-table-border--assigned acv2-table-border--assigned-with-action" role="table" aria-label="Assigned roles">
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
              <div className="acv2-col-action acv2-col-action--assigned" role="columnheader">
                <span className="acv2-th-inner acv2-th-inner--center">Action</span>
              </div>
            </div>

            {assigned.map((row) => (
              <div key={row.id} className="acv2-table-row acv2-table-row--body">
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
                    {row.extraCount != null && row.extraCount > 0 ? (
                      <span className="acv2-extra-pill">+{row.extraCount}</span>
                    ) : null}
                  </div>
                </div>
                <div className="acv2-col-action acv2-col-action--assigned" role="cell">
                  <span className="acv2-action-tooltip-wrap">
                    <button
                      type="button"
                      className="aca-remove-role-btn"
                      aria-label={`Remove role ${row.roleName}`}
                      onClick={() => openRemoveConfirm(row)}
                    >
                      <IconRemoveRole />
                    </button>
                    <span className="acv2-action-tooltip" role="tooltip">
                      Remove
                    </span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {pending.length > 0 ? (
          <section className="acv2-section" aria-labelledby="aca-detail-pending">
            <h2 id="aca-detail-pending" className="acv2-section-title acv2-section-title--solo">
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
                <div className="acv2-col-action acv2-col-action--pending-admin" role="columnheader">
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
                  <div className="acv2-col-action acv2-col-action--pending-admin" role="cell">
                    <div className="aca-pending-decide">
                      <span className="acv2-action-tooltip-wrap">
                        <button
                          type="button"
                          className="aca-icon-decide aca-icon-decide--approve"
                          aria-label={`Approve ${row.roleName}`}
                          onClick={() => approvePending(row.id)}
                        >
                          <IconApprove />
                        </button>
                        <span className="acv2-action-tooltip" role="tooltip">
                          Approve
                        </span>
                      </span>
                      <span className="acv2-action-tooltip-wrap">
                        <button
                          type="button"
                          className="aca-icon-decide aca-icon-decide--reject"
                          aria-label={`Reject ${row.roleName}`}
                          onClick={() => rejectPending(row.id)}
                        >
                          <IconReject />
                        </button>
                        <span className="acv2-action-tooltip" role="tooltip">
                          Reject
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}
        </div>
      </div>

      {addRoleOpen ? (
        <div className="acv2-modal-overlay" role="presentation" onClick={() => setAddRoleOpen(false)}>
          <div
            className="acv2-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={addRoleModalTitleId}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="acv2-modal-header">
              <h3 id={addRoleModalTitleId} className="acv2-modal-title">
                Add Role
              </h3>
              <button
                type="button"
                className="acv2-modal-close"
                aria-label="Close"
                onClick={() => setAddRoleOpen(false)}
              >
                <IconModalClose />
              </button>
            </div>
            <div className="acv2-modal-body">
              <div className="acv2-field acv2-field--modal">
                <span className="acv2-field-label-row">
                  <label htmlFor="aca-detail-add-role-select">Role</label>
                  <button
                    type="button"
                    className="acv2-info-icon-btn"
                    aria-label="About roles"
                    title="Roles define which permissions you can assign."
                    onClick={() => showToast("Roles define which permissions you can assign (demo).")}
                  >
                    <IconInfoSmall />
                  </button>
                </span>
                <select
                  id="aca-detail-add-role-select"
                  className="acv2-modal-select"
                  value={addRoleId}
                  onChange={(e) => setAddRoleId((e.target.value || "") as RoleId | "")}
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
              {addRoleId !== "" ? (
                <div className="acv2-modal-perm-preview">
                  <p className="acv2-modal-perm-preview-title">
                    {ROLE_OPTIONS.find((r) => r.id === addRoleId)?.label}
                  </p>
                  <ul className="acv2-modal-perm-list">
                    {ROLE_REQUEST_PERMISSIONS[addRoleId].map((line) => (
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
                <button type="button" className="acv2-btn acv2-btn--secondary" onClick={() => setAddRoleOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="acv2-btn acv2-btn--primary" onClick={submitAddRole}>
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {removeConfirm ? (
        <div className="acv2-modal-overlay" role="presentation" onClick={() => setRemoveConfirm(null)}>
          <div
            className="acv2-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={removeRoleModalTitleId}
            aria-describedby={removeRoleModalDescId}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="acv2-modal-header">
              <h3 id={removeRoleModalTitleId} className="acv2-modal-title">
                Remove role
              </h3>
              <button
                type="button"
                className="acv2-modal-close"
                aria-label="Close"
                onClick={() => setRemoveConfirm(null)}
              >
                <IconModalClose />
              </button>
            </div>
            <div className="acv2-modal-body">
              <p id={removeRoleModalDescId} className="aca-remove-confirm-text">
                Remove <strong>{removeConfirm.roleName}</strong> from this user? They will lose the permissions that
                came with this role.
              </p>
            </div>
            <div className="acv2-modal-footer">
              <div className="acv2-modal-actions">
                <button type="button" className="acv2-btn acv2-btn--secondary" onClick={() => setRemoveConfirm(null)}>
                  Cancel
                </button>
                <button type="button" className="acv2-btn acv2-btn--primary" onClick={confirmRemoveAssigned}>
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
