
import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const signatureSecret = process.env.MIDTRANS_SIGNATURE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!signatureSecret || !supabaseUrl || !supabaseSecret) {
      console.error("Webhook configuration is incomplete.");

      return NextResponse.json(
        { error: "Konfigurasi webhook belum lengkap." },
        { status: 500 }
      );
    }

    // 1. Terima notifikasi Midtrans
    const notification = await request.json();

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = notification;

    if (
      typeof order_id !== "string" ||
      typeof status_code !== "string" ||
      typeof gross_amount !== "string" ||
      typeof signature_key !== "string" ||
      typeof transaction_status !== "string"
    ) {
      return NextResponse.json(
        { error: "Format notifikasi tidak valid." },
        { status: 400 }
      );
    }

    // 2. Verifikasi signature SHA-512
    const signatureInput =
      order_id + status_code + gross_amount + signatureSecret;

    const expectedSignature = createHash("sha512")
      .update(signatureInput)
      .digest("hex");

    const receivedBuffer = Buffer.from(signature_key, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return NextResponse.json(
        { error: "Signature tidak valid." },
        { status: 403 }
      );
    }

    // 3. Buat koneksi Supabase khusus server
    const supabase = createSupabaseClient(
      supabaseUrl,
      supabaseSecret,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // 4. Cari pesanan berdasarkan nomor pesanan
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, order_number, total, status, payment_status")
      .eq("order_number", order_id)
      .single();

    if (orderError || !order) {
      console.error("Webhook order not found:", order_id);

      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    // 5. Cocokkan nominal pembayaran
    if (
      !Number.isFinite(Number(gross_amount)) ||
      Math.abs(Number(gross_amount) - Number(order.total)) > 0.001
    ) {
      return NextResponse.json(
        { error: "Nominal pembayaran tidak cocok." },
        { status: 400 }
      );
    }

    // 6. Jika sudah dibayar, jangan proses ulang
    if (order.payment_status === "paid") {
      return NextResponse.json({
        success: true,
        message: "Pesanan sudah tercatat lunas.",
      });
    }

    // Jangan menerima pembayaran untuk pesanan yang sudah dibatalkan
    if (
      order.status === "cancelled" ||
      order.status === "shipped" ||
      order.status === "completed"
    ) {
      console.error(
        "Payment notification received for a closed order:",
        order_id
      );

      return NextResponse.json(
        { error: "Pesanan sudah ditutup. Perlu pemeriksaan manual." },
        { status: 409 }
      );
    }

    // 7. Proses pembayaran berhasil
    const isSuccessful =
      status_code === "200" &&
      (transaction_status === "settlement" ||
        transaction_status === "capture") &&
      (!fraud_status || fraud_status === "accept");

    if (isSuccessful) {
      const { error: updateError } = await supabase
        .from("orders")
        .update({
          payment_status: "paid",
          status: "processing",
        })
        .eq("id", order.id)
        .eq("payment_status", "unpaid");

      if (updateError) {
        console.error("Payment update error:", updateError);

        return NextResponse.json(
          { error: "Gagal memperbarui status pembayaran." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Pembayaran berhasil dikonfirmasi.",
      });
    }

    // 8. Proses pembayaran gagal, dibatalkan, atau kedaluwarsa
    if (
      transaction_status === "deny" ||
      transaction_status === "cancel" ||
      transaction_status === "expire"
    ) {
      const { error: updateError } = await supabase
        .from("orders")
        .update({
          payment_status: "failed",
          status: "cancelled",
        })
        .eq("id", order.id)
        .eq("payment_status", "unpaid")
        .eq("status", "pending");

      if (updateError) {
        console.error("Failed payment update error:", updateError);

        return NextResponse.json(
          { error: "Gagal memperbarui status pesanan." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Status pembayaran gagal telah diperbarui.",
      });
    }

    // 9. Status pending tidak mengubah pesanan
    return NextResponse.json({
      success: true,
      message: "Notifikasi diterima.",
    });
  } catch (error) {
    console.error("Midtrans webhook error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses notifikasi." },
      { status: 500 }
    );
  }
}
