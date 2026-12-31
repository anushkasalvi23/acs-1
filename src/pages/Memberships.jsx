import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import CancellationPolicy from '../components/CancellationPolicy';
import client from '../sanity/sanityClient';
import useBannerTitleContrast from '../hooks/useBannerTitleContrast';
import { cleanText, formatMoney, imageUrl, toAmount } from '../utils/content';
import '../css/Membership.css';

const PAGE_QUERY = `*[_type == "membershipsPage"][0]`;
const ADMIN_EMAIL = 'admin@atlantacommunitysquash.org';
// Plan cards that only offer the join button (matched on the CMS title, ignoring case).
const NO_CONTACT_ADMIN = ['individual', 'family'];
// Plan cards without a join button (same title matching).
const NO_JOIN_BUTTON = ['juniors'];

// Decide where a CMS plan entry belongs; editors can override with "Show As".
const planKind = (plan) => {
    if (['plan', 'option', 'policy'].includes(plan.displayAs)) return plan.displayAs;
    if (toAmount(plan.monthlyPrice) !== null && toAmount(plan.annualPrice) !== null) return 'plan';
    const hasPrice = [plan.monthlyPrice, plan.annualPrice, plan.initiationFee].some((v) => toAmount(v) !== null);
    if (!plan.link && !hasPrice) return 'policy';
    return 'option';
};

const ExternalLink = ({ href, className, children, ...rest }) =>
    href ? (
        <a href={href} className={className} target="_blank" rel="noopener noreferrer" {...rest}>
            {children}
        </a>
    ) : null;

const FeatureList = ({ features, className }) => {
    const items = (features || []).map(cleanText).filter(Boolean);
    if (!items.length) return null;
    return (
        <ul className={`Mem_features ${className || ''}`}>
            {items.map((feature, i) => (
                <li key={i}>
                    <Check className="Mem_features_icon" size={20} strokeWidth={3} aria-hidden="true" />
                    <span>{feature}</span>
                </li>
            ))}
        </ul>
    );
};

// The hidden plan name tells screen reader users which card each link belongs to.
const ContactAdmin = ({ title }) => (
    <a className="btn btn--outline btn--lg Mem_contact" href={`mailto:${ADMIN_EMAIL}`}>
        Contact Admin
        <span className="visually-hidden"> about {title}</span>
    </a>
);

const PlanCard = ({ plan }) => {
    const title = cleanText(plan.title);
    const monthly = toAmount(plan.monthlyPrice);
    const annual = toAmount(plan.annualPrice);
    const fee = toAmount(plan.initiationFee);
    const saving = monthly !== null && annual !== null ? monthly * 12 - annual : 0;
    const img = imageUrl(plan.image, 900);

    return (
        <article className="Mem_plan">
            {img && <img className="Mem_plan_img" src={img} alt="" loading="lazy" decoding="async" />}
            <div className="Mem_plan_body">
                <h3 className="Mem_plan_title">{title}</h3>

                <div className="Mem_plan_pricing">
                    {monthly !== null && (
                        <p className="Mem_plan_price">
                            <span className="Mem_plan_amount">{formatMoney(monthly)}</span>
                            <span className="Mem_plan_period">/ month</span>
                        </p>
                    )}
                    {annual !== null && (
                        <p className="Mem_plan_annual">
                            or {formatMoney(annual)} / year
                            {saving > 0 && <strong> (save {formatMoney(saving)})</strong>}
                        </p>
                    )}
                    {fee !== null && <p className="Mem_plan_fee">Plus {formatMoney(fee)} initiation fee</p>}
                </div>

                <FeatureList features={plan.features} />

                <div className="Mem_plan_actions">
                    {plan.link && !NO_JOIN_BUTTON.includes(title.toLowerCase()) && (
                        <ExternalLink href={plan.link} className="Mem_plan_button">
                            {cleanText(plan.buttonText) || `Join as ${title}`}
                        </ExternalLink>
                    )}
                    {!NO_CONTACT_ADMIN.includes(title.toLowerCase()) && <ContactAdmin title={title} />}
                </div>
            </div>
        </article>
    );
};

const OptionCard = ({ plan }) => {
    const title = cleanText(plan.title);
    const monthly = toAmount(plan.monthlyPrice);
    const annual = toAmount(plan.annualPrice);
    const fee = toAmount(plan.initiationFee);
    const onlyFee = fee !== null && monthly === null && annual === null;
    const img = imageUrl(plan.image, 700);

    return (
        <article className="Mem_option">
            {img && <img className="Mem_option_img" src={img} alt="" loading="lazy" decoding="async" />}
            <div className="Mem_option_body">
                <h3 className="Mem_option_title">{title}</h3>
                {(monthly !== null || annual !== null || fee !== null) && (
                    <p className="Mem_option_price">
                        {monthly !== null && <span>{formatMoney(monthly)} / month</span>}
                        {annual !== null && <span>{formatMoney(annual)} / year</span>}
                        {onlyFee && <span>{formatMoney(fee)} fee</span>}
                        {fee !== null && !onlyFee && <span className="Mem_option_fee">Plus {formatMoney(fee)} initiation fee</span>}
                    </p>
                )}
                <FeatureList features={plan.features} className="Mem_features--compact" />
                <ContactAdmin title={title} />
            </div>
        </article>
    );
};

