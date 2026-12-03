import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Reusable typeable input + dropdown menu (ComboBox).
 * Users can type any custom value or pick from the dropdown suggestions.
 */
export default function ComboSelect({
  value = '',
  onChange,
  options = [],
  placeholder = '',
  required = false,
  className = ''
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="w-full pl-3 pr-9 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs text-[#1C1917] dark:text-[#EDE8DF] focus:outline-none focus:border-[#BD452F]"
        />
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          tabIndex={-1}
          aria-label="Toggle options"
          className="absolute right-2 p-1 text-[#8C734B] hover:text-[#BD452F] cursor-pointer"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && options.length > 0 && (
        <div className="absolute z-50 mt-1 w-full max-h-48 overflow-y-auto rounded-xl bg-white dark:bg-[#181715] border border-[#C5A880]/35 shadow-xl py-1">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 text-xs transition cursor-pointer ${
                value === opt
                  ? 'bg-[#BD452F]/12 text-[#BD452F] dark:text-[#DE644E] font-bold'
                  : 'text-[#1C1917] dark:text-[#EDE8DF] hover:bg-[#FAF9F6] dark:hover:bg-[#201E1A]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
