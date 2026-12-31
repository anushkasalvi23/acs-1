import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Maximize2, X } from 'lucide-react';
import { imageUrl } from '../utils/content';
import '../css/GalleryCarousel.css';

/** Signed distance of slide i from the active slide on a loop (e.g. -2 … 2). */
const loopOffset = (i, active, n) => {
    let d = (i - active) % n;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    // With an even count the opposite slide sits on the right
    if (d === -n / 2) d = n / 2;
    return d;
};

const SWIPE_PX = 40;
const VISIBLE = 2; // slides shown on each side of the active one
const RENDER = VISIBLE + 1; // one extra each side so images are ready before they slide in

/** Swipe left/right on an element; returns pointer handlers. */
const useSwipe = (onPrev, onNext) => {
    const start = useRef(null);
    return {
        onPointerDown: (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            start.current = { x: e.clientX, y: e.clientY };
        },
        onPointerUp: (e) => {
            if (!start.current) return;
            const dx = e.clientX - start.current.x;
            const dy = e.clientY - start.current.y;
            start.current = null;
            if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
                e.preventDefault();
                (dx < 0 ? onNext : onPrev)();
            }
        },
        onPointerCancel: () => {
            start.current = null;
        },
    };
};

export const PhotoViewer = ({ images, index, label, altFor, onChange, onClose }) => {
    const dialogRef = useRef(null);
    const n = images.length;
    const prev = useCallback(() => onChange((index - 1 + n) % n), [index, n, onChange]);
    const next = useCallback(() => onChange((index + 1) % n), [index, n, onChange]);
    const swipe = useSwipe(prev, next);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = overflow;
        };
    }, []);

    const onKeyDown = (e) => {
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            prev();
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            next();
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="Viewer"
            aria-label={`${label}: photo viewer`}
            onClose={onClose}
            onKeyDown={onKeyDown}
            onClick={(e) => {
                // A click on the dim backdrop (the dialog itself) closes it
                if (e.target === dialogRef.current) dialogRef.current.close();
            }}
        >
            <div className="Viewer_bar">
                <p className="Viewer_count" aria-live="polite">
                    {index + 1} / {n}
                </p>
                <button
                    type="button"
                    className="Viewer_btn"
                    onClick={() => dialogRef.current.close()}
                    aria-label="Close photo viewer"
                    autoFocus
                >
                    <X aria-hidden="true" />
                </button>
            </div>

            <figure className="Viewer_stage" {...swipe}>
                <img
                    key={images[index]._key || index}
                    src={imageUrl(images[index], 2000)}
                    alt={altFor(index)}
                    draggable="false"
                />
            </figure>

            {n > 1 && (
                <>
                    <button type="button" className="Viewer_btn Viewer_nav Viewer_nav--prev" onClick={prev} aria-label="Previous photo">
                        <ArrowLeft aria-hidden="true" />
                    </button>
                    <button type="button" className="Viewer_btn Viewer_nav Viewer_nav--next" onClick={next} aria-label="Next photo">
                        <ArrowRight aria-hidden="true" />
                    </button>
                </>
            )}
        </dialog>
    );
};

/**
 * Cover-flow style photo carousel: the active photo sits large in the centre,
 * neighbours stack behind it on both sides. Loops, and works with buttons,
 * arrow keys, swipe, or a click on a side photo. Expand opens a full-screen viewer.
 * Give it a `key` per album so a new album starts at its first photo.
 */
const GalleryCarousel = ({ images = [], label = 'Gallery' }) => {
    const id = useId();
    const [active, setActive] = useState(0);
    const [viewerOpen, setViewerOpen] = useState(false);
    const expandRef = useRef(null);
    const n = images.length;

    const prev = useCallback(() => setActive((a) => (a - 1 + n) % n), [n]);
    const next = useCallback(() => setActive((a) => (a + 1) % n), [n]);
    const swipe = useSwipe(prev, next);
    const altFor = (i) => `${label}, photo ${i + 1} of ${n}`;

    if (!n) return null;

    const onKeyDown = (e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            prev();
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            next();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            setViewerOpen(true);
        }
    };

    const closeViewer = () => {
        setViewerOpen(false);
        expandRef.current?.focus();
    };

    return (
        <div className="Carousel">
            <div
                id={id}
                className="Carousel_stage"
                role="region"
                aria-roledescription="carousel"
                aria-label={`${label} photos`}
                tabIndex={0}
                onKeyDown={onKeyDown}
                {...swipe}
            >
                {images.map((image, i) => {
                    const offset = loopOffset(i, active, n);
                    const distance = Math.abs(offset);
                    const isActive = offset === 0;
                    const shown = distance <= VISIBLE;
                    return (
                        <div
                            key={image._key || i}
                            className={`Carousel_slide${isActive ? ' is-active' : ''}`}
                            style={{ '--offset': offset, '--distance': distance, zIndex: 10 - distance }}
                            aria-hidden={!isActive}
                            data-hidden={!shown || undefined}
                            onClick={() => {
                                if (isActive) setViewerOpen(true);
                                else if (shown) setActive(i);
                            }}
                        >
                            {distance <= RENDER && (
                                <img
                                    src={imageUrl(image, 900)}
                                    alt={isActive ? altFor(i) : ''}
                                    draggable="false"
                                    decoding="async"
                                    loading={distance <= VISIBLE ? 'eager' : 'lazy'}
                                />
                            )}
                        </div>
                    );
                })}

                <button
                    ref={expandRef}
                    type="button"
                    className="Carousel_expand"
                    onClick={() => setViewerOpen(true)}
                    aria-label={`View ${altFor(active)} full screen`}
                >
                    <Maximize2 aria-hidden="true" />
                </button>
            </div>

            {n > 1 && (
                <div className="Carousel_controls">
                    <button type="button" className="Carousel_arrow" onClick={prev} aria-controls={id} aria-label="Previous photo">
                        <ArrowLeft aria-hidden="true" />
                    </button>
                    <p className="Carousel_count" aria-live="polite">
                        <span className="visually-hidden">Photo </span>
                        {active + 1} <span aria-hidden="true">/</span>
                        <span className="visually-hidden"> of </span> {n}
                    </p>
                    <button type="button" className="Carousel_arrow" onClick={next} aria-controls={id} aria-label="Next photo">
                        <ArrowRight aria-hidden="true" />
                    </button>
                </div>
            )}

            {viewerOpen && (
                <PhotoViewer
                    images={images}
                    index={active}
                    label={label}
                    altFor={altFor}
                    onChange={setActive}
                    onClose={closeViewer}
                />
            )}
        </div>
    );
};

export default GalleryCarousel;
