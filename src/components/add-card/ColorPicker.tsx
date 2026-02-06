import React from 'react';
import { motion } from 'framer-motion';
import { isLightColor } from '../../utils/color';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

// Common brand colors for loyalty cards
const PRESET_COLORS = [
  { name: 'Emerald', value: '#00704A' },
  { name: 'Ruby', value: '#CC0000' },
  { name: 'Crimson', value: '#E31837' },
  { name: 'Navy', value: '#005DAA' },
  { name: 'Azure', value: '#0067A0' },
  { name: 'Scarlet', value: '#EE3124' },
  { name: 'Cobalt', value: '#0056A6' },
  { name: 'Obsidian', value: '#000000' },
  { name: 'Forest', value: '#4B7B3F' },
  { name: 'Steel', value: '#2E5A88' },
  { name: 'Tangerine', value: '#FF6B35' },
  { name: 'Slate', value: '#6B7280' },
  { name: 'Phosphor', value: '#00ff41' },
  { name: 'Violet', value: '#7C3AED' },
  { name: 'Rose', value: '#EC4899' },
  { name: 'Amber', value: '#F59E0B' },
];

export const ColorPicker: React.FC<ColorPickerProps> = ({ value, onChange }) => {
  const [showCustom, setShowCustom] = React.useState(false);
  const [customColor, setCustomColor] = React.useState(value);

  const handleCustomColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const color = e.target.value;
    setCustomColor(color);
    onChange(color);
  };

  return (
    <div className="space-y-4">
      <div className="text-phosphor-dim text-sm mb-2">
        {'>'} SELECT_COLOR
      </div>

      {/* Preset colors grid */}
      <div className="grid grid-cols-4 gap-3">
        {PRESET_COLORS.map((color) => (
          <motion.button
            key={color.value}
            type="button"
            onClick={() => onChange(color.value)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className={`
              w-full aspect-square rounded-lg relative
              border-2 transition-colors
              ${value === color.value
                ? 'border-phosphor-glow shadow-lg shadow-phosphor-green/30'
                : 'border-phosphor-dim/30 hover:border-phosphor-dim'
              }
            `}
            style={{ backgroundColor: color.value }}
            title={color.name}
          >
            {value === color.value && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <span className="text-lg drop-shadow-lg" style={{
                  color: isLightColor(color.value) ? '#000000' : '#ffffff'
                }}>
                  *
                </span>
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>

      {/* Custom color toggle */}
      <button
        type="button"
        onClick={() => setShowCustom(!showCustom)}
        className="text-phosphor-dim hover:text-phosphor-green text-sm transition-colors"
      >
        {'>'} {showCustom ? 'HIDE' : 'SHOW'} CUSTOM_COLOR
      </button>

      {/* Custom color input */}
      {showCustom && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="flex items-center gap-3 p-3 border border-phosphor-dim rounded-lg bg-phosphor-dark/50"
        >
          <input
            type="color"
            value={customColor}
            onChange={handleCustomColorChange}
            className="w-12 h-12 rounded cursor-pointer border-2 border-phosphor-dim bg-transparent"
          />
          <input
            type="text"
            value={customColor}
            onChange={(e) => {
              const color = e.target.value;
              if (/^#[0-9A-Fa-f]{0,6}$/.test(color)) {
                setCustomColor(color);
                if (/^#[0-9A-Fa-f]{6}$/.test(color)) {
                  onChange(color);
                }
              }
            }}
            placeholder="#000000"
            className="flex-1 bg-transparent border border-phosphor-dim rounded px-3 py-2
                       text-phosphor-green placeholder-phosphor-dim/50
                       focus:border-phosphor-green focus:outline-none font-vt323 text-lg"
          />
        </motion.div>
      )}

      {/* Current selection preview */}
      <div className="flex items-center gap-3 p-3 border border-phosphor-dim/30 rounded-lg">
        <div
          className="w-8 h-8 rounded border border-phosphor-dim"
          style={{ backgroundColor: value }}
        />
        <span className="text-phosphor-dim text-sm">SELECTED: {value.toUpperCase()}</span>
      </div>
    </div>
  );
};
