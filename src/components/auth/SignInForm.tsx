import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { LogIn } from 'lucide-react';
import { useAuthActions } from '@convex-dev/auth/react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

interface SignInFormProps {
  onSwitchMode: () => void;
}

export const SignInForm: React.FC<SignInFormProps> = ({ onSwitchMode }) => {
  const { signIn } = useAuthActions();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    try {
      await signIn('password', {
        flow: 'signIn',
        username: username.trim(),
        password,
      });
    } catch {
      setError('Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="USERNAME"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="enter_username"
        autoComplete="username"
        autoCapitalize="off"
        disabled={loading}
      />

      <Input
        label="PASSWORD"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="enter_password"
        autoComplete="current-password"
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

      <Button
        type="submit"
        loading={loading}
        className="w-full flex items-center justify-center gap-2"
        size="lg"
      >
        <LogIn size={18} />
        SIGN IN
      </Button>

      <div className="text-center pt-2 border-t border-phosphor-dim/20">
        <button
          type="button"
          onClick={onSwitchMode}
          className="text-phosphor-dim hover:text-phosphor-green text-sm transition-colors cursor-pointer"
        >
          {'>'} HAVE AN INVITE CODE? <span className="text-phosphor-green underline underline-offset-4">REGISTER</span>
        </button>
      </div>
    </form>
  );
};
