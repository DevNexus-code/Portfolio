"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface HeroPortraitCanvasProps {
  portraitUrl: string;
  onWebGLError?: () => void;
}

/**
 * Lightweight Three.js 3D portrait stage:
 * Renders the owner's portrait on a floating 3D layered card with a dark
 * graphite depth backing, cyan (#39DDF5) and violet (#9270FF) rim-lighting bars,
 * orbital framing arcs, and smooth pointer-reactive tilt.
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

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 500;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.08, 5.4);

    // Balanced lighting for crisp natural portrait tone + rim accents
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xf4f7fb, 0.4);
    keyLight.position.set(0.5, 2.0, 3.5);
    scene.add(keyLight);

    const cyanRimLight = new THREE.PointLight(0x39ddf5, 14, 12, 1.6);
    cyanRimLight.position.set(-2.5, 1.2, 0.4);
    scene.add(cyanRimLight);

    const violetRimLight = new THREE.PointLight(0x9270ff, 14, 12, 1.6);
    violetRimLight.position.set(2.5, -0.8, 0.4);
    scene.add(violetRimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Architectural framing rings behind the portrait
    const ringGeoOuter = new THREE.TorusGeometry(1.82, 0.012, 16, 96);
    const ringMatCyan = new THREE.MeshBasicMaterial({
      color: 0x39ddf5,
      transparent: true,
      opacity: 0.35,
    });
    const outerRing = new THREE.Mesh(ringGeoOuter, ringMatCyan);
    outerRing.position.set(0, 0.05, -0.75);
    outerRing.rotation.x = 0.24;
    outerRing.rotation.y = -0.18;
    rootGroup.add(outerRing);

    const ringGeoInner = new THREE.TorusGeometry(1.48, 0.01, 16, 80);
    const ringMatViolet = new THREE.MeshBasicMaterial({
      color: 0x9270ff,
      transparent: true,
      opacity: 0.35,
    });
    const innerRing = new THREE.Mesh(ringGeoInner, ringMatViolet);
    innerRing.position.set(0, 0.05, -0.5);
    innerRing.rotation.x = -0.2;
    innerRing.rotation.y = 0.25;
    rootGroup.add(innerRing);

    // Subtle floating particles
    const particleCount = 44;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 1.45 + (i % 5) * 0.22;
      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = ((i % 9) - 4) * 0.34;
      particlePositions[i * 3 + 2] = Math.sin(angle) * 0.7 - 0.55;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );
    const particleMat = new THREE.PointsMaterial({
      color: 0x39ddf5,
      size: 0.03,
      transparent: true,
      opacity: 0.5,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    rootGroup.add(particles);

    const subjectGroup = new THREE.Group();
    rootGroup.add(subjectGroup);

    // Subtle soft glow silhouette halo behind transparent cutout (no rectangular box frame)
    const haloGeo = new THREE.CircleGeometry(1.42, 48);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x39ddf5,
      transparent: true,
      opacity: 0.08,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(0, 0.05, -0.18);
    subjectGroup.add(haloMesh);

    const disposables: Array<{ dispose: () => void }> = [
      ringGeoOuter,
      ringMatCyan,
      ringGeoInner,
      ringMatViolet,
      particleGeo,
      particleMat,
      haloGeo,
      haloMat,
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
        const planeHeight = 3.05;
        const planeWidth = Math.min(2.6, planeHeight * aspect);
        const photoGeo = new THREE.PlaneGeometry(planeWidth, planeHeight);
        const photoMat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          alphaTest: 0.02,
        });
        const photoMesh = new THREE.Mesh(photoGeo, photoMat);
        photoMesh.position.set(0, -0.04, 0.08);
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
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 500;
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

      subjectGroup.position.y = Math.sin(elapsed * 1.15) * 0.065;
      const targetRotY = pointerX * 0.16 + Math.sin(elapsed * 0.45) * 0.045;
      const targetRotX = -pointerY * 0.09;

      subjectGroup.rotation.y += (targetRotY - subjectGroup.rotation.y) * 0.06;
      subjectGroup.rotation.x += (targetRotX - subjectGroup.rotation.x) * 0.06;

      outerRing.rotation.z = elapsed * 0.16;
      innerRing.rotation.z = -elapsed * 0.22;
      particles.rotation.y = elapsed * 0.08;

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
      className="h-full w-full"
      aria-label="Interactive 3D developer portrait stage"
    />
  );
}
