# Privacy & Security Architecture

## Privacy by Design
- No backend, upload endpoints, analytics, telemetry, or external structure/sequence APIs.
- Files are read locally via the browser File API (`File.stream()`) inside dedicated Web Workers.
- Original files are not persisted to `IndexedDB`, `localStorage`, or `Cache Storage`.
- Object URLs (if any) are revoked after use, and Worker/Mol* references are released on completion or cancellation.

## Scope & Limitations
Local-first processing prevents Borbor from transmitting research files over the network, but the security of the user's operating system, browser, and installed browser extensions remains outside the application's control.
