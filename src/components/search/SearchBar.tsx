import React, { useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  placeholder?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  placeholder = 'SEARCH CARDS...',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleClear = () => {
    onQueryChange('');
    inputRef.current?.focus();
  };

  return (
    <div className="relative font-vt323">
      {/* Search icon */}
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-phosphor-dim pointer-events-none">
        <Search size={18} />
      </div>

      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-phosphor-dark border border-phosphor-dim rounded-lg
                   py-2.5 pl-10 pr-10
                   text-phosphor-green placeholder:text-phosphor-dim/60
                   focus:outline-none focus:border-phosphor-green
                   focus:ring-1 focus:ring-phosphor-green/30
                   transition-all"
        aria-label="Search cards"
      />

      {/* Clear button */}
      {query && (
        <button
          onClick={handleClear}
          className="absolute right-3 top-1/2 -translate-y-1/2
                     text-phosphor-dim hover:text-phosphor-green
                     transition-colors p-0.5 rounded"
          aria-label="Clear search"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
};
