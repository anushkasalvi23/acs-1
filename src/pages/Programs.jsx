import React, { useState, useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import '../css/Staff.css';
import '../css/Membership.css';
import ellipse from '../assets/Staff/Ellipse.png';
import client, { urlFor } from '../sanity/sanityClient';
import Loading from '../components/Loading';
import { Link } from 'react-router-dom';
import icon from '../assets/Home/Icon.png';
import useBannerTitleContrast from '../hooks/useBannerTitleContrast';

const Staff = () => {
    const [pageData, setPageData] = useState(null);
    const [staffBanner, setStaffBanner] = useState(null);
    const [selectedTab, setSelectedTab] = useState(null); // null = use the default below
    const bannerImage = staffBanner || pageData?.banner?.backgroundImage;
    const bannerRef = useRef(null);
    const bannerTitleRef = useRef(null);
    const isBannerLight = useBannerTitleContrast(bannerRef, bannerTitleRef, bannerImage ? urlFor(bannerImage).url() : null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const result = await client.fetch('*[_type == "membershipsPage"][0]');
                setPageData(result);
            } catch (error) {
                console.error('Error fetching data from Sanity:', error);
            }
        };

        fetchData();

        const subscription = client.listen(`*[_type == "membershipsPage"]`).subscribe((update) => {
            if (update.result) {
                setPageData(update.result);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    // Programs banner is managed in Sanity under the Staff page
    useEffect(() => {
        const fetchBanner = async () => {
            try {
                const result = await client.fetch('*[_type == "staffPage"][0].banner.backgroundImage');
                setStaffBanner(result);
            } catch (error) {
                console.error('Error fetching data from Sanity:', error);
            }
        };

        fetchBanner();

        const subscription = client.listen(`*[_type == "staffPage"]`).subscribe((update) => {
            if (update.result) {
                setStaffBanner(update.result.banner?.backgroundImage);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    if (!pageData) return <Loading />;

    // Default to Junior; fall back to Adult if Junior is switched off in Sanity.
    // A tab the visitor clicked wins, as long as that section is still enabled.
    const defaultTab = pageData.showJuniorProgramming ? 'junior' : 'adult';
    const clickedTabEnabled =
        (selectedTab === 'adult' && pageData.showAdultProgramming) ||
        (selectedTab === 'junior' && pageData.showJuniorProgramming);
    const activeTab = clickedTabEnabled ? selectedTab : defaultTab;

    return (
        <div className='staffPage'>
            <div
                className="StaffPage_banner"
                ref={bannerRef}
                style={{
                    backgroundImage: bannerImage ? `url(${urlFor(bannerImage).url()})` : 'none',
                    backgroundPosition: 'center 25%'
                }}
            >
                <Navbar />
                <div ref={bannerTitleRef} className={`StaffPage_banner_heading ${isBannerLight ? 'banner-title--on-light' : ''}`}>
                    <h1>OUR TEAM</h1>
                </div>
            </div>

            {/* Toggle Buttons */}
            <div className="program_toggle_buttons" style={{ textAlign: 'center', margin: '2rem 0' }}>
                {pageData.showAdultProgramming && (
                    <button
                        onClick={() => setSelectedTab('adult')}
                        className={`program_btn ${activeTab === 'adult' ? 'active' : ''}`}
                    >
                        Adult Programming
                    </button>
                )}
                {pageData.showJuniorProgramming && (
                    <button
                        onClick={() => setSelectedTab('junior')}
                        className={`program_btn ${activeTab === 'junior' ? 'active' : ''}`}
                    >
                        Junior Programming
                    </button>
                )}
            </div>

            {/* Adult Programming Section */}
            {activeTab === 'adult' && pageData.showAdultProgramming && (
                <div className="membershipPage_ap">
                    <div className="membershipPage_ap_heading">
                        <h1>{pageData.adultProgramming.heading}</h1>
                    </div>
                    <div className="membershipPage_ap_cards">
                        {pageData?.adultProgramming.programs.map((program, index) => (
                            <div key={index} className="membershipPage_ap_cards_card">
                                <div className="membershipPage_ap_cards_img program-card-img">
                                    <img src={urlFor(program.image).url()} alt={program.title} />
                                </div>
                                <div className="membershipPage_ap_cards_title">
                                    <h3>{program.title}</h3>
                                </div>
                                {program.price && (
                                    <div className="membershipPage_ap_cards_prices">
                                        <div className="membershipPage_ap_cards_prices_priceBox">
                                            {program.price}
                                        </div>
                                    </div>
                                )}
                                <div className="membershipPage_ap_cards_list">
                                    {program?.details?.map((detail, i) => (
                                        <li key={i}>{detail}</li>
                                    ))}
                                </div>
                                <div className="membershipPage_ap_cards_button">
                                    <Link to={program.link}>
                                        <p>Register
                                        <img style={{ marginLeft: '0.5rem' }} src={icon} alt="" />
                                        </p>
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Junior Programming Section */}
            {activeTab === 'junior' && pageData.showJuniorProgramming && (
                <>
                <div className="membershipPage_jp">
                    <div className="membershipPage_jp_heading">
                        <h1>{pageData.juniorProgramming.heading}</h1>
                    </div>
                    <div className="membershipPage_jp_cards">
                        {pageData.juniorProgramming.programs.map((program, index) => (
                            <div key={index} className="membershipPage_jp_cards_card">
                                <div className="membershipPage_jp_cards_img">
                                    <img src={urlFor(program.image).url()} alt={program.title} />
                                </div>
                                <div className="membershipPage_jp_cards_title">
                                    <h3>{program.title}</h3>
                                </div>
                                <div className="membershipPage_jp_cards_list">
                                    <li>{program.description}</li>
                                </div>
                                <div className="membershipPage_jp_cards_button">
                                    <Link to={program.link}>
                                        <p>{program.buttonText}</p>
                                        <img src={icon} alt="" />
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Summer Camp flyer - managed in Sanity under Membership > Summer Camp */}
                {pageData.showSummerCamp && pageData.summerCamp?.image && (
                    <div className="membershipPage_Sc">
                        {pageData.summerCamp.heading && (
                            <div className="membershipPage_Sc_heading">
                                <h1>{pageData.summerCamp.heading}</h1>
                            </div>
                        )}
                        <div className="membershipPage_Sc_content">
                            <div className="membershipPage_Sc_content_img">
                                <img src={urlFor(pageData.summerCamp.image).url()} alt={pageData.summerCamp.heading || 'Summer Camp'} />
                            </div>
                            <div className="membershipPage_Sc_content_list">
                                {pageData.summerCamp.features?.map((feature, index) => (
                                    <div key={index} className="membershipPage_Sc_content_list_item">
                                        {feature.icon && <img src={urlFor(feature.icon).url()} alt="" />}
                                        <p>{feature.description}</p>
                                    </div>
                                ))}
                                {pageData.summerCamp.SubHeading && <h2>{pageData.summerCamp.SubHeading}</h2>}
                                {pageData.summerCamp.registerButtonLink && (
                                    <a href={pageData.summerCamp.registerButtonLink} target="_blank" rel="noreferrer">
                                        <button>{pageData.summerCamp.registerButtonText || 'Register Now'}</button>
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                )}
                </>
            )}

            <Footer />
        </div>
    );
};

export default Staff;
