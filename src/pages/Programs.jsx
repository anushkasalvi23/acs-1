import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import ClampText from '../components/ClampText';
import SummerCampFeature from '../components/SummerCampFeature';
import SummerCampDetails, { hasCampDetails } from '../components/SummerCampDetails';
import SchoolPrograms from '../components/SchoolPrograms';
import client from '../sanity/sanityClient';
import useBannerTitleContrast from '../hooks/useBannerTitleContrast';
import { cleanText, imageUrl, toParagraphs } from '../utils/content';
import '../css/Programs.css';

const QUERY = `{
  "page": *[_type == "membershipsPage"][0]{
    programsBanner,
    showAdultProgramming, adultProgramming,
    showJuniorProgramming, juniorProgramming,
    showSchoolPrograms, schoolPrograms,
    showSummerCamp, summerCamp,
    callToAction
  },
  "staffBanner": *[_type == "staffPage"][0].banner.backgroundImage
}`;

const SCHEDULE_URL = 'https://atlantacommunitysquash.playbypoint.com/programs?facility_id=781';

const TABS = [
    { key: 'adult', label: 'Adult Programming', show: 'showAdultProgramming', data: 'adultProgramming' },
    { key: 'junior', label: 'Junior Programming', show: 'showJuniorProgramming', data: 'juniorProgramming' },
];

const ProgramCard = ({ program }) => {
    const title = cleanText(program.title);
    const img = imageUrl(program.image, 900);
    const paragraphs = toParagraphs(program.details?.length ? program.details : program.description);
    const price = cleanText(program.price);
    const buttonText = cleanText(program.buttonText) || 'Register';

    return (
        <article className="Prog_card">
            <div className="Prog_card_media">
                {img && <img src={img} alt="" loading="lazy" decoding="async" />}
            </div>
            <div className="Prog_card_body">
                <h3 className="Prog_card_title">{title}</h3>
                {price && <p className="Prog_card_price">{price}</p>}
                <ClampText paragraphs={paragraphs} lines={18} className="Prog_card_text" />
                {program.link && (
                    <a className="Prog_card_button" href={program.link} target="_blank" rel="noopener noreferrer">
                        {buttonText}
                        <span className="visually-hidden"> for {title}</span>
                    </a>
                )}
            </div>
        </article>
    );
};

