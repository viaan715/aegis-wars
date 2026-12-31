import { useState } from 'react';

/** A password input with a button to see what was typed. `className` is for the space around both, the rest goes to the input. */
export default function PasswordField({ className = '', ...input }) {
  const [shown, setShown] = useState(false);

  return (
    <div className={`relative mt-1 ${className}`}>
      <input
        {...input}
        type={shown ? 'text' : 'password'}
        required
        autoCapitalize="off"
        spellCheck={false}
        className="field w-full pr-20 [&::-ms-reveal]:hidden" // Edge has a button of its own
      />
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        className="link absolute inset-y-0 right-0 min-w-[44px] px-4"
      >
        {shown ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}
