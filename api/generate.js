// Berjalan di server Vercel. API key dibaca dari Environment Variable, tidak pernah dikirim ke browser.
module.exports = async (req, res) => {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan metode POST' });
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY belum diatur di Vercel' });

    const bersih = (v, max) => String(v || '').trim().slice(0, max);
    const jabatan = bersih(req.body?.jabatan, 150);
    const catatan = bersih(req.body?.catatan, 600);
    const sekolah = bersih(req.body?.sekolah, 150) || 'SMP Negeri 3 Mojolaban';
    if (!jabatan) return res.status(400).json({ error: 'Nama tugas/jabatan kosong' });

    const systemPrompt = `Anda adalah konsultan manajemen mutu pendidikan dan tata kelola SMP di Indonesia.
Tugas Anda adalah menyusun isi dokumen "Standar Operasional Prosedur (SOP)" dan Tupoksi lengkap untuk satuan pendidikan ${sekolah}.
Aturan keluaran:
1. Keluarkan HANYA kode HTML bersih (tanpa tag <html>, <head>, <body>, tanpa blok markdown \`\`\`html, tanpa kop surat, dan tanpa tanda tangan kepala sekolah karena kop dan tanda tangan sudah otomatis ditambahkan oleh aplikasi).
2. Gunakan struktur yang rapi, formal, dan lengkap seperti dokumen resmi sekolah:
   - <h1>STANDAR OPERASIONAL PROSEDUR (SOP) [NAMA JABATAN/TUGAS]</h1>
   - <h2>1. Pengertian / Pendahuluan</h2> (<p>)
   - <h2>2. Dasar Hukum</h2> (<ol> dengan regulasi nasional Indonesia yang relevan & mutakhir seperti UU No. 20 Tahun 2003, PP No. 57/2021 jo. PP No. 4/2022, Permendikbudristek No. 47/2023 tentang Standar Pengelolaan, serta regulasi spesifik sesuai jabatan tersebut dan ketentuan ${sekolah})
   - <h2>3. Tujuan</h2> (<ol>)
   - <h2>4. Ruang Lingkup</h2> (<p>)
   - <h2>5. Tugas dan Tanggung Jawab</h2> (gunakan <h3> sub-bagian dan <ul> jika relevan)
   - <h2>6. Prosedur Pelaksanaan / Proses Kerja</h2> (WAJIB sertakan <table> HTML dengan kolom: No, Tahap, Uraian Langkah-Langkah)
   - <h2>7. Dokumen yang Dikelola / Bukti Kerja</h2> (<ul>)
   - <h2>8. Evaluasi, Monitoring, dan Catatan</h2> (<ol> atau <ul>)
   - <h2>9. Penutup</h2> (<p>)
3. Gunakan Bahasa Indonesia baku dan profesional sesuai kaidah administrasi pendidikan.`;
    const userPrompt = `Buatkan dokumen SOP dan Tupoksi lengkap untuk tugas/jabatan: "${jabatan}" di ${sekolah}.${catatan ? ` Catatan/fokus tambahan: ${catatan}` : ''}`;

    try {
        const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents: [{ parts: [{ text: userPrompt }] }]
            })
        });
        const result = await response.json();
        if (!response.ok) return res.status(response.status).json({ error: result?.error?.message || 'Permintaan ke Gemini gagal' });
        const text = result?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
        return res.status(200).json({ text });
    } catch (err) {
        return res.status(502).json({ error: 'Tidak bisa menghubungi Gemini' });
    }
};

module.exports.config = { maxDuration: 60 };
