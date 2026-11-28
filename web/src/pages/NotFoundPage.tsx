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
          <h1 className="h-section">Page not found</h1>
          <p className="body-intro" style={{ marginTop: 12 }}>
            The requested route is not part of Borbor. Return to the overview or
            open the local analysis Studio.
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
