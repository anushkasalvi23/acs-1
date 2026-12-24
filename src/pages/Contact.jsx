import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import emailjs from 'emailjs-com';
import { CheckCircle2, Mail, MapPin, Navigation, Phone, Send } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import client from '../sanity/sanityClient';
import useBannerTitleContrast from '../hooks/useBannerTitleContrast';
import { cleanText, imageUrl } from '../utils/content';
import '../css/Contact.css';

const QUERY = '*[_type == "contactPage"][0]{ bannerHeading, bannerImage, phone, email }';

const CLUB = {
    name: 'Atlanta Community Squash',
    street: '1019 Collier Rd NW, Ste A',
    city: 'Atlanta, GA 30318',
    position: [33.81118653135519, -84.42035678566103],
};
const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${CLUB.name}, ${CLUB.street}, ${CLUB.city}`
)}`;

const TOPICS = ['Membership', 'Lessons & coaching', 'Programs & camps', 'Court booking', 'Something else'];
const MESSAGE_MAX = 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY = { name: '', email: '', phone: '', topic: '', message: '', company: '' };

const validate = (values) => {
    const errors = {};
    if (!values.name.trim()) errors.name = 'Please tell us your name.';
    if (!values.email.trim()) errors.email = 'We need an email address to reply to.';
    else if (!EMAIL_RE.test(values.email.trim())) errors.email = 'That email address doesn’t look right.';
    if (values.phone.trim() && values.phone.replace(/\D/g, '').length < 7) errors.phone = 'Please check the phone number.';
    if (values.message.trim().length < 10) errors.message = 'Please write a short message (at least 10 characters).';
    return errors;
};

const Field = ({ id, label, optional, error, hint, children }) => (
    <div className={`Ct_field${error ? ' has-error' : ''}`}>
        <label htmlFor={id} className="Ct_label">
            {label}
            {optional && <span className="Ct_optional"> (optional)</span>}
        </label>
        {children}
        {error ? (
            <p id={`${id}-error`} className="Ct_error">
                {error}
            </p>
        ) : (
            hint && (
                <p id={`${id}-hint`} className="Ct_hint">
                    {hint}
                </p>
            )
        )}
    </div>
);

