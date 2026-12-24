import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import client, { urlFor } from '../sanity/sanityClient';
import useBannerTitleContrast from '../hooks/useBannerTitleContrast';
import { cleanText, imageUrl, toParagraphs } from '../utils/content';
import '../css/About.css';

const QUERY = `{
  "page": *[_type == "aboutPage"][0],
  "staff": *[_type == "staffPage"][0].members
}`;

// The current banner upload has a white border baked into the file. Crop it
// for that one asset only, so a clean replacement is shown as uploaded.
const BORDERED_BANNER = {
    ref: 'image-a4919a312972892399e26ad4052ccf05414f6101-1512x652-png',
    rect: [99, 136, 1314, 452],
};

const bannerSrc = (image) => {
    if (!image?.asset) return null;
    if (image.asset._ref === BORDERED_BANNER.ref) {
        return urlFor(image).rect(...BORDERED_BANNER.rect).width(1920).auto('format').url();
    }
    return imageUrl(image, 1920);
};

const CREDENTIALS_SHOWN = 3;
const EMAIL = /^(mailto:)?[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const WEB = /^https?:\/\//i;

const firstName = (name) => {
    const first = cleanText(name).split(' ')[0] || '';
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
};

/** "Book a lesson" for a web link, "Email …" for an email address, nothing otherwise. */
const StaffAction = ({ member }) => {
    const link = cleanText(member.link);
    const name = cleanText(member.name);
    if (WEB.test(link)) {
        return (
            <a className="btn btn--primary Ab_staff_btn" href={link} target="_blank" rel="noopener noreferrer">
                Book a lesson<span className="visually-hidden"> with {name}</span>
            </a>
        );
    }
    if (EMAIL.test(link)) {
        const address = link.replace(/^mailto:/i, '');
        return (
            <a className="btn btn--outline Ab_staff_btn" href={`mailto:${address}`}>
                Email {firstName(name)}
            </a>
        );
    }
    return null;
};

const StaffCard = ({ member }) => {
    const listId = useId();
    const [expanded, setExpanded] = useState(false);
    const name = cleanText(member.name);
    const credentials = (member.features || []).map(cleanText).filter(Boolean);
    const hasMore = credentials.length > CREDENTIALS_SHOWN;
    const shown = expanded ? credentials : credentials.slice(0, CREDENTIALS_SHOWN);
    const photo = imageUrl(member.image, 720);

    return (
        <article className="Ab_staff_card">
            <div className="Ab_staff_photo">
                {photo ? (
                    <img src={photo} alt={`${name}, ${cleanText(member.caption)}`} loading="lazy" decoding="async" />
                ) : (
                    <span className="Ab_staff_initials" aria-hidden="true">
                        {name
                            .split(' ')
                            .map((part) => part[0])
                            .join('')
                            .slice(0, 2)}
                    </span>
                )}
            </div>
            <div className="Ab_staff_body">
                <h3 className="Ab_staff_name">{name}</h3>
                {member.caption && <p className="Ab_staff_role">{cleanText(member.caption)}</p>}
                {credentials.length > 0 && (
                    <ul id={listId} className="Ab_staff_list">
                        {shown.map((item, i) => (
                            <li key={i}>{item}</li>
                        ))}
                    </ul>
                )}
                {hasMore && (
                    <button
                        type="button"
                        className="Ab_link_btn"
                        aria-expanded={expanded}
                        aria-controls={listId}
                        onClick={() => setExpanded((v) => !v)}
                    >
                        {expanded ? 'Show fewer' : `Show all ${credentials.length} credentials`}
                    </button>
                )}
                <div className="Ab_staff_action">
                    <StaffAction member={member} />
                </div>
            </div>
        </article>
    );
};

/** Two-column image + text block; `reverse` puts the image on the left. */
const SplitSection = ({ id, heading, text, image, imageAlt, reverse = false, tone = 'plain' }) => {
    const headingId = useId();
    const src = imageUrl(image, 1100);
    return (
        <section id={id} className={`Ab_section Ab_section--${tone}`} aria-labelledby={headingId}>
            <div className={`Ab_container Ab_split${reverse ? ' Ab_split--reverse' : ''}`}>
                <div className="Ab_split_text">
                    <h2 id={headingId} className="Ab_heading">
                        {cleanText(heading)}
                    </h2>
                    {toParagraphs(text).map((p, i) => (
                        <p key={i}>{p}</p>
                    ))}
                </div>
                {src && (
                    <div className="Ab_split_media">
                        <img src={src} alt={imageAlt} loading="lazy" decoding="async" />
                    </div>
                )}
            </div>
        </section>
    );
};

const stripQuotes = (text) => cleanText(text).replace(/^["“”']+|["“”']+$/g, '');

const QuoteSection = ({ box }) => {
    const logo = imageUrl(box.image, 240);
    const person = cleanText(box.heading);
    const org = cleanText(box.subheading);
    return (
        <section className="Ab_section Ab_section--plain" aria-label={`A word from ${person || 'our partners'}`}>
            <div className="Ab_container">
                <figure className="Ab_quote">
                    <span className="Ab_quote_mark" aria-hidden="true">
                        “
                    </span>
                    {box.contentHeading && <p className="Ab_quote_lead">{cleanText(box.contentHeading)}</p>}
                    {box.contentText && (
                        <blockquote className="Ab_quote_text">
                            <p>{stripQuotes(box.contentText)}</p>
                        </blockquote>
                    )}
                    <figcaption className="Ab_quote_by">
                        {logo && <img src={logo} alt={org ? `${org} logo` : ''} loading="lazy" />}
                        <span>
                            <strong>{person}</strong>
                            {org && <span>{org}</span>}
                        </span>
                    </figcaption>
                </figure>
            </div>
        </section>
    );
};

const Reviews = ({ reviews }) => {
    const trackRef = useRef(null);
    const [edges, setEdges] = useState({ start: true, end: false });

    const update = useCallback(() => {
        const el = trackRef.current;
        if (!el) return;
        setEdges({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    }, []);

    useEffect(() => {
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, [update]);

    const scrollBy = (dir) => {
        const el = trackRef.current;
        const card = el?.querySelector('li');
        if (!el || !card) return;
        el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 24), behavior: 'smooth' });
    };

    return (
        <section className="Ab_section" aria-labelledby="ab-reviews-heading">
            <div className="Ab_container">
                <div className="Ab_section_head">
                    <h2 id="ab-reviews-heading" className="Ab_heading">
                        Reviews from our members
                    </h2>
                    {reviews.length > 1 && (
                        <div className="Ab_reviews_nav">
                            <button type="button" className="Ab_arrow" onClick={() => scrollBy(-1)} disabled={edges.start} aria-label="Previous reviews">
                                <ArrowLeft aria-hidden="true" />
                            </button>
                            <button type="button" className="Ab_arrow" onClick={() => scrollBy(1)} disabled={edges.end} aria-label="Next reviews">
                                <ArrowRight aria-hidden="true" />
                            </button>
                        </div>
                    )}
                </div>
                <ul className="Ab_reviews" ref={trackRef} onScroll={update}>
                    {reviews.map((review, i) => {
                        const photo = imageUrl(review.image, 160);
                        return (
                            <li key={review._key || i}>
                                <figure className="Ab_review">
                                    <blockquote>
                                        <p>{stripQuotes(review.review)}</p>
                                    </blockquote>
                                    <figcaption>
                                        {photo && <img src={photo} alt="" loading="lazy" />}
                                        <span>{cleanText(review.name)}</span>
                                    </figcaption>
                                </figure>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
};

/** "SADIE TALMADGE, President" → { name: "SADIE TALMADGE", role: "President" } */
const splitBoardEntry = (entry) => {
    const text = cleanText(entry);
    const comma = text.indexOf(',');
    if (comma === -1) return { name: text, role: '' };
    return { name: text.slice(0, comma).trim(), role: text.slice(comma + 1).trim() };
};

const About = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState(false);
    const location = useLocation();
    const bannerRef = useRef(null);
    const bannerTitleRef = useRef(null);

    const page = data?.page;
    const bannerUrl = bannerSrc(page?.bannerImage);
    const isBannerLight = useBannerTitleContrast(bannerRef, bannerTitleRef, bannerUrl);

    const load = useCallback(async () => {
        try {
            const result = await client.fetch(QUERY);
            if (!result?.page) throw new Error('About content not found');
            setData(result);
            setError(false);
        } catch (err) {
            console.error('Could not load the about page:', err);
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
        const subscription = client.listen('*[_type in ["aboutPage", "staffPage"]]').subscribe({
            next: (event) => {
                if (event.type === 'mutation') load();
            },
            error: (err) => console.error('About live updates stopped:', err),
        });
        return () => subscription.unsubscribe();
    }, [load]);

    // Jump to a section when the URL has a hash (e.g. /about#APlusSquash)
    useEffect(() => {
        if (!data || !location.hash) return;
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    }, [data, location.hash]);

    if (error && !data) {
        return (
            <div className="aboutPage">
                <Navbar />
                <div className="Ab_state" role="alert">
                    <p>We couldn’t load this page. Check your connection and try again.</p>
                    <button type="button" className="btn btn--primary" onClick={load}>
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    if (!data) return <Loading />;

    const staff = (data.staff || []).filter((member) => member.isVisible !== false && cleanText(member.name));
    const story = page.storySectionVisibility && page.storySection;
    const box = page.boxSectionVisibility && page.boxSection;
    const mission = page.missionSectionVisibility && page.missionSection;
    const reviews = page.reviewSectionVisibility ? (page.reviews || []).filter((r) => cleanText(r.review)) : [];
    const board = page.boardofDirectorsSectionVisibility
        ? (page.BoardOfDirectors?.Members || []).map(splitBoardEntry).filter((m) => m.name)
        : [];
    const boardImage = imageUrl(page.BoardOfDirectors?.image, 1400);

    return (
        <div className="aboutPage">
            <header
                className="Ab_banner"
                ref={bannerRef}
                style={bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined}
            >
                <Navbar />
                <div ref={bannerTitleRef} className={`Ab_banner_heading ${isBannerLight ? 'banner-title--on-light' : ''}`}>
                    <h1>{cleanText(page.bannerHeading) || 'About Us'}</h1>
                </div>
            </header>

            <main>
                {story && (
                    <SplitSection
                        id="our-story"
                        heading={story.heading || 'Our Story'}
                        text={story.text}
                        image={story.image}
                        imageAlt="ACS members gathered at the club"
                    />
                )}

                {staff.length > 0 && (
                    <section id="our-staff" className="Ab_section Ab_section--tint" aria-labelledby="ab-staff-heading">
                        <div className="Ab_container">
                            <div className="Ab_section_head Ab_section_head--center">
                                <h2 id="ab-staff-heading" className="Ab_heading">
                                    Our Staff
                                </h2>
                            </div>
                            <ul className="Ab_staff_grid">
                                {staff.map((member, i) => (
                                    <li key={member._key || i}>
                                        <StaffCard member={member} />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </section>
                )}

                {box && <QuoteSection box={box} />}

                {mission && (
                    <SplitSection
                        id="APlusSquash"
                        heading={mission.heading || 'A+ Squash'}
                        text={mission.text}
                        image={mission.image}
                        imageAlt="A+ Squash scholar-athletes studying together"
                        reverse
                    />
                )}

                {reviews.length > 0 && <Reviews reviews={reviews} />}

                {board.length > 0 && (
                    <section id="board-of-directors" className="Ab_section Ab_section--tint" aria-labelledby="ab-board-heading">
                        <div className="Ab_container">
                            {boardImage && (
                                <div className="Ab_board_media">
                                    <img src={boardImage} alt="" loading="lazy" decoding="async" />
                                </div>
                            )}
                            <div className="Ab_section_head Ab_section_head--center">
                                <h2 id="ab-board-heading" className="Ab_heading">
                                    Board of Directors
                                </h2>
                            </div>
                            <ul className="Ab_board">
                                {board.map((member, i) => (
                                    <li key={i} className={member.role ? 'has-role' : undefined}>
                                        <span className="Ab_board_name">{member.name}</span>
                                        {member.role && <span className="Ab_board_role">{member.role}</span>}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default About;
