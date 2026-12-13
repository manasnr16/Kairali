import { useEffect } from 'react';
import { useLocation } from 'react-router';

// React Router doesn't reset scroll position on navigation like a
// traditional multi-page site — without this, clicking a link lower down
// the page (e.g. a footer or card link) lands on the new page at the same
// scroll offset instead of its top.
const ScrollToTop = () => {
    const { pathname, hash } = useLocation();

    useEffect(() => {
        if (hash) {
            // Let the new page render first so the target element exists.
            const id = hash.slice(1);
            requestAnimationFrame(() => {
                document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
            });
            return;
        }

        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, [pathname, hash]);

    return null;
};

export default ScrollToTop;
