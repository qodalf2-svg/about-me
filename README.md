# about-me

Halaman personal untuk **Qodri Alfauja (Fauzan)** yang di-host di GitHub Pages dengan custom domain `qodrialfauja.my.id`.

## Struktur File

- `index.html`: halaman utama single page responsif (mobile, tablet, hingga desktop) berisi 3D hanging lanyard pass, layar pemilihan tema latar (Gunung, Laut, Perkotaan), hero langit Klaten & panorama latar, Tentang, deck kartu 3D Keahlian, Proyek, Kontak, pemilih tema di bagian bawah, dan pemutar musik latar
- `style.css`: tipografi `Bricolage Grotesque`, `DM Sans`, dan `JetBrains Mono`, palet adaptif per tema latar, permukaan kontras tinggi, skala radius terstruktur, dan responsif penuh tanpa overflow
- `script.js`: WebGL ocean water shader real-time (dual-phase flow advection + gelombang Gerstner di atas foto panorama), simulasi lalu lintas multi-jalur tema Perkotaan, atmosfer langit WIB (`Asia/Jakarta`), kartu lanyard 3D + layar pilih tema pasca-potong tali, deck kartu 3D keahlian, dan pemutar audio otomatis saat mulai menggulir (tanpa dependensi eksternal)
- `assets/audio/bertaut.mp3`: musik latar Bertaut oleh Nadin Amizah (mulai dengan fade-in saat pengunjung menggulir halaman)
- `404.html`: halaman fallback jika alamat tidak ditemukan
- `favicon.svg`: ikon tab browser (monogram Q)
- `CNAME`: konfigurasi custom domain `qodrialfauja.my.id`
- `.nojekyll`: menyajikan file statis langsung tanpa proses Jekyll
