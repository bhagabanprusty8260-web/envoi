import React, { useState } from 'react';
import { ArrowRight, Check, Mail, RotateCcw } from 'lucide-react';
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
  onAdvanceStep: () => void;
  onSealAndSend: () => void;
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
  onAdvanceStep,
  onSealAndSend,
  onReplay,
}) => {
  const [isSealed, setIsSealed] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const chosen = BOUQUETS[selectedBouquetIdx];

  if (step === 1) {
    return (
      <section className="video-finale-stage" aria-labelledby="finale-step1-heading">
        <div className="video-finale-hero">
          <h2 id="finale-step1-heading" className="finale-grand-title">
            <span className="grand-caps">SIX BOUQUETS.</span>
            <em className="grand-italic">Infinite letters.</em>
          </h2>
          <button type="button" className="finale-pill-cta" onClick={onAdvanceStep}>
            <span>LET YOUR FEELINGS BLOOM</span>
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="video-finale-stage" aria-labelledby="finale-step2-heading">
      <div className="video-finale-hero is-step2">
        <h2 id="finale-step2-heading" className="finale-grand-title">
          <span className="grand-caps">LET YOUR FEELINGS</span>
          <em className="grand-italic">bloom.</em>
        </h2>

        {!composerOpen && !isSealed && (
          <div className="finale-step2-bar">
            <button
              type="button"
              className="finale-pill-cta"
              onClick={() => setComposerOpen(true)}
            >
              <Mail size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>WRITE &amp; SEAL YOUR BOUQUET LETTER</span>
            </button>
            <button type="button" className="bare-link-dark" onClick={onReplay}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Replay from Rose</span>
            </button>
          </div>
        )}

        {composerOpen && !isSealed && (
          <div className="finale-floating-composer">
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
              className="composer-inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                setIsSealed(true);
                onSealAndSend();
              }}
            >
              <input
                type="text"
                aria-label="Addressed to"
                placeholder="Addressed to..."
                value={recipient}
                onChange={(e) => onRecipientChange(e.target.value)}
                maxLength={60}
              />
              <input
                type="text"
                aria-label="Your floral letter message"
                placeholder="Your card message..."
                value={message}
                onChange={(e) => onMessageChange(e.target.value)}
                maxLength={160}
              />
              <input
                type="text"
                aria-label="Signed by"
                placeholder="Signed by..."
                value={sender}
                onChange={(e) => onSenderChange(e.target.value)}
                maxLength={50}
              />
              <button type="submit" className="finale-pill-cta">
                <span>SEAL ENVOI · {chosen.price}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </form>
          </div>
        )}

        {isSealed && (
          <div className="finale-sealed-banner">
            <span
              className="wax-dot-inline"
              style={{ backgroundColor: chosen.palette.waxSeal }}
              aria-hidden="true"
            >
              <Check size={13} strokeWidth={2.4} />
            </span>
            <span className="sealed-banner-text">
              <strong>N° {chosen.numeral} {chosen.watermarkWord}</strong> sealed for{' '}
              <em>{recipient.trim() || 'Someone Dear'}</em> — “{message.trim() || chosen.cardReads}”
            </span>
            <button
              type="button"
              className="bare-link-dark"
              onClick={() => {
                setIsSealed(false);
                setComposerOpen(true);
              }}
            >
              Edit
            </button>
            <button type="button" className="bare-link-dark" onClick={onReplay}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Replay</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
