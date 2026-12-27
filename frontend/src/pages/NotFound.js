import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useUser } from '../context/UserContext';

const NotFound = () => {
  const { t } = useUser();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 pt-20 text-center">
      <div>
        <MapPin className="w-16 h-16 text-primary-green mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('pageNotFound')}</h1>
        <p className="text-gray-600 mb-6">{t('pageNotFoundDescription')}</p>
        <Link to="/" className="btn-primary inline-block">{t('backToHome')}</Link>
      </div>
    </div>
  );
};

export default NotFound;
