import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { SignInForm } from './SignInForm';
import { RegisterForm } from './RegisterForm';

type AuthMode = 'signIn' | 'register';

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoading, isAuthenticated } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signIn');

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-phosphor-dark font-vt323 text-phosphor-green relative overflow-hidden">
        <div className="crt-scanlines" />
        <div className="noise-overlay" />
        <div className="flex items-center justify-center min-h-dvh">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-phosphor-dim text-lg animate-pulse"
          >
            {'>'} AUTHENTICATING<span className="animate-[cursor-blink_1s_infinite]">_</span>
          </motion.div>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-dvh bg-phosphor-dark font-vt323 text-phosphor-green relative overflow-hidden">
      <div className="crt-scanlines" />
      <div className="noise-overlay" />
      <div className="fixed inset-0 pointer-events-none bg-gradient-radial from-phosphor-dim/20 via-transparent to-transparent" />

      <div className="relative z-20 min-h-dvh flex flex-col items-center justify-center p-4">
        {/* Header / Branding */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center gap-3 mb-3">
            <Shield size={28} className="text-phosphor-dim" />
            <h1 className="text-4xl md:text-5xl tracking-wider">
              CARDEX<span className="animate-[cursor-blink_1s_infinite]">_</span>
            </h1>
          </div>
          <div className="text-phosphor-dim text-sm space-y-1">
            <p>[LOYALTY CARD TERMINAL v2.1.0]</p>
            <p className="text-phosphor-muted">SECURE ACCESS REQUIRED</p>
          </div>
        </motion.div>

        {/* Auth Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="w-full max-w-sm"
        >
          <div className="border-2 border-phosphor-dim rounded-lg bg-phosphor-dark/80 p-6 shadow-lg shadow-phosphor-green/5">
            {/* Mode header */}
            <div className="flex items-center gap-2 mb-6 pb-3 border-b border-phosphor-dim/30">
              <div className="w-2 h-2 rounded-full bg-phosphor-green animate-pulse" />
              <span className="text-phosphor-dim text-sm">
                {'>'} {mode === 'signIn' ? 'USER_LOGIN' : 'NEW_REGISTRATION'}
              </span>
            </div>

            <AnimatePresence mode="wait">
              {mode === 'signIn' ? (
                <motion.div
                  key="signIn"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                >
                  <SignInForm onSwitchMode={() => setMode('register')} />
                </motion.div>
              ) : (
                <motion.div
                  key="register"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                >
                  <RegisterForm onSwitchMode={() => setMode('signIn')} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* System info footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-center mt-4 text-phosphor-muted text-xs"
          >
            INVITE-ONLY ACCESS // UNAUTHORIZED USE PROHIBITED
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};
