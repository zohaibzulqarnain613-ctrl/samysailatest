import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';

import { whenPageIdle } from '@/lib/when-page-idle';

// The interactive 3D robot is large (~2 MB of JS + WASM) and renders every
// frame. Strategy:
//  - Everyone gets a lightweight still of the robot (POSTER) in the server HTML,
//    so it appears instantly.
//  - Desktop / large screens: after the page has loaded and gone idle, the
//    interactive Spline scene is loaded and fades in over the still.
//  - Phones, tablets in portrait, "reduce data" and "reduce motion" users keep
//    the still only — this is what removes the lag on mobile.
const Spline = lazy(() => import('@splinetool/react-spline'));

const POSTER = '/images/robot-hero.webp';
const INTERACTIVE_MIN_WIDTH = 1024;

interface SplineSceneProps {
  scene: string;
  className?: string;
}

class SplineErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  override state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(error: unknown) {
    console.warn('Spline scene failed to render, keeping the still image.', error);
  }

  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function canRunInteractive(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.innerWidth < INTERACTIVE_MIN_WIDTH) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return false;
  return true;
}

const SplineScene: React.FC<SplineSceneProps> = ({ scene, className = '' }) => {
  const [shouldLoad, setShouldLoad] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [error, setError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!canRunInteractive()) return;

    const el = containerRef.current;
    let stopIdle: (() => void) | undefined;
    let observer: IntersectionObserver | undefined;

    const start = () => {
      stopIdle = whenPageIdle(() => setShouldLoad(true), { minDelay: 1200 });
    };

    if (el && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer?.disconnect();
            start();
          }
        },
        { rootMargin: '200px' },
      );
      observer.observe(el);
    } else {
      start();
    }

    return () => {
      observer?.disconnect();
      stopIdle?.();
    };
  }, []);

  const poster = (
    <img
      src={POSTER}
      alt="SamysAI AI robot"
      width={800}
      height={795}
      decoding="async"
      fetchPriority="high"
      draggable={false}
      className={`absolute inset-0 w-full h-full object-contain select-none pointer-events-none transition-opacity duration-700 ${
        sceneReady ? 'opacity-0' : 'opacity-100'
      }`}
    />
  );

  return (
    <div ref={containerRef} className={`relative spline-container ${className}`}>
      {poster}
      {shouldLoad && !error && (
        <SplineErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <div
              className={`absolute inset-0 transition-opacity duration-700 ${sceneReady ? 'opacity-100' : 'opacity-0'}`}
            >
              <Spline
                scene={scene}
                onLoad={() => setSceneReady(true)}
                onError={() => {
                  console.error(`Failed to load Spline scene: ${scene}`);
                  setError(true);
                }}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </Suspense>
        </SplineErrorBoundary>
      )}
    </div>
  );
};

export default SplineScene;
