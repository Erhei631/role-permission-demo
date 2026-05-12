type SettingsPageProps = {
  onOpenAccessControl: () => void;
};

export function SettingsPage({ onOpenAccessControl }: SettingsPageProps) {
  return (
    <>
      <header className="settings-topbar">
        <h1 className="settings-title">Settings</h1>
      </header>
      <div className="workspace settings-workspace">
        <div className="settings-body">
          <section className="settings-card">
            <h2 className="settings-card-title">Personal</h2>
            <p className="settings-card-desc">
              Manage profile and preferences. Permission requests can be started from the button below or from the
              Settings hover menu (Access Control) in the left rail.
            </p>
            <button
              type="button"
              className="settings-primary-btn"
              onClick={() => {
                onOpenAccessControl();
              }}
            >
              Permissions & access
            </button>
            <p className="settings-card-hint">
              Request roles for yourself, withdraw pending requests, or review your assignments (non-admin view).
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
