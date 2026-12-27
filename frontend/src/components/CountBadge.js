import React from 'react';
import { useUser } from '../context/UserContext';

/** A small number for booking requests that wait for an answer. Shows nothing for zero. */
const CountBadge = ({ count, className = '' }) => {
  const { t } = useUser();
  if (!count) return null;

  return (
    <span className={`min-w-[1.25rem] h-5 px-1.5 rounded-full bg-red-600 text-white text-xs font-bold leading-5 text-center ${className}`}>
      <span aria-hidden="true">{count > 9 ? '9+' : count}</span>
      <span className="sr-only">{t('requestsWaiting', { count })}</span>
    </span>
  );
};

export default CountBadge;
