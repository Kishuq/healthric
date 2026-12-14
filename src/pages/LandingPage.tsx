import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import "./LandingPage.css";

/* ─── Animated counter hook ─────────────────────────────────── */
function useCountUp(target: number, active: boolean, duration = 600) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    let raf: number;
    const start = performance.now();
    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      setValue(Math.round(progress * target));
      if (progress < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, duration]);
  return value;
}

export default function LandingPage() {
  const [demoStep, setDemoStep] = useState(0);
  const [qAnswered, setQAnswered] = useState(false);
  const [qSelected, setQSelected] = useState<number | null>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);

  // Animated macro values
  const macrosActive = demoStep === 2;
  const kcal = useCountUp(612, macrosActive);
  const protein = useCountUp(22, macrosActive);
  const carbs = useCountUp(78, macrosActive);
  const fat = useCountUp(19, macrosActive);
  const fiber = useCountUp(8, macrosActive);

  // Cursor-reactive ambient glow
  useEffect(() => {
    function handleMouse(e: MouseEvent) {
      if (glowRef.current) {
        glowRef.current.style.setProperty("--mx", e.clientX + "px");
        glowRef.current.style.setProperty("--my", e.clientY + "px");
      }
    }
    document.addEventListener("mousemove", handleMouse);
    return () => document.removeEventListener("mousemove", handleMouse);
  }, []);

  // Sticky nav shrink on scroll
  useEffect(() => {
    function handleScroll() {
      if (navRef.current) {
        navRef.current.classList.toggle("scrolled", window.scrollY > 20);
      }
    }
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Scroll-reveal observer
  useEffect(() => {
    const revealEls = document.querySelectorAll(".landing-reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const goToStep = useCallback((step: number) => {
    setDemoStep(step);
    if (step !== 1) {
      setQAnswered(false);
      setQSelected(null);
    }
  }, []);

  function handleAnswer(idx: number) {
    setQSelected(idx);
    setQAnswered(true);
    setTimeout(() => goToStep(2), 550);
  }

  return (
    <>
      <div className="landing-glow" ref={glowRef} />

      <div className="landing-wrap">
        {/* ── Nav ────────────────────────────────────────────── */}
        <div className="landing-nav-wrap" ref={navRef}>
          <nav className="landing-nav wrap">
            <span className="landing-nav__brand">
              <span className="landing-nav__brand-mark" />
              Healthric
            </span>
            <Link to="/login" className="landing-cta-small">
              Sign in
            </Link>
          </nav>
        </div>

        {/* ── Hero ───────────────────────────────────────────── */}
        <header className="landing-hero">
          <div className="wrap">
            <div className="eyebrow">
              Accurate nutrition, any cuisine
            </div>
            <h1 className="landing-headline">
              Generic apps guess your food.<br />
              We <em>measure</em> it properly.
            </h1>
            <p className="landing-sub">
              A photo-based meal tracker that actually understands your food —
              regional dishes, mixed plates, home-cooked vs restaurant
              portions — and a dashboard that puts every client's numbers in
              front of you, not buried in chat apps.
            </p>
            <div className="landing-cta-row">
              <a href="#pricing" className="landing-cta-primary">
                See pricing
              </a>
              <a href="#flow" className="landing-cta-ghost">
                How the scan works
              </a>
            </div>

            {/* Feature compartmented grid */}
            <div className="landing-feature-grid">
              <div className="landing-compartment landing-reveal">
                <div className="k">The problem</div>
                <div className="v">
                  "Chicken curry" isn't one dish. Thai, Japanese, Jamaican —
                  different ingredients, different macros. Most apps log one
                  generic entry and call it done.
                </div>
              </div>
              <div className="landing-compartment stat landing-reveal">
                <div className="num" style={{ color: "var(--gold)" }}>
                  1M+
                </div>
                <div className="label">
                  Real dishes need real data, not a database with "stir fry"
                  as a category.
                </div>
              </div>
              <div className="landing-compartment raised stat landing-reveal">
                <div className="num" style={{ color: "var(--chili)" }}>
                  ±15%
                </div>
                <div className="label">
                  Honest confidence shown per scan — no fake precision.
                </div>
              </div>
              <div className="landing-compartment raised landing-reveal">
                <div className="k">For you</div>
                <div className="v">
                  One dashboard, every client's daily log, flagged deviations —
                  instead of manually reviewing food photos in chat apps.
                </div>
              </div>
              <div className="landing-compartment landing-reveal">
                <div className="k">For your clients</div>
                <div className="v">
                  Snap a photo, answer two quick questions, done. No manual food
                  diary.
                </div>
              </div>
              <div className="landing-compartment stat landing-reveal">
                <div className="num" style={{ color: "var(--green)" }}>
                  3
                </div>
                <div className="label">
                  questions max per meal — accuracy without the tedium.
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* ── Problem Section ───────────────────────────────── */}
        <section className="landing-problem">
          <div className="wrap landing-two-col">
            <div>
              <h2 className="landing-reveal">
                Your clients already log food wrong. This fixes why.
              </h2>
              <p className="landing-reveal">
                Every generic tracker treats real home-cooked meals like an
                edge case. That's the gap — and it's exactly what your
                clients' plans depend on getting right.
              </p>
            </div>
            <ul className="landing-compare-list">
              <li className="landing-reveal">
                <span className="landing-tag generic">Generic apps</span>
                One "mixed dish" entry for an entire combo plate
              </li>
              <li className="landing-reveal">
                <span className="landing-tag healthric">Healthric</span>
                Separates rice, protein, sides, bread — each measured on its own
              </li>
              <li className="landing-reveal">
                <span className="landing-tag generic">Generic apps</span>
                Assumes one-size-fits-all portions and ingredients
              </li>
              <li className="landing-reveal">
                <span className="landing-tag healthric">Healthric</span>
                Built on real food composition data from day one
              </li>
              <li className="landing-reveal">
                <span className="landing-tag generic">Generic apps</span>
                Client texts you a photo, you eyeball the macros
              </li>
              <li className="landing-reveal">
                <span className="landing-tag healthric">Healthric</span>
                Client scans it, you see the numbers in your dashboard
              </li>
            </ul>
          </div>
        </section>

        {/* ── How it Works (Flow) ───────────────────────────── */}
        <section className="landing-flow" id="flow">
          <div className="wrap">
            <h2 className="landing-reveal">Three steps, not a food diary</h2>
            <p className="landing-flow-lead landing-reveal">
              This is the actual flow your clients see. Click through it.
            </p>

            <div className="landing-demo landing-reveal">
              <div className="landing-demo-tabs">
                {[
                  {
                    num: "01",
                    title: "Scan",
                    desc: "Photo of the plate — items identified separately.",
                  },
                  {
                    num: "02",
                    title: "Confirm",
                    desc: "One tap on whatever the photo can't show.",
                  },
                  {
                    num: "03",
                    title: "Logged",
                    desc: "Macros land in the dashboard, no manual entry.",
                  },
                ].map((tab, i) => (
                  <button
                    key={i}
                    className={`landing-demo-tab ${
                      demoStep === i ? "active" : ""
                    }`}
                    onClick={() => goToStep(i)}
                  >
                    <div className="n">{tab.num}</div>
                    <div>
                      <h3>{tab.title}</h3>
                      <p>{tab.desc}</p>
                      <div className="bar">
                        <div className="bar-fill" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="landing-demo-stage">
                {/* Panel 0: Scan */}
                <div
                  className={`landing-stage-panel ${
                    demoStep === 0 ? "active" : ""
                  }`}
                >
                  <div className="landing-plate-mock" />
                  <div className="landing-stage-label">
                    Identifying plate contents...
                  </div>
                  <ul className="landing-item-list">
                    <li>
                      <span>Grilled chicken breast</span>
                      <span className="landing-conf">high confidence</span>
                    </li>
                    <li>
                      <span>Quinoa bowl</span>
                      <span className="landing-conf">high confidence</span>
                    </li>
                    <li>
                      <span>Roasted vegetables</span>
                      <span className="landing-conf">
                        medium — checking oil
                      </span>
                    </li>
                  </ul>
                </div>

                {/* Panel 1: Confirm */}
                <div
                  className={`landing-stage-panel ${
                    demoStep === 1 ? "active" : ""
                  }`}
                >
                  <p className="landing-qtext">
                    Was any extra oil, butter, or sauce added to the vegetables?
                  </p>
                  <div className="landing-qbtns">
                    <button
                      className={`landing-qbtn ${
                        qAnswered
                          ? qSelected === 0
                            ? "selected"
                            : "dimmed"
                          : ""
                      }`}
                      onClick={() => handleAnswer(0)}
                    >
                      Yes, a spoonful
                    </button>
                    <button
                      className={`landing-qbtn ${
                        qAnswered
                          ? qSelected === 1
                            ? "selected"
                            : "dimmed"
                          : ""
                      }`}
                      onClick={() => handleAnswer(1)}
                    >
                      No, dry cooked
                    </button>
                  </div>
                  <div className="landing-conf-note">
                    {qAnswered
                      ? "Got it — factoring that into the estimate."
                      : "Tap one — this is the only judgment call the photo can't make on its own."}
                  </div>
                </div>

                {/* Panel 2: Logged (Results) */}
                <div
                  className={`landing-stage-panel ${
                    demoStep === 2 ? "active" : ""
                  }`}
                >
                  <div className="landing-kcal-hero">{kcal} kcal</div>
                  <div className="landing-macro-grid">
                    <div className="landing-macro-cell">
                      <div className="num">{protein}</div>
                      <div className="lbl">Protein g</div>
                    </div>
                    <div className="landing-macro-cell">
                      <div className="num">{carbs}</div>
                      <div className="lbl">Carbs g</div>
                    </div>
                    <div className="landing-macro-cell">
                      <div className="num">{fat}</div>
                      <div className="lbl">Fat g</div>
                    </div>
                    <div className="landing-macro-cell">
                      <div className="num">{fiber}</div>
                      <div className="lbl">Fiber g</div>
                    </div>
                  </div>
                  <div className="landing-conf-note">
                    Estimate confidence: high — visible portions, confirmed oil
                    content.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Pricing Section ───────────────────────────────── */}
        <section className="landing-pricing" id="pricing">
          <div className="wrap">
            <h2 className="landing-reveal">
              100% Free. No subscriptions, no paywalls.
            </h2>
            <p className="landing-pricing-lead landing-reveal">
              Every nutrition tool is free forever, supported by lightweight ads.
              Watch a short ad or invite friends to earn extra daily AI meal scans.
            </p>
            <div className="landing-price-grid">
              <div className="landing-plan mid landing-reveal">
                <div className="landing-plan__name">Free Forever</div>
                <div className="landing-plan__price">
                  ₹0<span>/forever</span>
                </div>
                <div className="landing-plan__cap">Ad-supported</div>
                <ul className="landing-plan__features">
                  <li>5 AI meal scans per day (+ more via ads &amp; referrals)</li>
                  <li>Macro Solver &amp; Fridge Planner</li>
                  <li>Menu Scan, Quiz &amp; Social Battles</li>
                </ul>
                <Link to="/login" className="landing-plan-cta">
                  Start tracking for free
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Closing CTA ───────────────────────────────────── */}
        <section className="landing-close">
          <div className="wrap">
            <h2 className="landing-reveal">
              Stop eyeballing macros from a food photo.
            </h2>
            <Link to="/login" className="landing-cta-primary">
              Start tracking for free
            </Link>
          </div>
        </section>

        {/* ── Footer ────────────────────────────────────────── */}
        <footer className="landing-footer">
          <div className="wrap">
            <span>Healthric — built for the world 🌍</span>
            <span style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
              <Link to="/privacy">Privacy</Link>
              <Link to="/terms">Terms</Link>
              <span className="mono">hello@healthric.app</span>
            </span>
          </div>
        </footer>
      </div>
    </>
  );
}
