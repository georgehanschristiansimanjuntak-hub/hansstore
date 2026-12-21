
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function TestSupabasePage() {
  const [status, setStatus] = useState("Menghubungkan ke Supabase...");
  const [details, setDetails] = useState("");

  useEffect(() => {
    async function testConnection() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("categories")
        .select("id")
        .limit(1);

      if (error) {
        setStatus("Koneksi gagal");
        setDetails(error.message);
        return;
      }

      setStatus("Koneksi Supabase berhasil!");
      setDetails(
        `Database berhasil diakses. Data kategori ditemukan: ${data.length}`
      );
    }

    testConnection();
  }, []);

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-lg w-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          HansStore - Supabase Test
        </h1>

        <p className="font-semibold text-lg mb-2">{status}</p>

        <p className="text-gray-600 break-words">{details}</p>
      </div>
    </main>
  );
}
