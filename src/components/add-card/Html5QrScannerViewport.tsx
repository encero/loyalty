import { useEffect, useImperativeHandle, forwardRef } from 'react';
import { useCamera } from '../../hooks/useCamera';
import type { ScannerViewportRef, ScannerViewportProps } from './ScannerViewport';

const SCANNER_ELEMENT_ID = 'camera-scanner-viewport';

export const Html5QrScannerViewport = forwardRef<ScannerViewportRef, ScannerViewportProps>(
  ({ onScan, onError, onScanningChange }, ref) => {
    const { isScanning, scannedCode, codeFormat, error, startScanning, stopScanning, reset } = useCamera();
    useImperativeHandle(ref, () => ({
      retry: () => {
        reset();
        setTimeout(() => startScanning(SCANNER_ELEMENT_ID), 100);
      },
      stop: () => {
        stopScanning();
      },
    }));

    useEffect(() => {
      const timer = setTimeout(() => {
        if (document.getElementById(SCANNER_ELEMENT_ID)) {
          startScanning(SCANNER_ELEMENT_ID);
        }
      }, 200);
      return () => {
        clearTimeout(timer);
        stopScanning();
      };
    }, [startScanning, stopScanning]);

    useEffect(() => {
      if (scannedCode && codeFormat) onScan(scannedCode, codeFormat);
    }, [scannedCode, codeFormat, onScan]);

    useEffect(() => {
      if (error) onError(error);
    }, [error, onError]);

    useEffect(() => {
      onScanningChange(isScanning);
    }, [isScanning, onScanningChange]);

    return (
      <div
        id={SCANNER_ELEMENT_ID}
        className="w-full aspect-[3/4] bg-black rounded-lg overflow-hidden border-2 border-phosphor-dim"
      />
    );
  }
);

Html5QrScannerViewport.displayName = 'Html5QrScannerViewport';
