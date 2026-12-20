import type { AgentId, AgentMeta, JourneyStage, QuickScenario } from "../types/agents";

export const AGENT_CATALOG: Record<AgentId, AgentMeta> = {
  sales: {
    id: "sales",
    name: "Consultative Sales Agent",
    shortTitle: "Sales",
    initials: "CS",
    description:
      "Rekomendasi paket, perbandingan fitur, keberatan harga, dan penutupan penjualan.",
    accentHex: "#047857",
    textClass: "text-emerald-800",
    softBgClass: "bg-emerald-50",
    borderClass: "border-emerald-200",
  },
  billing: {
    id: "billing",
    name: "Billing & Transaction Agent",
    shortTitle: "Billing",
    initials: "BT",
    description:
      "Checkout, kalkulasi promo & diskon, metode pembayaran, status pesanan, dan refund.",
    accentHex: "#1D4ED8",
    textClass: "text-blue-800",
    softBgClass: "bg-blue-50",
    borderClass: "border-blue-200",
  },
  support: {
    id: "support",
    name: "Customer Support & Retention Agent",
    shortTitle: "Tech Support",
    initials: "SR",
    description:
      "Kendala teknis, panduan penggunaan langkah demi langkah, keluhan, dan retensi.",
    accentHex: "#B45309",
    textClass: "text-amber-800",
    softBgClass: "bg-amber-50",
    borderClass: "border-amber-200",
  },
};

export const JOURNEY_STAGES: {
  id: JourneyStage;
  label: string;
  caption: string;
}[] = [
  { id: "Awareness", label: "Awareness", caption: "Kenali produk" },
  { id: "Consideration", label: "Consideration", caption: "Bandingkan paket" },
  { id: "Purchase", label: "Purchase", caption: "Bayar & promo" },
  { id: "After-Sales", label: "After-Sales", caption: "Dukungan & retensi" },
];

export const QUICK_SCENARIOS: QuickScenario[] = [
  {
    id: "pricing",
    label: "Tanya harga & paket",
    prompt:
      "Halo, saya punya kedai kopi dengan 2 cabang dan 6 kasir. Paket NusaCloud mana yang paling cocok dan berapa harganya?",
    hintAgent: "sales",
  },
  {
    id: "objection",
    label: "Harga terasa mahal",
    prompt:
      "Fitur paket Growth menarik, tapi Rp349.000 per bulan terasa agak berat untuk bisnis kami sekarang. Ada opsi lebih hemat?",
    hintAgent: "sales",
  },
  {
    id: "checkout",
    label: "Cara bayar & minta diskon",
    prompt:
      "Oke saya mau lanjut ambil paket Growth untuk bayar tahunan. Bagaimana cara bayarnya dan berapa total setelah diskon promo?",
    hintAgent: "billing",
  },
  {
    id: "order-status",
    label: "Cek status pesanan",
    prompt:
      "Tolong cek status pesanan saya dengan nomor #ORD-2026-1088, tadi saya sudah scan QRIS tapi akunnya belum aktif.",
    hintAgent: "billing",
  },
  {
    id: "complaint",
    label: "Produk bermasalah / komplain",
    prompt:
      "Saya sudah kecewa sekali! Sejak pagi printer Bluetooth kasir tidak mau terhubung ke aplikasi dan transaksi antre panjang. Tolong bantu segera!",
    hintAgent: "support",
  },
];

