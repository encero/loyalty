import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { CodeFormat } from '../../types';
import { detectBarcodeFormat } from '../../utils/codeParser';

interface ManualEntryProps {
  onSubmit: (code: string, format: CodeFormat) => void;
  initialCode?: string;
  initialFormat?: CodeFormat;
}

const CODE_FORMATS: { value: CodeFormat; label: string; description: string }[] = [
  { value: 'CODE128', label: 'CODE128', description: 'Universal - alphanumeric' },
  { value: 'EAN13', label: 'EAN-13', description: '13 digits - retail' },
  { value: 'EAN8', label: 'EAN-8', description: '8 digits - small items' },
  { value: 'UPC', label: 'UPC-A', description: '12 digits - North America' },
  { value: 'CODE39', label: 'CODE39', description: 'Alphanumeric - legacy' },
  { value: 'QR', label: 'QR Code', description: '2D matrix code' },
];

export const ManualEntry: React.FC<ManualEntryProps> = ({
  onSubmit,
  initialCode = '',
  initialFormat,
}) => {
  const [code, setCode] = useState(initialCode);
  const [format, setFormat] = useState<CodeFormat>(() => {
    if (initialFormat) return initialFormat;
    if (initialCode.length >= 8) {
      return detectBarcodeFormat(initialCode) ?? 'CODE128';
    }
    return 'CODE128';
  });
  const [autoDetected, setAutoDetected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedCode = code.trim();
    if (!trimmedCode) {
      setError('Please enter a code');
      return;
    }

    if (trimmedCode.length < 3) {
      setError('Code must be at least 3 characters');
      return;
    }

    onSubmit(trimmedCode, format);
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newCode = e.target.value;
    setCode(newCode);
    setError(null);
    setAutoDetected(false);

    // Auto-detect format as user types
    if (newCode.length >= 8 && !initialFormat) {
      const detected = detectBarcodeFormat(newCode);
      if (detected) {
        setFormat(detected);
        setAutoDetected(true);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-phosphor-dim text-sm mb-4">
        {'>'} ENTER_CODE_MANUALLY
      </div>

      {/* Code Input */}
      <div className="space-y-2">
        <label className="text-phosphor-green text-sm">
          BARCODE / QR VALUE
        </label>
        <input
          type="text"
          value={code}
          onChange={handleCodeChange}
          placeholder="Enter code value..."
          autoFocus
          className={`
            w-full bg-phosphor-dark border-2 rounded-lg px-4 py-3
            text-phosphor-green placeholder-phosphor-dim/50
            font-vt323 text-xl tracking-wider
            focus:outline-none transition-colors
            ${error
              ? 'border-red-500/70 focus:border-red-500'
              : 'border-phosphor-dim focus:border-phosphor-green'
            }
          `}
        />
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-red-400 text-sm"
          >
            {'!'} {error}
          </motion.p>
        )}
        {autoDetected && !error && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-phosphor-dim text-sm"
          >
            {'>'} AUTO_DETECTED: {format}
          </motion.p>
        )}
      </div>

      {/* Format Selector */}
      <div className="space-y-2">
        <label className="text-phosphor-green text-sm">
          CODE_FORMAT
        </label>
        <div className="grid grid-cols-2 gap-2">
          {CODE_FORMATS.map((fmt) => (
            <motion.button
              key={fmt.value}
              type="button"
              onClick={() => {
                setFormat(fmt.value);
                setAutoDetected(false);
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`
                p-3 rounded-lg border-2 text-left transition-all
                ${format === fmt.value
                  ? 'border-phosphor-glow bg-phosphor-dim/20'
                  : 'border-phosphor-dim/30 hover:border-phosphor-dim'
                }
              `}
            >
              <div className="text-phosphor-green font-vt323 text-lg">
                {fmt.label}
              </div>
              <div className="text-phosphor-dim text-xs">
                {fmt.description}
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Submit Button */}
      <motion.button
        type="submit"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        disabled={!code.trim()}
        className={`
          w-full py-4 rounded-lg border-2 font-vt323 text-xl
          transition-all
          ${code.trim()
            ? 'border-phosphor-glow bg-phosphor-green text-phosphor-dark hover:bg-phosphor-glow'
            : 'border-phosphor-dim/30 bg-phosphor-dim/10 text-phosphor-dim cursor-not-allowed'
          }
        `}
      >
        {'>'} CONTINUE
      </motion.button>
    </form>
  );
};
