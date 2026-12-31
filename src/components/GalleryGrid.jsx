import { useRef, useState } from 'react';
import { PhotoViewer } from './GalleryCarousel';
import { imageUrl } from '../utils/content';

/** Every photo of an album at once; a click opens the same full-screen viewer as the carousel. */
const GalleryGrid = ({ images = [], label = 'Gallery' }) => {
    const [openIndex, setOpenIndex] = useState(null);
    const thumbRefs = useRef([]);
    const n = images.length;
    const altFor = (i) => `${label}, photo ${i + 1} of ${n}`;

    const closeViewer = () => {
        // Return to the thumbnail of the photo the visitor ended on
        thumbRefs.current[openIndex]?.focus();
        setOpenIndex(null);
    };

    return (
        <>
            <ul className="Gal_grid">
                {images.map((image, i) => (
                    <li key={image._key || i}>
                        <button
                            type="button"
                            className="Gal_thumb"
                            ref={(el) => {
                                thumbRefs.current[i] = el;
                            }}
                            onClick={() => setOpenIndex(i)}
                        >
                            <img src={imageUrl(image, 600)} alt={altFor(i)} loading="lazy" decoding="async" />
                        </button>
                    </li>
                ))}
            </ul>

            {openIndex !== null && (
                <PhotoViewer
                    images={images}
                    index={openIndex}
                    label={label}
                    altFor={altFor}
                    onChange={setOpenIndex}
                    onClose={closeViewer}
                />
            )}
        </>
    );
};

export default GalleryGrid;
