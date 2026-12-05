import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';

import { whenPageIdle } from '@/lib/when-page-idle';

// The 3D runtime is large (JS + WASM). It is only fetched once the page has
// loaded and the robot is near the viewport, so it never delays first paint.
const Spline = lazy(() => import('@splinetool/react-spline'));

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
    console.warn('Spline scene failed to render, showing fallback.', error);
  }

  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}


const SplineScene: React.FC<SplineSceneProps> = ({ scene, className = '' }) => {
  const [shouldLoad, setShouldLoad] = useState(false);
  const [error, setError] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    let stopIdle: (() => void) | undefined;
    let observer: IntersectionObserver | undefined;

    const start = () => {
      stopIdle = whenPageIdle(() => setShouldLoad(true), { minDelay: 1200 });
    };

    if (el && 'IntersectionObserver' in window) {
      // On phones the robot sits below the hero text; wait until it is close.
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

  const handleError = () => {
    console.error(`Failed to load Spline scene: ${scene}`);
    setError(true);
  };

  const fallbackUi = (
    <div className="w-full h-full flex items-center justify-center bg-blue-500/5 rounded-2xl border border-white/10">
      <div className="text-center p-6">
        <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <div className="w-8 h-8 bg-blue-500/20 rounded-full animate-pulse" />
        </div>
        <p className="text-gray-400 text-sm font-medium">Interactive Preview Unavailable</p>
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className={`relative spline-container ${className}`}>
      {error ? fallbackUi : shouldLoad ? (
        <SplineErrorBoundary fallback={fallbackUi}>
          <Suspense fallback={
            <div className="w-full h-full flex items-center justify-center bg-blue-500/5 rounded-full blur-2xl animate-pulse">
              <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            </div>
          }>
            <Spline
              scene={scene}
              onError={handleError}
              style={{
                width: '100%',
                height: '100%',
              }}
            />
          </Suspense>
        </SplineErrorBoundary>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-blue-500/5 rounded-full blur-2xl animate-pulse">
        </div>
      )}
    </div>
  );
};

export default SplineScene;