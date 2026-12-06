import "./services.css";

// Wraps /services: scopes the extra motion in services.css under `.svc`.
export default function ServicesLayout({ children }) {
  return (
    <div className="svc">
      <div className="svc-bar" aria-hidden="true" />
      {children}
    </div>
  );
}
