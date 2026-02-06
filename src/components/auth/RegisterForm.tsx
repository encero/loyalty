import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, ArrowRight, ArrowLeft, KeyRound } from 'lucide-react';
import { useAuthActions } from '@convex-dev/auth/react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

interface RegisterFormProps {
  onSwitchMode: () => void;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ onSwitchMode }) => {
  const { signIn } = useAuthActions();
  const [step, setStep] = useState<1 | 2>(1);
  const [inviteCode, setInviteCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCodeChange = (value: string) => {
    // Strip non-alphanumeric, uppercase, max 8 chars
    const cleaned = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8);
    setInviteCode(cleaned);
    setError('');
  };

  const handleStep1 = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (inviteCode.length !== 8) {
      setError('Invite code must be 8 characters');
      return;
    }

    setStep(2);
  };

  const handleStep2 = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await signIn('password', {
        flow: 'signUp',
        username: username.trim(),
        password,
        inviteCode,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/username already taken/i.test(msg)) {
        setError('Username already taken');
      } else if (/invite/i.test(msg)) {
        setError('Invalid or already used invite code');
      } else {
        setError('Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-5">
        <div className={`h-1 flex-1 rounded-full transition-colors ${step >= 1 ? 'bg-phosphor-green' : 'bg-phosphor-dim/30'}`} />
        <div className={`h-1 flex-1 rounded-full transition-colors ${step >= 2 ? 'bg-phosphor-green' : 'bg-phosphor-dim/30'}`} />
        <span className="text-phosphor-dim text-xs ml-2">{step}/2</span>
      </div>

      {step === 1 ? (
        <motion.form
          key="step1"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          onSubmit={handleStep1}
          className="space-y-4"
        >
          <div>
            <label className="block text-phosphor-dim text-sm mb-1 font-vt323">
              {'>'} INVITE CODE
            </label>
            <div className="relative">
              <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-phosphor-dim" />
              <input
                value={inviteCode}
                onChange={(e) => handleCodeChange(e.target.value)}
                placeholder="XXXXXXXX"
                autoFocus
                disabled={loading}
                className="w-full pl-10 pr-3 py-3 rounded-lg
                  bg-phosphor-dark border-2 border-phosphor-dim
                  text-phosphor-glow placeholder-phosphor-dim/40
                  focus:outline-none focus:border-phosphor-green focus:ring-1 focus:ring-phosphor-green/50
                  transition-colors font-vt323 text-xl tracking-[0.3em] text-center"
              />
            </div>
            <p className="mt-1.5 text-phosphor-muted text-xs">
              Enter the 8-character code you received
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-400 text-sm border border-red-400/30 rounded-lg px-3 py-2 bg-red-400/5"
            >
              {'!'} {error}
            </motion.div>
          )}

          <Button
            type="submit"
            className="w-full flex items-center justify-center gap-2"
            size="lg"
            disabled={inviteCode.length !== 8}
          >
            VERIFY CODE
            <ArrowRight size={18} />
          </Button>

          <div className="text-center pt-2 border-t border-phosphor-dim/20">
            <button
              type="button"
              onClick={onSwitchMode}
              className="text-phosphor-dim hover:text-phosphor-green text-sm transition-colors cursor-pointer"
            >
              {'>'} ALREADY HAVE AN ACCOUNT? <span className="text-phosphor-green underline underline-offset-4">SIGN IN</span>
            </button>
          </div>
        </motion.form>
      ) : (
        <motion.form
          key="step2"
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          onSubmit={handleStep2}
          className="space-y-4"
        >
          {/* Code badge */}
          <div className="flex items-center gap-2 text-xs text-phosphor-dim mb-1">
            <KeyRound size={12} />
            <span>CODE: {inviteCode}</span>
          </div>

          <Input
            label="USERNAME"
            value={username}
            onChange={(e) => { setUsername(e.target.value); setError(''); }}
            placeholder="choose_username"
            autoComplete="username"
            autoCapitalize="off"
            autoFocus
            disabled={loading}
          />

          <Input
            label="PASSWORD"
            type="password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(''); }}
            placeholder="min_8_characters"
            autoComplete="new-password"
            disabled={loading}
          />

          <Input
            label="CONFIRM PASSWORD"
            type="password"
            value={confirmPassword}
            onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
            placeholder="re-enter_password"
            autoComplete="new-password"
            disabled={loading}
          />

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-400 text-sm border border-red-400/30 rounded-lg px-3 py-2 bg-red-400/5"
            >
              {'!'} {error}
            </motion.div>
          )}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => { setStep(1); setError(''); }}
              disabled={loading}
              className="flex items-center gap-1"
            >
              <ArrowLeft size={16} />
              BACK
            </Button>
            <Button
              type="submit"
              loading={loading}
              className="flex-1 flex items-center justify-center gap-2"
              size="lg"
            >
              <UserPlus size={18} />
              REGISTER
            </Button>
          </div>
        </motion.form>
      )}
    </div>
  );
};
