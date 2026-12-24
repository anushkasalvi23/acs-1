import { useId } from 'react';
import { ArrowUpRight, Maximize2 } from 'lucide-react';
import { cleanText, imageUrl } from '../utils/content';
import '../css/SummerCampFeature.css';

/**
 * Summer camp flyer, shown as a poster pinned to a squash court's front wall
 * (court-wall surface, red service line, navy tin strip).
 */
const SummerCampFeature = ({ camp }) => {
    const headingId = useId();
    if (!camp?.image?.asset) return null;

    const heading = cleanText(camp.heading) || 'Summer camp';
    const stamp = cleanText(camp.SubHeading);
    const flyer = imageUrl(camp.image, 1600);
    const flyerFull = imageUrl(camp.image, 2400);
    const features = (camp.features || [])
        .map((f) => ({ text: cleanText(f.description), icon: imageUrl(f.icon, 120) }))
        .filter((f) => f.text);

    return (
        <section className="Camp" aria-labelledby={headingId}>
            <div className="Camp_wall" aria-hidden="true" />
            <div className="Camp_inner">
                <div className="Camp_copy">
                    <h2 id={headingId}>{heading}</h2>
                    {features.length > 0 && (
                        <ul className="Camp_features">
                            {features.map((f, i) => (
                                <li key={i}>
                                    {f.icon && <img src={f.icon} alt="" width="40" height="40" />}
                                    <span>{f.text}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="Camp_actions">
                        {camp.registerButtonLink && (
                            <a
                                className="btn btn--primary btn--lg"
                                href={camp.registerButtonLink}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {cleanText(camp.registerButtonText) || 'Register now'}
                                <ArrowUpRight size={18} aria-hidden="true" />
                            </a>
                        )}
                        <a className="Camp_flyerLink" href={flyerFull} target="_blank" rel="noopener noreferrer">
                            <Maximize2 size={16} aria-hidden="true" />
                            View full flyer
                        </a>
                    </div>
                </div>

                <figure className="Camp_poster">
                    <span className="Camp_tape Camp_tape--left" aria-hidden="true" />
                    <span className="Camp_tape Camp_tape--right" aria-hidden="true" />
                    <img src={flyer} alt={`${heading} flyer`} loading="lazy" decoding="async" />
                    {stamp && (
                        <span className="Camp_stamp" aria-hidden="true">
                            {stamp}
                        </span>
                    )}
                </figure>
            </div>
        </section>
    );
};

export default SummerCampFeature;