const Programs = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState(false);
    const [selectedTab, setSelectedTab] = useState(() => {
        const hash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
        return TABS.some((t) => t.key === hash) ? hash : null;
    });
    const tabRefs = useRef({});
    const bannerRef = useRef(null);
    const bannerTitleRef = useRef(null);

    const page = data?.page;
    const bannerSource = page?.programsBanner?.backgroundImage?.asset
        ? page.programsBanner.backgroundImage
        : data?.staffBanner;
    const bannerUrl = imageUrl(bannerSource, 1920);
    const isBannerLight = useBannerTitleContrast(bannerRef, bannerTitleRef, bannerUrl);

    const load = useCallback(async () => {
        try {
            const result = await client.fetch(QUERY);
            if (!result?.page) throw new Error('Programs content not found');
            setData(result);
            setError(false);
        } catch (err) {
            console.error('Could not load the programs page:', err);
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
        const subscription = client.listen(`*[_type in ["membershipsPage", "staffPage"]]`).subscribe({
            next: (event) => {
                if (event.type === 'mutation') load();
            },
            error: (err) => console.error('Programs live updates stopped:', err),
        });
        return () => subscription.unsubscribe();
    }, [load]);

    if (error && !data) {
        return (
            <div className="programsPage">
                <Navbar />
                <div className="Prog_state" role="alert">
                    <p>We couldn’t load the programs. Check your connection and try again.</p>
                    <button type="button" className="btn btn--primary" onClick={load}>
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    if (!data) return <Loading />;

    const enabledTabs = TABS.filter((t) => page[t.show] && page[t.data]?.programs?.length > 0);
    // Default to Junior, then Adult; a tab the visitor picked wins while it stays enabled
    const activeTab =
        enabledTabs.find((t) => t.key === selectedTab) ||
        enabledTabs.find((t) => t.key === 'junior') ||
        enabledTabs[0];
    const showCamp = page.showSummerCamp && page.summerCamp?.image?.asset;
    const showCampDetails = page.showSummerCamp && hasCampDetails(page.summerCamp);
    const schools = page.showSchoolPrograms === false ? [] : (page.schoolPrograms?.schools || []).filter((s) => s?.name);
    const isEmpty = !activeTab && !showCamp && !showCampDetails && !schools.length;
    const scheduleUrl = page.callToAction?.buttonLink || SCHEDULE_URL;

    const selectTab = (key, focus = false) => {
        setSelectedTab(key);
        window.history.replaceState(null, '', `#${key}`);
        if (focus) tabRefs.current[key]?.focus();
    };

    const onTabKeyDown = (event) => {
        const index = enabledTabs.findIndex((t) => t.key === activeTab.key);
        let next = null;
        if (event.key === 'ArrowRight') next = enabledTabs[(index + 1) % enabledTabs.length];
        if (event.key === 'ArrowLeft') next = enabledTabs[(index - 1 + enabledTabs.length) % enabledTabs.length];
        if (event.key === 'Home') next = enabledTabs[0];
        if (event.key === 'End') next = enabledTabs[enabledTabs.length - 1];
        if (next) {
            event.preventDefault();
            selectTab(next.key, true);
        }
    };

    const section = activeTab ? page[activeTab.data] : null;
    const sectionHeading = section ? cleanText(section.heading) || activeTab.label : '';
    const showTabs = enabledTabs.length > 1;

    return (
        <div className="programsPage">
            <header
                className="Prog_banner"
                ref={bannerRef}
                style={bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined}
            >
                <Navbar />
                <div
                    ref={bannerTitleRef}
                    className={`Prog_banner_heading ${isBannerLight ? 'banner-title--on-light' : ''}`}
                >
                    <h1>{cleanText(page.programsBanner?.heading) || 'Programs'}</h1>
                </div>
            </header>

            <main>
                {isEmpty && (
                    <section className="Prog_section Prog_empty" aria-labelledby="prog-empty-heading">
                        <div className="Prog_container">
                            <div className="Prog_empty_box">
                                <h2 id="prog-empty-heading">New programs are coming soon.</h2>
                                <p>See the full schedule on PlayByPoint.</p>
                                <a
                                    className="btn btn--primary btn--lg"
                                    href={scheduleUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    View the schedule
                                </a>
                            </div>
                        </div>
                    </section>
                )}

                {activeTab && (
                    <section className="Prog_section Prog_programs" aria-labelledby={`prog-${activeTab.key}-heading`}>
                        <div className="Prog_container">
                            {showTabs && (
                                <div className="Prog_tabs" role="tablist" aria-label="Program type">
                                    {enabledTabs.map((tab) => {
                                        const selected = tab.key === activeTab.key;
                                        return (
                                            <button
                                                key={tab.key}
                                                ref={(el) => {
                                                    tabRefs.current[tab.key] = el;
                                                }}
                                                type="button"
                                                role="tab"
                                                id={`prog-tab-${tab.key}`}
                                                aria-selected={selected}
                                                aria-controls={`prog-panel-${tab.key}`}
                                                tabIndex={selected ? 0 : -1}
                                                className={`Prog_tab${selected ? ' is-selected' : ''}`}
                                                onClick={() => selectTab(tab.key)}
                                                onKeyDown={onTabKeyDown}
                                            >
                                                {tab.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            <div
                                id={`prog-panel-${activeTab.key}`}
                                role={showTabs ? 'tabpanel' : undefined}
                                aria-labelledby={showTabs ? `prog-tab-${activeTab.key}` : undefined}
                                className="Prog_panel"
                            >
                                <h2
                                    id={`prog-${activeTab.key}-heading`}
                                    className={showTabs ? 'visually-hidden' : 'Prog_section_title'}
                                >
                                    {sectionHeading}
                                </h2>
                                <ul className="Prog_grid">
                                    {section.programs.map((program, i) => (
                                        <li key={program._key || i}>
                                            <ProgramCard program={program} />
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </section>
                )}

                {schools.length > 0 && <SchoolPrograms content={page.schoolPrograms} schools={schools} />}

                {showCamp && <SummerCampFeature camp={page.summerCamp} />}
                {showCampDetails && <SummerCampDetails camp={page.summerCamp} />}
            </main>

            <Footer />
        </div>
    );
};

export default Programs;
