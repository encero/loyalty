import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="overflow-hidden"
        >
          <div className="bg-amber-900/30 border-b border-amber-600/50 px-4 py-2 font-vt323">
            <div className="flex items-center justify-center gap-2 text-amber-400">
              <WifiOff size={16} />
              <span className="text-sm">
                YOU'RE OFFLINE - VIEWING CACHED CARDS
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