export const DEFAULT_KNOWLEDGE_BASE = `=== PROFIL BISNIS ===
Nama Produk: NusaCloud POS & CRM
Deskripsi: Aplikasi kasir digital, manajemen stok real-time, dan laporan penjualan otomatis berbasis cloud untuk UMKM, kafe, restoran, dan ritel di Indonesia.
Jam Operasional CS Manusia (Eskalasi): Senin–Sabtu, 08.00–21.00 WIB.

=== KATALOG PAKET & HARGA ===
1. Paket Starter — Rp149.000 / bulan
   - Cocok untuk: 1 outlet / usaha rintisan
   - Kapasitas: Maks. 2 perangkat kasir, 500 SKU produk
   - Fitur: Kasir digital, struk WhatsApp, laporan harian otomatis, dukungan chat jam kerja.

2. Paket Growth (Terpopuler) — Rp349.000 / bulan
   - Cocok untuk: Bisnis berkembang dengan 2–5 cabang
   - Kapasitas: Maks. 10 perangkat kasir, SKU tanpa batas
   - Fitur: Semua fitur Starter + manajemen stok lintas cabang, resep & HPP otomatis, program loyalti pelanggan, integrasi QRIS dinamis, dukungan prioritas.

3. Paket Enterprise — Rp899.000 / bulan
   - Cocok untuk: Jaringan ritel & F&B (>5 cabang)
   - Kapasitas: Perangkat & cabang tanpa batas
   - Fitur: Semua fitur Growth + Open API & integrasi ERP/akuntansi, Dedicated Account Manager, SLA uptime 99,9%, pelatihan tim langsung.

Add-on Opsional:
- Tambah 1 Cabang (Starter): Rp99.000 / bulan
- Printer Thermal Bluetooth 58mm: Rp425.000 (beli putus, garansi 1 tahun)
- Paket WhatsApp Broadcast Otomatis: Rp75.000 / bulan (1.000 pesan)

=== KEBIJAKAN PROMO & DISKON ===
- Diskon Bayar Tahunan (Kode: HEMAT20): Potongan 20% untuk pembayaran 12 bulan di muka pada semua paket.
  Contoh Paket Growth Tahunan: 12 x Rp349.000 = Rp4.188.000 -> Diskon 20% (Rp837.600) = Total Rp3.350.400 / tahun (setara Rp279.200/bulan).
  Contoh Paket Starter Tahunan: 12 x Rp149.000 = Rp1.788.000 -> Diskon 20% (Rp357.600) = Total Rp1.430.400 / tahun (setara Rp119.200/bulan).
- Promo Pelanggan Baru (Kode: BARU50K): Potongan langsung Rp50.000 khusus pembayaran bulan pertama (tidak dapat digabung dengan HEMAT20).
- Catatan Transparansi: Semua harga sudah termasuk PPN (tidak ada biaya tersembunyi).

=== METODE PEMBAYARAN ===
- QRIS Dinamis (verifikasi otomatis maksimal 2 menit)
- Virtual Account Bank: BCA, Mandiri, BNI, BRI (verifikasi otomatis)
- Kartu Kredit / Debit Online (Visa & Mastercard, tersedia cicilan 3–6 bulan untuk paket tahunan)
- Transfer Bank Manual (verifikasi 1x15 menit pada jam kerja)

=== KEBIJAKAN GARANSI & REFUND ===
- Uji coba gratis 7 hari tanpa kartu kredit.
- Garansi uang kembali 14 hari kalender sejak pembayaran pertama jika produk tidak sesuai kebutuhan.
- Proses pengembalian dana (refund) memakan waktu 2–3 hari kerja setelah pengajuan diverifikasi tim Billing.

=== DATA SIMULASI STATUS PESANAN ===
- #ORD-2026-1042 | Paket Starter (Tahunan) | Status: Lunas & Aktif | Metode: VA BCA
- #ORD-2026-1088 | Paket Growth (Bulanan) | Status: Menunggu Konfirmasi QRIS (sedang dalam pengecekan sistem pembayaran, biasanya selesai 5–10 menit) | Total: Rp299.000 (pakai BARU50K)
- #ORD-2026-1095 | Paket Growth (Bulanan) | Status: Proses Refund disetujui (dana diperkirakan masuk ke rekening 2 hari kerja lagi)

=== PANDUAN TROUBLESHOOTING (SUPPORT) ===
1. Printer Thermal Bluetooth Tidak Terhubung:
   - Pastikan daya baterai printer minimal 20% dan indikator lampu menyala stabil.
   - Buka Pengaturan Bluetooth di tablet/HP -> pilih "Lupakan Perangkat" (Forget Device) pada printer NusaPrint/Thermal.
   - Matikan printer selama 10 detik lalu nyalakan kembali.
   - Pairing ulang via menu Pengaturan > Perangkat Keras > Hubungkan Printer di dalam aplikasi NusaCloud (bukan langsung dari menu HP), lalu tekan "Tes Cetak".
   - Jika masih gagal, gunakan kabel USB-OTG sementara atau hubungi eskalasi teknis untuk pengecekan firmware.
2. Sinkronisasi Stok Tertunda:
   - Periksa koneksi internet dan tarik layar ke bawah pada menu Stok untuk force refresh.
   - Pastikan tidak ada transaksi offline yang tertahan di antrean menu Riwayat > Sinkronisasi.
3. Lupa Password / Kendala OTP Login:
   - Gunakan opsi "Kirim Ulang OTP" via WhatsApp setelah 60 detik.
   - Pastikan nomor WhatsApp terdaftar dengan awalan +62 tanpa angka 0 di depan.`;
