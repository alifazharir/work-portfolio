# Panduan Studio portofolio

Buka **Studio lokal** di bagian bawah portofolio atau buka `admin/`. Studio memakai bahasa Indonesia, termasuk saat halaman publik sedang dalam mode EN. Semua perubahan dan berkas hanya tersimpan di profil peramban, alamat situs, dan jalur situs yang sama. Siapa pun dapat membuka simulasi lokal ini. Belum ada akun admin atau basis data bersama.

## Menulis dalam dua bahasa

1. Buka koleksi, lalu pilih **Tambah entri** atau ikon pensil untuk menyunting entri yang ada.
2. Isi **Teks utama** dalam bahasa Indonesia. Tulis judul seperti *Claim Intern* langsung dalam bahasa Inggris jika ingin mempertahankannya. Mode ID menampilkan isi kolom ini apa adanya.
3. Buka **Versi Inggris** untuk memeriksa teks di halaman EN. Setiap kolom menampilkan teks utama sebagai acuan. Padanan yang sudah tersedia untuk frasa Indonesia yang sama persis akan terisi saat kamu menulis frasa tersebut. Untuk kalimat baru, isi terjemahan sendiri atau klik **Terjemahkan** jika peramban mendukung penerjemahan Indonesia ke Inggris. Peramban mungkin perlu mengunduh paket bahasa.
4. Kosongkan kolom Inggris untuk memakai teks utama di kedua bahasa. Perubahan di kolom Inggris hanya berlaku di mode EN. Saat kamu mengganti teks utama, periksa kembali versi Inggris untuk bagian itu karena terjemahan lama bisa kehilangan konteks.
5. Pilih **Simpan perubahan**, lalu periksa mode ID dan EN di tab portofolio. Kamu dapat beralih tab bahasa sambil mengisi formulir tanpa kehilangan lampiran.

Contoh untuk pengalaman kerja

| Kolom | Teks utama | Versi Inggris | Tampilan ID | Tampilan EN |
| --- | --- | --- | --- | --- |
| Judul | Claim Intern | Kosongkan | Claim Intern | Claim Intern |
| Kategori | Magang | Internship | Magang | Internship |

Tulis satu paragraf rincian atau satu topik per baris. Setiap baris dan keterangan gambar dapat memiliki padanan sendiri. Entri **Tautan kontak** menggunakan nama layanan dan alamat yang sama untuk kedua bahasa.

## Menampilkan dan menyembunyikan konten

- Biarkan **Terbit** tanpa centang untuk menyimpan draf. Ikon mata mengatur apakah entri muncul di pratinjau lokal. **Status kegiatan** menjelaskan status pekerjaan, misalnya sedang berjalan.
- Ikon tempat sampah menghapus entri setelah konfirmasi. Jika ada perubahan di tab lain, tutup penyunting dan pilih **Muat ulang** sebelum melanjutkan.
- Di **Urutan bagian**, angka lebih kecil tampil lebih dahulu. Bagian tanpa entri terbit disembunyikan. **Kontak** selalu berada di bagian bawah. Profil menyediakan nama dan pengantar di beranda.
- Di **Pengalaman kerja**, isi **Awal linimasa** dengan tahun dan bulan, misalnya `2026-02`. Peran terbaru muncul di kanan. Di **Organisasi & pengabdian**, gunakan **Judul kartu** untuk menyingkat nama peran. Pengunjung dapat membuka kartu untuk melihat rinciannya.

## Karya, sertifikasi, dan prestasi

Di **Proyek**, seret gagang enam titik di kiri judul atau fokuskan gagang dan gunakan tombol panah atas atau bawah. Urutan langsung tersimpan di peramban. Publikasi tetap menempati posisinya dan status unggulan mengikuti posisi.

Untuk menyusun keduanya sekaligus, pilih **Proyek** atau **Publikasi**, lalu **Atur urutan**. Seret gagang di kiri dengan mouse atau jari. Tombol panah juga dapat memindahkan karya satu posisi. Daftar ini mencakup draf dan kedua jenis karya. Posisi **Unggulan** tetap di atas sehingga karya yang bertukar posisi melewati batas tersebut juga bertukar status unggulan. Pilih **Simpan urutan** untuk memperbarui pratinjau lokal atau **Batal** untuk membuang perubahan.

Di **Urutan bagian**, sunting **Karya pilihan** atau **Prestasi** lalu isi **Jumlah yang tampil di beranda** dengan bilangan bulat positif. Nilai awal keduanya tiga. Pengunjung dapat membuka seluruh daftar lalu meringkasnya kembali. Halaman terpisah menampilkan seluruh daftar. Semua sertifikasi yang terbit langsung tampil.

**Karya pilihan** menggabungkan proyek dan publikasi. Entri **Unggulan** didahulukan, kemudian setiap kelompok mengikuti **Urutan tampilan**. Urutan awalnya analisis survival, FINDES, dan risiko kardiovaskular. Untuk prestasi, gunakan **Urutan tampilan**. Kolom **Jenis** menentukan kategori di samping sertifikasi atau prestasi, sedangkan tanggal muncul di rincian.

Gunakan **URL sumber** dan **Teks tautan sumber** untuk referensi. Pada proyek, kamu juga bisa mencantumkan URL repositori dan demo.

## Foto dan dokumen

- **Foto pilihan** memuat potret dan foto kegiatan di beranda. Foto terbit pertama tampil saat halaman dibuka. Isi judul deskriptif sebagai teks alternatif.
- Gunakan **Gambar galeri** untuk melampirkan satu atau beberapa berkas JPEG, PNG, atau WebP pada pengalaman kerja, organisasi, proyek, publikasi, sertifikasi, atau prestasi. Ukuran maksimum 5 MB per gambar. Isi keterangannya. Untuk menghapus satu gambar, klik ikon tempat sampah di samping keterangannya dan simpan.
- Bila ada, gambar utama muncul sebelum galeri. Kolom **Dokumen pendukung** menerima satu PDF hingga 5 MB. Pastikan media yang akan dibagikan aman untuk dilihat publik.

## Angka dan kontak

Di **Angka di beranda**, sunting **Jumlah Proyek**. Centang **Hitung proyek terbit secara otomatis** untuk menghitung seluruh proyek yang terbit. Hapus centang untuk mengisi nilai sendiri. Jumlah ujian PAI diisi manual. Angka dapat memuat desimal, persen, atau tanda tambah di akhir.

Di **Tautan kontak**, sunting tujuan LinkedIn, GitHub, atau WhatsApp. Untuk mengaktifkan ikon lain, terbitkan entri berjudul **Email** dengan alamat `mailto:` atau **ORCID** dengan URL profil.

## Penyimpanan

Menghapus data situs dapat menghilangkan perubahan lokal. Untuk memperbarui versi yang dibagikan, kelola data sumber di `public/content/records.json` dan `public/content/sections.json`. Simpan padanan Inggris dalam `en` dan keterangan Inggris gambar dalam `caption_en`. Simpan media publik di `public/media/`, lalu bangun ulang situs. Integrasi Supabase ditunda.
