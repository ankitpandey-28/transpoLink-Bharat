import React from 'react';
import { useUser } from '../context/UserContext';

/** Tells people that an unfinished form was brought back, and lets them empty it. */
const DraftNotice = ({ onClear }) => {
  const { t } = useUser();

  return (
    <div role="status" className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-green-900">{t('draftRestored')}</span>
      <button type="button" onClick={onClear} className="text-sm font-medium text-primary-green hover:underline">
        {t('startAgain')}
      </button>
    </div>
  );
};

export default DraftNotice;
