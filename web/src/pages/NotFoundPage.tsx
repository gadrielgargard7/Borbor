import { SurfaceButton } from "../components/MotionPrimitives";

interface NotFoundPageProps {
  onNavigate: (to: string) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <main className="section-pad">
      <div className="container">
        <div
          className="card-white"
          style={{ padding: "48px 36px", maxWidth: 640 }}
        >
          <h1 className="h-section">Page not found.</h1>
          <p className="body-intro" style={{ marginTop: 12 }}>
            This page does not exist. Return home or jump straight into the
            Studio.
          </p>
          <div
            style={{
              marginTop: 24,
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <SurfaceButton variant="primary" onClick={() => onNavigate("/")}>
              Return to overview
            </SurfaceButton>
            <SurfaceButton
              variant="secondary"
              withArrow
              onClick={() => onNavigate("/studio")}
            >
              Open Studio
            </SurfaceButton>
          </div>
        </div>
      </div>
    </main>
  );
}
