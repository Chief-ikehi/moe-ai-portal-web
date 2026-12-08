'use client';

import { useEffect } from 'react';

const ICEF_ACCOUNT_ID = '4923';
const ICEF_SCRIPT_SRC = 'https://www-cdn.icef.com/scripts/iasbadgeid.js';

/** Official ICEF badge for Morgan Oxford Education, account 4923. */
export function IcefBadge() {
  useEffect(() => {
    if (document.querySelector(`script[src="${ICEF_SCRIPT_SRC}"]`)) return;
    const script = document.createElement('script');
    script.src = ICEF_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.crossOrigin = 'anonymous';
    document.body.appendChild(script);
  }, []);

  return (
    <span className="icef-badge" aria-label="ICEF accredited agency">
      <span id="iasBadge" data-account-id={ICEF_ACCOUNT_ID} />
    </span>
  );
}
