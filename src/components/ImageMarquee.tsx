import { useEffect, useRef, useState } from 'react';
import type { PointerEvent, SyntheticEvent } from 'react';

interface MarqueeImage {
  primary: string;
  fallback: string;
  alt: string;
}

const IMAGES: MarqueeImage[] = [
  {
    primary: '/src/assets/images/villa_modern_cantilever_1797322769419.jpg',
    fallback: '/src/assets/images/villa_modern_cantilever_1797322769419.jpg',
    alt: 'Modern luxury cantilevered concrete villa with reflection pool',
  },
  {
    primary: '/src/assets/images/building_contemporary_facade_1797322769944.jpg',
    fallback: '/src/assets/images/building_contemporary_facade_1797322769944.jpg',
    alt: 'Contemporary architectural residential and commercial building facade',
  },
  {
    primary: '/src/assets/images/villa_travertine_courtyard_1797322769689.jpg',
    fallback: '/src/assets/images/villa_travertine_courtyard_1797322769689.jpg',
    alt: 'Travertine stone luxury villa with double-height courtyard',
  },
  {
    primary: '/src/assets/images/building_urban_monolith_1797322770317.jpg',
    fallback: '/src/assets/images/building_urban_monolith_1797322770317.jpg',
    alt: 'Modern urban apartment building with horizontal terraces',
  },
  {
    primary:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260725_120544_94be5de4-0f4f-494c-bb78-c532290040a6.png&w=1920&q=85',
    fallback:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260725_120544_94be5de4-0f4f-494c-bb78-c532290040a6.png',
    alt: '',
  },
  {
    primary:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260725_120601_5c6e4705-b992-4227-9dff-9b000351c283.png&w=1920&q=85',
    fallback:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260725_120601_5c6e4705-b992-4227-9dff-9b000351c283.png',
    alt: '',
  },
  {
    primary:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260725_120619_7bc65416-a3d7-4e8c-9929-743f233378fe.png&w=1920&q=85',
    fallback:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260725_120619_7bc65416-a3d7-4e8c-9929-743f233378fe.png',
    alt: '',
  },
  {
    primary:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260725_120627_b40a97b0-c5fa-408c-a77e-dc8fa44f8584.png&w=1920&q=85',
    fallback:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260725_120627_b40a97b0-c5fa-408c-a77e-dc8fa44f8584.png',
    alt: '',
  },
  {
    primary:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260725_120635_515cde41-2dc6-48ce-a236-088a5bc74ca8.png&w=1920&q=85',
    fallback:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260725_120635_515cde41-2dc6-48ce-a236-088a5bc74ca8.png',
    alt: '',
  },
  {
    primary:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260725_120645_5a1170c6-145b-477b-abd2-f8620acccd8d.png&w=1920&q=85',
    fallback:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260725_120645_5a1170c6-145b-477b-abd2-f8620acccd8d.png',
    alt: '',
  },
];

const DUPLICATED_IMAGES = [...IMAGES, ...IMAGES];
const SPEED = 0.8;

export function ImageMarquee() {
  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const velocityRef = useRef(0);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartOffsetRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);

  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const animate = () => {
      const track = trackRef.current;
      if (track) {
        if (!isDraggingRef.current) {
          if (Math.abs(velocityRef.current) > 0.1) {
            offsetRef.current += velocityRef.current;
            velocityRef.current *= 0.95;
          } else {
            velocityRef.current = 0;
            offsetRef.current -= SPEED;
          }
        }

        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          while (offsetRef.current <= -halfWidth) {
            offsetRef.current += halfWidth;
            dragStartOffsetRef.current += halfWidth;
          }
          while (offsetRef.current > 0) {
            offsetRef.current -= halfWidth;
            dragStartOffsetRef.current -= halfWidth;
          }
        }

        track.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    setIsDragging(true);
    velocityRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);

    dragStartXRef.current = e.clientX;
    dragStartOffsetRef.current = offsetRef.current;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;

    const now = performance.now();
    const dt = now - lastTimeRef.current;
    const dx = e.clientX - lastXRef.current;

    if (dt > 0) {
      velocityRef.current = (dx / dt) * 16;
    }

    lastXRef.current = e.clientX;
    lastTimeRef.current = now;
    offsetRef.current = dragStartOffsetRef.current + (e.clientX - dragStartXRef.current);
  };

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleImageError = (
    e: SyntheticEvent<HTMLImageElement>,
    fallbackUrl: string,
  ) => {
    const img = e.currentTarget;
    if (img.dataset.fallbackApplied === 'true') {
      img.style.opacity = '0';
      return;
    }
    img.dataset.fallbackApplied = 'true';
    img.src = fallbackUrl;
  };

  return (
    <section className="relative py-4 overflow-hidden">
      {/* Top curved white mask */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[80px] sm:h-[100px] z-10">
        <svg
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          className="w-full h-full block"
          aria-hidden="true"
        >
          <path
            d="M0 0H1440V50C1440 50 1200 100 720 100C240 100 0 50 0 50V0Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      {/* Bottom curved white mask */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[80px] sm:h-[100px] z-10">
        <svg
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          className="w-full h-full block"
          aria-hidden="true"
        >
          <path
            d="M0 100H1440V50C1440 50 1200 0 720 0C240 0 0 50 0 50V100Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      {/* Draggable infinite marquee track */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{ willChange: 'transform', touchAction: 'pan-y' }}
        className={`flex w-max gap-3 sm:gap-4 py-4 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {DUPLICATED_IMAGES.map((image, idx) => (
          <div
            key={idx}
            className="w-60 h-80 sm:w-80 sm:h-[32rem] flex-shrink-0 rounded-2xl overflow-hidden bg-neutral-100"
          >
            <img
              src={image.primary}
              onError={(e) => handleImageError(e, image.fallback)}
              className="w-full h-full object-cover pointer-events-none"
              loading="lazy"
              draggable={false}
              referrerPolicy="no-referrer"
              alt={image.alt}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
