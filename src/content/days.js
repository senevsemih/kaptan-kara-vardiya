// "Seyir defteri": one-line log entry per day, and shore-leave options per port region.

export const DAY_FLAVOR = {
  1: "Ambarlı. Gemi batırdım (rüyada). Uyandım. Gemi hâlâ ÇİLE. Rota: Avrupa. Kalbim çarpıyor, kahveden.",
  2: "Çanakkale. Kılavuz merdiveninde gri bant. Kılavuz Nurettin kuru çıktı. Ben ıslak kaldım.",
  3: "Ege. Poyraz. Adalar sağda solda. Hiçbirine inemiyorum. Bozcaada'yı dürbünle kokladım.",
  4: "Ege. Lostromo benim hakkımda bahis açtı. Konusunu söylemiyor. Paranoyam haklıymış.",
  5: "Ege. Aşçı balıklı tatlı yaptı. Kimse yemedi. Kaptan yedi. Kaptan her şeyi yer.",
  6: "Pire. PSC geldi. Papadakis. Gülümseyen bir müfettiş. Avrupa'da müfettişler bile gülümsüyor.",
  7: "Pire. Akropolis üç kilometre. Ben vinç arasından baktım. Kıyı izni iptal. Tabii.",
  8: "İyon Denizi. Yunuslar. Güzeldi. Kimseye söylemedim, keyfim yerinde sanırlar.",
  9: "Messina Boğazı. İtalyan feribotlar kural tanımıyor. Kural onlar. Dümende iki kez öldüm.",
  10: "Cenova. Yağmur. Stajyer Umut geldi. Gemiye 'güzel' dedi. Doktor lazım. İkimize.",
  11: "Cenova. Umut üç kâse balık çorbası içti. Aşçı ağladı. Ben de ağladım, başka sebepten.",
  12: "Ligurya. Umut pas vurmaya bayıldı. 'Harita gibi' dedi. Sicilya'yı kurtardık.",
  13: "Ligurya. Mistral. Gece karartma oldu. On dört dakika. Gülizar affetti.",
  14: "Akdeniz. Umut karartmada dört yüz on iki yıldız saydı. Ben dört yüz on iki küfür.",
  15: "Barselona. Kıyı izni dört saat. Sagrada Familia'yı otobüs camından gördüm. Hâlâ bitmemiş. Ben de.",
  16: "Barselona. Bir churro dokuz euro. Yedim. Değdi. Kimseye söylemeyin.",
  17: "Alboran. Levante. Nem yüzde doksan. Ambarlar terliyor. Ben de.",
  18: "Alboran. Üç numara ambar ısınıyor. Odun peleti. Kimse ambara girmeyecek. KİMSE.",
  19: "Alboran. CO2 verildi. Ambar soğuyor. Lostromo kendi ölümüne bahis oynamış.",
  20: "Alboran. Birinci Zabit bana şiirini okudu. Güzeldi. Bunu yazdığıma inanamıyorum.",
  21: "Alboran. Umut'a sekstant öğrettim. Ufku buldu. Ben hayatımın ufkunu hâlâ arıyorum.",
  22: "Cebelitarık. Gece. Solda Avrupa'nın ışıkları. Tarifa Traffic bana teşekkür etti. İngilizce.",
  23: "Atlantik'e çıktık. Ölü dalga. Gemi yavaş yavaş sallanıyor. Beni de uyutmuyor.",
  24: "Portekiz açıkları. Lizbon sancakta, kırk mil. Sarı tramvayı hayal ettim. Kırk mil.",
  25: "Portekiz. Roca Burnu. Avrupa'nın en batı ucu. Fotoğraf çekmek yasakmış. Çektim.",
  26: "Finisterre. Barometre düşüyor. Kaptan 'şüpheli' dedi. Haklı çıktı. Her zaman haklı çıkıyor.",
  27: "Biskay. Dalga sekiz metre. Her şeyi bağladık. Bir varil peşimden koştu.",
  28: "Biskay. Gece dört saat dümen. Bir an korkmadım. Bunu yazdığım için korkuyorum.",
  29: "Biskay. Baş depoya su doldu. Pompaladık. ÇİLE batmadı. Rüyamdaki gibi batmadı.",
  30: "Biskay geçti. Umut 'hayatımın en güzel üç günü' dedi. Doktor şart.",
  31: "Biskay'ın kuzeyi. Herkes uyudu. Ben hariç. Gülizar hariç.",
  32: "Brest açıkları. Ushant TSS. Fransız VTS'ci 'bonjour' dedi. Ben de 'bonjour' dedim. Kendimi Parisli hissettim.",
  33: "Bretanya. Umut kıç güvertede halat düzeltmeyi seviyor. Can yeleğini giymesini söyledim. 'Giyeceğim' dedi.",
  34: "Brest açıkları. Umut denize düştü. Williamson dönüşü. Aldık. Dayan Umut. Aldık.",
  35: "Bretanya. Umut iyi. Ben iyi değilim. Kimse bilmesin. Herkes biliyor.",
  36: "Bretanya. Aşçı tavuk yaptı. Gizli tavuk. Kimse bir şey demedi. Ben ağladım.",
  37: "Manş'a girdik. Dünyanın en yoğun deniz yolu. Radarda yüz nokta. Hepsi bana doğru geliyor gibi.",
  38: "Manş. Sis. Süt gibi. İki dakikada bir uzun düdük. Dover Coastguard bana 'Captain' dedi.",
  39: "Manş. Sis kalktı. Dover'ın beyaz kayalıkları. Kitaptaki gibi. Umut 'ne güzel' dedi. Katıldım.",
  40: "Manş çıkışı. Umut küfürlerimi saymaya başlamış. Dün kırk bir.",
  41: "Kuzey Denizi. Rüzgâr türbinleri. Binlerce. Avrupa elektriği rüzgârdan alıyor. Biz kömürden.",
  42: "Rotterdam'a yaklaşıyoruz. Maas Center. Uyuyamıyorum. Uykusuzluktan değil, heyecandan.",
  43: "Rotterdam. Yanaştık. İkmal. Tek damla dökmedim. Gülizar Avrupa yemeği yedi.",
  44: "Rotterdam. Kıyı izni. Tramvay dakikasında geldi. Fırında sıraya girdim. Güldüm.",
  45: "Rotterdam. Kalkış. Erasmus Köprüsü arkada kaldı. Bir parçam da orada kaldı.",
  46: "Kuzey Denizi. Elbe ağzına doğru. Umut bana Rotterdam'dan aldığı kartpostalı gösterdi.",
  47: "Elbe. Hamburg'a nehir boyunca. Kıyıda Blankenese villaları. Bir tanesinde kendimi hayal ettim.",
  48: "Hamburg. Kıyı izni iki saat. Fischmarkt kapalıydı. Pazar değilmiş. Ben pazarları bile karıştırıyorum.",
  49: "Brunsbüttel. Kiel Kanalı. Kılavuz Hansen her gün saat dörtte evde. Pazar tatil. Kıskandım.",
  50: "Kiel Kanalı. İnekler. Bisikletli bir adam bize el salladı. Bütün gemi el salladı.",
  51: "Baltık. Su tatlıya yakın. Gemi biraz daha batık. Ben de.",
  52: "Gdańsk. Soğuk. Kıyı izni üç saat. Pierogi yedim. Dokuz euro değil, dört. Baltık'ı sevdim.",
  53: "Baltık. Ekmek eksiliyor. Ambar dörtte ayak izi. Biri var.",
  54: "Baltık. Andriy'yi bulduk. Batıya gitmek istiyormuş. Tanıdık bir hikâye.",
  55: "Baltık çıkışı. Andriy balık çorbasını sevdi. Aşçı onu evlat edinmek istiyor.",
  56: "Kuzey Denizi. Anvers'e iki gün. Kaptan armatörün telefonunu açtı. Kötü işaret.",
  57: "Scheldt nehri. Anvers ufukta. Son liman. Son mu?",
  58: "Anvers. Armatör gemiyi sattı. Maaşlar 'gecikecek'. ITF'yi aradık. Avrupa'da kurallar işliyor mu, göreceğiz.",
  59: "Anvers. Kurallar işliyor. Maaşlar ödenecek. Rotterdam'dan bir telefon. Biri beni önermiş.",
  60: "Anvers. Son vardiya. Bana neden 'efendi kaptan' dediklerini öğrendim. Kayıt sonu."
};

