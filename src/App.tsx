import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { FinaleExperience } from './components/FinaleExperience';
import { LetterOverlay } from './components/LetterOverlay';
import { BOUQUETS, STAGES } from './data/bouquets';
import { EnvoiScene } from './three/EnvoiScene';

export function App() {
  const [stage, setStage] = useState(0);
  const [introProgress, setIntroProgress] = useState(0);
  const [selectedBouquetIdx, setSelectedBouquetIdx] = useState(0);
  const [bagCount, setBagCount] = useState(0);
  const [shakePulse, setShakePulse] = useState(0);

  const [recipient, setRecipient] = useState('Camille, Rue Jacob');
  const [message, setMessage] = useState(BOUQUETS[0].cardReads);
  const [sender, setSender] = useState('Always, Henri');

  const [motionPaused, setMotionPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const lastGestureRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const stageRef = useRef(stage);
  const introRef = useRef(introProgress);
  const autoConvergeRafRef = useRef<number | null>(null);

  useEffect(() => {
    stageRef.current = stage;
    // Automatically pass straight through the Rose dive (stage 2) into Letter N° 01 (stage 3)
    if (stage === 2) {
      const timer = window.setTimeout(() => {
        setStage((s) => (s === 2 ? 3 : s));
      }, 1050);
      return () => window.clearTimeout(timer);
    }
  }, [stage]);

  useEffect(() => {
    introRef.current = introProgress;
  }, [introProgress]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const animateIntroToOne = useCallback(() => {
    if (autoConvergeRafRef.current) cancelAnimationFrame(autoConvergeRafRef.current);
    const startVal = introRef.current;
    const startTime = performance.now();
    const duration = 1100;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = t * t * (3 - 2 * t);
      const next = startVal + (1 - startVal) * eased;
      setIntroProgress(next);
      if (t < 1) {
        autoConvergeRafRef.current = requestAnimationFrame(tick);
      } else {
        setIntroProgress(1);
        setStage(1);
        autoConvergeRafRef.current = null;
      }
    };
    autoConvergeRafRef.current = requestAnimationFrame(tick);
  }, []);

  const stepStage = useCallback(
    (delta: 1 | -1) => {
      const cur = stageRef.current;
      if (cur === 0 && delta === 1) {
        animateIntroToOne();
        return;
      }
      const now = performance.now();
      if (now - lastGestureRef.current < 560) return;
      lastGestureRef.current = now;
      if (cur === 1 && delta === -1) {
        setIntroProgress(0);
        setStage(0);
        return;
      }
      if (cur === 3 && delta === -1) {
        // Stepping back from N° 01 returns cleanly to the formed Rose (skipping stuck dive frame)
        setStage(1);
        return;
      }
      setStage((s) => Math.max(0, Math.min(STAGES.length - 1, s + delta)));
    },
    [animateIntroToOne]
  );

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();

      // Continuous scroll-driven petal-to-rose assembly in stage 0 (and reverse from stage 1)
      if (stageRef.current === 0) {
        if (autoConvergeRafRef.current) {
          cancelAnimationFrame(autoConvergeRafRef.current);
          autoConvergeRafRef.current = null;
        }
        const next = Math.max(0, Math.min(1, introRef.current + e.deltaY / 1150));
        setIntroProgress(next);
        if (next >= 0.985) {
          lastGestureRef.current = performance.now();
          setIntroProgress(1);
          setStage(1);
        }
        return;
      }

      if (stageRef.current === 1 && e.deltaY < 0) {
        const now = performance.now();
        if (now - lastGestureRef.current < 320) return;
        const next = Math.max(0, 0.94 + e.deltaY / 1150);
        setIntroProgress(next);
        setStage(0);
        return;
      }

      if (Math.abs(e.deltaY) < 16) return;
      stepStage(e.deltaY > 0 ? 1 : -1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        stepStage(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepStage(-1);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (stageRef.current !== 0 || touchStartYRef.current === null) return;
      const dy = touchStartYRef.current - e.touches[0].clientY;
      touchStartYRef.current = e.touches[0].clientY;
      const next = Math.max(0, Math.min(1, introRef.current + dy / 520));
      setIntroProgress(next);
      if (next >= 0.985) {
        lastGestureRef.current = performance.now();
        setIntroProgress(1);
        setStage(1);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartYRef.current === null) return;
      const dy = touchStartYRef.current - e.changedTouches[0].clientY;
      touchStartYRef.current = null;
      if (stageRef.current === 0) return;
      if (Math.abs(dy) > 34) {
        stepStage(dy > 0 ? 1 : -1);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [stepStage]);

  const activeBouquet =
    stage >= 3 && stage <= 8
      ? BOUQUETS[stage - 3]
      : stage >= 9
      ? BOUQUETS[selectedBouquetIdx]
      : null;

  const isDark = stage === 2 || (stage >= 3 && stage <= 8 && Boolean(activeBouquet?.palette.isDark));

  const bgGradient =
    stage <= 1
      ? 'radial-gradient(circle at 50% 48%, #f6f0e8 0%, #efe6db 100%)'
      : stage === 2
      ? 'radial-gradient(circle at 50% 50%, #2b1316 0%, #14090b 100%)'
      : stage >= 9
      ? 'radial-gradient(circle at 50% 42%, #faf6f0 0%, #eee5da 100%)'
      : activeBouquet
      ? `radial-gradient(circle at 50% 48%, ${activeBouquet.palette.bgTop} 0%, ${activeBouquet.palette.bgBottom} 100%)`
      : 'radial-gradient(circle at 50% 48%, #f3ebe2 0%, #e5d9cc 100%)';

  const handleOpenLetterCompose = (bouquetIdx: number) => {
    setSelectedBouquetIdx(bouquetIdx);
    setMessage(BOUQUETS[bouquetIdx].cardReads);
    setStage(9);
  };

  return (
    <div
      className={`envoi-shell ${isDark ? 'theme-dark' : 'theme-light'}`}
      style={{ background: bgGradient }}
    >
      {/* Full-viewport Photorealistic 3D WebGL Canvas */}
      <EnvoiScene
        stage={stage}
        introProgress={introProgress}
        selectedFinaleBouquetIdx={selectedBouquetIdx}
        shakePulse={shakePulse}
        motionPaused={motionPaused}
        reducedMotion={reducedMotion}
      />

      {/* Minimal Editorial Top Nav (visible after prelude/dive) */}
      {stage >= 3 && (
        <header className="envoi-topbar">
          <button
            type="button"
            className="topbar-brand"
            onClick={() => {
              setIntroProgress(0);
              setStage(0);
            }}
          >
            en<em>voi</em>
            <span className="crimson-dot">.</span>
          </button>

          <nav className="topbar-links" aria-label="Primary navigation">
            <button type="button" onClick={() => setStage(3)}>
              Letters
            </button>
            <button type="button" onClick={() => setStage(1)}>
              Atelier
            </button>
            <button type="button" onClick={() => setStage(9)}>
              Write a bouquet
            </button>
            <button
              type="button"
              onClick={() => setMotionPaused((p) => !p)}
            >
              {motionPaused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              className="bag-link"
              onClick={() => setStage(9)}
            >
              Bag <span className="bag-count">{bagCount}</span>
            </button>
          </nav>
        </header>
      )}

      {/* Main Content */}
      <main className="envoi-main">
        {stage < 9 ? (
          <LetterOverlay
            stage={stage}
            introProgress={introProgress}
            stageMeta={STAGES[stage]}
            onAdvance={() => stepStage(1)}
            onShake={() => setShakePulse((c) => c + 1)}
            onSendThisLetter={handleOpenLetterCompose}
          />
        ) : (
          <FinaleExperience
            step={stage === 9 ? 1 : 2}
            selectedBouquetIdx={selectedBouquetIdx}
            onSelectBouquet={(idx) => {
              setSelectedBouquetIdx(idx);
              setMessage(BOUQUETS[idx].cardReads);
            }}
            recipient={recipient}
            onRecipientChange={setRecipient}
            message={message}
            onMessageChange={setMessage}
            sender={sender}
            onSenderChange={setSender}
            onAdvanceStep={() => setStage(10)}
            onSealAndSend={() => setBagCount((c) => c + 1)}
            onReplay={() => {
              setIntroProgress(0);
              setStage(0);
            }}
          />
        )}
      </main>

      {/* Bottom Hairline Counter, Progress Dashes & Atelier Stamp */}
      {stage >= 3 && (
        <footer className="envoi-bottombar">
          <div className="bottom-counter">
            <span className="counter-prefix">N°</span>
            <span className="counter-num">
              {stage <= 8 ? BOUQUETS[stage - 3].numeral : '06'}
            </span>
            <span className="counter-total">/ 06</span>
          </div>

          <div className="bottom-progress" aria-label="Bouquet navigation">
            <button
              type="button"
              className="prog-arrow"
              onClick={() => stepStage(-1)}
              aria-label="Previous bouquet"
            >
              <ArrowLeft size={14} strokeWidth={1.4} />
            </button>

            <div className="prog-dashes">
              {BOUQUETS.map((b, i) => {
                const targetStage = i + 3;
                const active = stage === targetStage;
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={`prog-dash ${active ? 'is-active' : ''}`}
                    onClick={() => setStage(targetStage)}
                    aria-label={`View Letter ${b.numeral}: ${b.chapterTag}`}
                    aria-current={active ? 'step' : undefined}
                  />
                );
              })}
            </div>

            <button
              type="button"
              className="prog-arrow"
              onClick={() => stepStage(1)}
              aria-label="Next bouquet"
            >
              <ArrowRight size={14} strokeWidth={1.4} />
            </button>
          </div>

          <button
            type="button"
            className="atelier-stamp"
            onClick={() => stepStage(1)}
            aria-label="Advance to next chapter"
          >
            <span>ENVOI · LETTERS IN BLOOM</span>
          </button>
        </footer>
      )}
    </div>
  );
}

export default App;
