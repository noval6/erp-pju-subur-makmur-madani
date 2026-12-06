import { prisma } from "./prisma";

let seededChecked = false;

export async function ensureSeeded() {
  if (seededChecked) return;
  try {
    const count = await prisma.project.count();
    if (count > 0) {
      seededChecked = true;
      return;
    }

    // Database baru/kosong -> isi data contoh Subur Makmur Madani otomatis
    const pjuJlRaya = await prisma.project.create({
      data: {
        code: "PJU-2026-001",
        name: "Pemasangan PJU LED Ruas Jl. Soekarno Hatta (40 Titik)",
        agency: "Dinas Perhubungan Kota Bandung",
        location: "Kec. Buahbatu - Kiaracondong",
        contractValue: 485_000_000,
        taxConsultantRate: 0.01,
        taxConsultantFee: 4_850_000,
        status: "BERJALAN",
        startDate: new Date("2026-10-01"),
        endDate: new Date("2026-12-30"),
        notes: "Termin 1 sudah cair 40%. Sisa 12 titik pemasangan lampu.",
      },
    });

    const pjuKabupaten = await prisma.project.create({
      data: {
        code: "PJU-2026-002",
        name: "Pengadaan & Pemasangan PJU Tenaga Surya Desa Cimenyan",
        agency: "Dinas PUPR Kabupaten Bandung",
        location: "Kec. Cimenyan",
        contractValue: 260_000_000,
        taxConsultantRate: 0.01,
        taxConsultantFee: 2_600_000,
        status: "BERJALAN",
        startDate: new Date("2026-10-20"),
        endDate: new Date("2026-12-20"),
        notes: "Ada penambahan galian pondasi batu di 5 titik.",
      },
    });

    const pjuRetensi = await prisma.project.create({
      data: {
        code: "PJU-2026-003",
        name: "Rehabilitasi Jaringan PJU Kawasan Alun-Alun Cimahi",
        agency: "Dinas Perhubungan Kota Cimahi",
        location: "Alun-Alun Cimahi",
        contractValue: 180_000_000,
        taxConsultantRate: 0.01,
        taxConsultantFee: 1_800_000,
        status: "RETENSI",
        startDate: new Date("2026-07-15"),
        endDate: new Date("2026-09-30"),
        notes: "Masa pemeliharaan 6 bulan, retensi 5% cair Maret 2027.",
      },
    });

    const pjuSurvey = await prisma.project.create({
      data: {
        code: "PJU-2026-004",
        name: "Pemasangan PJU Ruas Jalan Lingkar Selatan (25 Titik)",
        agency: "Dinas Perhubungan Prov. Jawa Barat",
        location: "Lingkar Selatan",
        contractValue: 320_000_000,
        taxConsultantRate: 0.01,
        taxConsultantFee: 3_200_000,
        status: "SURVEY",
        startDate: new Date("2026-12-15"),
        endDate: new Date("2027-02-28"),
        notes: "Tahap survey titik pondasi & koordinasi PLN.",
      },
    });

    await prisma.rabItem.createMany({
      data: [
        {
          projectId: pjuJlRaya.id,
          itemName: "Tiang PJU Oktagonal Galvanis 9m Single Arm",
          category: "MATERIAL",
          unit: "btg",
          contractQty: 40,
          unitCost: 3_450_000,
          actualQty: 40,
        },
        {
          projectId: pjuJlRaya.id,
          itemName: "Lampu PJU LED 120W Philips BRP372",
          category: "MATERIAL",
          unit: "unit",
          contractQty: 40,
          unitCost: 2_650_000,
          actualQty: 28,
        },
        {
          projectId: pjuJlRaya.id,
          itemName: "Kabel NYFGBY 4x10mm",
          category: "MATERIAL",
          unit: "m",
          contractQty: 1400,
          unitCost: 48_000,
          actualQty: 1450,
          notes: "Ada belokan jalur di simpang samsat (+50m)",
        },
        {
          projectId: pjuJlRaya.id,
          itemName: "Angkur Bolt M22 + Baseplate + Cor Pondasi",
          category: "MATERIAL",
          unit: "set",
          contractQty: 40,
          unitCost: 650_000,
          actualQty: 40,
        },
        {
          projectId: pjuJlRaya.id,
          itemName: "Jasa Galian, Erection Tiang & Instalasi",
          category: "JASA",
          unit: "titik",
          contractQty: 40,
          unitCost: 850_000,
          actualQty: 32,
        },
        {
          projectId: pjuKabupaten.id,
          itemName: "Tiang PJU Oktagonal 7m + Bracket Panel Surya",
          category: "MATERIAL",
          unit: "btg",
          contractQty: 25,
          unitCost: 2_800_000,
          actualQty: 25,
        },
        {
          projectId: pjuKabupaten.id,
          itemName: "Paket Lampu PJU Solar Cell All-in-One 80W + Baterai LiFePO4",
          category: "MATERIAL",
          unit: "unit",
          contractQty: 25,
          unitCost: 4_200_000,
          actualQty: 25,
        },
        {
          projectId: pjuKabupaten.id,
          itemName: "Jasa Galian Pondasi & Erection Medan Perbukitan",
          category: "JASA",
          unit: "titik",
          contractQty: 25,
          unitCost: 1_100_000,
          actualQty: 28,
          notes: "Medan berbatu butuh sewa jackhammer",
        },
        {
          projectId: pjuRetensi.id,
          itemName: "Lampu PJU LED 90W Retrofit + Driver",
          category: "MATERIAL",
          unit: "unit",
          contractQty: 50,
          unitCost: 1_950_000,
          actualQty: 52,
          notes: "2 unit tambahan penggantian lampu rusak di taman",
        },
        {
          projectId: pjuRetensi.id,
          itemName: "Panel KWH Meter & Kontaktor Timer Otomatis",
          category: "MATERIAL",
          unit: "unit",
          contractQty: 3,
          unitCost: 6_500_000,
          actualQty: 3,
        },
        {
          projectId: pjuRetensi.id,
          itemName: "Jasa Pemasangan & Sewa Skylift",
          category: "JASA",
          unit: "ls",
          contractQty: 1,
          unitCost: 24_000_000,
          actualQty: 1,
        },
        {
          projectId: pjuSurvey.id,
          itemName: "Tiang PJU Oktagonal 9m Double Arm",
          category: "MATERIAL",
          unit: "btg",
          contractQty: 25,
          unitCost: 4_100_000,
          actualQty: 0,
        },
        {
          projectId: pjuSurvey.id,
          itemName: "Lampu PJU LED 150W",
          category: "MATERIAL",
          unit: "unit",
          contractQty: 50,
          unitCost: 2_850_000,
          actualQty: 0,
        },
      ],
    });

    const mandorAsep = await prisma.mandor.create({
      data: { name: "Kang Asep (Tim Galian & Tiang)", phone: "0812-2345-6701" },
    });
    const mandorDedi = await prisma.mandor.create({
      data: { name: "Pak Dedi (Tim Instalasi Listrik)", phone: "0813-9876-5402" },
    });

    await prisma.cashTransaction.createMany({
      data: [
        {
          date: new Date("2026-10-05"),
          type: "IN",
          category: "PROYEK",
          projectId: pjuJlRaya.id,
          amount: 194_000_000,
          description: "Pencairan Termin 1 (40%) - Dishub Kota Bandung",
          referenceNo: "SP2D-001/X/2026",
          createdBy: "OWNER",
        },
        {
          date: new Date("2026-10-25"),
          type: "IN",
          category: "PROYEK",
          projectId: pjuKabupaten.id,
          amount: 130_000_000,
          description: "Pencairan Termin 1 (50%) - Dinas PUPR Kab. Bandung",
          referenceNo: "SP2D-014/X/2026",
          createdBy: "OWNER",
        },
        {
          date: new Date("2026-09-28"),
          type: "IN",
          category: "PROYEK",
          projectId: pjuRetensi.id,
          amount: 171_000_000,
          description: "Pencairan Termin 95% (Sisa Retensi 5%) - Dishub Cimahi",
          referenceNo: "SP2D-088/IX/2026",
          createdBy: "OWNER",
        },
        {
          date: new Date("2026-10-12"),
          type: "OUT",
          category: "PROYEK",
          projectId: pjuJlRaya.id,
          amount: 138_000_000,
          description: "Pelunasan 40 btg Tiang Oktagonal 9m ke Pabrik Baja",
          referenceNo: "INV-PB-2026-11",
          createdBy: "ADMIN",
        },
        {
          date: new Date("2026-11-02"),
          type: "OUT",
          category: "PROYEK",
          projectId: pjuKabupaten.id,
          amount: 175_000_000,
          description: "Pembelian Paket Solar Cell 80W + Tiang 7m (25 set)",
          referenceNo: "INV-SC-882",
          createdBy: "ADMIN",
        },
        {
          date: new Date("2026-09-10"),
          type: "OUT",
          category: "PROYEK",
          projectId: pjuRetensi.id,
          amount: 141_500_000,
          description: "Belanja Lampu LED 90W, Panel KWH & Sewa Skylift",
          referenceNo: "INV-CMH-09",
          createdBy: "ADMIN",
        },
        {
          date: new Date("2026-11-15"),
          type: "OUT",
          category: "OPERASIONAL_KANTOR",
          amount: 8_500_000,
          description: "Gaji Admin, Listrik Gudang & Internet Kantor Nov 2026",
          referenceNo: "OPS-NOV-01",
          createdBy: "ADMIN",
        },
        {
          date: new Date("2026-11-18"),
          type: "OUT",
          category: "PRIBADI_PRIVE",
          amount: 12_500_000,
          description: "Bayar Cicilan Mobil Pribadi & SPP Anak (Prive Owner)",
          referenceNo: "PRIVE-01",
          createdBy: "OWNER",
        },
        {
          date: new Date("2026-11-24"),
          type: "OUT",
          category: "PRIBADI_PRIVE",
          amount: 3_200_000,
          description: "Belanja Keperluan Rumah Tangga (Prive Owner)",
          referenceNo: "PRIVE-02",
          createdBy: "OWNER",
        },
      ],
    });

    const kasbonTx1 = await prisma.cashTransaction.create({
      data: {
        date: new Date("2026-11-10"),
        type: "OUT",
        category: "PROYEK",
        projectId: pjuJlRaya.id,
        amount: 15_000_000,
        description: "Cair Kasbon Mandor: Kang Asep (Upah galian & konsumsi)",
        referenceNo: "KSB-001",
        source: "KASBON_CAIR",
        createdBy: "ADMIN",
      },
    });

    await prisma.mandorKasbon.createMany({
      data: [
        {
          mandorId: mandorAsep.id,
          projectId: pjuJlRaya.id,
          date: new Date("2026-11-10"),
          entryType: "CAIR",
          amount: 15_000_000,
          description: "Kasbon operasional galian & cor pondasi minggu ke-2",
          receiptRef: "KSB-001",
          cashTransactionId: kasbonTx1.id,
        },
        {
          mandorId: mandorAsep.id,
          projectId: pjuJlRaya.id,
          date: new Date("2026-11-16"),
          entryType: "LAPORAN_NOTA",
          amount: 9_250_000,
          description: "Nota beli semen 40 zak, pasir 2 truk, dan upah harian 6 tukang",
          receiptRef: "WA-NOTA-1611",
        },
      ],
    });

    const kasbonTx2 = await prisma.cashTransaction.create({
      data: {
        date: new Date("2026-11-20"),
        type: "OUT",
        category: "PROYEK",
        projectId: pjuKabupaten.id,
        amount: 12_000_000,
        description: "Cair Kasbon Mandor: Pak Dedi (Sewa jackhammer & instalasi)",
        referenceNo: "KSB-002",
        source: "KASBON_CAIR",
        createdBy: "ADMIN",
      },
    });

    await prisma.mandorKasbon.createMany({
      data: [
        {
          mandorId: mandorDedi.id,
          projectId: pjuKabupaten.id,
          date: new Date("2026-11-20"),
          entryType: "CAIR",
          amount: 12_000_000,
          description: "Kasbon instalasi Cimenyan & sewa alat bobok batu",
          receiptRef: "KSB-002",
          cashTransactionId: kasbonTx2.id,
        },
        {
          mandorId: mandorDedi.id,
          projectId: pjuKabupaten.id,
          date: new Date("2026-11-25"),
          entryType: "LAPORAN_NOTA",
          amount: 8_400_000,
          description: "Nota sewa jackhammer 4 hari, solar genset & konsumsi tim",
          receiptRef: "WA-NOTA-2511",
        },
      ],
    });

    const itemTiang9m = await prisma.inventoryItem.create({
      data: {
        sku: "PJU-TNG-9M",
        name: "Tiang PJU Oktagonal Galvanis 9m",
        category: "TIANG",
        unit: "btg",
        stockQty: 12,
        avgUnitCost: 3_450_000,
        minStock: 5,
      },
    });

    const itemLed120 = await prisma.inventoryItem.create({
      data: {
        sku: "PJU-LED-120W",
        name: "Lampu PJU LED 120W Philips",
        category: "LAMPU_LED",
        unit: "unit",
        stockQty: 18,
        avgUnitCost: 2_650_000,
        minStock: 10,
      },
    });

    const itemKabel = await prisma.inventoryItem.create({
      data: {
        sku: "PJU-KBL-4X10",
        name: "Kabel NYFGBY 4x10mm",
        category: "KABEL",
        unit: "m",
        stockQty: 350,
        avgUnitCost: 48_000,
        minStock: 200,
      },
    });

    const itemAngkur = await prisma.inventoryItem.create({
      data: {
        sku: "PJU-ANG-M22",
        name: "Angkur Bolt M22 + Baseplate",
        category: "ANGKUR",
        unit: "set",
        stockQty: 4,
        avgUnitCost: 285_000,
        minStock: 10,
      },
    });

    await prisma.stockMovement.createMany({
      data: [
        {
          date: new Date("2026-10-15"),
          itemId: itemLed120.id,
          movementType: "KELUAR_PROYEK",
          qty: 28,
          unitCost: 2_650_000,
          totalCost: 74_200_000,
          toProjectId: pjuJlRaya.id,
          suratJalanNo: "SJ-2026-101",
          driverName: "Ujang",
          receiverName: "Pak Dedi",
          notes: "Pengiriman tahap 1 lampu LED 120W ke lokasi Soekarno Hatta",
        },
        {
          date: new Date("2026-10-18"),
          itemId: itemKabel.id,
          movementType: "KELUAR_PROYEK",
          qty: 1450,
          unitCost: 48_000,
          totalCost: 69_600_000,
          toProjectId: pjuJlRaya.id,
          suratJalanNo: "SJ-2026-102",
          driverName: "Ujang",
          receiverName: "Kang Asep",
          notes: "Pengiriman kabel NYFGBY 4x10mm (termasuk tambahan 50m)",
        },
        {
          date: new Date("2026-11-12"),
          itemId: itemAngkur.id,
          movementType: "PINJAM_ANTAR_PROYEK",
          qty: 10,
          unitCost: 285_000,
          totalCost: 2_850_000,
          fromProjectId: pjuJlRaya.id,
          toProjectId: pjuKabupaten.id,
          suratJalanNo: "SJ-2026-108",
          driverName: "Ujang",
          receiverName: "Pak Dedi",
          notes: "Pinjam 10 set angkur dari Soekarno Hatta untuk Cimenyan",
        },
        {
          date: new Date("2026-11-01"),
          itemId: itemTiang9m.id,
          movementType: "MASUK_SUPPLIER",
          qty: 12,
          unitCost: 3_450_000,
          totalCost: 41_400_000,
          supplierName: "PT Baja Galvanis Nusantara",
          notes: "Stok cadangan gudang",
        },
      ],
    });

    seededChecked = true;
  } catch (err) {
    console.error("Auto-seed skipped/failed:", err);
  }
}
