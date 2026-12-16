"use client";

import { useEffect, useRef, useState } from "react";
import { Download, IdCard as IdCardIcon } from "lucide-react";
import { drawIdCard, ID_CARD_HEIGHT, ID_CARD_WIDTH, type IdCard } from "@/lib/idCardImage";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000/api";

/** The logged-in user's TNJA ID card, drawn as a picture they can download. */
export default function IdCardPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // undefined while loading; available is false for an account that has no card (Super Admin)
  const [data, setData] = useState<{ available: boolean; card: IdCard | null }>();
  const [drawn, setDrawn] = useState(false);
  const [error, setError] = useState("");
  const card = data?.card;

  useEffect(() => {
    fetch(`${API_BASE}/auth/id-card`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        setData(body);
      })
      .catch((err) => {
        console.error("Failed to load the ID card:", err);
        setError("Your ID card could not be loaded. Please refresh the page.");
      });
  }, []);

  useEffect(() => {
    if (!card || !canvasRef.current) return;
    drawIdCard(canvasRef.current, card)
      .then(() => setDrawn(true))
      .catch((err) => {
        console.error("Failed to draw the ID card:", err);
        setError("Your ID card could not be created in this browser.");
      });
  }, [card]);

  const download = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) {
        setError("Your ID card could not be saved. Please try again.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `TNJA-ID-${card?.id}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  if (data && !data.available) return null;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
          <IdCardIcon size={22} className="text-brand-orange" /> My ID Card
        </h2>
        {card && (
          <button
            type="button"
            onClick={download}
            disabled={!drawn}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-orange hover:bg-brand-orange-dark text-white text-sm font-bold transition-colors disabled:opacity-60"
          >
            <Download size={16} /> Download
          </button>
        )}
      </div>

      {error ? (
        <p className="text-sm font-semibold text-red-600">{error}</p>
      ) : !data ? (
        <p className="text-slate-500">Loading your ID card...</p>
      ) : card ? (
        <canvas
          ref={canvasRef}
          width={ID_CARD_WIDTH}
          height={ID_CARD_HEIGHT}
          role="img"
          aria-label={`TNJA ID card of ${card.name}, ID ${card.id}`}
          className="block w-full max-w-xl h-auto rounded-2xl border border-slate-200 shadow-md"
        />
      ) : (
        <p className="text-slate-500">Your ID card will appear here once your application is approved and your permanent ID is issued.</p>
      )}
    </section>
  );
}
