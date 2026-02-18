import { motion } from 'framer-motion';

const BOOT_LINES = [
  'CARDEX TERMINAL v2.1.0',
  'INITIALIZING MEMORY BANKS...',
  'LOADING CARD DATABASE...',
  'SCANNING BARCODE MODULES...',
  'QR ENCODER: ONLINE',
  'SYSTEM READY.',
];

export const BootSequence = () => {
  return (
    <div className="font-vt323 text-phosphor-green text-lg md:text-xl space-y-2">
      {BOOT_LINES.map((line, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.2 }}
          className={i === BOOT_LINES.length - 1 ? 'text-phosphor-glow' : ''}
        >
          {'>'} {line}
          {i === BOOT_LINES.length - 1 && (
            <span className="animate-[cursor-blink_1s_infinite]">_</span>
          )}
        </motion.div>
      ))}
    </div>
  );
};
