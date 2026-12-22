
import { NextResponse } from "next/server";
import Midtrans from "midtrans-client";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    // 1. Periksa konfigurasi Midtrans
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;

    if (!serverKey || !clientKey) {
      return NextResponse.json(
        { error: "Konfigurasi Midtrans belum lengkap." },
        { status: 500 }
      );
    }

    // 2. Periksa login pelanggan
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    // 3. Ambil nomor pesanan
    const body = await request.json();
    const orderNumber = body.order_number;

    if (
      typeof orderNumber !== "string" ||
      !/^HS-[A-Z0-9]+$/.test(orderNumber)
    ) {
      return NextResponse.json(
        { error: "Nomor pesanan tidak valid." },
        { status: 400 }
      );
    }

    // 4. Ambil pesanan milik pelanggan yang sedang login
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(
        "id, order_number, total, payment_status, status, customer_id"
      )
      .eq("order_number", orderNumber)
      .eq("customer_id", user.id)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    // 5. Pastikan pesanan masih bisa dibayar
    if (
      order.payment_status !== "unpaid" ||
      order.status !== "pending"
    ) {
      return NextResponse.json(
        { error: "Pesanan ini tidak dapat dibayar." },
        { status: 400 }
      );
    }

    const grossAmount = Math.round(Number(order.total));

    if (!Number.isSafeInteger(grossAmount) || grossAmount <= 0) {
      return NextResponse.json(
        { error: "Total pembayaran tidak valid." },
        { status: 400 }
      );
    }

    // 6. Buat koneksi Midtrans setelah konfigurasi diperiksa
    const snap = new Midtrans.Snap({
      isProduction:
        process.env.MIDTRANS_IS_PRODUCTION === "true",
      serverKey,
      clientKey,
    });

    // 7. Buat transaksi pembayaran
    const parameter = {
      transaction_details: {
        order_id: order.order_number,
        gross_amount: grossAmount,
      },
      customer_details: {
        email: user.email || "",
      },
      credit_card: {
        secure: true,
      },
    };

    const transaction = await snap.createTransaction(parameter);

    return NextResponse.json({
      token: transaction.token,
      redirect_url: transaction.redirect_url,
    });
  } catch (error) {
    console.error("Midtrans create transaction error:", error);

    return NextResponse.json(
      { error: "Gagal membuat transaksi pembayaran." },
      { status: 500 }
    );
  }
}
