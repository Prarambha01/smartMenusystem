
"use client";

import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export default function QRPage() {
  const [menuUrl, setMenuUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const getOwnerId = async () => {
      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          setError("Please log in first.");
          return;
        }

        const response = await fetch(`${API_URL}/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unable to get restaurant information.");
        }

        const data = await response.json();

        const url = `${window.location.origin}/menu/${data.id}`;

        setMenuUrl(url);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    getOwnerId();
  }, []);

  const downloadQR = () => {
    const canvas = document.querySelector("#restaurant-qr canvas") as HTMLCanvasElement | null;

    if (!canvas) return;

    const image = canvas.toDataURL("image/png");
    const link = document.createElement("a");

    link.href = image;
    link.download = "smartmenu-qr.png";
    link.click();
  };

  return (
    <main className="p-5 md:p-10">
      <div className="mx-auto max-w-3xl">

        <h1 className="text-3xl font-bold text-gray-900">
          QR Code
        </h1>

        <p className="mt-2 text-gray-500">
          Generate and download your restaurant menu QR code.
        </p>

        <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-8">

          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-800">
              Your Restaurant QR Code
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Customers can scan this QR code to view your menu.
            </p>
          </div>

          <div className="my-8 flex justify-center">
            {loading ? (
              <p className="text-gray-500">Generating QR code...</p>
            ) : error ? (
              <p className="text-red-500">{error}</p>
            ) : (
              <div id="restaurant-qr" className="rounded-xl border p-5">
                <QRCodeCanvas
                  value={menuUrl}
                  size={240}
                  level="H"
                  includeMargin
                />
              </div>
            )}
          </div>

          {menuUrl && (
            <div className="mb-6 rounded-lg bg-gray-50 p-4">
              <p className="mb-1 text-xs text-gray-500">
                Public Menu URL
              </p>

              <p className="break-all text-sm text-blue-600">
                {menuUrl}
              </p>
            </div>
          )}

          {menuUrl && (
            <div className="flex justify-center">
              <button
                onClick={downloadQR}
                className="rounded-lg bg-orange-600 px-6 py-3 font-medium text-white transition hover:bg-orange-700"
              >
                Download QR Code
              </button>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}