const CoachCard = ({ coach }) => {
    const img = imageUrl(coach.image, 700);
    const prices = [
        [coach.prices?.hourly, 'hr'],
        [coach.prices?.forty_five_minutes, '45 min'],
        [coach.prices?.thirty_minutes, '30 min'],
    ].filter(([value]) => toAmount(value) !== null);

    return (
        <article className="Mem_coach">
            <div className="Mem_coach_media">{img && <img src={img} alt="" loading="lazy" decoding="async" />}</div>
            <div className="Mem_coach_body">
                {coach.caption && <p className="Mem_coach_caption">{cleanText(coach.caption)}</p>}
                {coach.name && <h3 className="Mem_coach_name">{cleanText(coach.name)}</h3>}
                {prices.length > 0 && (
                    <p className="Mem_coach_prices">
                        {prices.map(([value, unit]) => (
                            <span key={unit}>
                                {formatMoney(value)} / {unit}
                            </span>
                        ))}
                    </p>
                )}
                {coach.link && (
                    <ExternalLink href={coach.link} className="Mem_coach_link">
                        View coach
                        <ArrowUpRight size={18} aria-hidden="true" />
                    </ExternalLink>
                )}
            </div>
        </article>
    );
};

const EMAIL_IN_TEXT = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

const Memberships = () => {
    const [pageData, setPageData] = useState(null);
    const [error, setError] = useState(false);
    const bannerRef = useRef(null);
    const bannerTitleRef = useRef(null);
    const bannerUrl = imageUrl(pageData?.banner?.backgroundImage, 1920);
    const isBannerLight = useBannerTitleContrast(bannerRef, bannerTitleRef, bannerUrl);

    const load = useCallback(async () => {
        try {
            const result = await client.fetch(PAGE_QUERY);
            if (!result) throw new Error('Memberships page document not found');
            setPageData(result);
            setError(false);
        } catch (err) {
            console.error('Could not load the memberships page:', err);
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
        const subscription = client.listen(PAGE_QUERY).subscribe({
            next: (event) => {
                if (event.type === 'mutation') load();
            },
            error: (err) => console.error('Memberships live updates stopped:', err),
        });
        return () => subscription.unsubscribe();
    }, [load]);

    if (error && !pageData) {
        return (
            <div className="membershipPage">
                <Navbar />
                <div className="Mem_state" role="alert">
                    <p>We couldn’t load the membership plans. Check your connection and try again.</p>
                    <button type="button" className="btn btn--primary" onClick={load}>
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    if (!pageData) return <Loading />;

    const {
        banner,
        showMembershipPlans,
        membershipPlans,
        showWeeklyPrivateSessions,
        weeklyPrivateSessions: wps,
        showSummerCamp,
        summerCamp,
        showCallToAction,
        callToAction: cta,
        showEventBanner,
        eventBanner: event,
    } = pageData;

    const plans = Array.isArray(membershipPlans) ? membershipPlans : [];
    const mainPlans = plans.filter((p) => planKind(p) === 'plan');
    const otherOptions = plans.filter((p) => planKind(p) === 'option');
    const policies = plans.filter((p) => planKind(p) === 'policy');

    const campImg = imageUrl(summerCamp?.image, 1600);
    const ctaImg = imageUrl(cta?.background, 1600);
    const eventImg = imageUrl(event?.eventBannerImage, 1600);
    const eventCards = [event?.eventBannerCard1, event?.eventBannerCard2, event?.eventBannerCard3]
        .map(cleanText)
        .filter(Boolean);
    const eventButtonText = cleanText(event?.eventBannerCardButton);
    const eventEmail = eventButtonText.match(EMAIL_IN_TEXT)?.[0];

    return (
        <div className="membershipPage">
            <header
                className="Mem_banner"
                ref={bannerRef}
                style={bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined}
            >
                <Navbar />
                <div
                    ref={bannerTitleRef}
                    className={`Mem_banner_heading ${isBannerLight ? 'banner-title--on-light' : ''}`}
                >
                    <h1>{cleanText(banner?.heading) || 'Membership Plans'}</h1>
                </div>
            </header>

            <main>
                {showMembershipPlans && mainPlans.length > 0 && (
                    <section className="Mem_section Mem_plans" aria-labelledby="mem-plans-heading">
                        <div className="Mem_container">
                            <h2 id="mem-plans-heading" className="visually-hidden">
                                Membership plans
                            </h2>
                            <ul className="Mem_plans_grid">
                                {mainPlans.map((plan) => (
                                    <li key={plan._key || plan.title}>
                                        <PlanCard plan={plan} />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </section>
                )}

                {showMembershipPlans && otherOptions.length > 0 && (
                    <section className="Mem_section Mem_options" aria-labelledby="mem-options-heading">
                        <div className="Mem_container">
                            <h2 id="mem-options-heading" className="Mem_section_title">
                                Other options
                            </h2>
                            <ul className="Mem_options_grid">
                                {otherOptions.map((plan) => (
                                    <li key={plan._key || plan.title}>
                                        <OptionCard plan={plan} />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </section>
                )}

                {showMembershipPlans &&
                    policies.map((policy) => (
                        <CancellationPolicy
                            key={policy._key || policy.title}
                            title={policy.title}
                            items={policy.features}
                        />
                    ))}

                {showWeeklyPrivateSessions && wps?.coaches?.length > 0 && (
                    <section className="Mem_section Mem_coaches" aria-labelledby="mem-coaches-heading">
                        <div className="Mem_container">
                            <h2 id="mem-coaches-heading" className="Mem_section_title">
                                {cleanText(wps.heading) || 'Private lessons'}
                            </h2>
                            <ul className="Mem_coaches_grid">
                                {wps.coaches.map((coach, i) => (
                                    <li key={coach._key || i}>
                                        <CoachCard coach={coach} />
                                    </li>
                                ))}
                            </ul>
                            {wps.learnMoreLink && (
                                <div className="Mem_section_cta">
                                    <ExternalLink href={wps.learnMoreLink} className="btn btn--primary btn--lg">
                                        {cleanText(wps.learnMoreButton) || 'Learn more'}
                                    </ExternalLink>
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {showSummerCamp && summerCamp && (
                    <section className="Mem_section Mem_camp" aria-labelledby="mem-camp-heading">
                        <div className="Mem_container">
                            <h2 id="mem-camp-heading" className="Mem_section_title">
                                {cleanText(summerCamp.heading) || 'Summer camp'}
                            </h2>
                            <div className="Mem_camp_layout">
                                {campImg && (
                                    <img
                                        className="Mem_camp_img"
                                        src={campImg}
                                        alt={cleanText(summerCamp.heading) || 'Summer camp'}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                )}
                                <div className="Mem_camp_content">
                                    {summerCamp.features?.length > 0 && (
                                        <ul className="Mem_camp_features">
                                            {summerCamp.features.map((feature, i) => (
                                                <li key={feature._key || i}>
                                                    {imageUrl(feature.icon, 120) && (
                                                        <img src={imageUrl(feature.icon, 120)} alt="" width="48" height="48" />
                                                    )}
                                                    <p>{cleanText(feature.description)}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                    {summerCamp.SubHeading && (
                                        <p className="Mem_camp_sub">{cleanText(summerCamp.SubHeading)}</p>
                                    )}
                                    {summerCamp.registerButtonLink && (
                                        <ExternalLink
                                            href={summerCamp.registerButtonLink}
                                            className="btn btn--primary btn--lg"
                                        >
                                            {cleanText(summerCamp.registerButtonText) || 'Register now'}
                                        </ExternalLink>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {showEventBanner && event && (
                    <section className="Mem_section Mem_event" aria-labelledby="mem-event-heading">
                        <div className="Mem_container">
                            <div
                                className="Mem_event_box"
                                style={eventImg ? { backgroundImage: `url(${eventImg})` } : undefined}
                            >
                                <div className="Mem_event_head">
                                    <h2 id="mem-event-heading">{cleanText(event.eventBannerTitle)}</h2>
                                    {event.eventBannerSubHeading && (
                                        <p className="Mem_event_sub">{cleanText(event.eventBannerSubHeading)}</p>
                                    )}
                                    {eventCards.length > 0 && (
                                        <ul className="Mem_event_chips">
                                            {eventCards.map((text, i) => (
                                                <li key={i}>{text}</li>
                                            ))}
                                        </ul>
                                    )}
                                    {eventButtonText &&
                                        (eventEmail ? (
                                            <a className="btn btn--light btn--lg" href={`mailto:${eventEmail}`}>
                                                {eventButtonText}
                                            </a>
                                        ) : (
                                            <p className="Mem_event_contact">{eventButtonText}</p>
                                        ))}
                                </div>
                                {event.eventBannerFeatures?.length > 0 && (
                                    <div className="Mem_event_panel">
                                        <h3>Camp includes</h3>
                                        <FeatureList features={event.eventBannerFeatures} className="Mem_features--light" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {showCallToAction && cta?.text && (
                    <section className="Mem_section Mem_cta" aria-labelledby="mem-cta-heading">
                        <div className="Mem_container">
                            <div
                                className="Mem_cta_box"
                                style={ctaImg ? { backgroundImage: `url(${ctaImg})` } : undefined}
                            >
                                <h2 id="mem-cta-heading">{cleanText(cta.text)}</h2>
                                {cta.buttonLink && (
                                    <ExternalLink href={cta.buttonLink} className="btn btn--light btn--lg">
                                        {cleanText(cta.buttonText) || 'Sign up now'}
                                    </ExternalLink>
                                )}
                            </div>
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default Memberships;
