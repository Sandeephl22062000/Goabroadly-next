import "../journey.css";

// Wraps /visa-types: the shared motion layer from app/journey.css (`.svc`) plus its own passport layout (`.vt`).
export default function VisaTypesLayout({ children }) {
  return (
    <div className="svc vt">
      <div className="svc-bar" aria-hidden="true" />
      {children}
    </div>
  );
}
