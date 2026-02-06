import React, { useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Camera, AlertCircle, RefreshCw, RotateCcw } from 'lucide-react';
import { Html5QrScannerViewport } from './Html5QrScannerViewport';
import { BarcodeDetectorViewport } from './BarcodeDetectorViewport';
import type { ScannerViewportRef } from './ScannerViewport';
import type { CodeFormat } from '../../types';

type ScannerEngine = 'barcode-detector' | 'html5-qrcode';

interface CameraScannerProps {
  onScan: (code: string, format: CodeFormat) => void;
  onError: (error: string) => void;
  onCancel: () => void;
}

export const CameraScanner: React.FC<CameraScannerProps> = ({
  onScan,
  onError,
  onCancel,
}) => {
  const viewportRef = useRef<ScannerViewportRef>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [codeFormat, setCodeFormat] = useState<CodeFormat | null>(null);
  const [engine, setEngine] = useState<ScannerEngine>('barcode-detector');

  const handleScan = useCallback((code: string, format: CodeFormat) => {
    setScannedCode(code);
    setCodeFormat(format);
    onScan(code, format);
  }, [onScan]);

  const handleError = useCallback((err: string) => {
    setError(err);
    onError(err);
  }, [onError]);

  const handleScanningChange = useCallback((scanning: boolean) => {
    setIsScanning(scanning);
  }, []);

  const handleRetry = () => {
    setError(null);
    setScannedCode(null);
    setCodeFormat(null);
    viewportRef.current?.retry();
  };

  const handleSwitchEngine = () => {
    viewportRef.current?.stop();
    setError(null);
    setScannedCode(null);
    setCodeFormat(null);
    setIsScanning(false);
    setEngine((prev) => (prev === 'barcode-detector' ? 'html5-qrcode' : 'barcode-detector'));
  };

  const Viewport = engine === 'barcode-detector' ? BarcodeDetectorViewport : Html5QrScannerViewport;

  return (
    <div className="space-y-4">
      {/* Header with engine switcher */}
      <div className="flex items-center justify-between">
        <div className="text-phosphor-dim text-sm">
          {'>'} SCANNING_FOR_BARCODE...
        </div>
        <button
          onClick={handleSwitchEngine}
          className="flex items-center gap-1.5 text-phosphor-dim hover:text-phosphor-green
                     transition-colors text-xs border border-phosphor-dim/50 hover:border-phosphor-green/50
                     px-2 py-1 rounded"
        >
          <RotateCcw size={10} />
          {engine === 'barcode-detector' ? 'WASM' : 'ZXING'}
        </button>
      </div>

      {/* Camera Viewport */}
      <div className="relative">
        <Viewport
          key={engine}
          ref={viewportRef}
          onScan={handleScan}
          onError={handleError}
          onScanningChange={handleScanningChange}
        />

        {/* Scan guides overlay */}
        {isScanning && (
          <div className="absolute inset-0 pointer-events-none rounded-lg">
            <motion.div
              animate={{ top: ['30%', '70%', '30%'] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute left-[10%] right-[10%] h-0.5 bg-phosphor-green/40 shadow-lg shadow-phosphor-green/30"
            />
          </div>
        )}

        {/* Loading state */}
        {!isScanning && !error && !scannedCode && (
          <div className="absolute inset-0 flex items-center justify-center bg-phosphor-dark/80 rounded-lg">
            <div className="text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="inline-block"
              >
                <Camera className="text-phosphor-green" size={48} />
              </motion.div>
              <div className="text-phosphor-dim text-sm mt-2">
                INITIALIZING_CAMERA...
              </div>
            </div>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-phosphor-dark/90 rounded-lg">
            <div className="text-center p-6">
              <AlertCircle className="text-red-400 mx-auto mb-4" size={48} />
              <div className="text-red-400 text-sm mb-4">
                {error}
              </div>
              <motion.button
                onClick={handleRetry}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 mx-auto px-4 py-2 border border-phosphor-dim
                           rounded hover:border-phosphor-green transition-colors"
              >
                <RefreshCw size={16} />
                RETRY
              </motion.button>
            </div>
          </div>
        )}

        {/* Success state */}
        {scannedCode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-phosphor-dark/90 rounded-lg"
          >
            <div className="text-center p-6">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="text-5xl mb-4"
              >
                ✓
              </motion.div>
              <div className="text-phosphor-glow text-lg mb-2">
                CODE_DETECTED!
              </div>
              <div className="text-phosphor-dim text-sm">
                FORMAT: {codeFormat}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Status line */}
      <div className="flex items-center justify-between text-sm">
        <div className="text-phosphor-dim">
          {isScanning ? (
            <span className="flex items-center gap-2">
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="inline-block w-2 h-2 rounded-full bg-phosphor-green"
              />
              CAMERA_ACTIVE
            </span>
          ) : error ? (
            'CAMERA_ERROR'
          ) : scannedCode ? (
            'CODE_SCANNED'
          ) : (
            'WAITING...'
          )}
        </div>
        <button
          onClick={onCancel}
          className="text-phosphor-dim hover:text-phosphor-green transition-colors"
        >
          {'>'} ENTER_MANUALLY
        </button>
      </div>

      {/* Cancel button */}
      <motion.button
        onClick={onCancel}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full py-3 rounded-lg border-2 border-phosphor-dim
                   text-phosphor-dim hover:text-phosphor-green hover:border-phosphor-green
                   transition-colors font-vt323 text-lg"
      >
        {'>'} CANCEL
      </motion.button>
    </div>
  );
};
