import React from 'react';
import { ArrowRight } from 'lucide-react';
import { StageMetadata } from '../data/bouquets';

interface LetterOverlayProps {
  stage: number;
  introProgress: number;
  stageMeta: StageMetadata;
  onAdvance: () => void;
  onShake: () => void;
  onSendThisLetter: (bouquetIdx: number) => void;
}

export const LetterOverlay: React.FC<LetterOverlayProps> = ({
  stage,
  introProgress,
  stageMeta,
  onAdvance,
  onShake,
  onSendThisLetter,
}) => {
  if (stage === 0) {
    const wordmarkOpacity = Math.max(0, 1 - introProgress * 2.4);
    return (
      <section className="prelude-stage" aria-label="Envoi Opening">
        <button
          type="button"
          className="scroll-target-cue"
          style={{ opacity: wordmarkOpacity }}
          onClick={onAdvance}
          aria-label="Scroll or click to gather petals into a rose"
        >
          <span className="cue-dot" />
          <span className="cue-ring" />
        </button>

        <div className="prelude-brand-block" style={{ opacity: wordmarkOpacity }}>
          <h1 className="prelude-wordmark">
            en<em>voi</em>
            <span className="crimson-dot">.</span>
          </h1>
          <p className="prelude-caption">
            SCROLL TO GATHER PETALS INTO THE ROSE &nbsp;·&nbsp; {Math.round(introProgress * 100)}%
          </p>
        </div>
      </section>
    );
  }

  if (stage === 1) {
    return (
      <section className="ranunculus-stage" aria-label="Crimson Velvet Rose">
        <button
          type="button"
          className="ranunculus-center-cue"
          onClick={onAdvance}
          aria-label="Dive through the crimson rose"
        >
          <span className="cue-ring-light" />
        </button>
        <p className="ranunculus-hint">Scroll or click the rose to dive through</p>
      </section>
    );
  }

  if (stage === 2) {
    return (
      <section className="dive-stage" aria-live="polite">
        <p className="dive-caption">THROUGH THE CORE</p>
        <button type="button" className="bare-link-light" onClick={onAdvance}>
          <span>Enter Letter N° 01</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </section>
    );
  }

  if (stage >= 3 && stage <= 8 && stageMeta.bouquet) {
    const b = stageMeta.bouquet;
    const bouquetIndex = stage - 3;

    return (
      <section
        className="bouquet-editorial-grid"
        aria-labelledby={`bouquet-headline-${b.id}`}
      >
        {/* Giant faint serif italic watermark behind the center bouquet */}
        <div className="bouquet-watermark" aria-hidden="true">
          {b.watermarkWord}
        </div>

        {/* Left Editorial Column */}
        <div className="editorial-left">
          <div className="chapter-kicker">
            <span>N° {b.numeral}</span>
            <span className="kicker-rule" />
            <span>{b.chapterTag}</span>
          </div>

          <h2 id={`bouquet-headline-${b.id}`} className="editorial-headline">
            <span>{b.headlineLines[0]}</span>
            <span>{b.headlineLines[1]}</span>
            <em style={{ color: b.palette.accent }}>{b.headlineLines[2]}</em>
          </h2>

          <p className="editorial-subcopy">{b.shortLine}</p>

          <button
            type="button"
            className="send-letter-cta"
            onClick={() => onSendThisLetter(bouquetIndex)}
          >
            <span>SEND THIS LETTER</span>
            <span className="cta-price">{b.price}</span>
            <span className="cta-arrow" aria-hidden="true">
              <ArrowRight size={15} strokeWidth={1.5} />
            </span>
          </button>
        </div>

        {/* Center Interactive SHAKE ring */}
        <div className="editorial-center">
          <button
            type="button"
            className="shake-ring-btn"
            onClick={onShake}
            aria-label={`Shake ${b.watermarkWord} bouquet to scatter petals`}
          >
            <span>SHAKE</span>
          </button>
        </div>

        {/* Right Hairline Spec Column */}
        <aside className="editorial-right" aria-label="Bouquet details">
          <div className="spec-block">
            <span className="spec-label">— IN THE LETTER</span>
            <p className="spec-value">{b.speciesList}</p>
          </div>
          <div className="spec-block">
            <span className="spec-label">— SENT FOR</span>
            <p className="spec-value">{b.sentFor}</p>
          </div>
          <div className="spec-block">
            <span className="spec-label">— BOUQUET STYLE</span>
            <p className="spec-value">{b.bouquetStyleName}</p>
          </div>
          <div className="spec-block">
            <span className="spec-label">— THE CARD READS</span>
            <p className="spec-quote">{b.cardReads}</p>
          </div>
        </aside>
      </section>
    );
  }

  return null;
};
