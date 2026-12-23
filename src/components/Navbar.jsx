import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../assets/Navbar/Logo.png';
import './Navbar.css';

const SIGN_IN_URL = 'https://atlantacommunitysquash.playbypoint.com/users/sign_in';
const BOOK_NOW_URL = 'https://atlantacommunitysquash.playbypoint.com/book/atlantacommunitysquash';

const navItems = [
    { to: '/', label: 'Home' },
    { to: '/membership', label: 'Memberships' },
    { to: '/programs', label: 'Programs' },
    { to: '/gallery', label: 'Gallery' },
    { to: '/about', label: 'About Us' },
    { to: 'https://www.aplussquash.org/', label: 'A+ Squash', external: true },
    { to: '/contact', label: 'Contact Us' },
];

const Navbar = () => {
    const location = useLocation();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isHidden, setIsHidden] = useState(false);
    const prevScroll = useRef(typeof window !== 'undefined' ? window.scrollY : 0);
    const toggleRef = useRef(null);

    // Close the menu whenever the route changes
    useEffect(() => {
        setIsMenuOpen(false);
    }, [location.pathname]);

    // Hide on scroll down, show on scroll up (never while the menu is open)
    useEffect(() => {
        const handleScroll = () => {
            const current = window.scrollY;
            if (current <= 80) {
                setIsHidden(false);
            } else if (current > prevScroll.current + 4) {
                setIsHidden(true);
            } else if (current < prevScroll.current - 4) {
                setIsHidden(false);
            }
            prevScroll.current = current;
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Escape closes the menu and returns focus to the toggle
    useEffect(() => {
        if (!isMenuOpen) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                setIsMenuOpen(false);
                toggleRef.current?.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isMenuOpen]);

    const closeMenu = () => setIsMenuOpen(false);

    const renderLinks = () =>
        navItems.map(({ to, label, external }) => (
            <li key={to}>
                {external ? (
                    <a
                        href={to}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="navbar__link"
                        onClick={closeMenu}
                    >
                        {label}
                    </a>
                ) : (
                    <NavLink
                        to={to}
                        end
                        className={({ isActive }) =>
                            `navbar__link${isActive ? ' navbar__link--active' : ''}`
                        }
                        onClick={closeMenu}
                    >
                        {label}
                    </NavLink>
                )}
            </li>
        ));

    const renderActions = () => (
        <>
            <a href={SIGN_IN_URL} className="btn btn--outline navbar__action">
                Sign in
            </a>
            <a href={BOOK_NOW_URL} className="btn btn--primary navbar__action">
                Book now
            </a>
        </>
    );

    const hidden = isHidden && !isMenuOpen;

    return (
        <nav
            className={`navbar${hidden ? ' navbar--hidden' : ''}${isMenuOpen ? ' navbar--open' : ''}`}
            aria-label="Main"
        >
            <div className="navbar__inner">
                <Link to="/" className="navbar__logo" aria-label="Atlanta Community Squash home">
                    <img src={Logo} alt="" width="50" height="50" />
                </Link>

                <ul className="navbar__navigation">{renderLinks()}</ul>

                <div className="navbar__actions">{renderActions()}</div>

                <button
                    ref={toggleRef}
                    type="button"
                    className="navbar__hamburger"
                    aria-expanded={isMenuOpen}
                    aria-controls="navbar-mobile-menu"
                    aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                    onClick={() => setIsMenuOpen((open) => !open)}
                >
                    {isMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
                </button>
            </div>

            <div id="navbar-mobile-menu" className="navbar__mobile" hidden={!isMenuOpen}>
                <ul className="navbar__mobile-links">{renderLinks()}</ul>
                <div className="navbar__mobile-actions">{renderActions()}</div>
            </div>
        </nav>
    );
};

export default Navbar;
