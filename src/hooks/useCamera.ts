import { useState, useRef, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeScannerState, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import type { CodeFormat } from '../types';
import { classifyCameraError } from '../utils/cameraErrors';

interface UseCameraResult {
  isScanning: boolean;
  scannedCode: string | null;
  codeFormat: CodeFormat | null;
  error: string | null;
  startScanning: (elementId: string) => Promise<void>;
  stopScanning: () => Promise<void>;
  reset: () => void;
}

// Map html5-qrcode format names to our CodeFormat type
function mapFormatName(formatName: string | undefined): CodeFormat {
  if (!formatName) return 'CODE128';

  const formatMap: Record<string, CodeFormat> = {
    QR_CODE: 'QR',
    CODE_128: 'CODE128',
    CODE_39: 'CODE39',
    EAN_13: 'EAN13',
    EAN_8: 'EAN8',
    UPC_A: 'UPC',
    UPC_E: 'UPC',
  };

  return formatMap[formatName] || 'CODE128';
}

export function useCamera(): UseCameraResult {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [codeFormat, setCodeFormat] = useState<CodeFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const isStoppingRef = useRef(false);

  const stopScanning = useCallback(async () => {
    if (isStoppingRef.current) return;

    const scanner = html5QrCodeRef.current;
    if (scanner) {
      try {
        isStoppingRef.current = true;
        const state = scanner.getState();
        // Only stop if currently scanning or paused
        if (state === Html5QrcodeScannerState.SCANNING || state === Html5QrcodeScannerState.PAUSED) {
          await scanner.stop();
        }
      } catch (err) {
        console.warn('Error stopping scanner:', err);
      } finally {
        isStoppingRef.current = false;
        html5QrCodeRef.current = null;
      }
    }
    setIsScanning(false);
  }, []);

  const startScanning = useCallback(
    async (elementId: string) => {
      // Reset state
      setError(null);
      setScannedCode(null);
      setCodeFormat(null);

      // Stop any existing scanner first
      await stopScanning();

      // Check if element exists
      const element = document.getElementById(elementId);
      if (!element) {
        setError('Scanner element not found');
        return;
      }

      try {
        const html5QrCode = new Html5Qrcode(elementId);
        html5QrCodeRef.current = html5QrCode;

        // Set scanning true before starting (optimistic)
        setIsScanning(true);

        await html5QrCode.start(
          { facingMode: 'environment' },
          // Some fields (formatsToSupport, experimentalFeatures) are valid runtime
          // options but missing from the library's TS type definitions
          {
            fps: 15,
            qrbox: (viewfinderWidth: number, viewfinderHeight: number) => ({
              width: Math.floor(viewfinderWidth * 0.8),
              height: Math.floor(viewfinderHeight * 0.8),
            }),
            formatsToSupport: [
              Html5QrcodeSupportedFormats.QR_CODE,
              Html5QrcodeSupportedFormats.CODE_128,
              Html5QrcodeSupportedFormats.CODE_39,
              Html5QrcodeSupportedFormats.EAN_13,
              Html5QrcodeSupportedFormats.EAN_8,
              Html5QrcodeSupportedFormats.UPC_A,
              Html5QrcodeSupportedFormats.UPC_E,
            ],
            experimentalFeatures: { useBarCodeDetectorIfSupported: true },
          } as Parameters<typeof html5QrCode.start>[1],
          (decodedText, decodedResult) => {
            // Success callback
            const formatName = decodedResult.result.format?.formatName;
            const mappedFormat = mapFormatName(formatName);

            setScannedCode(decodedText);
            setCodeFormat(mappedFormat);
            setIsScanning(false);

            // Stop scanning after successful read
            html5QrCode.stop().catch(() => {
              // Ignore stop errors
            });
            html5QrCodeRef.current = null;
          },
          () => {
            // Error callback - called on each frame where no code is detected
            // This is expected behavior, don't set error state
          }
        );

        // Request continuous autofocus if the camera supports it
        try {
          // Cast needed: focusMode is not in the standard MediaTrackCapabilities type
          // but is supported by most mobile browsers
          const capabilities = html5QrCode.getRunningTrackCapabilities() as Record<string, unknown>;
          const focusModes = capabilities?.focusMode as string[] | undefined;
          if (focusModes?.includes('continuous')) {
            // Cast needed: focusMode in `advanced` is not in the TS MediaTrackConstraints type
            await html5QrCode.applyVideoConstraints({
              advanced: [{ focusMode: 'continuous' }],
            } as unknown as MediaTrackConstraints);
          }
        } catch {
          // Focus control not supported, ignore
        }
      } catch (err) {
        setIsScanning(false);
        html5QrCodeRef.current = null;
        console.error('Camera error:', err);
        setError(classifyCameraError(err));
      }
    },
    [stopScanning]
  );

  const reset = useCallback(() => {
    setScannedCode(null);
    setCodeFormat(null);
    setError(null);
    setIsScanning(false);
  }, []);

  return {
    isScanning,
    scannedCode,
    codeFormat,
    error,
    startScanning,
    stopScanning,
    reset,
  };
}