// Port-day shore leave menus. cost in euros (money units).
export const SHORE = {
  piraeus: [
    { l: 'Liman kafesinde freddo espresso', cost: 5, text: "Buzlu espresso. Yunanlılar kahveyi buzla içiyor ve hiç acele etmiyor. Kıyı izni iptal olduğu için gemi kapısının yanındaki büfeden aldın. Yine de Avrupa kahvesi.", fx: { moral: 6, sleep: 3 } },
    { l: 'Gyros (dokuz euro)', cost: 9, text: "Gyros. Pita, domates, tzatziki, patates. Balık yok! İçinde balık yok! Dokuz euroya ağladın ama ağlarken yedin.", fx: { moral: 12, st: 10 } },
    { l: 'Telefon kartı al, annemi ara', cost: 10, text: "Annen 'Avrupa'da mısın oğlum? Üşüme' dedi. Pire otuz iki derece. Yine de üşüme dedi.", fx: { moral: 10 } },
    { l: 'Gemide kal, uyu', cost: 0, text: "Pire'de uyudun. Rüyanda Akropolis'e çıktın. Merdivenler kılavuz merdiveniydi. Basamaklarda gri bant vardı.", fx: { sleep: 25, moral: -2 } }
  ],
  genoa: [
    { l: 'Focaccia ve espresso (ayakta)', cost: 9, text: "Ayakta içilen espresso, yağlı focaccia. Barın önünde kimse oturmuyor, kimse acele etmiyor. Yağmur da düzenli yağıyor.", fx: { moral: 10, st: 8 } },
    { l: 'Lanterna fenerine yürü', cost: 0, text: "Yarım saat yürüdün, yağmur bastı, fenere varamadan saat doldu. Feneri uzaktan gördün. Fener de seni gördü, emin ol.", fx: { moral: 4, st: -4 } },
    { l: 'Pesto kavanozu al, gemiye götür', cost: 12, text: "Pesto. Aşçı Sabri onu balığa sürdü. Balıklı pesto. Hiçbir şey kurtulamıyor bu gemide.", fx: { moral: 3, rel: { cook: 1 } } },
    { l: 'Liman kilisesinin merdivenlerinde otur', cost: 0, text: "Taş merdiven. Yaşlı bir adam yanına oturdu, İtalyanca bir şey dedi. Anlamadın ama başını salladın. O da salladı. Avrupa böyle bir şey.", fx: { moral: 8, paranoia: -4 } }
  ],
  barcelona: [
    { l: 'La Rambla\'da yürü', cost: 0, text: "Kalabalık, sokak sanatçıları, cep telefonuna dikkat. Telefonuna dikkat ettin. Cüzdanına etmedin. Cüzdanında zaten bir şey yoktu.", fx: { moral: 6, money: -5 } },
    { l: 'Churro ve çikolata (dokuz euro)', cost: 9, text: "Kızarmış hamur, koyu sıcak çikolata. Dokuz euro. Değdi. Bunu hiç kimseye söylemeyeceksin.", fx: { moral: 14, st: 10 } },
    { l: 'Sagrada Familia\'ya otobüsle git', cost: 3, text: "Otobüs trafiğe takıldı. Kiliseyi camdan gördün. Vinçleri vardı. 140 yıldır inşaat. ÇİLE'nin bakımı gibi, hiç bitmiyor.", fx: { moral: 5 } },
    { l: 'Barceloneta plajında ayaklarını suya sok', cost: 0, text: "Akdeniz. Aynı deniz. Gemiden bakınca düşman, plajdan bakınca tatil. Ayaklarını soktun, bir dalga pantolonunu ıslattı. Güldün.", fx: { moral: 10, sleep: 2 } }
  ],
  rotterdam: [
    { l: 'Kafede appeltaart ve kahve', cost: 9, text: "Elmalı turta, krema, kahve. Dokuz euro. Garson sana 'sir' dedi. Efendi değil. Sir. Düz.", fx: { moral: 14, st: 8 } },
    { l: 'Bisiklet kirala', cost: 12, text: "Kırmızı bisiklet yolu. Kendi trafik ışığı. Erasmus Köprüsü'nün ortasında durdun, kimse korna çalmadı.", fx: { moral: 16, st: -5 } },
    { l: 'Markthal\'de stroopwafel', cost: 4, text: "Sıcak stroopwafel, kahvenin üstüne koyup yumuşattın. Bir Hollandalı bunu görüp onaylarcasına başını salladı.", fx: { moral: 8, st: 5 } },
    { l: 'Bir römorkör şirketinin önünden geç', cost: 0, text: "Tabelada 'Crew wanted' yazıyordu. Durdun. Baktın. Fotoğrafını çektin. Neden çektin bilmiyorsun. Biliyorsun.", fx: { moral: 4, flag: 'sawTugSign' } }
  ],
  hamburg: [
    { l: 'Fischbrötchen', cost: 5, text: "Balık ekmek. Hamburg'da. Avrupa'nın öbür ucunda yine balık. Ama... güzeldi. Aşçı Sabri'ye söyleme.", fx: { moral: 4, st: 8 } },
    { l: 'Elbphilharmonie terasına çık', cost: 0, text: "Ücretsiz teras. Limanın tamamı ayağının altında. ÇİLE uzakta, paslı, küçük. Ona el salladın. Kimse görmedi. Bir Alman gördü, o da el salladı.", fx: { moral: 12 } },
    { l: 'Bir kitapçıdan Almanca sözlük al', cost: 14, text: "Kalın, ağır, sarı kapaklı. İlk açtığın kelime: 'Feierabend' — iş bitimi, akşam dinlenmesi. Bunun için ayrı bir kelimeleri var.", fx: { moral: 6, flag: 'germanDict' } },
    { l: 'Gemide kal, uyu', cost: 0, text: "Hamburg'da uyudun. Uyandığında saat dolmuştu. Hamburg'u lomboz camından gördün. Islak ve gri ve güzel.", fx: { sleep: 25 } }
  ],
  baltic: [
    { l: 'Pierogi (dört euro)', cost: 4, text: "Hamur, patates, peynir, kızarmış soğan. Dört euro! Baltık seni seviyor.", fx: { moral: 10, st: 12 } },
    { l: 'Gdańsk eski şehrinde yürü', cost: 0, text: "Renkli dar evler, Neptün çeşmesi. Soğuk. Ellerin cebinde yürüdün. Bir sokak müzisyeni deniz şarkısı çalıyordu. Durdun.", fx: { moral: 10, st: -3 } },
    { l: 'Kehribar kolye al (annene)', cost: 15, text: "Küçük bir kehribar. İçinde minik bir hava kabarcığı. Satıcı 'milyonlarca yıllık' dedi. Senin yorgunluğun kadar eski.", fx: { moral: 8 } },
    { l: 'Liman barında çay', cost: 3, text: "Polonyalı denizciler. Kimse 'efendi kaptan' demedi. Biri sana 'kolega' dedi. Meslektaş. Güzel kelime.", fx: { moral: 6, paranoia: -3 } }
  ],
  antwerp: [
    { l: 'Belçika patatesi ve mayonez', cost: 6, text: "Kâğıt külahta patates, üstünde koca mayonez. Altmış günün en iyi yemeği. Balık yok.", fx: { moral: 12, st: 10 } },
    { l: 'Grote Markt\'ta otur', cost: 0, text: "Lonca evleri altın yaldızlı. Bir bankta oturdun. Kimse kalk demedi. Saat çaldı, saymadın.", fx: { moral: 10, sleep: 4 } },
    { l: 'Belçika çikolatası (Umut\'a da al)', cost: 12, text: "İki kutu. Biri senin, biri Umut'un. Umut'unkini yolda yarıladın. Kalanını verdin. 'Kaptanım, bu en güzel çikolata!' dedi. Haklıydı.", fx: { moral: 8, rel: { intern: 1 } } },
    { l: 'ITF ofisine uğra', cost: 0, text: "Küçük bir ofis, büyük bir kahve makinesi. Müfettiş elini sıktı: 'Your captain called us. Good man.' Avrupa'da kurallar gerçekten işliyormuş.", fx: { moral: 6, rep: 2 } }
  ]
};
