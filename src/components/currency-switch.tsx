'use client';

import { FEE_CURRENCIES, type FeeCurrency } from '@/lib/fee-display';

export function CurrencySwitch({
  value,
  onChange,
}: {
  value: FeeCurrency;
  onChange: (next: FeeCurrency) => void;
}) {
  return (
    <div className="seg" role="group" aria-label="Fee currency">
      {FEE_CURRENCIES.map((code) => (
        <button
          key={code}
          type="button"
          className={value === code ? 'on' : ''}
          onClick={() => onChange(code)}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
