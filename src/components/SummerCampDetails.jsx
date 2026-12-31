import { useId } from 'react';
import { urlFor } from '../sanity/sanityClient';
import { cleanText, formatMoney } from '../utils/content';
import '../css/SummerCampDetails.css';

const weeksOf = (camp) => (camp?.weeks || []).filter((w) => w?.dates);
const optionsOf = (camp) => (camp?.options || []).filter((o) => o?.name);
const photosOf = (camp) => (camp?.photos || []).filter((p) => p?.asset);

export const hasCampDetails = (camp) =>
    Boolean(weeksOf(camp).length || optionsOf(camp).length || photosOf(camp).length);

/** Summer camp schedule, prices and photos, shown under the flyer. */
const SummerCampDetails = ({ camp }) => {
    const headingId = useId();
    const weeks = weeksOf(camp);
    const options = optionsOf(camp);
    const photos = photosOf(camp);
    const dates = cleanText(camp.campDates);

    return (
        <section className="CampInfo" aria-labelledby={headingId}>
            <div className="Prog_container">
                <h2 id={headingId} className="Prog_section_title">
                    Camp schedule
                </h2>
                {dates && <p className="CampInfo_dates">{dates}</p>}

                {weeks.length > 0 && (
                    <ul className="CampInfo_weeks">
                        {weeks.map((week, i) => (
                            <li key={week._key || i}>
                                <strong>{cleanText(week.dates)}</strong>
                                {week.note && <span>{cleanText(week.note)}</span>}
                            </li>
                        ))}
                    </ul>
                )}

                {options.length > 0 && (
                    <ul className="CampInfo_options">
                        {options.map((option, i) => (
                            <li key={option._key || i}>
                                <h3>{cleanText(option.name)}</h3>
                                {option.hours && <p>{cleanText(option.hours)}</p>}
                                <dl>
                                    {option.memberPrice && (
                                        <div>
                                            <dt>Members</dt>
                                            <dd>{formatMoney(option.memberPrice)}</dd>
                                        </div>
                                    )}
                                    {option.nonMemberPrice && (
                                        <div>
                                            <dt>Non-members</dt>
                                            <dd>{formatMoney(option.nonMemberPrice)}</dd>
                                        </div>
                                    )}
                                </dl>
                            </li>
                        ))}
                    </ul>
                )}

                {photos.length > 0 && (
                    <ul className="CampInfo_photos">
                        {photos.map((photo, i) => (
                            <li key={photo._key || i}>
                                <img
                                    src={urlFor(photo).width(800).height(533).fit('crop').auto('format').url()}
                                    alt={`Summer camp photo ${i + 1}`}
                                    width="800"
                                    height="533"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
};

export default SummerCampDetails;
