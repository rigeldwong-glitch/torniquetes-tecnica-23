"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** QR que codifica exactamente la matrícula (sin guiones). */
export default function QRCodeImage({ value, size = 160 }: { value: string; size?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(value, { width: size, margin: 1 }).then((u) => { if (alive) setSrc(u); });
    return () => { alive = false; };
  }, [value, size]);
  if (!src) return <div style={{ width: size, height: size, background: "#eee" }} />;
  return <img src={src} alt={`QR ${value}`} width={size} height={size} />;
}
