# VM kelompok melalui VPN

VM Linux membutuhkan Python 3, tar, Docker Engine dan Docker Compose v2.20+ dengan izin menjalankan Compose. Siapkan port 3000 untuk web melalui jaringan privat. MySQL dan FastAPI hanya di jaringan Compose. Tidak perlu Adminer.

1. Hubungkan VPN. Untuk koneksi pertama, siapkan sidik jari kunci host dari pengelola VM. Cocokkan saat OpenSSH meminta konfirmasi. Masukkan sandi di prompt SSH.
2. Di root repositori pada commit yang akan ditampilkan, jalankan `python scripts/deploy_vpn.py IP_VM USER`. Ganti `IP_VM` dan `USER` dengan alamat privat dan akun SSH. Skrip mengirim berkas dari Git ke `~/warkop-mandiri-vpn`, membangun layanan, menunggu pemeriksaan kesehatan dan menguji prediksi publik dari laptop.
3. Saat pertama kali dijalankan, VM membuat konfigurasi `deploy/.env` dan akun aplikasi di `deploy/accounts.secret`. Berikan akun aplikasi sesuai peran secara privat. Jangan bagikan akses SSH. Simpan cadangan konfigurasi beserta volume database dan model.
4. Anggota dengan akses VPN dapat membuka `http://IP_VM:3000/`. Periksa **Masuk tim → Beranda → Peringkat**. Database demo baru memuat 60 draf riset otomatis. Untuk mulai tanpa katalog, tetapkan `WM_DEMO_CATALOG=0` di lingkungan Compose sebelum peluncuran pertama. Database lokal tidak dipindahkan oleh skrip.

Gunakan ulang langkah 2 untuk memperbarui kode. Volume `db` dan `models` digunakan kembali; skrip akun hanya mengisi hash placeholder saat inisialisasi. Jangan hapus volume untuk memperbarui aplikasi. Untuk akses di luar VPN, minta pengelola menyediakan domain dan reverse proxy HTTPS dengan akses tim yang sesuai.

## Paket GitHub Release

`python scripts/deploy_vpn.py --package warkop-vm.tar.gz` membuat paket dari commit aktif untuk VM. Paket ini juga tersedia di lampiran rilis. Untuk instalasi langsung di VM Linux, salin paket ke direktori home, lalu jalankan:

```sh
umask 077
mkdir -p ~/warkop-mandiri-vpn
cd ~/warkop-mandiri-vpn
tar -xzf ~/warkop-vm.tar.gz
chmod 644 database/schema.sql database/seed_baseline.sql
python3 deploy/start.py IP_VM
```

Ganti `IP_VM` dengan IP privat VM. Jika pengelola VM mewajibkan `sudo` untuk Docker, jalankan `python3 deploy/start.py IP_VM --sudo` di terminal interaktif VM. Opsi ini hanya menjalankan perintah Docker Compose dengan sudo. Periksa `http://IP_VM:3000/revision.txt` dari jaringan VPN. Isinya harus sama dengan SHA commit rilis. Alur SSH memeriksa halaman awal, prediksi publik, dan SHA secara otomatis.
