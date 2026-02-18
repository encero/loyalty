import React, { useId } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', disabled, id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || `input-${generatedId}`;

    return (
      <div className="font-vt323">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-phosphor-dim text-sm mb-1"
          >
            {'>'} {label.toUpperCase()}
          </label>
        )}

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          className={`
            w-full px-3 py-2 rounded-lg
            bg-phosphor-dark border-2 border-phosphor-dim
            text-phosphor-green placeholder-phosphor-dim/60
            focus:outline-none focus:border-phosphor-green focus:ring-1 focus:ring-phosphor-green/50
            transition-colors
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/50' : ''}
            ${className}
          `}
          {...props}
        />

        {error && (
          <p className="mt-1 text-sm text-red-500">
            {'!'} {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
