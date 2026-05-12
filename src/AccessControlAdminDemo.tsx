import { useCallback, useMemo, useState } from "react";
import { AccessControlAdminUserDetail } from "./AccessControlAdminUserDetail";

type AdminTab = "users" | "pending";

type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  roles: string[];
};

const ADMIN_USERS: AdminUserRow[] = [
  { id: "u1", name: "Eric Lu", email: "eric@bacca.demo", roles: ["Organization Editor", "Viewer"] },
  { id: "u2", name: "Alex Chen", email: "alex@bacca.demo", roles: ["Organization Editor", "Viewer"] },
];

const PENDING_APPROVALS_DEMO = [
  { id: "p1", user: "Jordan Lee", role: "Namespace Admin", at: "Jul 28, 2025, 09:12:00" },
  { id: "p2", user: "Sam Rivera", role: "Service Owner", at: "Jul 29, 2025, 11:40:22" },
];

function IconSortHeader({ className }: { className?: string }) {
  return (
    <svg className={className} width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M8 6l4-3 4 3M8 18l4 3 4-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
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

type AccessControlAdminDemoProps = {
  showToast: (msg: string) => void;
};

export function AccessControlAdminDemo({ showToast }: AccessControlAdminDemoProps) {
  const [tab, setTab] = useState<AdminTab>("users");
  const [userQuery, setUserQuery] = useState("");
  const [detailUserId, setDetailUserId] = useState<string | null>(null);

  const openUserDetail = useCallback((id: string) => {
    setDetailUserId(id);
  }, []);

  const closeUserDetail = useCallback(() => {
    setDetailUserId(null);
  }, []);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return ADMIN_USERS;
    return ADMIN_USERS.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [userQuery]);

  if (detailUserId) {
    return (
      <div className="aca-root">
        <AccessControlAdminUserDetail userId={detailUserId} onBack={closeUserDetail} showToast={showToast} />
      </div>
    );
  }

  return (
    <div className="aca-root">
      {/* Figma 5229:99157 — shell: header + sticky tabs + secondary canvas */}
      <div className="aca-shell">
        <div className="aca-shell-body">
          <div className="aca-shell-sticky-top">
            <header className="aca-shell-header">
              <h1 className="aca-shell-title">Access Control</h1>
            </header>
            <div className="aca-tabs-sticky">
              <div className="aca-tabs-outer">
                <div className="aca-tabs" role="tablist" aria-label="Access control sections">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "users"}
                    className={`aca-tab${tab === "users" ? " aca-tab--active" : ""}`}
                    onClick={() => setTab("users")}
                  >
                    <span className="aca-tab-text">Users & roles</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "pending"}
                    className={`aca-tab${tab === "pending" ? " aca-tab--active" : ""}`}
                    onClick={() => setTab("pending")}
                  >
                    <span className="aca-tab-text">Pending approvals</span>
                    <span className="aca-tab-badge" aria-label="2 pending">
                      2
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="aca-shell-content">
        {tab === "users" ? (
          <>
            <div className="aca-toolbar">
              <label className="aca-filter">
                <span className="aca-filter-label">User</span>
                <input
                  type="search"
                  className="aca-filter-input"
                  placeholder="Input name"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  autoComplete="off"
                />
              </label>
            </div>

            <div className="aca-table-wrap" role="table" aria-label="Users and roles">
              <div className="aca-table-row aca-table-row--head" role="row">
                <div className="aca-col-user" role="columnheader">
                  <span className="aca-th-inner">
                    User
                    <IconSortHeader className="aca-sort" />
                  </span>
                </div>
                <div className="aca-col-email" role="columnheader">
                  <span className="aca-th-inner">
                    Email
                    <IconSortHeader className="aca-sort" />
                  </span>
                </div>
                <div className="aca-col-role" role="columnheader">
                  <span className="aca-th-inner">
                    Role
                    <IconSortHeader className="aca-sort" />
                  </span>
                </div>
              </div>
              {filteredUsers.map((row) => (
                <div
                  key={row.id}
                  role="row"
                  tabIndex={0}
                  className="aca-table-row aca-table-row--body aca-table-row--clickable"
                  aria-label={`Open access details for ${row.name}`}
                  onClick={() => openUserDetail(row.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openUserDetail(row.id);
                    }
                  }}
                >
                  <div className="aca-col-user" role="cell">
                    <span className="aca-cell-strong">{row.name}</span>
                  </div>
                  <div className="aca-col-email" role="cell">
                    <span className="aca-cell-body">{row.email}</span>
                  </div>
                  <div className="aca-col-role" role="cell">
                    <div className="aca-role-pills">
                      {row.roles.map((r) => (
                        <span key={r} className="aca-role-pill">
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
            <div className="aca-table-wrap aca-table-wrap--pending-only" role="table" aria-label="Pending approvals">
              <div className="aca-table-row aca-table-row--head aca-table-row--pending-admin">
                <div className="aca-col-p-user" role="columnheader">
                  <span className="aca-th-inner">
                    User
                    <IconSortHeader className="aca-sort" />
                  </span>
                </div>
                <div className="aca-col-p-role" role="columnheader">
                  <span className="aca-th-inner">
                    Requested role
                    <IconSortHeader className="aca-sort" />
                  </span>
                </div>
                <div className="aca-col-p-at" role="columnheader">
                  <span className="aca-th-inner">
                    Requested at
                    <IconSortHeader className="aca-sort" />
                  </span>
                </div>
                <div className="aca-col-p-action" role="columnheader">
                  <span className="aca-th-inner aca-th-inner--center">Action</span>
                </div>
              </div>
              {PENDING_APPROVALS_DEMO.map((row) => (
                <div key={row.id} className="aca-table-row aca-table-row--body aca-table-row--pending-admin">
                  <div className="aca-col-p-user" role="cell">
                    <span className="aca-cell-strong">{row.user}</span>
                  </div>
                  <div className="aca-col-p-role" role="cell">
                    <span className="aca-cell-muted">{row.role}</span>
                  </div>
                  <div className="aca-col-p-at" role="cell">
                    <span className="aca-cell-mono">{row.at}</span>
                  </div>
                  <div className="aca-col-p-action" role="cell">
                    <div className="aca-pending-decide">
                      <span className="acv2-action-tooltip-wrap">
                        <button
                          type="button"
                          className="aca-icon-decide aca-icon-decide--approve"
                          aria-label={`Approve ${row.role} for ${row.user}`}
                          onClick={() => showToast("Approve (demo)")}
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
                          aria-label={`Reject ${row.role} for ${row.user}`}
                          onClick={() => showToast("Reject (demo)")}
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
        )}
          </div>
        </div>
      </div>
    </div>
  );
}
