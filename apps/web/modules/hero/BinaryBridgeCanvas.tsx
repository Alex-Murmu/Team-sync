'use client';

import React, { useEffect, useRef } from 'react';

interface BridgeCell {
  c: number;
  r: number;
  x: number;
  y: number;
  val: '0' | '1';
  baseAlpha: number;
  flipRate: number;
  phase: number;
  type: 'tower' | 'cable' | 'hanger' | 'deck' | 'truss' | 'ambient';
}

interface Pulse {
  pos: number;
  speed: number;
  width: number;
  intensity: number;
}

interface BinaryBridgeCanvasProps {
  className?: string;
  height?: number;
}

export function BinaryBridgeCanvas({
  className = '',
  height = 290,
}: BinaryBridgeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let cells: BridgeCell[] = [];
    let cols = 0;
    let rows = 0;
    const cellW = 7.5;
    const cellH = 10.5;

    const pulses: Pulse[] = [
      { pos: 0.12, speed: 0.0022, width: 0.08, intensity: 0.9 },
      { pos: 0.52, speed: 0.0017, width: 0.1, intensity: 0.75 },
      { pos: 0.85, speed: -0.0019, width: 0.09, intensity: 0.85 },
    ];

    const buildBridgeGrid = (width: number, canvasHeight: number) => {
      cols = Math.ceil(width / cellW);
      rows = Math.ceil(canvasHeight / cellH);
      cells = [];

      const leftTowerX = width * 0.185;
      const rightTowerX = width * 0.815;
      const towerHalfW = Math.max(14, width * 0.014);
      const towerTopY = canvasHeight * 0.08;
      const deckTopY = canvasHeight * 0.69;
      const deckBottomY = canvasHeight * 0.89;
      const anchorLeftX = -width * 0.04;
      const anchorRightX = width * 1.04;
      const mainSagY = canvasHeight * 0.63;
      const spanHalf = (rightTowerX - leftTowerX) / 2;
      const midX = (leftTowerX + rightTowerX) / 2;

      const getCableY = (x: number): number | null => {
        if (x >= leftTowerX && x <= rightTowerX) {
          const norm = (x - midX) / spanHalf;
          return mainSagY - (mainSagY - towerTopY) * (norm * norm);
        } else if (x < leftTowerX) {
          const t = Math.max(0, (x - anchorLeftX) / (leftTowerX - anchorLeftX));
          return deckTopY - (deckTopY - towerTopY) * Math.pow(t, 1.55);
        } else {
          const t = Math.max(
            0,
            (anchorRightX - x) / (anchorRightX - rightTowerX)
          );
          return deckTopY - (deckTopY - towerTopY) * Math.pow(t, 1.55);
        }
      };

      for (let r = 0; r < rows; r++) {
        const y = r * cellH + cellH * 0.5;
        const bottomFade =
          r > rows - 3 ? Math.max(0.25, (rows - r) / 3.5) : 1;

        for (let c = 0; c < cols; c++) {
          const x = c * cellW + cellW * 0.5;
          let type: BridgeCell['type'] | null = null;
          let baseAlpha = 0;

          const distLeftTower = Math.abs(x - leftTowerX);
          const distRightTower = Math.abs(x - rightTowerX);
          const inTowerY = y >= towerTopY && y <= deckBottomY + 18;

          // Twin Towers (Candidate Side & Hiring Team Side)
          if (
            inTowerY &&
            (distLeftTower <= towerHalfW || distRightTower <= towerHalfW)
          ) {
            const dist = Math.min(distLeftTower, distRightTower);
            const isLeg = dist >= towerHalfW * 0.38;
            const isCrossBrace =
              Math.abs(y - (towerTopY + (deckTopY - towerTopY) * 0.25)) < 8 ||
              Math.abs(y - (towerTopY + (deckTopY - towerTopY) * 0.56)) < 8 ||
              Math.abs(y - towerTopY) < 9;

            if (isLeg || isCrossBrace || Math.random() < 0.28) {
              type = 'tower';
              baseAlpha = isLeg || isCrossBrace ? 0.72 : 0.34;
            }
          }

          // Main Suspension Cables
          const cableY = getCableY(x);
          if (cableY !== null) {
            const distCable = Math.abs(y - cableY);
            if (distCable <= 6.5) {
              type = 'cable';
              const cableAlpha = 0.78 * (1 - distCable / 8.5);
              baseAlpha = Math.max(baseAlpha, cableAlpha);
            }
          }

          // Vertical Suspender Hangers
          if (
            cableY !== null &&
            y > cableY + 5 &&
            y < deckTopY &&
            distLeftTower > towerHalfW + 8 &&
            distRightTower > towerHalfW + 8
          ) {
            const hangerSpacing = 26;
            const mod = Math.abs(((x - midX) % hangerSpacing) + hangerSpacing) % hangerSpacing;
            if (mod < 4.5 || Math.abs(mod - hangerSpacing) < 4.5) {
              type = 'hanger';
              baseAlpha = Math.max(baseAlpha, 0.36);
            }
          }

          // Multi-Lane Bridge Deck & Under-Truss
          if (y >= deckTopY && y <= deckBottomY) {
            const deckProgress = (y - deckTopY) / (deckBottomY - deckTopY);
            if (deckProgress < 0.55) {
              type = 'deck';
              const laneBoost =
                Math.abs(deckProgress - 0.12) < 0.08 ||
                Math.abs(deckProgress - 0.42) < 0.08
                  ? 0.22
                  : 0;
              baseAlpha = Math.max(baseAlpha, 0.52 + laneBoost);
            } else {
              const trussWave = Math.sin(x * 0.14 + y * 0.25);
              if (trussWave > -0.15 || Math.random() < 0.55) {
                type = 'truss';
                baseAlpha = Math.max(
                  baseAlpha,
                  0.38 * (1 - (deckProgress - 0.55) * 1.4)
                );
              }
            }
          }

          // Subtle Ambient Binary Particles near Structure
          if (!type && cableY !== null && y > cableY - 18 && y < deckBottomY + 10) {
            if (Math.random() < 0.032) {
              type = 'ambient';
              baseAlpha = 0.14 + Math.random() * 0.14;
            }
          }

          if (type && baseAlpha > 0.05) {
            cells.push({
              c,
              r,
              x,
              y,
              val: Math.random() > 0.5 ? '1' : '0',
              baseAlpha: baseAlpha * bottomFade,
              flipRate: 0.004 + Math.random() * 0.018,
              phase: Math.random() * Math.PI * 2,
              type,
            });
          }
        }
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildBridgeGrid(rect.width, rect.height);
    };

    resize();
    window.addEventListener('resize', resize);

    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;

      const width = canvas.width / Math.min(window.devicePixelRatio || 1, 2);
      const canvasHeight =
        canvas.height / Math.min(window.devicePixelRatio || 1, 2);

      ctx.clearRect(0, 0, width, canvasHeight);
      ctx.font =
        '600 9.5px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const p of pulses) {
        p.pos += p.speed * (dt / 16.67);
        if (p.pos > 1.15) p.pos = -0.15;
        if (p.pos < -0.15) p.pos = 1.15;
      }

      const tSec = now * 0.0018;
      const mouse = mouseRef.current;

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];

        if (Math.random() < cell.flipRate) {
          cell.val = cell.val === '0' ? '1' : '0';
        }

        const shimmer = 0.82 + 0.18 * Math.sin(tSec * 1.6 + cell.phase);
        let alpha = cell.baseAlpha * shimmer;
        let highlight = 0;

        if (
          cell.type === 'deck' ||
          cell.type === 'cable' ||
          cell.type === 'tower'
        ) {
          const normX = cell.x / width;
          for (let j = 0; j < pulses.length; j++) {
            const p = pulses[j];
            const dist = Math.abs(normX - p.pos);
            if (dist < p.width) {
              const boost = (1 - dist / p.width) * p.intensity;
              highlight = Math.max(highlight, boost);
            }
          }
        }

        if (mouse.active) {
          const dx = cell.x - mouse.x;
          const dy = cell.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 9500) {
            const hoverBoost = (1 - Math.sqrt(distSq) / 97.5) * 0.65;
            highlight = Math.max(highlight, hoverBoost);
            if (Math.random() < 0.08) {
              cell.val = cell.val === '0' ? '1' : '0';
            }
          }
        }

        alpha = Math.min(1, alpha + highlight * 0.55);

        if (highlight > 0.25) {
          ctx.fillStyle = `rgba(245, 248, 255, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(186, 196, 212, ${alpha.toFixed(3)})`;
        }

        ctx.fillText(cell.val, cell.x, cell.y);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handleMouseLeave = () => {
    mouseRef.current.active = false;
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ height: `${height}px` }}
      className={`relative w-full overflow-hidden select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};

