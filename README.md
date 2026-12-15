# Kaptan: Kara Vardiya

M/V ÇİLE'nin İstanbul → Avrupa seferi. 60 gün, 4. Kaptan, 48 saatte 2 saat uyku.

## Çalıştırma

Derleme yok: düz statik dosyalar (ES modülleri + `vendor/three`). Herhangi bir statik sunucu yeter:

```bash
python3 -m http.server 8080
```

Sonra `http://localhost:8080`. GitHub Pages'e olduğu gibi yüklenebilir (PWA: manifest + service worker, localhost dışında devreye girer).

## Kontroller

- Mobil: sol yarıda joystick, sağ altta **E** (etkileşim) ve koşma tuşu, iki parmakla yakınlaştırma.
- Masaüstü: WASD / ok tuşları, **E** veya Boşluk, Shift koşma, fare tekerleği yakınlaştırma, **M** harita, **Esc** duraklat.

## Yapı

- `src/engine` — renderer (kalite kademeleri, post-process), ses (WebAudio sentez), girdi
- `src/world` — gökyüzü, Gerstner okyanus, gemi, navigasyon, VFX, kıyı/liman manzarası
- `src/actors` — iskeletli prosedürel karakterler
- `src/game` — oyun döngüsü, rota, arayüz
- `src/minigames` — 24 genel + 20 event mini oyunu (Canvas 2D)
- `src/content` — tüm Türkçe metinler (diyaloglar, dedikodu, görevler, eventler, sonlar)
- `docs/CONTRACT.md` — içerik ve mini oyun sözleşmesi
