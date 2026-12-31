import { useEffect, useId, useRef, useState } from 'react';

/**
 * Shows the first few lines of one or more paragraphs with a "Read more" toggle.
 * The toggle only appears when the text is actually longer than the clamp.
 */
const ClampText = ({ paragraphs = [], lines = 5, className = '' }) => {
    const id = useId();
    const boxRef = useRef(null);
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);

    useEffect(() => {
        const box = boxRef.current;
        if (!box) return undefined;
        const measure = () => {
            if (expanded) return;
            setOverflowing(box.scrollHeight > box.clientHeight + 2);
        };
        measure();
        const observer = 'ResizeObserver' in window ? new ResizeObserver(measure) : null;
        observer?.observe(box);
        return () => observer?.disconnect();
    }, [expanded, paragraphs]);

    if (!paragraphs.length) return null;

    const clamped = !expanded;

    return (
        <div className={`Clamp ${className}`}>
            <div
                id={id}
                ref={boxRef}
                className={`Clamp_box${clamped ? ' is-clamped' : ''}${clamped && overflowing ? ' has-more' : ''}`}
                style={{ '--clamp-lines': lines }}
            >
                {paragraphs.map((text, i) => (
                    <p key={i}>{text}</p>
                ))}
            </div>
            {(overflowing || expanded) && (
                <button
                    type="button"
                    className="Clamp_toggle"
                    aria-expanded={expanded}
                    aria-controls={id}
                    onClick={() => setExpanded((value) => !value)}
                >
                    {expanded ? 'Show less' : 'Read more'}
                </button>
            )}
        </div>
    );
};

export default ClampText;
