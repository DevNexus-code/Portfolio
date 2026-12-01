"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface HeroPortraitCanvasProps {
  portraitUrl: string;
  onWebGLError?: () => void;
}

/**
 * Subtle Three.js 3D cutout stage:
 * Renders the owner's transparent-background portrait with soft rim lighting,
 * subtle atmospheric particles, depth drop-shadow, and pointer-reactive tilt.
 * Intentionally avoids any circular border or rectangular frame around the face.
 */
export function HeroPortraitCanvas({
  portraitUrl,
  onWebGLError,
}: HeroPortraitCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onWebGLError?.();
      return;
    }

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 580;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.04, 5.1);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);

    const cyanRimLight = new THREE.PointLight(0x39ddf5, 14, 12, 1.6);
    cyanRimLight.position.set(-2.5, 1.2, 0.4);
    scene.add(cyanRimLight);

    const violetRimLight = new THREE.PointLight(0x9270ff, 14, 12, 1.6);
    violetRimLight.position.set(2.5, -0.8, 0.4);
    scene.add(violetRimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Subtle floating atmospheric particles
    const particleCount = 48;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 1.55 + (i % 5) * 0.24;
      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = ((i % 9) - 4) * 0.36;
      particlePositions[i * 3 + 2] = Math.sin(angle) * 0.65 - 0.6;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );
    const particleMat = new THREE.PointsMaterial({
      color: 0x39ddf5,
      size: 0.028,
      transparent: true,
      opacity: 0.48,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    rootGroup.add(particles);

    const subjectGroup = new THREE.Group();
    rootGroup.add(subjectGroup);

    const disposables: Array<{ dispose: () => void }> = [
      particleGeo,
      particleMat,
    ];

    const loader = new THREE.TextureLoader();
    if (portraitUrl.startsWith("http")) {
      loader.setCrossOrigin("anonymous");
    }

    loader.load(
      portraitUrl,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        const aspect =
          texture.image && texture.image.width && texture.image.height
            ? texture.image.width / texture.image.height
            : 0.78;
        const planeHeight = 3.25;
        const planeWidth = Math.min(2.85, planeHeight * aspect);
        const photoGeo = new THREE.PlaneGeometry(planeWidth, planeHeight);
        const photoMat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          alphaTest: 0.02,
        });
        const photoMesh = new THREE.Mesh(photoGeo, photoMat);
        photoMesh.position.set(0, -0.02, 0.08);
        subjectGroup.add(photoMesh);
        disposables.push(texture, photoGeo, photoMat);
      },
      undefined,
      () => {
        onWebGLError?.();
      }
    );

    let pointerX = 0;
    let pointerY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 580;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let isVisible = true;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = window.requestAnimationFrame(animate);
      if (!isVisible || !renderer) return;

      const elapsed = clock.getElapsedTime();

      subjectGroup.position.y = Math.sin(elapsed * 1.1) * 0.055;
      const targetRotY = pointerX * 0.14 + Math.sin(elapsed * 0.45) * 0.04;
      const targetRotX = -pointerY * 0.08;

      subjectGroup.rotation.y += (targetRotY - subjectGroup.rotation.y) * 0.06;
      subjectGroup.rotation.x += (targetRotX - subjectGroup.rotation.x) * 0.06;

      particles.rotation.y = elapsed * 0.07;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      container.removeEventListener("pointermove", handlePointerMove);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      for (const item of disposables) {
        item.dispose();
      }
      renderer?.dispose();
    };
  }, [portraitUrl, onWebGLError]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full drop-shadow-[0_28px_46px_rgba(57,221,245,0.24)]"
      aria-label="Interactive 3D developer portrait stage"
    />
  );
}
