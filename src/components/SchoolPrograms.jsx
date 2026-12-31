import { useId } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { urlFor } from '../sanity/sanityClient';
import { cleanText, toParagraphs } from '../utils/content';
import '../css/SchoolPrograms.css';

/** Cropped to the card's 4:3 frame so the hotspot chosen in the Studio is respected. */
const photoUrl = (image) =>
    image?.asset ? urlFor(image).width(800).height(600).fit('crop').auto('format').url() : null;

const SchoolPrograms = ({ content, schools }) => {
    const headingId = useId();
    const intro = toParagraphs(content?.intro);

    return (
        <section className="Schools" aria-labelledby={headingId}>
            <div className="Prog_container">
                <h2 id={headingId} className="Prog_section_title">
                    {cleanText(content?.heading) || 'School Programs at ACS'}
                </h2>
                {intro.map((text, i) => (
                    <p key={i} className="Schools_intro">
                        {text}
                    </p>
                ))}
                <ul className="Schools_grid">
                    {schools.map((school, i) => {
                        const name = cleanText(school.name);
                        const photo = photoUrl(school.image);
                        const description = toParagraphs(school.description);
                        return (
                            <li key={school._key || i}>
                                <article className="Schools_card">
                                    {photo && (
                                        <img src={photo} alt={name} width="800" height="600" loading="lazy" decoding="async" />
                                    )}
                                    <div className="Schools_body">
                                        <h3>{name}</h3>
                                        {description.map((text, j) => (
                                            <p key={j}>{text}</p>
                                        ))}
                                        {school.link && (
                                            <a href={school.link} target="_blank" rel="noopener noreferrer">
                                                Learn more
                                                <span className="visually-hidden"> about {name}</span>
                                                <ArrowUpRight size={16} aria-hidden="true" />
                                            </a>
                                        )}
                                    </div>
                                </article>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
};

export default SchoolPrograms;
