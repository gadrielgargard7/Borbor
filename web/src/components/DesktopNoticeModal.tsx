import { useEffect, useRef } from "react";
import { Monitor, X } from "lucide-react";
import { SurfaceButton } from "./MotionPrimitives";

const DISMISS_KEY = "borbor:desktop-notice-dismissed";

function isPhoneDevice(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } };
  const isCoarsePhoneViewport = window.matchMedia(
    "(max-width: 809px) and (pointer: coarse)",
  ).matches;
  const isPhoneUa =
    /Android.*Mobile|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    );
  const isUaMobile = nav.userAgentData?.mobile === true;
  return isCoarsePhoneViewport || isPhoneUa || isUaMobile;
}

export function DesktopNoticeModal() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // Ignore storage restrictions
    }

    if (isPhoneDevice() && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      try {
        sessionStorage.setItem(DISMISS_KEY, "1");
      } catch {
        // Ignore storage restrictions
      }
    };
    dialog.addEventListener("close", handleClose);

    // Light-dismiss fallback for browsers without native dialog closedby support.
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      return () => {
        dialog.removeEventListener("close", handleClose);
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="desktop-notice-dialog card-white"
      aria-labelledby="desktop-notice-title"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <form method="dialog" className="desktop-notice-inner">
        <div className="desktop-notice-top">
          <div className="icon-tile" aria-hidden="true">
            <Monitor size={18} />
          </div>
          <button
            type="submit"
            value="close"
            className="desktop-notice-close"
            aria-label="Close desktop recommendation"
          >
            <X size={16} />
          </button>
        </div>

        <h1 id="desktop-notice-title" className="h-card desktop-notice-title">
          Best viewed on desktop
        </h1>
        <p className="body-std desktop-notice-body">
          Borbor&apos;s interactive 3D structure viewer, dense sequence and
          variant tables, and high-DPI figure export tools are built for a
          desktop screen.
        </p>

        <div className="desktop-notice-actions">
          <SurfaceButton type="submit" variant="primary">
            Continue anyway
          </SurfaceButton>
        </div>
      </form>
    </dialog>
  );
}
