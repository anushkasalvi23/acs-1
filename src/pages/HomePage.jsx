import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Play } from 'lucide-react';
import '../css/Home.css';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import client, { urlFor } from '../sanity/sanityClient';
import logo from '../assets/Home/acsLogo.png';

const HOMEPAGE_QUERY = `*[_type == "homepage"][0]`;
const BOOK_NOW_URL = 'https://atlantacommunitysquash.playbypoint.com/book/atlantacommunitysquash';

// Sanity file refs look like "file-<40 hex id>-<ext>"
const fileUrl = (ref) => {
    const match = ref?.match(/^file-([a-f0-9]{40})-([a-z0-9]+)$/i);
    return match ? `https://cdn.sanity.io/files/jb3wm2g5/production/${match[1]}.${match[2]}` : null;
};

const imageUrl = (source, width) => {
    if (!source?.asset) return null;
    return urlFor(source).width(width).auto('format').url();
};

const formatPrice = (value) =>
    typeof value === 'number' ? `$${value.toLocaleString('en-US')}` : `$${value}`;

const isExternal = (href) => /^https?:\/\//i.test(href || '');

// Router Link for internal paths, plain anchor for external URLs
const SmartLink = ({ href, children, ...rest }) => {
    if (!href) return null;
    if (isExternal(href)) {
        return (
            <a href={href} {...rest}>
                {children}
            </a>
        );
    }
    return (
        <Link to={href} {...rest}>
            {children}
        </Link>
    );
};

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const HomePage = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const videoRef = useRef(null);
    const featuredRef = useRef(null);

    const load = useCallback(async () => {
        try {
            const homepageData = await client.fetch(HOMEPAGE_QUERY);
            if (!homepageData) throw new Error('Homepage document not found');
            setData(homepageData);
            setError(false);
        } catch (err) {
            console.error('Could not load homepage:', err);
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
        const subscription = client.listen(HOMEPAGE_QUERY).subscribe({
            next: (event) => {
                if (event.type === 'mutation') load();
            },
            error: (err) => console.error('Homepage live updates stopped:', err),
        });
        return () => subscription.unsubscribe();
    }, [load]);

    // Respect reduced-motion: keep the poster frame instead of autoplaying the video
    useEffect(() => {
        const video = videoRef.current;
        if (video && prefersReducedMotion()) {
            video.pause();
        }
    }, [data]);

    if (error && !data) {
        return (
            <div className="Home_state" role="alert">
                <img src={logo} alt="Atlanta Community Squash" width="3300" height="500" />
                <p>We couldn’t load this page. Check your connection and try again.</p>
                <button type="button" className="btn btn--primary" onClick={load}>
                    Try again
                </button>
            </div>
        );
    }

    if (!data) {
        return <Loading />;
    }

    const {
        homepageBanner,
        showDescHeading,
        homepageDescHeading,
        showDescText,
        homepageDescText,
        membershipSectionLink,
        showMembershipsHeading,
        membershipsHeading,
        showMembershipsDescription,
        membershipsDescription,
        showMembershipCards,
        membershipCards,
        showOurStrengthSection,
        ourStrengthHeading,
        ourStrengthSubheading,
        ourStrengthDescription,
        ourStrengthPhoto,
        ourStrengthPhotoAlt,
        showJoinSection,
        joinHeading,
        joinButtonText,
        joinBackgroundImage,
        joinSectionLink,
        podcast,
        podcastSectionVisibility,
    } = data;

    const videoSrc = fileUrl(homepageBanner?.asset?._ref);
    const podcasts = Array.isArray(podcast) ? podcast : [];
    const activeIndex = selectedIndex < podcasts.length ? selectedIndex : 0;
    const selectedPodcast = podcasts[activeIndex];
    const otherEpisodes = podcasts
        .map((episode, index) => ({ episode, index }))
        .filter(({ index }) => index !== activeIndex);
    const joinBg = imageUrl(joinBackgroundImage, 1600);
    // fit('max') so a small upload is never stretched
    const strengthPhoto = ourStrengthPhoto?.asset
        ? urlFor(ourStrengthPhoto).width(1800).fit('max').auto('format').url()
        : null;

    const selectEpisode = (index) => {
        setSelectedIndex(index);
        featuredRef.current?.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'start',
        });
    };

    return (
        <div className="HomePage">
            <header className="Home_hero">
                {videoSrc && (
                    <video
                        ref={videoRef}
                        className="Home_hero_video"
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="auto"
                        poster="/bannerbg.png"
                        aria-hidden="true"
                    >
                        <source src={videoSrc} type="video/mp4" />
                    </video>
                )}
                <div className="Home_hero_scrim" aria-hidden="true" />
                <Navbar />
                <div className="Home_hero_content">
                    <h1>Affordable squash for all levels in Atlanta</h1>
                    <div className="Home_hero_actions">
                        <a href={BOOK_NOW_URL} className="btn btn--light btn--lg">
                            Book a court
                        </a>
                        <SmartLink href={membershipSectionLink} className="btn btn--ghost-light btn--lg">
                            View memberships
                        </SmartLink>
                    </div>
                </div>
            </header>

            <main>
                <section className="Home_intro" aria-label="About Atlanta Community Squash">
                    <img
                        className="Home_intro_logo"
                        src={logo}
                        alt="Atlanta Community Squash"
                        width="3300"
                        height="500"
                    />
                    {showDescHeading && homepageDescHeading && (
                        <h2 className="Home_intro_heading">{homepageDescHeading}</h2>
                    )}
                    {showDescText && homepageDescText && <p>{homepageDescText}</p>}
                </section>

                {showOurStrengthSection && (
                    <section className="Home_section Home_strength" aria-labelledby="home-strength-heading">
                        <div className="Home_container Home_section_head">
                            <h2 id="home-strength-heading" className="Home_section_title">
                                {ourStrengthHeading}
                            </h2>
                            {ourStrengthSubheading && (
                                <p className="Home_section_subtitle">{ourStrengthSubheading}</p>
                            )}
                            {ourStrengthDescription && (
                                <p className="Home_section_text">{ourStrengthDescription}</p>
                            )}
                        </div>
                        <div className="Home_strength_media">
                            {strengthPhoto ? (
                                <picture className="Home_strength_photo">
                                    <img
                                        src={strengthPhoto}
                                        alt={ourStrengthPhotoAlt || 'Atlanta Community Squash community'}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </picture>
                            ) : (
                                <picture className="Home_strength_photo">
                                    <source srcSet="/comunity-photo.avif" type="image/avif" />
                                    <img
                                        src="/comunity-photo.jpg"
                                        alt="A collage of ACS members, juniors and coaches at events and on court"
                                        width="1314"
                                        height="451"
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </picture>
                            )}
                        </div>
                    </section>
                )}

                <section className="Home_section Home_memberships" aria-labelledby="home-memberships-heading">
                    <div className="Home_container">
                        <div className="Home_section_head">
                            {showMembershipsHeading && (
                                <h2 id="home-memberships-heading" className="Home_section_title">
                                    {membershipsHeading}
                                </h2>
                            )}
                            {showMembershipsDescription && membershipsDescription && (
                                <p className="Home_section_subtitle">{membershipsDescription}</p>
                            )}
                        </div>

                        {showMembershipCards && membershipCards?.length > 0 && (
                            <ul className="Home_cards">
                                {membershipCards.map((card) => (
                                    <li key={card._key || card.title} className="Home_card">
                                        {card.image?.asset && (
                                            <img
                                                className="Home_card_img"
                                                src={imageUrl(card.image, 800)}
                                                alt=""
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        )}
                                        <div className="Home_card_body">
                                            <h3 className="Home_card_title">{card.title}</h3>
                                            {card.price && (
                                                <div className="Home_card_prices">
                                                    {card.price.monthly != null && (
                                                        <span className="Home_price Home_price--monthly">
                                                            {formatPrice(card.price.monthly)} / month
                                                        </span>
                                                    )}
                                                    {card.price.annually != null && (
                                                        <span className="Home_price Home_price--annual">
                                                            {formatPrice(card.price.annually)} / year
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                            {card.features?.length > 0 && (
                                                <ul className="Home_card_features">
                                                    {card.features.map((feature, i) => (
                                                        <li key={i}>{feature.trim()}</li>
                                                    ))}
                                                </ul>
                                            )}
                                            {card.link && (
                                                <a
                                                    className="Home_card_link"
                                                    href={card.link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    View {card.title} plan
                                                    <ArrowUpRight size={18} aria-hidden="true" />
                                                </a>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {membershipSectionLink && (
                            <div className="Home_section_cta">
                                <SmartLink href={membershipSectionLink} className="btn btn--primary btn--lg">
                                    Explore More!
                                </SmartLink>
                            </div>
                        )}
                    </div>
                </section>

                {showJoinSection && joinHeading && (
                    <section className="Home_join" aria-labelledby="home-join-heading">
                        <div className="Home_container">
                            <div
                                className="Home_join_box"
                                style={joinBg ? { backgroundImage: `url(${joinBg})` } : undefined}
                            >
                                <h2 id="home-join-heading">{joinHeading}</h2>
                                {joinButtonText && (
                                    <SmartLink href={joinSectionLink} className="btn btn--light btn--lg">
                                        {joinButtonText}
                                    </SmartLink>
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {podcastSectionVisibility && selectedPodcast && (
                    <section className="Home_section Home_podcasts" aria-labelledby="home-podcasts-heading">
                        <div className="Home_container">
                            <div className="Home_section_head">
                                <h2 id="home-podcasts-heading" className="Home_section_title">
                                    Explore our community through podcasts
                                </h2>
                            </div>

                            <article className="Home_podcast_featured" ref={featuredRef}>
                                <div className="Home_podcast_featured_media">
                                    {selectedPodcast.bannerImg?.asset && (
                                        <img
                                            src={imageUrl(selectedPodcast.bannerImg, 800)}
                                            alt=""
                                            decoding="async"
                                        />
                                    )}
                                </div>
                                <div className="Home_podcast_featured_body">
                                    <p className="Home_podcast_label">{selectedPodcast.name}</p>
                                    <h3 className="Home_podcast_title">{selectedPodcast.subHead}</h3>
                                    {selectedPodcast.desc && (
                                        <p className="Home_podcast_desc">{selectedPodcast.desc}</p>
                                    )}
                                    {fileUrl(selectedPodcast.audio?.asset?._ref) && (
                                        <audio
                                            key={selectedPodcast._key || activeIndex}
                                            className="Home_podcast_audio"
                                            controls
                                            preload="metadata"
                                            src={fileUrl(selectedPodcast.audio.asset._ref)}
                                            aria-label={`Play ${selectedPodcast.name}`}
                                        />
                                    )}
                                </div>
                            </article>

                            {otherEpisodes.length > 0 && (
                                <div className="Home_podcast_more">
                                    <h3 className="Home_podcast_more_title">More episodes</h3>
                                    <ul className="Home_podcast_list">
                                        {otherEpisodes.map(({ episode, index }) => (
                                            <li key={episode._key || index}>
                                                <button
                                                    type="button"
                                                    className="Home_podcast_item"
                                                    onClick={() => selectEpisode(index)}
                                                >
                                                    <span className="Home_podcast_item_media">
                                                        {episode.bannerImg?.asset && (
                                                            <img
                                                                src={imageUrl(episode.bannerImg, 600)}
                                                                alt=""
                                                                loading="lazy"
                                                                decoding="async"
                                                            />
                                                        )}
                                                        <span className="Home_podcast_item_play" aria-hidden="true">
                                                            <Play size={18} fill="currentColor" />
                                                        </span>
                                                    </span>
                                                    <span className="Home_podcast_item_body">
                                                        <span className="Home_podcast_label">{episode.name}</span>
                                                        <span className="Home_podcast_item_title">{episode.subHead}</span>
                                                        {episode.desc && (
                                                            <span className="Home_podcast_item_desc">{episode.desc}</span>
                                                        )}
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default HomePage;
