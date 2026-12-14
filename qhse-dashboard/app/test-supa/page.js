"use client";

import { useEffect, useState } from "react";

export default function TestTiDBPage() {
  const [status, setStatus] = useState("Checking TiDB API connection...");

  useEffect(() => {
    const testConnection = async () => {
      try {
        const res = await fetch("/api/kapal", { credentials: "include" });
        const payload = await res.json();
        setStatus(
          res.ok
            ? `Connected to TiDB! Kapal count: ${payload?.data?.length ?? 0}`
            : `Auth/API response (${res.status}): ${payload?.error || "Check login"}`
        );
      } catch (err) {
        setStatus(`Connection failed: ${err.message}`);
      }
    };

    testConnection();
  }, []);

  return <div className="p-6 text-sm">{status}</div>;
}
