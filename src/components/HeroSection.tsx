"use client";

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { gsap } from 'gsap';

// Lazy load WebGL components
const WebGLGrid = dynamic(() => import('./WebGLGrid'), {
  ssr: false,
  loading: () => null // Handled by SVG fallback
});

// Lazy load Canvas to avoid Next.js hydration issues with React Three Fiber
const Canvas = dynamic(() => import('@react-three/fiber').then((mod) => mod.Canvas), {
  ssr: false,
});

export function HeroSection() {
  const [webGLSupported, setWebGLSupported] = useState<boolean>(true);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subheadRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Basic WebGL detection
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) setWebGLSupported(false);
    } catch {
      setWebGLSupported(false);
    }

    // GSAP Entrance Animation
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.fromTo(headlineRef.current,
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, delay: 0.2 }
    )
    .fromTo(subheadRef.current,
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8 },
      "-=0.6"
    )
    .fromTo(ctaRef.current,
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6 },
      "-=0.4"
    );

    return () => {
      tl.kill();
    };
  }, []);

  return (
    <section className="relative w-full h-[calc(100vh-40px)] min-h-[600px] overflow-hidden bg-void flex flex-col justify-center items-center">

      {/* Background Layer: WebGL or SVG Fallback */}
      <div className="absolute inset-0 z-0 opacity-40">
        {webGLSupported ? (
          <Canvas camera={{ position: [0, 0, 5], fov: 75 }}>
            <WebGLGrid />
          </Canvas>
        ) : (
          <div className="w-full h-full bg-blueprint-grid animate-pulse" style={{ opacity: 0.1 }}>
             {/* Simple CSS animated SVG circuit fallback placeholder */}
             <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style={{stopColor: 'var(--accent-primary)', stopOpacity: 0}} />
                    <stop offset="50%" style={{stopColor: 'var(--accent-primary)', stopOpacity: 0.5}} />
                    <stop offset="100%" style={{stopColor: 'var(--accent-primary)', stopOpacity: 0}} />
                  </linearGradient>
                </defs>
                <line x1="0" y1="50%" x2="100%" y2="50%" stroke="url(#grad1)" strokeWidth="2" className="animate-pulse" />
             </svg>
          </div>
        )}
      </div>

      {/* Content Layer */}
      <div className="relative z-10 container mx-auto px-6 flex flex-col items-center text-center">

        <h1
          ref={headlineRef}
          className="font-display text-4xl md:text-6xl lg:text-7xl xl:text-8xl font-bold tracking-tighter text-text-primary uppercase mb-6 drop-shadow-2xl"
          style={{ textShadow: '0 0 20px rgba(255,87,34,0.3)' }}
        >
          Power,<br/>Precision,<br/>Delivered.
        </h1>

        <p
          ref={subheadRef}
          className="font-body text-text-secondary text-lg md:text-xl max-w-2xl mb-10"
        >
          The trusted digital-physical hub for electrical contractors and builders.
          Real-time inventory, bulk pricing, expert support.
        </p>

        <div ref={ctaRef} className="flex flex-col sm:flex-row gap-4 items-center">
          <button className="bg-accent-primary hover:bg-orange-600 text-void font-display font-bold uppercase tracking-wider py-4 px-8 rounded-sm transition-all duration-300 glow-orange">
            Explore Products
          </button>
          <button className="surface-elevated border border-border hover:border-accent-secondary text-text-primary font-display font-bold uppercase tracking-wider py-4 px-8 rounded-sm transition-all duration-300">
            Get a Quote on WhatsApp
          </button>
        </div>

      </div>

      {/* Grid texture overlay over everything for cohesive feel */}
      <div className="absolute inset-0 z-20 pointer-events-none bg-blueprint-grid opacity-[0.03]" />

    </section>
  );
}
