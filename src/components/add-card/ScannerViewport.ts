import type { CodeFormat } from '../../types';

export interface ScannerViewportRef {
  retry: () => void;
  stop: () => void;
}

export interface ScannerViewportProps {
  onScan: (code: string, format: CodeFormat) => void;
  onError: (error: string) => void;
  onScanningChange: (scanning: boolean) => void;
}
