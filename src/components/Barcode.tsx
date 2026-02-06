import React from 'react';

interface BarcodeProps {
  value: string;
  color?: string;
  height?: number;
}

export const Barcode: React.FC<BarcodeProps> = ({
  value,
  color = '#000000',
  height = 80
}) => {
  // Simple barcode visualization - alternating bars
  const bars: boolean[] = [];
  for (let i = 0; i < value.length; i++) {
    const charCode = value.charCodeAt(i);
    for (let j = 0; j < 4; j++) {
      bars.push((charCode >> j) % 2 === 1);
    }
  }

  return (
    <div className="flex items-end justify-center gap-[1px]" style={{ height }}>
      {bars.map((filled, i) => (
        <div
          key={i}
          style={{
            width: filled ? 3 : 2,
            height: filled ? height : height * 0.8,
            backgroundColor: filled ? color : 'transparent',
            borderLeft: !filled ? `1px solid ${color}` : 'none'
          }}
        />
      ))}
    </div>
  );
};
