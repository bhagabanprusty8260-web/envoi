import React from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import { BOUQUETS } from '../data/bouquets';

interface FinaleExperienceProps {
  step: 1 | 2;
  selectedBouquetIdx: number;
  onSelectBouquet: (idx: number) => void;
  recipient: string;
  onRecipientChange: (val: string) => void;
  message: string;
  onMessageChange: (val: string) => void;
  sender: string;
  onSenderChange: (val: string) => void;
  onSealAndSend: () => void;
  onBackToCompose: () => void;
  onReplay: () => void;
}

export const FinaleExperience: React.FC<FinaleExperienceProps> = ({
  step,
  selectedBouquetIdx,
  onSelectBouquet,
  recipient,
  onRecipientChange,
  message,
  onMessageChange,
  sender,
  onSenderChange,
  onSealAndSend,
  onBackToCompose,
  onReplay,
}) => {
  const chosen = BOUQUETS[selectedBouquetIdx];

  if (step === 1) {
    return (
      <section className="finale-editorial" aria-labelledby="finale-1-heading">
        <div className="finale-left">
          <div className="chapter-kicker">
            <span>FINALE · 01 / 02</span>
            <span className="kicker-rule" />
            <span>WRITE YOUR BOUQUET</span>
          </div>

          <h2 id="finale-1-heading" className="finale-heading">
            Choose the stems,
            <em> write the card.</em>
          </h2>

          <div className="finale-selector" role="radiogroup" aria-label="Select bouquet">
            {BOUQUETS.map((b, idx) => {
              const active = idx === selectedBouquetIdx;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`finale-tab ${active ? 'is-active' : ''}`}
                  onClick={() => onSelectBouquet(idx)}
                >
                  <span className="tab-num">N° {b.numeral}</span>
                  <span className="tab-name">{b.watermarkWord}</span>
                </button>
              );
            })}
          </div>

          <form
            className="editorial-form"
            onSubmit={(e) => {
              e.preventDefault();
              onSealAndSend();
            }}
          >
            <div className="hairline-field">
              <label htmlFor="envoi-to">ADDRESSED TO</label>
              <input
                id="envoi-to"
                type="text"
                value={recipient}
                onChange={(e) => onRecipientChange(e.target.value)}
                maxLength={60}
              />
            </div>

            <div className="hairline-field">
              <label htmlFor="envoi-card">THE CARD READS</label>
              <textarea
                id="envoi-card"
                rows={2}
                value={message}
                onChange={(e) => onMessageChange(e.target.value)}
                maxLength={220}
              />
            </div>

            <div className="hairline-field">
              <label htmlFor="envoi-from">SIGNED</label>
              <input
                id="envoi-from"
                type="text"
                value={sender}
                onChange={(e) => onSenderChange(e.target.value)}
                maxLength={50}
              />
            </div>

            <button type="submit" className="send-letter-cta">
              <span>STEP 02 · SEAL &amp; TIE IN SILK</span>
              <span className="cta-price">{chosen.price}</span>
              <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="finale-editorial" aria-labelledby="finale-2-heading">
      <div className="finale-left">
        <div className="chapter-kicker">
          <span>FINALE · 02 / 02</span>
          <span className="kicker-rule" />
          <span>SEALED &amp; DISPATCHED</span>
        </div>

        <h2 id="finale-2-heading" className="finale-heading">
          Bound in silk,
          <em> on its way.</em>
        </h2>

        <div className="sealed-letter-sheet">
          <div
            className="wax-dot"
            style={{ backgroundColor: chosen.palette.waxSeal }}
            aria-hidden="true"
          >
            <Check size={14} strokeWidth={2.2} />
          </div>
          <p className="sheet-to">FOR {recipient.trim() || 'SOMEONE DEAR'}</p>
          <blockquote className="sheet-quote">
            {message.trim() || chosen.cardReads}
          </blockquote>
          <p className="sheet-from">— {sender.trim() || 'Yours'}</p>
          <p className="sheet-meta">
            N° {chosen.numeral} · {chosen.speciesList}
          </p>
        </div>

        <div className="finale-step2-actions">
          <button type="button" className="send-letter-cta" onClick={onBackToCompose}>
            <span>EDIT LETTER</span>
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button type="button" className="bare-link-dark" onClick={onReplay}>
            <RotateCcw size={13} aria-hidden="true" />
            <span>Replay from Rose</span>
          </button>
        </div>
      </div>
    </section>
  );
};
