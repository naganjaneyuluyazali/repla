import { useEffect, useState } from 'react';
import '../styles.css';

export default function App() {
  const [markup, setMarkup] = useState('');
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${import.meta.env.BASE_URL}legacy.html`)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load the existing Repla interface');
        return response.text();
      })
      .then((html) => { if (active) setMarkup(html); })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!markup) return;
    let cancelled = false;
    const loadScript = (src) => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${import.meta.env.BASE_URL}${src}?v=20261230-3`;
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
    loadScript('settings.js')
      .then(() => loadScript('app.js'))
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => { cancelled = true; };
  }, [markup]);

  if (loadError) return <main className="react-load-error"><h1>Repla couldn't load</h1><p>Please refresh the page. If the problem continues, check the latest deployment.</p></main>;
  if (!markup) return <main className="react-loading"><p>Loading Repla…</p></main>;
  return <div id="repla-legacy-root" dangerouslySetInnerHTML={{ __html: markup }} />;
}
