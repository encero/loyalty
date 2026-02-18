export function classifyCameraError(err: unknown): string {
  const errMessage = err instanceof Error ? err.message : String(err);
  const msg = errMessage.toLowerCase();

  if (msg.includes('permission') || msg.includes('notallowed')) {
    return 'Camera permission denied. Please allow camera access to scan codes.';
  }
  if (msg.includes('notfound') || msg.includes('no camera') || msg.includes('requested device not found')) {
    return 'No camera found. Please ensure your device has a camera.';
  }
  if (msg.includes('notreadable') || msg.includes('could not start')) {
    return 'Camera is in use by another application.';
  }
  if (msg.includes('insecure') || msg.includes('secure context') || msg.includes('https')) {
    return 'Camera requires HTTPS. Please access the app via HTTPS or localhost.';
  }
  if (msg.includes('overconstrained')) {
    return 'Camera settings not supported. Trying with default settings...';
  }

  const isInsecureContext = typeof window !== 'undefined' && window.isSecureContext === false;
  if (isInsecureContext) {
    return 'Camera requires HTTPS. Please access via HTTPS or localhost.';
  }

  return `Camera error: ${errMessage}`;
}
