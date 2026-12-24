import { useState } from 'react';
import { Link } from 'react-router-dom';
import emailjs from 'emailjs-com';
import '../css/Footer.css';
import instagram from '../assets/Footer/instagram.png';
import facebook from '../assets/Footer/facebook.png';
import youtube from '../assets/Footer/youtube.png';
import logo from '../assets/Navbar/Logo.png';

const footerLinks = [
    { to: '/', label: 'Home' },
    { to: '/membership', label: 'Memberships' },
    { to: '/programs', label: 'Programs' },
    { to: '/gallery', label: 'Gallery' },
    { to: '/about', label: 'About us' },
    { to: 'https://www.aplussquash.org/', label: 'A+ Squash', external: true },
    { to: '/contact', label: 'Contact us' },
];

// Add each profile URL here; icons without a URL render as plain images.
const socialLinks = [
    { label: 'Instagram', icon: instagram, url: '' },
    { label: 'Facebook', icon: facebook, url: '' },
    { label: 'YouTube', icon: youtube, url: '' },
];

const Footer = () => {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState('idle'); // idle | sending | success | error

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!email) return;
        setStatus('sending');
        try {
            await emailjs.send(
                import.meta.env.VITE_EMAILJS_SERVICE_ID,
                import.meta.env.VITE_EMAILJS_SUBS_ID,
                { message: email },
                import.meta.env.VITE_EMAILJS_USER_ID
            );
            setStatus('success');
            setEmail('');
        } catch (error) {
            console.error('Error sending email:', error);
            setStatus('error');
        }
    };

    return (
        <footer className="Footer">
            <div className="Footer_container">
                <section className="Footer_subscribe" aria-labelledby="footer-subscribe-heading">
                    <h2 id="footer-subscribe-heading">Subscribe to our newsletters!</h2>
                    <form className="Footer_subscribe_form" onSubmit={handleSubmit}>
                        <label htmlFor="footer-email" className="visually-hidden">
                            Email address
                        </label>
                        <input
                            id="footer-email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            placeholder="Enter your email"
                            required
                            value={email}
                            onChange={(event) => {
                                setEmail(event.target.value);
                                if (status !== 'sending') setStatus('idle');
                            }}
                        />
                        <button type="submit" className="btn btn--primary" disabled={status === 'sending'}>
                            {status === 'sending' ? 'Subscribing…' : 'Subscribe Now!'}
                        </button>
                    </form>
                    <p
                        className={`Footer_subscribe_status Footer_subscribe_status--${status}`}
                        role="status"
                        aria-live="polite"
                    >
                        {status === 'success' && 'Thanks! You’re subscribed.'}
                        {status === 'error' && 'We couldn’t subscribe you just now. Please try again in a moment.'}
                    </p>
                </section>

                <div className="Footer_nav">
                    <nav aria-label="Footer">
                        <ul className="Footer_nav_links">
                            {footerLinks.map(({ to, label, external }) => (
                                <li key={to}>
                                    {external ? (
                                        <a href={to} target="_blank" rel="noopener noreferrer">
                                            {label}
                                        </a>
                                    ) : (
                                        <Link to={to}>{label}</Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </nav>
                    <ul className="Footer_nav_socials" aria-label="Social media">
                        {socialLinks.map(({ label, icon, url }) => (
                            <li key={label}>
                                {url ? (
                                    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label}>
                                        <img src={icon} alt="" width="24" height="24" />
                                    </a>
                                ) : (
                                    <span className="Footer_nav_socials_icon">
                                        <img src={icon} alt={label} width="24" height="24" />
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="Footer_bottom">
                    <p className="Footer_bottom_copy">© {new Date().getFullYear()} ACS. All rights reserved.</p>
                    <Link to="/" className="Footer_bottom_logo" aria-label="Atlanta Community Squash home">
                        <img src={logo} alt="" width="48" height="48" />
                    </Link>
                    <ul className="Footer_bottom_legal">
                        <li>Terms of Service</li>
                        <li>Privacy Policy</li>
                    </ul>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
