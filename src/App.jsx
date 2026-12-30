import { useEffect, useState } from 'react';
import '../styles.css';

function WelcomeHome() {
  return (
    <div className="home-shell">
      <header className="home-header">
        <a className="home-brand" href="./" aria-label="Repla home"><span>r.</span> repla</a>
        <span className="home-header-note">Local experiences, shared</span>
      </header>
      <main className="home-main">
        <div className="home-eyebrow"><span className="home-eyebrow-dot" /> YOUR LOCAL WORLD, MADE MORE USEFUL</div>
        <h1>Good places.<br /><em>Real experiences.</em></h1>
        <p className="home-intro">Discover helpful experiences shared by people around you — from the places you visit every day to the places you explore when travelling.</p>
        <section className="home-choice-section" aria-labelledby="home-choice-title">
          <div className="home-choice-heading">
            <h2 id="home-choice-title">Welcome to Repla</h2>
            <p>Choose how you’d like to get started.</p>
          </div>
          <div className="home-choice-grid">
            <article className="home-choice-card home-create-card">
              <div className="home-card-icon">✳</div>
              <div className="home-card-kicker">NEW TO REPLA?</div>
              <h3>Create your profile</h3>
              <p>Set up your profile and choose the areas and categories you want to explore.</p>
              <button className="home-primary-button" onClick={() => { window.location.href = window.location.pathname + '?register=1'; }}>Create a profile <span>→</span></button>
            </article>
            <article className="home-choice-card">
              <div className="home-card-icon home-signin-icon">↗</div>
              <div className="home-card-kicker">ALREADY A MEMBER?</div>
              <h3>Sign in to Repla</h3>
              <p>Continue with a profile you’ve already created on this device.</p>
              <button className="home-secondary-button" onClick={() => { window.location.href = window.location.pathname + '?signin=1'; }}>Sign in <span>→</span></button>
            </article>
          </div>
        </section>
        <div className="home-bottom-note"><span>⌂</span><p><strong>Your experience, your choice.</strong><br />Follow only the places and categories that matter to you. Your feed starts with your interests.</p></div>
      </main>
      <footer className="home-footer"><span>r. repla</span><span>Discover locally. Share thoughtfully.</span></footer>
    </div>
  );
}

export default function App() {
  const [markup, setMarkup] = useState('');
  const [loadError, setLoadError] = useState(false);
  const query = new URLSearchParams(window.location.search);
  const showLegacy = query.get('register') === '1' || query.get('signin') === '1' || query.get('app') === '1';

  useEffect(() => {
    if (!showLegacy) return;
    let active = true;
    fetch(`${import.meta.env.BASE_URL}legacy.html`)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load the Repla interface');
        return response.text();
      })
      .then((html) => { if (active) setMarkup(html); })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [showLegacy]);

  useEffect(() => {
    if (!markup) return;
    let cancelled = false;
    const loadScript = (src) => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${import.meta.env.BASE_URL}${src}?v=20261230-supabase1`;
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
    loadScript('settings.js')
      .then(() => loadScript('app.js'))
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, [markup]);

  if (!showLegacy) return <WelcomeHome />;
  if (loadError) return <main className="react-load-error"><h1>Repla couldn’t load</h1><p>Please refresh the page. If the problem continues, check the latest deployment.</p></main>;
  if (!markup) return <main className="react-loading"><p>Loading Repla…</p></main>;
  return <div id="repla-legacy-root" dangerouslySetInnerHTML={{ __html: markup }} />;
}
