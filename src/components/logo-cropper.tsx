'use client';

import { useEffect, useRef, useState } from 'react';

const FRAME = 280;

export function LogoCropper({
  src,
  busy,
  onCancel,
  onUse,
}: {
  src: string;
  busy?: boolean;
  onCancel: () => void;
  onUse: (pngDataUrl: string) => void;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setSize(null);
    setZoom(1);
    setPos({ x: 0, y: 0 });
    const image = imgRef.current;
    if (image?.complete && image.naturalWidth > 0) {
      setSize({ w: image.naturalWidth, h: image.naturalHeight });
    }
  }, [src]);

  function layout(natural: { w: number; h: number }, scale: number, offset: { x: number; y: number }) {
    const cover = Math.max(FRAME / natural.w, FRAME / natural.h);
    const width = natural.w * cover * scale;
    const height = natural.h * cover * scale;
    return {
      width,
      height,
      left: (FRAME - width) / 2 + offset.x,
      top: (FRAME - height) / 2 + offset.y,
    };
  }

  function exportPng() {
    const image = imgRef.current;
    if (!image || !size) return;
    const placed = layout(size, zoom, pos);
    const out = 512;
    const canvas = document.createElement('canvas');
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const ratio = out / FRAME;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out, out);
    ctx.drawImage(
      image,
      placed.left * ratio,
      placed.top * ratio,
      placed.width * ratio,
      placed.height * ratio,
    );
    onUse(canvas.toDataURL('image/png'));
  }

  const placed = size ? layout(size, zoom, pos) : null;

  return (
    <div className="ov open" role="presentation" onClick={onCancel}>
      <div
        className="mdl mdl-center open"
        role="dialog"
        aria-label="Position logo"
        onClick={(e) => e.stopPropagation()}
        style={{ width: 'min(420px, 92vw)' }}
      >
        <h2 style={{ fontSize: 28, marginBottom: 6 }}>Position your logo</h2>
        <p className="sm mut" style={{ marginBottom: 16 }}>
          Drag the photo and use the slider so it sits in the frame.
        </p>
        <div
          style={{
            width: FRAME,
            height: FRAME,
            margin: '0 auto',
            borderRadius: 18,
            overflow: 'hidden',
            background:
              'repeating-conic-gradient(#efeae0 0% 25%, #f7f4ee 0% 50%) 50% / 24px 24px',
            border: '1px solid var(--rm-border-hairline)',
            position: 'relative',
            cursor: 'grab',
            touchAction: 'none',
          }}
          onPointerDown={(e) => {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            setPos({
              x: drag.current.px + (e.clientX - drag.current.x),
              y: drag.current.py + (e.clientY - drag.current.y),
            });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => {
              const image = e.currentTarget;
              if (image.naturalWidth > 0) {
                setSize({ w: image.naturalWidth, h: image.naturalHeight });
              }
            }}
            style={{
              position: 'absolute',
              left: placed?.left ?? 0,
              top: placed?.top ?? 0,
              width: placed?.width ?? '100%',
              height: placed?.height ?? '100%',
              maxWidth: 'none',
              objectFit: placed ? undefined : 'contain',
              userSelect: 'none',
            }}
          />
        </div>
        <label style={{ marginTop: 16 }}>
          Zoom
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
          />
        </label>
        <div className="row" style={{ marginTop: 18, justifyContent: 'flex-end' }}>
          <button type="button" className="btn o" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn" onClick={exportPng} disabled={busy || !size}>
            {busy ? 'Saving…' : 'Use this logo'}
          </button>
        </div>
      </div>
    </div>
  );
}
