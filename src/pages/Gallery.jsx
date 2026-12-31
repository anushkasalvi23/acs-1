import { useCallback, useEffect, useRef, useState } from 'react';
import { GalleryHorizontal, LayoutGrid } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Loading from '../components/Loading';
import GalleryCarousel from '../components/GalleryCarousel';
import GalleryGrid from '../components/GalleryGrid';
import client from '../sanity/sanityClient';
import useBannerTitleContrast from '../hooks/useBannerTitleContrast';
import { cleanText, imageUrl } from '../utils/content';
import '../css/Gallery.css';

const QUERY = `*[_type == "galleryPage"][0]{
  bannerHeading, bannerImage, gallerySectionVisibility,
  gallery[]{ _key, galleryHeading, cardVisibility, galleryImage }
}`;

const VIEWS = [
    { key: 'carousel', label: 'One by one', Icon: GalleryHorizontal },
    { key: 'grid', label: 'Grid', Icon: LayoutGrid },
];

const Gallery = () => {
    const [pageData, setPageData] = useState(null);
    const [error, setError] = useState(false);
    const [selectedKey, setSelectedKey] = useState(null);
    const [view, setView] = useState('carousel'); // stays as picked while switching albums
    const tabRefs = useRef({});
    const bannerRef = useRef(null);
    const bannerTitleRef = useRef(null);

    const bannerUrl = imageUrl(pageData?.bannerImage, 1920);
    const isBannerLight = useBannerTitleContrast(bannerRef, bannerTitleRef, bannerUrl);

    const load = useCallback(async () => {
        try {
            const result = await client.fetch(QUERY);
            if (!result) throw new Error('Gallery content not found');
            setPageData(result);
            setError(false);
        } catch (err) {
            console.error('Could not load the gallery page:', err);
            setError(true);
        }
    }, []);

    useEffect(() => {
        load();
        const subscription = client.listen('*[_type == "galleryPage"]').subscribe({
            next: (event) => {
                if (event.type === 'mutation') load();
            },
            error: (err) => console.error('Gallery live updates stopped:', err),
        });
        return () => subscription.unsubscribe();
    }, [load]);

    if (error && !pageData) {
        return (
            <div className="galleryPage">
                <Navbar />
                <div className="Gal_state" role="alert">
                    <p>We couldn’t load the gallery. Check your connection and try again.</p>
                    <button type="button" className="btn btn--primary" onClick={load}>
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    if (!pageData) return <Loading />;

    // Albums switched off, or with no photos, are skipped
    const albums = (pageData.gallery || [])
        .filter((album) => album.cardVisibility !== false)
        .map((album, i) => ({
            key: album._key || String(i),
            title: cleanText(album.galleryHeading) || `Album ${i + 1}`,
            images: (album.galleryImage || []).filter((image) => image?.asset),
        }))
        .filter((album) => album.images.length > 0);

    const showGallery = pageData.gallerySectionVisibility && albums.length > 0;
    const activeAlbum = albums.find((a) => a.key === selectedKey) || albums[0];

    const selectAlbum = (key, focus = false) => {
        setSelectedKey(key);
        if (focus) tabRefs.current[key]?.focus();
        tabRefs.current[key]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    };

    const onTabKeyDown = (event) => {
        const index = albums.findIndex((a) => a.key === activeAlbum.key);
        let next = null;
        if (event.key === 'ArrowRight') next = albums[(index + 1) % albums.length];
        if (event.key === 'ArrowLeft') next = albums[(index - 1 + albums.length) % albums.length];
        if (event.key === 'Home') next = albums[0];
        if (event.key === 'End') next = albums[albums.length - 1];
        if (next) {
            event.preventDefault();
            selectAlbum(next.key, true);
        }
    };

    const showTabs = albums.length > 1;

    return (
        <div className="galleryPage">
            <header
                className="Gal_banner"
                ref={bannerRef}
                style={bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined}
            >
                <Navbar />
                <div
                    ref={bannerTitleRef}
                    className={`Gal_banner_heading ${isBannerLight ? 'banner-title--on-light' : ''}`}
                >
                    <h1>{cleanText(pageData.bannerHeading) || 'Gallery'}</h1>
                </div>
            </header>

            <main>
                {showGallery ? (
                    <section className="Gal_section" aria-labelledby="gal-album-heading">
                        <div className="Gal_container">
                            {showTabs && (
                                <div className="Gal_tabs_wrap">
                                    <div className="Gal_tabs" role="tablist" aria-label="Photo albums">
                                        {albums.map((album) => {
                                            const selected = album.key === activeAlbum.key;
                                            return (
                                                <button
                                                    key={album.key}
                                                    ref={(el) => {
                                                        tabRefs.current[album.key] = el;
                                                    }}
                                                    type="button"
                                                    role="tab"
                                                    id={`gal-tab-${album.key}`}
                                                    aria-selected={selected}
                                                    aria-controls="gal-panel"
                                                    tabIndex={selected ? 0 : -1}
                                                    className={`Gal_tab${selected ? ' is-selected' : ''}`}
                                                    onClick={() => selectAlbum(album.key)}
                                                    onKeyDown={onTabKeyDown}
                                                >
                                                    {album.title}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                        </div>

                        <div
                            id="gal-panel"
                            role={showTabs ? 'tabpanel' : undefined}
                            aria-labelledby={showTabs ? `gal-tab-${activeAlbum.key}` : undefined}
                            className="Gal_panel"
                        >
                            <div className="Gal_container Gal_album_head">
                                <h2 id="gal-album-heading">{activeAlbum.title}</h2>
                                <p>
                                    {activeAlbum.images.length} photo{activeAlbum.images.length === 1 ? '' : 's'}
                                </p>
                            </div>

                            <div className="Gal_views" role="group" aria-label="Photo layout">
                                {VIEWS.map(({ key, label, Icon }) => (
                                    <button
                                        key={key}
                                        type="button"
                                        className={`Gal_view${view === key ? ' is-selected' : ''}`}
                                        aria-pressed={view === key}
                                        onClick={() => setView(key)}
                                    >
                                        <Icon size={18} aria-hidden="true" />
                                        {label}
                                    </button>
                                ))}
                            </div>

                            {view === 'grid' ? (
                                <div className="Gal_container">
                                    <GalleryGrid key={activeAlbum.key} images={activeAlbum.images} label={activeAlbum.title} />
                                </div>
                            ) : (
                                <GalleryCarousel
                                    key={activeAlbum.key}
                                    images={activeAlbum.images}
                                    label={activeAlbum.title}
                                />
                            )}
                        </div>
                    </section>
                ) : (
                    <section className="Gal_section" aria-labelledby="gal-empty-heading">
                        <div className="Gal_container">
                            <div className="Gal_empty">
                                <h2 id="gal-empty-heading">New photos are on their way.</h2>
                                <p>Check back soon for pictures from the club.</p>
                            </div>
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default Gallery;
