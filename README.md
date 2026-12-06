# PLANKids Dream Metropolis

Permainan ini kini mempunyai papan markah bersama. Setiap pemain menerima `rankId` rawak dalam pelayar mereka; rekod terbaik bagi ID itu sahaja dikemas kini dalam Firestore. Nama panggilan dan nama bandar sahaja dihantar—jangan minta nama sebenar kanak-kanak.

## Jalankan di komputer sendiri

```bash
npm install
npm run dev
```

Buka `http://localhost:8080`. Untuk rekod bersama semasa pembangunan, log masuk ke projek GCP dengan `gcloud auth application-default login` atau tetapkan `GOOGLE_APPLICATION_CREDENTIALS` kepada service-account key yang mempunyai akses Firestore.

## Terbitkan ke GCP dan jana pautan permainan

1. Cipta atau pilih projek GCP, kemudian hidupkan billing dan Firestore (pilih **Native mode** dan lokasi pangkalan data yang sesuai, contohnya `asia-southeast1`).
2. Dalam terminal pada folder ini, jalankan:

```bash
gcloud auth login
gcloud config set project PROJECT_ID_ANDA
gcloud services enable run.googleapis.com firestore.googleapis.com cloudbuild.googleapis.com
gcloud firestore databases create --location=asia-southeast1
gcloud run deploy dream-metropolis --source . --region=asia-southeast1 --allow-unauthenticated
```

3. Arahan terakhir memaparkan **Service URL**. Itulah pautan yang anda boleh kongsi kepada semua pemain.

Cloud Run menggunakan service account runtime lalai. Jika API tidak boleh membaca atau menulis Firestore, beri service account Cloud Run peranan `roles/datastore.user` dalam projek tersebut.

## Penting tentang pertandingan

- Papan markah diurus pada pelayan dan tidak lagi bergantung pada `localStorage` sahaja.
- Permainan ini masih mengira markah dalam pelayar. Oleh itu, leaderboard sesuai untuk aktiviti santai/pendidikan, bukan pertandingan berhadiah yang memerlukan pencegahan penipuan. Untuk pertandingan formal, tambah pengesahan pemain atau kiraan markah di pelayan.
- Rekod lama boleh dipadamkan daripada koleksi Firestore `dreamMetropolisRankings` di Google Cloud Console.
