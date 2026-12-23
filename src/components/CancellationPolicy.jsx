import { useId, useMemo, useState } from 'react';
import { CalendarClock, ChevronDown } from 'lucide-react';
import { cleanText, splitEmails } from '../utils/content';
import '../css/CancellationPolicy.css';

const UNIT = {
    hour: 'hours', hours: 'hours', hr: 'hours', hrs: 'hours',
    day: 'days', days: 'days',
    week: 'weeks', weeks: 'weeks',
};

// "Clinics: Two weeks (14 days) advance notice…" → { label, body, notice }
const parseRule = (raw) => {
    const text = cleanText(raw);
    const colon = text.indexOf(':');
    const hasLabel = colon > 0 && colon < 60;
    const label = hasLabel ? text.slice(0, colon).trim() : '';
    const body = hasLabel ? text.slice(colon + 1).trim() : text;
    const match = body.match(/(\d+)\s*(hours?|hrs?|days?|weeks?)\b/i);
    const notice = match
        ? { value: match[1], unit: UNIT[match[2].toLowerCase()] || match[2].toLowerCase() }
        : null;
    if (notice && notice.value === '1') notice.unit = notice.unit.replace(/s$/, '');
    return { label, body, notice };
};

const RichText = ({ text }) =>
    splitEmails(text).map((part, i) =>
        part.email ? (
            <a key={i} href={`mailto:${part.text}`}>
                {part.text}
            </a>
        ) : (
            <span key={i}>{part.text}</span>
        )
    );

const CancellationPolicy = ({ title, items = [] }) => {
    const baseId = useId();
    const { rules, notes } = useMemo(() => {
        const parsed = items.map(parseRule).filter((r) => r.body);
        return {
            rules: parsed.filter((r) => r.label),
            notes: parsed.filter((r) => !r.label),
        };
    }, [items]);
    const [open, setOpen] = useState(() => new Set());

    if (!rules.length && !notes.length) return null;

    const allOpen = rules.length > 0 && open.size === rules.length;
    const toggleAll = () => setOpen(allOpen ? new Set() : new Set(rules.map((_, i) => i)));
    const setRule = (index, isOpen) =>
        setOpen((prev) => {
            const next = new Set(prev);
            if (isOpen) next.add(index);
            else next.delete(index);
            return next;
        });

    const headingId = `${baseId}-heading`;

    return (
        <section className="Policy" aria-labelledby={headingId}>
            <div className="Policy_inner">
                <div className="Policy_aside">
                    <span className="Policy_icon" aria-hidden="true">
                        <CalendarClock size={26} strokeWidth={1.75} />
                    </span>
                    <h2 id={headingId}>{cleanText(title) || 'Cancellation Policy'}</h2>
                    {notes.map((note, i) => (
                        <p key={i} className="Policy_note">
                            <RichText text={note.body} />
                        </p>
                    ))}
                    {rules.length > 1 && (
                        <button type="button" className="Policy_toggleAll" onClick={toggleAll} aria-expanded={allOpen}>
                            {allOpen ? 'Collapse all' : 'Expand all'}
                        </button>
                    )}
                </div>

                <ol className="Policy_list">
                    {rules.map((rule, index) => (
                        <li key={index} className="Policy_item">
                            <details
                                open={open.has(index)}
                                onToggle={(event) => setRule(index, event.currentTarget.open)}
                            >
                                <summary>
                                    <span className={`Policy_notice${rule.notice ? '' : ' Policy_notice--empty'}`}>
                                        {rule.notice && (
                                            <>
                                                <span className="Policy_notice_value">{rule.notice.value}</span>
                                                <span className="Policy_notice_unit">{rule.notice.unit}</span>
                                            </>
                                        )}
                                    </span>
                                    <span className="Policy_label">{rule.label}</span>
                                    <ChevronDown className="Policy_chevron" size={20} aria-hidden="true" />
                                </summary>
                                <p className="Policy_body">
                                    <RichText text={rule.body} />
                                </p>
                            </details>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
};

export default CancellationPolicy;
