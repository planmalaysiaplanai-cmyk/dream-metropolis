# PLANKids Dream Metropolis

Permainan ini mempunyai leaderboard awam bersama. Pemain hanya menghantar nama panggilan, nama bandar, level, skor dan masa—jangan minta nama sebenar kanak-kanak.

## Supabase leaderboard

1. Cipta projek di Supabase.
2. Buka **SQL Editor**, kemudian jalankan fail [`supabase_schema.sql`](supabase_schema.sql).
3. Dapatkan **Project URL** dan **Secret key** daripada Project Settings → API.
4. Dalam Vercel, buka Project Settings → Environment Variables dan tambah:

   - `SUPABASE_URL` = Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = Secret key

   Secret key hanya diletakkan di Vercel/server. Jangan masukkan ke browser atau GitHub.

Selepas deployment baharu, `/api/rankings` akan membaca 100 rekod teratas dan pemain baharu akan tersenarai untuk semua orang.

## Jalankan di komputer sendiri

```bash
npm install
SUPABASE_URL=https://PROJECT_REF.supabase.co SUPABASE_SERVICE_ROLE_KEY=YOUR_SECRET_KEY npm run dev
```

Buka `http://localhost:8080`.

## Penting tentang pertandingan

- Leaderboard awam sesuai untuk aktiviti pendidikan dan santai.
- Skor masih dikira dalam browser, jadi ia bukan sistem anti-penipuan untuk pertandingan berhadiah tinggi.
- Anda boleh memilih pemenang berdasarkan rekod `complete`, level, skor dan masa dalam Supabase Table Editor.
