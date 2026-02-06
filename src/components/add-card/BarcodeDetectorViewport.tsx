import { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react';
import { BarcodeDetector, type BarcodeFormat } from 'barcode-detector/ponyfill';
import type { CodeFormat } from '../../types';
import type { ScannerViewportRef, ScannerViewportProps } from './ScannerViewport';
import { classifyCameraError } from '../../utils/cameraErrors';

const FORMATS: BarcodeFormat[] = [
  'qr_code',
  'code_128',
  'code_39',
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
];

const FORMAT_MAP: Record<string, CodeFormat> = {
  qr_code: 'QR',
  code_128: 'CODE128',
  code_39: 'CODE39',
  ean_13: 'EAN13',
  ean_8: 'EAN8',
  upc_a: 'UPC',
  upc_e: 'UPC',
};

export const BarcodeDetectorViewport = forwardRef<ScannerViewportRef, ScannerViewportProps>(
  ({ onScan, onError, onScanningChange }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const rafRef = useRef<number>(0);
    const detectedRef = useRef(false);

    const stopCamera = useCallback(() => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      onScanningChange(false);
    }, [onScanningChange]);

    const startCamera = useCallback(async () => {
      detectedRef.current = false;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        // Request continuous autofocus if supported
        try {
          const track = stream.getVideoTracks()[0];
          // Cast needed: focusMode is not in the standard MediaTrackCapabilities type
          // but is supported by most mobile browsers
          const capabilities = track.getCapabilities?.() as Record<string, unknown> | undefined;
          const focusModes = capabilities?.focusMode as string[] | undefined;
          if (focusModes?.includes('continuous')) {
            // Cast needed: focusMode in `advanced` is not in the TS MediaTrackConstraintSet type
            await track.applyConstraints({
              advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet],
            });
          }
        } catch {
          // Focus control not supported
        }

        onScanningChange(true);

        const detector = new BarcodeDetector({ formats: FORMATS });

        const scan = async () => {
          if (detectedRef.current || !videoRef.current || videoRef.current.readyState < 2) {
            rafRef.current = requestAnimationFrame(scan);
            return;
          }

          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes.length > 0 && !detectedRef.current) {
              const barcode = barcodes[0];
              detectedRef.current = true;
              const format = FORMAT_MAP[barcode.format] || 'CODE128';
              onScan(barcode.rawValue, format);
              stopCamera();
              return;
            }
          } catch {
            // Detection failed on this frame, continue
          }

          rafRef.current = requestAnimationFrame(scan);
        };

        rafRef.current = requestAnimationFrame(scan);
      } catch (err) {
        onError(classifyCameraError(err));
      }
    }, [onScan, onError, onScanningChange, stopCamera]);

    useImperativeHandle(ref, () => ({
      retry: () => {
        stopCamera();
        setTimeout(() => startCamera(), 100);
      },
      stop: () => {
        stopCamera();
      },
    }));

    useEffect(() => {
      const timer = setTimeout(() => startCamera(), 200);
      return () => {
        clearTimeout(timer);
        stopCamera();
      };
    }, [startCamera, stopCamera]);

    return (
      <video
        ref={videoRef}
        className="w-full aspect-[3/4] bg-black rounded-lg overflow-hidden border-2 border-phosphor-dim object-cover"
        playsInline
        muted
      />
    );
  }
);

BarcodeDetectorViewport.displayName = 'BarcodeDetectorViewport';
