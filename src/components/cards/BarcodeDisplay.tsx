import React, { useRef, useEffect } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'react-qr-code';
import type { CodeFormat } from '../../types';

interface BarcodeDisplayProps {
  value: string;
  format: CodeFormat;
  width?: number;
  height?: number;
}

export const BarcodeDisplay: React.FC<BarcodeDisplayProps> = ({
  value,
  format,
  width = 280,
  height = 100,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (format !== 'QR' && svgRef.current) {
      try {
        JsBarcode(svgRef.current, value, {
          format: format,
          width: 2,
          height: height,
          displayValue: true,
          margin: 10,
          background: '#ffffff',
          lineColor: '#000000',
          font: 'monospace',
          fontSize: 14,
          textMargin: 4,
        });
      } catch (error) {
        // Invalid barcode value for format - render error state
        console.error('Barcode generation error:', error);
      }
    }
  }, [value, format, height]);

  // QR Code rendering
  if (format === 'QR') {
    const qrSize = Math.min(width, height) || 200;
    return (
      <div
        className="inline-block p-3 rounded"
        style={{ backgroundColor: '#ffffff' }}
      >
        <QRCode
          value={value}
          size={qrSize}
          level="M"
          bgColor="#ffffff"
          fgColor="#000000"
        />
      </div>
    );
  }

  // 1D Barcode rendering (CODE128, EAN13, EAN8, UPC, CODE39)
  return (
    <div
      className="inline-block rounded overflow-hidden"
      style={{ backgroundColor: '#ffffff' }}
    >
      <svg ref={svgRef} style={{ maxWidth: width }} />
    </div>
  );
};
