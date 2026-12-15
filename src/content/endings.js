// Endings. Host picks the first ending (by `priority`, high first) whose `cond` holds.
// cond keys: flag, notFlag, flags:[all], minRel:{npc:n}, minMoral, maxMoral, maxSleep, minMoney, minRep, maxParanoia.
// `epilogue:true` entries are shown AFTER the main ending if their cond also holds.

export const ENDINGS = [
  {
    id: 'collapse', priority: 100,
    title: 'Uyku Borcu',
    cond: { maxSleep: 5 },
    text: [
      "Gün 60, saat 23:12. Son vardiyanın son kaydını yazarken kalem elinden düştü. Sonra sen düştün.",
      "Uyandığında Anvers'te bir hastanedeydin. Beyaz çarşaf. Sessizlik. Pencereden bisikletler. Hemşire Felemenkçe bir şey söyledi, sonra İngilizce: 'Exhaustion. You need to sleep. A lot.'",
      "On dört saat uyudun. Sonra on iki. Sonra on. Kimse kapına vurmadı. Kimse 'efendi kaptan' demedi. Yemekte balık yoktu.",
      "Kaptan Haydar bir kutu çikolata bıraktı, üstünde not: 'Uyuyun. Bu bir emir. Kahve sonra.' Birinci Zabit 'dinlenme saatleri ihlali' raporunu yazdı ve bu kez kendi adını da ekledi.",
      "Avrupa'yı sonunda gördün: hastane penceresinden, yatay pozisyonda, kırk sekiz saatte kırk saat uyuyarak. Hayatının en iyi tatili."
    ]
  },
  {
    id: 'escape', priority: 50,
    title: 'Rotterdam\'da Bir Oda',
    cond: { flag: 'endEscape' },
    text: [
      "Rotterdam, Katendrecht. Dördüncü katta bir oda. Pencereden Maas nehri, uzakta Erasmus Köprüsü. Kira pahalı. Her şey dokuz euro. Umurunda değil.",
      "Römorkör şirketinde vardiya sabah yedide başlıyor, öğleden sonra dörtte bitiyor. Dörtte. Her gün. Pazar tatil. İlk pazar ne yapacağını bilemedin, oturup ağladın, sonra fırına gidip sıraya girdin.",
      "Bisikletin var. Kırmızı. İkinci el. Zili bozuk. Bisiklet yolunda bir yaşlı kadın sana Felemenkçe bağırdı, sen 'sorry' dedin, o da gülümsedi. Avrupa'da biri sana bağırıp sonra gülümsedi. Kalbin dayanmadı.",
      "Bazen limana inip gelen gemilere bakıyorsun. Paslı olanları seviyorsun. Bir gün ÇİLE'ye benzeyen bir dökme yükçü girdi, römorkörle yanaştırdın. Köprüde yorgun bir dördüncü kaptan vardı. Ona el salladın. O da sana küfretti. Anladın. Gülümsedin.",
      "Kapının üstünde bir kartpostal var. Lagos limanı. Arkasında: 'Kaptanım, burada da balık var. Sizi özledim. Umut.'"
    ]
  },
  {
    id: 'renew', priority: 50,
    title: 'Aynı Gemi, Yeni Ad',
    cond: { flag: 'endRenew' },
    text: [
      "ÇİLE'nin adı silindi, yerine 'M/V SABIR' yazıldı. Umut'un fikriydi. Yeni sahip ne demek olduğunu sormadı.",
      "Batı Afrika hattı. Lagos, Abidjan, Dakar. Sıcak. Nemli. Gülizar hâlâ homurdanıyor. Başmühendis Rıza ona yeni bir şarkı yazdı. Aşçı Sabri yeni balıklar keşfetti; hepsini çorba yaptı.",
      "Kaptan Haydar hâlâ kaptan. Hâlâ armatörün telefonunu açmıyor. Ama artık sana 'efendi kaptan' derken gözünü kırpıyor. Fark ettin. Sen de 'Efendi Kaptan Haydar' diyorsun. Birinci Zabit ikinizi de not ediyor.",
      "Hâlâ küfrediyorsun. Hâlâ uykusuzsun. Hâlâ Avrupa'yı düşünüyorsun. Ama gece köprüde Umut'a yıldızları gösterirken bir şey fark ettin: dümendeyken yüzün değişiyormuş. Umut haklıymış.",
      "Seyir defterinin son sayfasında, kendi el yazınla: 'Avrupa kaçmaz. Ama gemi kalkıyor.'"
    ]
  },
  {
    id: 'home', priority: 50,
    title: 'Sallanmayan Yatak',
    cond: { flag: 'endHome' },
    text: [
      "Ambarlı'dan Anvers'e altmış gün. Anvers'ten eve dört saat uçak. Uçakta uyudun. Taksi şoförü seni uyandırınca 'efendi kaptan' sandın, bağırdın. Şoför çok şaşırdı.",
      "Annen kapıda ağladı. Kedin seni tanımadı, sonra tanıdı, sonra yine tanımadı. Kendi yatağın sallanmıyordu. İlk gece hiç uyuyamadın. İkinci gece on altı saat uyudun.",
      "Maaşlar yattı. İki aylık. ITF sayesinde. Kaptan Haydar'a mesaj attın: 'Ödendi.' Cevap: 'Biliyorum. Kahve içiyorum. Siz de için.'",
      "Şimdi sabahları kahve içiyorsun, mahalle kahvesinde değil, köşedeki yeni açılan 'third wave' dükkânında. Dokuz lira değil, doksan lira. Avrupa fiyatı. Sıraya giriyorsun. Kimse girmiyor. Sen giriyorsun.",
      "Masanda Almanca kitap var, yarıya kadar okunmuş. Telefonda bir iş ilanı açık: Hamburg, liman kılavuzluk okulu. Başvuru son tarihi gelecek ay. Önce uyu, dedin kendine. Sonra düşün. Sonra Avrupa."
    ]
  },
  {
    id: 'drifted', priority: 10,
    title: 'Altmış Gün',
    cond: {},
    text: [
      "Altmış gün bitti. ÇİLE Anvers'te, yeni sahibini bekliyor. Sen iskele başında, çantan elinde, ne yapacağını bilmeden duruyorsun.",
      "Yağmur yağıyor. Avrupa yağmuru. Düzenli.",
      "Bir sonraki gemi, bir sonraki liman, bir sonraki 'efendi kaptan'. Belki. Belki değil. Önce bir kahve. Dokuz euro."
    ]
  },
  {
    id: 'internCaptain', priority: 0, epilogue: true,
    title: 'Epilog: Kaptan Umut',
    cond: { flags: ['internSaved', 'internTrust2'], minRel: { intern: 5 } },
    text: [
      "On iki yıl sonra. Hamburg, Burchardkai. Bir konteyner gemisinin köprüsünde genç bir kaptan. Üniforması düzgün, gözleri parlak. Hâlâ her sabah 'ne güzel bir gün' diyor.",
      "Gemiye yeni bir stajyer geliyor. Korkmuş, ıslak, çantası ağır. Kaptan Umut onu iskele başında karşılıyor.",
      "'Hoş geldin. Kaptan olmak mı istiyorsun? Güzel. Dünyanın en güzel mesleği. Can yeleğini her zaman giy. Bir saniye bile olsa. Ve bir gün biri sana bağırırsa, küfrederse, ama işini yaparsa, ona iyi bak. O seni sudan çıkaracak kişidir.'",
      "Kaptan kamarasında, lombozun yanında solmuş bir kartpostal var. Erasmus Köprüsü. Arkasında eğri bir el yazısı: 'Umut, kaptan olunca bana efendi kaptan de. Sadece bir kere. Sonra Kaptanım de. — Dördüncü.'",
      "Köprüde bir küfür duyuluyor. Birinci zabit şaşırıyor. Kaptan Umut gülümsüyor: 'Acil durum manevrası. Eski bir hocamdan.'"
    ]
  }
];