const ContactForm = ({ clubEmail }) => {
    const uid = useId();
    const ids = {
        name: `${uid}-name`,
        email: `${uid}-email`,
        phone: `${uid}-phone`,
        message: `${uid}-message`,
        topic: `${uid}-topic`,
    };
    const [values, setValues] = useState(EMPTY);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [status, setStatus] = useState('idle'); // idle | sending | sent | failed
    const [sentTo, setSentTo] = useState('');
    const fieldRefs = useRef({});
    const doneRef = useRef(null);

    const set = (key) => (event) => {
        const next = { ...values, [key]: event.target.value };
        setValues(next);
        // Re-check a field the visitor has already left, so errors clear as they fix them
        if (touched[key]) setErrors(validate(next));
    };
    const blur = (key) => () => {
        setTouched((t) => ({ ...t, [key]: true }));
        setErrors(validate(values));
    };
    const shownError = (key) => (touched[key] ? errors[key] : undefined);

    const describedBy = (key, hasHint = false) => {
        if (shownError(key)) return `${ids[key]}-error`;
        return hasHint ? `${ids[key]}-hint` : undefined;
    };

    const onSubmit = async (event) => {
        event.preventDefault();
        if (status === 'sending') return;
        const found = validate(values);
        setErrors(found);
        setTouched({ name: true, email: true, phone: true, message: true });
        const firstBad = ['name', 'email', 'phone', 'message'].find((k) => found[k]);
        if (firstBad) {
            fieldRefs.current[firstBad]?.focus();
            return;
        }
        // Hidden field only bots fill in
        if (values.company) {
            setStatus('sent');
            return;
        }

        const name = values.name.trim();
        const email = values.email.trim();
        const phone = values.phone.trim() || 'Not given';
        const topic = values.topic || 'Not chosen';
        setStatus('sending');
        try {
            await emailjs.send(
                import.meta.env.VITE_EMAILJS_SERVICE_ID,
                import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
                {
                    // Same "message" field the existing email template reads
                    message: `${name} has sent you a message through your contact form. Here's their details:\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone}\nTopic: ${topic}\n\nMessage: ${values.message.trim()}`,
                    from_name: name,
                    reply_to: email,
                    phone,
                    topic,
                },
                import.meta.env.VITE_EMAILJS_USER_ID
            );
            setSentTo(email);
            setStatus('sent');
            setValues(EMPTY);
            setTouched({});
            setErrors({});
        } catch (err) {
            console.error('Contact form could not be sent:', err);
            setStatus('failed');
        }
    };

    useEffect(() => {
        if (status === 'sent') doneRef.current?.focus();
    }, [status]);

    if (status === 'sent') {
        return (
            <div className="Ct_done" ref={doneRef} tabIndex={-1} role="status">
                <CheckCircle2 className="Ct_done_icon" aria-hidden="true" />
                <h2>Message sent</h2>
                <p>
                    Thanks for getting in touch. We’ll reply to{' '}
                    {sentTo ? <strong>{sentTo}</strong> : 'you'} as soon as we can.
                </p>
                <button type="button" className="btn btn--outline" onClick={() => setStatus('idle')}>
                    Send another message
                </button>
            </div>
        );
    }

    const remaining = MESSAGE_MAX - values.message.length;

    return (
        <form className="Ct_form" onSubmit={onSubmit} noValidate aria-labelledby={`${uid}-title`}>
            <div className="Ct_form_head">
                <h2 id={`${uid}-title`}>Send us a message</h2>
                <p>Fill in the form and the team will get back to you by email.</p>
            </div>

            <div className="Ct_row">
                <Field id={ids.name} label="Your name" error={shownError('name')}>
                    <input
                        ref={(el) => (fieldRefs.current.name = el)}
                        id={ids.name}
                        type="text"
                        autoComplete="name"
                        value={values.name}
                        onChange={set('name')}
                        onBlur={blur('name')}
                        aria-invalid={Boolean(shownError('name'))}
                        aria-describedby={describedBy('name')}
                        required
                    />
                </Field>
                <Field id={ids.email} label="Email" error={shownError('email')}>
                    <input
                        ref={(el) => (fieldRefs.current.email = el)}
                        id={ids.email}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={values.email}
                        onChange={set('email')}
                        onBlur={blur('email')}
                        aria-invalid={Boolean(shownError('email'))}
                        aria-describedby={describedBy('email')}
                        required
                    />
                </Field>
            </div>

            <Field id={ids.phone} label="Phone" optional error={shownError('phone')} hint="Only if you’d like us to call you back.">
                <input
                    ref={(el) => (fieldRefs.current.phone = el)}
                    id={ids.phone}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={values.phone}
                    onChange={set('phone')}
                    onBlur={blur('phone')}
                    aria-invalid={Boolean(shownError('phone'))}
                    aria-describedby={describedBy('phone', true)}
                />
            </Field>

            <fieldset className="Ct_topics">
                <legend className="Ct_label">
                    What’s this about?<span className="Ct_optional"> (optional)</span>
                </legend>
                <div className="Ct_chips">
                    {TOPICS.map((topic) => (
                        <label key={topic} className={`Ct_chip${values.topic === topic ? ' is-selected' : ''}`}>
                            <input
                                type="radio"
                                name={ids.topic}
                                value={topic}
                                checked={values.topic === topic}
                                onChange={set('topic')}
                            />
                            <span>{topic}</span>
                        </label>
                    ))}
                </div>
            </fieldset>

            <Field id={ids.message} label="Message" error={shownError('message')}>
                <textarea
                    ref={(el) => (fieldRefs.current.message = el)}
                    id={ids.message}
                    rows={5}
                    maxLength={MESSAGE_MAX}
                    value={values.message}
                    onChange={set('message')}
                    onBlur={blur('message')}
                    aria-invalid={Boolean(shownError('message'))}
                    aria-describedby={[describedBy('message'), `${ids.message}-count`].filter(Boolean).join(' ')}
                    required
                />
                <p id={`${ids.message}-count`} className={`Ct_count${remaining < 100 ? ' is-low' : ''}`} aria-live="polite">
                    {remaining} characters left
                </p>
            </Field>

            {/* Spam trap: hidden from people and screen readers */}
            <div className="Ct_trap" aria-hidden="true">
                <label>
                    Company
                    <input type="text" tabIndex={-1} autoComplete="off" value={values.company} onChange={set('company')} />
                </label>
            </div>

            {status === 'failed' && (
                <p className="Ct_alert" role="alert">
                    Sorry, your message didn’t send. Please try again
                    {clubEmail ? (
                        <>
                            {' '}
                            or email us at <a href={`mailto:${clubEmail}`}>{clubEmail}</a>
                        </>
                    ) : null}
                    .
                </p>
            )}

            <button type="submit" className="btn btn--primary btn--lg Ct_submit" disabled={status === 'sending'}>
                {status === 'sending' ? (
                    <>
                        <span className="Ct_spinner" aria-hidden="true" /> Sending…
                    </>
                ) : (
                    <>
                        Send message <Send aria-hidden="true" />
                    </>
                )}
            </button>
        </form>
    );
};

