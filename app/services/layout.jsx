import "../journey.css";

// Wraps /services: scopes the extra motion in app/journey.css under `.svc` (shared with /visa-types).
export default function ServicesLayout({ children }) {
  return (
    <div className="svc">
      <div className="svc-bar" aria-hidden="true" />
      {children}
    </div>
  );
}
