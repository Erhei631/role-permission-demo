export type RoleId =
  | "namespace_admin"
  | "org_editor"
  | "viewer"
  | "service_owner"
  | "auditor";

export type ApplicationStatus = "pending" | "approved" | "rejected";

export type PermissionApplication = {
  id: string;
  userId: string;
  userDisplayName: string;
  roleId: RoleId;
  roleLabel: string;
  status: ApplicationStatus;
  requestedAt: string;
  note?: string;
};

export type DirectoryUser = {
  id: string;
  name: string;
  email: string;
  roleIds: RoleId[];
};

export const ROLE_OPTIONS: { id: RoleId; label: string }[] = [
  { id: "namespace_admin", label: "Namespace Admin" },
  { id: "service_owner", label: "Service Owner" },
  { id: "org_editor", label: "Organization Editor" },
  { id: "auditor", label: "Auditor" },
  { id: "viewer", label: "Viewer" },
];

/** Shown in Request Role modal after a role is selected (Figma preview panel). */
export const ROLE_REQUEST_PERMISSIONS: Record<RoleId, readonly string[]> = {
  namespace_admin: ["View services", "Manage namespaces", "Assign roles"],
  service_owner: ["View services", "Edit service configuration", "Manage integrations"],
  org_editor: ["View services", "Edit organization settings", "Manage organization metadata"],
  auditor: ["View services", "View audit logs"],
  viewer: ["View services"],
};