const Contact = () => {
    const [pageData, setPageData] = useState(null);
    const [error, setError] = useState(false);
    const bannerRef = useRef(null);
    const bannerTitleRef = useRef(null);
    const bannerUrl = imageUrl(pageData?.bannerImage, 1920);
    const isBannerLight = useBannerTitleContrast(bannerRef, bannerTitleRef, bannerUrl);

    const load = useCallback(async () => {
        try {
            const result = await client.fetch(QUERY);
            setPageData(result || {});
            setError(false);
        } catch (err) {
            console.error('Could not load the contact page:', err);
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
        const subscription = client.listen('*[_type == "contactPage"]').subscribe({
            next: (event) => {
                if (event.type === 'mutation') load();
            },
            error: (err) => console.error('Contact live updates stopped:', err),
        });
        return () => subscription.unsubscribe();
    }, [load]);

    // The form still works without CMS content, so only block on the first load
    if (!pageData && !error) return <Loading />;

    const phone = cleanText(pageData?.phone);
    const phoneHref = phone ? `tel:+1${phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')}` : '';
    const email = cleanText(pageData?.email);

    const channels = [
        phone && { key: 'call', icon: Phone, label: 'Call us', value: phone, href: phoneHref },
        email && { key: 'email', icon: Mail, label: 'Email us', value: email, href: `mailto:${email}` },
        {
            key: 'visit',
            icon: MapPin,
            label: 'Visit the club',
            value: `${CLUB.street}, ${CLUB.city}`,
            href: DIRECTIONS_URL,
            external: true,
        },
    ].filter(Boolean);

    return (
        <div className="contactPage">
            <header
                className="Ct_banner"
                ref={bannerRef}
                style={bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined}
            >
                <Navbar />
                <div ref={bannerTitleRef} className={`Ct_banner_heading ${isBannerLight ? 'banner-title--on-light' : ''}`}>
                    <h1>{cleanText(pageData?.bannerHeading) || 'Contact Us'}</h1>
                </div>
            </header>

            <main>
                <section className="Ct_section" aria-label="Get in touch">
                    <div className="Ct_container">
                        <div className="Ct_desk">
                            <aside className="Ct_panel">
                                <span className="Ct_panel_lines" aria-hidden="true" />
                                <p className="Ct_eyebrow">Front desk</p>
                                <h2 className="Ct_panel_title">Let’s get you on court.</h2>
                                <p className="Ct_panel_text">
                                    Questions about memberships, lessons, programs or booking a court? Call, email or
                                    drop by. We’re happy to help.
                                </p>
                                <ul className="Ct_channels">
                                    {channels.map(({ key, icon: Icon, label, value, href, external }) => (
                                        <li key={key}>
                                            <a
                                                className="Ct_channel"
                                                href={href}
                                                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                            >
                                                <span className="Ct_channel_icon" aria-hidden="true">
                                                    <Icon />
                                                </span>
                                                <span className="Ct_channel_text">
                                                    <span className="Ct_channel_label">{label}</span>
                                                    <span className="Ct_channel_value">
                                                        {key === 'email' && value.includes('@') ? (
                                                            // Let a long address wrap at the @ rather than mid-word
                                                            <>
                                                                {value.split('@')[0]}
                                                                <wbr />@{value.split('@').slice(1).join('@')}
                                                            </>
                                                        ) : (
                                                            value
                                                        )}
                                                    </span>
                                                </span>
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </aside>

                            <div className="Ct_formWrap">
                                <ContactForm clubEmail={email} />
                            </div>
                        </div>
                    </div>
                </section>

                <section className="Ct_mapSection" aria-label="Find the club">
                    <div className="Ct_container">
                        <div className="Ct_map">
                            <MapContainer
                                center={CLUB.position}
                                zoom={15}
                                scrollWheelZoom={false}
                                className="Ct_map_canvas"
                                attributionControl
                            >
                                <TileLayer
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                />
                                <Marker position={CLUB.position} title={CLUB.name} alt={CLUB.name} />
                            </MapContainer>
                            <div className="Ct_map_card">
                                <p className="Ct_map_name">{CLUB.name}</p>
                                <address>
                                    {CLUB.street}
                                    <br />
                                    {CLUB.city}
                                </address>
                                <a className="btn btn--primary Ct_map_btn" href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
                                    <Navigation aria-hidden="true" /> Get directions
                                </a>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
};

export default Contact;
