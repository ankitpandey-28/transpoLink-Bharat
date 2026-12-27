import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Open every page at its top instead of at the previous page's scroll position
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
};

export default ScrollToTop;
