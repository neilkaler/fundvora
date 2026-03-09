import React, { useEffect, useRef } from 'react';

export default function StarBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<{ el: HTMLDivElement; x: number; y: number; s: number }[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const starCount = 150;
    const stars: { el: HTMLDivElement; x: number; y: number; s: number }[] = [];

    for (let i = 0; i < starCount; i++) {
      const el = document.createElement('div');
      el.className = 'star';
      const x = Math.random() * 100;
      const y = Math.random() * 100;
      const s = Math.random() * 2 + 1;
      
      el.style.left = `${x}%`;
      el.style.top = `${y}%`;
      el.style.width = `${s}px`;
      el.style.height = `${s}px`;
      
      container.appendChild(el);
      stars.push({ el, x, y, s });
    }

    starsRef.current = stars;

    const handleMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      const moveX = (clientX - centerX) / 50;
      const moveY = (clientY - centerY) / 50;

      starsRef.current.forEach((star) => {
        const depth = star.s / 2;
        star.el.style.transform = `translate(${moveX * depth}px, ${moveY * depth}px)`;
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      stars.forEach(s => s.el.remove());
    };
  }, []);

  return <div ref={containerRef} className="star-field" />;
}
