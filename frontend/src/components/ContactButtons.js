import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock, Mail, Phone } from 'lucide-react';
import { useUser } from '../context/UserContext';

/**
 * Call and Email buttons for a listing.
 * The server only sends contact details to signed-in users, so visitors get a sign-in link instead.
 */
const ContactButtons = ({ phone, email, secondary = false }) => {
  const { t, isAuthenticated } = useUser();
  const location = useLocation();
  const base = 'flex-1 text-white py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2';
  const gray = 'bg-gray-600 hover:bg-gray-700 text-sm';

  if (!phone && !email) {
    return isAuthenticated ? null : (
      <Link
        to="/login"
        state={{ from: location.pathname + location.search }}
        className={`${base} bg-primary-green hover:bg-green-700`}
      >
        <Lock className="w-4 h-4" />
        {t('signInToContact')}
      </Link>
    );
  }

  return (
    <div className="flex gap-2">
      {phone && (
        <a href={`tel:${phone}`} className={`${base} ${secondary ? gray : 'bg-primary-green hover:bg-green-700'}`}>
          <Phone className="w-4 h-4" />
          {t('call')}
        </a>
      )}
      {email && (
        <a href={`mailto:${email}`} className={`${base} ${secondary ? gray : 'bg-primary-orange hover:bg-orange-600'}`}>
          <Mail className="w-4 h-4" />
          {t('email')}
        </a>
      )}
    </div>
  );
};

export default ContactButtons;
