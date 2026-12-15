// Big scripted events. `at` = game minute (360 = 06:00). Multi-part events
// (biscay, rotterdam, finale) are split into sibling entries sharing `group`, `part`, `parts`.
// Flags set here and read elsewhere: internOnboard, blackoutDone, cargoSaved, gibraltarClean,
// biscaySurvived, internSaved, fogClean, sawEurope, shoreWithIntern, stowawayReported, hidStowaway,
// callITF, endEscape, endRenew, endHome.

export const EVENTS = [
  // ---------------------------------------------------------------- day 1
  {
    id: 'prologue', days: [1, 1], at: 360, region: 'ambarli', weather: 'cloudy',
    title: 'Kâbus', subtitle: 'Gün 1 · Ambarlı · 06:00',
    steps: [
      { t: 'scene', lines: [
        ['radio', "...ÇİLE, ÇİLE, MAYDAY... su alıyoruz... ambar iki... ambar üç..."],
        ['captain', "Gemiyi terk edin! Efendi kaptan, filikaya! FİLİKAYA!"],
        ['hero', "Hayır! Hayır amına koyayım, daha Avrupa'yı görmedim! Daha kruvasan yemedim!"],
        ['radio', "...dalga... dalga geliyor... ÇİLE batıyor..."],
        ['hero', "AAAAAAAAAH!"]
      ] },
      { t: 'scene', lines: [
        ['hero', "...Kamara. Kamaram. Lomboz. Rutubet lekesi. Yatak. Kuru."],
        ['hero', "Batmamışız. Rüyaymış. Allah'ım rüyaymış, siktir, rüyaymış!"],
        ['hero', "Saat 06:00. Kırk sekiz saatte iki saat uyumuşum. Bir de o iki saatte gemi batırmışım."],
        ['hero', "Bir saniye... Ben hâlâ ÇİLE'deyim. Bu iyi haber mi kötü haber mi? Kötü. Kesin kötü."]
      ] },
      { t: 'radio', from: 'mate', text: "Efendi kaptan, koridordan çığlık sesi geldi. Siz miydiniz? Not ettim. Saat 06:01. Kahvaltı 06:30, yükleme 07:00." },
      { t: 'scene', lines: [
        ['hero', "Efendi kaptan... Daha gözümü açmadan efendi kaptan."],
        ['hero', "Tamam. Tamam. Nefes al. Bir gün. Bir gün daha. Sonra bir gün daha. Altmış tane."],
        ['bosun', "(koridordan, fısıltıyla) Duydun mu kardeşim? Yine bağırdı..."],
        ['hero', "Başladılar. Daha güneş doğmadan başladılar. Hakkımda konuşuyorlar."]
      ] },
      { t: 'goto', loc: 'bridge', hint: "Köprüüstüne çık. Kaptan bekliyor." },
      { t: 'dialog', tree: {
        id: 'ev_prologue_cap', start: 'a',
        nodes: {
          a: { who: 'captain', text: "Günaydın efendi kaptan. Yüzünüz bembeyaz. Hayalet mi gördünüz?", opts: [
            { t: "Gemiyi batırdım. Rüyada.", next: 'b' },
            { t: "Bir şey görmedim kaptanım. Hiçbir şey. İyiyim.", next: 'c', fx: { paranoia: 2 } }
          ] },
          b: { who: 'captain', text: "Ha! Herkes bir kere batırır. Ben üç kere batırdım. Rüyada. Gerçekte bir kere oturttum ama o sayılmaz, gelgit yalancıydı.", opts: [
            { t: "Rotamız ne kaptanım?", next: 'd' }
          ] },
          c: { who: 'captain', text: "Yalan söylerken sağ gözünüz seğiriyor efendi kaptan. Neyse. Size bir haberim var.", opts: [
            { t: "Kötü mü?", next: 'd' }
          ] },
          d: { who: 'captain', text: "Bu sefer Akdeniz turu değil. Pire, Cenova, Barselona, Cebelitarık, Biskay, Rotterdam, Hamburg, Kiel, Gdańsk, Anvers. Altmış gün. Avrupa, efendi kaptan.", opts: [
            { t: "Avrupa mı?! Gerçek Avrupa mı?!", next: 'e', fx: { moral: 10 } },
            { t: "Nereye gidersek gidelim, gemi yine ÇİLE.", next: 'f' }
          ] },
          e: { who: 'captain', text: "Gerçek. Limanlarına bakabileceksiniz. Belki de inebileceksiniz. 'Belki' kelimesine dikkat efendi kaptan. Hadi, yükleme başlıyor." },
          f: { who: 'captain', text: "Haklısınız. Ama ÇİLE Avrupa'ya gidince biraz daha medeni olur. Kâğıt üstünde. Hadi, yükleme." }
        }
      } },
      { t: 'scene', lines: [
        ['hero', "Avrupa. Altmış gün. Kahretsin, kalbim çarpıyor. Uykusuzluktan mı heyecandan mı bilmiyorum."],
        ['hero', "Sakin ol. Bu gemide hiçbir şey planlandığı gibi gitmez. Ama... Rotterdam. Hamburg. Anvers."]
      ] },
      { t: 'fx', fx: { flag: 'knowsEurope', moral: 4 } }
    ],
    reward: { moral: 5 }
  },

  // ---------------------------------------------------------------- day 2
  {
    id: 'pilot', days: [2, 2], at: 600, region: 'canakkale', weather: 'clear',
    title: 'Çanakkale: Kılavuz kaptan', subtitle: 'Kumkale açıkları · kılavuz biniyor',
    steps: [
      { t: 'radio', from: 'radio', text: "ÇİLE, burası Çanakkale VTS. Kılavuz botu iskele tarafınıza yanaşacak. İskele tarafına kılavuz merdiveni, deniz seviyesinden iki metre. Hız altı knot." },
      { t: 'radio', from: 'captain', text: "Efendi kaptan, kılavuz merdivenini siz hazırlayın. İskele taraf. Kontrol listesine göre. Geçen sefer basamak eksikti, kılavuz bana küfretti." },
      { t: 'scene', lines: [
        ['hero', "Kılavuz merdiveni. SOLAS V/23. Basamaklar yatay, yayılma çubuğu, emniyet halatları, can simidi ve ışık. Biliyorum. Uyurken bile biliyorum. Uyumuyorum ama."],
        ['bosun', "Kardeşim, merdivenin üç basamağı çatlak. Bant çektim."],
        ['hero', "BANT MI?! Kılavuz merdivenine bant mı çektin, amına koyayım?!"],
        ['bosun', "Gri bant kardeşim. Belli olmuyor."]
      ] },
      { t: 'goto', loc: 'pilot_ladder', hint: "İskele taraf, kılavuz merdiveni. Merdiveni kur ve kılavuzu al." },
      { t: 'mini', game: 'pilotLadder', params: { side: 'port', freeboard: 2 },
        win: [['pilot', "Merdiven düzgün, basamaklar yatay. Aferin Dördüncü. Otuz yıldır ilk kez kuru çıktım bu gemiye."], ['hero', "Kuru çıktı. Ben de kuru kaldım. Mucize."]],
        lose: [['pilot', "Bu ne merdiveni evladım?! Basamak dönüyor! Ayakkabım ıslandı! Kaptanına söyleyeceğim!"], ['hero', "Söyle. Söyle de gör. Uykusuzum, umurumda değil."]],
        retry: true },
      { t: 'scene', lines: [
        ['pilot', "Ben Kılavuz Kaptan Nurettin. Otuz iki yıldır bu boğazdayım. Gözlerin neden kırmızı evladım?"],
        ['hero', "Kırk sekiz saatte iki saat uyudum kaptanım."],
        ['pilot', "İki saat mi? İyi. Benim zamanımda bir saatti. Hadi köprüye, dümen sende."]
      ] },
      { t: 'goto', loc: 'bridge', hint: "Köprüüstü. Kılavuzun komutlarıyla dümeni tut." },
      { t: 'mini', game: 'helmTrack', params: { narrow: true, orders: ['Sancak on', 'Midship', 'İskele yirmi', 'Rota 040'] },
        win: [['pilot', "Nara Burnu'nu döndük. Dümende elin hafif evladım. Avrupa'ya mı gidiyorsun? İyi gidersin."], ['captain', "Efendi kaptan dümende iyiydi. Kayda geçirmeyin, şımarır."]],
        lose: [['pilot', "Evladım, Nara'da akıntı dört knot! Sancak dedim, iskele bastın! Rumeli Mecidiye'ye selam verdik az kalsın!"], ['captain', "Efendi kaptan... yeniden. Sakin."]],
        retry: true },
      { t: 'dialog', tree: {
        id: 'ev_pilot_talk', start: 'a',
        nodes: {
          a: { who: 'pilot', text: "Evladım, bu boğazdan her gün yüz gemi geçer. Hepsi bir yere gider. Sen nereye gidiyorsun?", opts: [
            { t: "Avrupa'ya. Hep oraya gitmek istedim.", next: 'b' },
            { t: "Kırk yaşında bir paslı gemiyle cehenneme.", next: 'c' }
          ] },
          b: { who: 'pilot', text: "Ben de gençken İngiltere'de kılavuzluk yapmak istedim. Gittim. Üç ay kaldım. Çay kötüydü, döndüm.", opts: [
            { t: "Çay yüzünden mi döndünüz?!", next: 'd' }
          ] },
          c: { who: 'pilot', text: "Cehennem de bir limandır evladım. Orada da kılavuz vardır. Ben olurum belki.", opts: [
            { t: "Sizi orada görmek isterim.", next: 'd' }
          ] },
          d: { who: 'pilot', text: "Ha ha! Evladım, deniz insanı nereye gitse aynı yere varır: geminin kendisine. Kılavuz botu geldi. İyi seyirler Dördüncü. Uyu biraz." }
        }
      } },
      { t: 'fx', fx: { rep: 3 } }
    ],
    reward: { money: 80, rep: 4 }
  },

  // ---------------------------------------------------------------- days 6-7
  {
    id: 'psc', days: [6, 7], at: 540, region: 'piraeus', weather: 'clear',
    title: 'Pire: PSC denetimi', subtitle: 'Paris MOU · liman devleti kontrolü',
    steps: [
      { t: 'radio', from: 'agent', text: "Kalimera ÇİLE! Acente Yorgos. Kötü haber: Port State Control müfettişi on dakikaya geliyor. İyi haber: yok." },
      { t: 'scene', lines: [
        ['captain', "Efendi kaptan, PSC geliyor. Bizim risk profili 'yüksek risk'. Gemi yaşlı, bayrak gri liste, son denetimde on bir eksiklik."],
        ['mate', "On iki. Bir tanesini ben kaydettim, onlar kaçırdı."],
        ['hero', "Pire. Avrupa'nın kapısı. Kahve, akşam yemeği, belki bir saat yürüyüş... ve PSC. Tabii PSC. Tabii ki, amına koyayım."],
        ['chief', "Efendi kaptan, acil durum jeneratörü test edilirse çalışmayabilir. Çalışabilir de. Gülizar'ın kız kardeşi, huysuz."]
      ] },
      { t: 'scene', lines: [
        ['inspector', "Kalimera. Müfettiş Papadakis. Önce güverte turu, sonra sertifikalar. Lütfen bana gemiyi göster, Dördüncü kaptan."],
        ['hero', "Gülümse. Gülümse. Avrupalı gibi gülümse. Pas görmesin. Bant görmesin. Lostromo'yu görmesin."]
      ] },
      { t: 'goto', loc: 'deck_mid', hint: "Güverte turu: müfettişten önce eksiklikleri bul." },
      { t: 'mini', game: 'deficiencyHunt', params: { items: ['yangın kapısı kapanmıyor', 'can simidi ışığı yok', 'yağlı paçavra', 'acil çıkış işareti sönük', 'ambar kapağı contası çürük', 'pilot merdiveninde bant'] },
        win: [['inspector', "Hmm. Yangın kapısı, can simidi ışığı... hepsini benden önce bulmuşsun. Düzeltme kaydı var mı? Var. Çok iyi."], ['hero', "Gördün mü? Gördün mü amına koyayım? Benden önce kimse bulamaz!"]],
        lose: [['inspector', "Yangın kapısı kapanmıyor. Can simidinde ışık yok. Kılavuz merdiveninde... bant mı bu? Gri bant mı?!"], ['bosun', "Belli olmuyor dedim kardeşim..."]],
        retry: false },
      { t: 'goto', loc: 'office', hint: "Zabit ofisi: sertifikaları ve kayıtları müfettiş için sırala." },
      { t: 'mini', game: 'docsSort', params: { psc: true, docs: ['Safety Management Certificate', 'ISPS', 'IOPP', 'Oil Record Book', 'Garbage Record Book', 'Rest Hours', 'Crew List'] },
        win: [['inspector', "Sertifikalar geçerli. Kayıtlar düzenli. Birinci Zabit'iniz kayıt konusunda... yoğun bir insan."], ['mate', "Teşekkür ederim. Bunu bir şiir gibi alıyorum."]],
        lose: [['inspector', "IOPP sertifikası iki hafta önce dolmuş. Çöp kayıt defterinde 31 Şubat yazıyor."], ['mate', "Efendi kaptan..."]],
        retry: true },
      { t: 'scene', lines: [
        ['inspector', "Son bir şey. Dinlenme saatleri. Burada on saat dinlenmişsin yazıyor, Dördüncü. Gözlerin başka şey söylüyor. Gerçek nedir?"]
      ] },
      { t: 'choice', text: "Müfettiş dinlenme saatlerini soruyor. MLC 2006: 24 saatte en az 10 saat dinlenme. Formu sen imzaladın.", opts: [
        { t: "Gerçeği söyle: kırk sekiz saatte iki saat uyudum.", fx: { rep: -2, moral: 8, rel: { mate: -2, captain: 1 } }, then: [
          { t: 'scene', lines: [
            ['inspector', "Teşekkür ederim. Bu bir eksiklik: MLC, dinlenme saatleri. Kaptan, vardiya planı düzeltilecek. Dördüncü kaptan bu gece uyuyacak. Bu bir talimat."],
            ['captain', "...Haklı. Efendi kaptan, bu gece uyuyun. Nöbetinizi ben tutarım."],
            ['hero', "Uyuyacak mıyım? Avrupa bana uyku verdi! Papadakis, seni seviyorum lan!"],
            ['mate', "Formu ben düzeltirim. Bu kez gerçeğe göre. Garip bir his."]
          ] },
          { t: 'fx', fx: { sleep: 40, flag: 'toldTruthPSC' } }
        ] },
        { t: "Form doğru, iyi uyudum.", fx: { rep: 2, moral: -6, paranoia: 3 }, then: [
          { t: 'scene', lines: [
            ['inspector', "Peki. Ama elin titriyor, Dördüncü. Kendine iyi bak. Avrupa kaçmaz."],
            ['hero', "Avrupa kaçmaz. Ben kaçarım. Yatağıma. İki saatliğine."]
          ] }
        ] }
      ] },
      { t: 'scene', lines: [
        ['agent', "Denetim bitti! Tebrikler, gemi tutulmadı. Kötü haber: kıyı izni iptal, gece yarısı kalkıyorsunuz. Terminal kapanmadan yük bitmeli."],
        ['hero', "Pire. Akropolis üç kilometre. Üç kilometre lan! Ben de buradan, gemiden, vinç arasından bakıyorum."],
        ['hero', "Bir gün geleceğim. Sivil geleceğim. Tulumsuz. Bir kahve içeceğim, dokuz euro olsa da."]
      ] }
    ],
    reward: { money: 120, rep: 6 }
  },

  // ---------------------------------------------------------------- day 10
  {
    id: 'intern', days: [10, 10], at: 600, region: 'genoa', weather: 'rain',
    title: 'Cenova: Stajyer geliyor', subtitle: 'Ponte Libia rıhtımı · yağmur',
    steps: [
      { t: 'radio', from: 'captain', text: "Efendi kaptan, acenteden haber: güverte stajyeri bugün katılıyor. Sizin sorumluluğunuzda. İskele başına gidin, karşılayın." },
      { t: 'scene', lines: [
        ['hero', "Stajyer. Bir de stajyer. Kendime bakamıyorum, şimdi bir çocuğa bakacağım."],
        ['hero', "Cenova. Yağmur. Kıyı izni 'belki'. Bir focaccia'ya razıyım, bir dilim, ıslak olsun, fark etmez."],
        ['bosun', "Kardeşim, stajyere ne kadar dayanacağına bahis açtım. Üç güne bir, bir haftaya iki."]
      ] },
      { t: 'goto', loc: 'gangway', hint: "İskele başı: borda iskelesini indir, stajyeri al." },
      { t: 'mini', game: 'gangway', params: { rain: true, tide: 'falling' },
        win: [['intern', "Kaptanım! Ben Umut! Stajyer Umut! İşte gemim! ÇİLE! Ne güzel bir isim!"], ['hero', "Güzel mi? ÇİLE güzel mi? Çocuk, ne içtin sen?"]],
        lose: [['intern', "Kaptanım, iskele biraz kaydı ama sorun değil! Islandım ama denizle tanışmış oldum!"], ['hero', "Siktir, ilk gün çocuğu limana düşürüyordum."]],
        retry: true },
      { t: 'dialog', tree: {
        id: 'ev_intern_intro', start: 'a',
        nodes: {
          a: { who: 'intern', text: "Kaptanım, sizinle tanışmak büyük şeref! Ben deniz lisesi son sınıfım. Kaptan olmak istiyorum! Bu dünyanın en güzel mesleği, değil mi?", opts: [
            { t: "Hayır.", next: 'b' },
            { t: "...Bana Kaptanım mı dedin?", next: 'c' },
            { t: "Hoş geldin Umut. Islanmışsın, içeri gel.", next: 'd', fx: { rel: { intern: 2 } } }
          ] },
          b: { who: 'intern', text: "Hahaha! Kaptanım çok espirili! Okulda hocalar 'zabitler yorgun ama şakacıdır' dediler!", opts: [
            { t: "Şaka değildi.", next: 'c' }
          ] },
          c: { who: 'intern', text: "Evet Kaptanım! Siz kaptansınız! Dördüncü kaptan. Ben de bir gün dördüncü olacağım, sonra üçüncü, sonra... sizin gibi!", opts: [
            { t: "Benim gibi olma. Uyu, ye, kaç.", next: 'e' },
            { t: "Tamam. Peşimden gel. Kamaranı göstereyim.", next: 'd', fx: { rel: { intern: 1 } } }
          ] },
          d: { who: 'intern', text: "Teşekkürler Kaptanım! Bu ne koku? Pas mı? Yağ mı? Balık mı? Hepsi mi? Gemi kokusu! Gerçek gemi kokusu!", opts: [
            { t: "Ölüm kokusu. Alışırsın.", next: 'e' },
            { t: "Hepsi. Bir de umutsuzluk.", next: 'e' }
          ] },
          e: { who: 'intern', text: "Kaptanım, size bir şey söyleyeyim mi? Bugün hayatımın en güzel günü. Yağmur yağıyor, gemi paslı, siz yorgunsunuz... ve hepsi mükemmel." }
        }
      } },
      { t: 'fx', fx: { flag: 'internOnboard' } },
      { t: 'scene', lines: [
        ['hero', "Hepsi mükemmelmiş. Yağmur, pas, ben. Mükemmel."],
        ['hero', "Bu çocuk ya deli ya da bir şey biliyor. İkincisi beni korkutuyor."],
        ['agent', "Ciao! Acente Marco. Stajyerin evrakı eksik, göçmen bürosu Dördüncü kaptanı istiyor. Kıyı izni süreniz... dört saatti, evrakla iki saat kaldı."],
        ['hero', "İki saat. Cenova'da iki saat. Yağmurda. Focaccia dükkânı kapanmadan koşsam... koşsam yetişir mi?"]
      ] },
      { t: 'choice', text: "İki saatlik kıyı izni. Yağmur yağıyor. Ne yapacaksın?", opts: [
        { t: "Focaccia için koş.", fx: { money: -9, moral: 10, st: 8 }, then: [
          { t: 'scene', lines: [
            ['hero', "Dokuz euro. Bir dilim focaccia ve bir espresso. Dokuz euro, amına koyayım."],
            ['hero', "...Ama ayakta içiyorlar espressoyu. Barın önünde. Kimse oturmuyor, kimse acele etmiyor. Tanrım. Medeniyet bu."],
            ['hero', "Yağmur da güzel yağıyor burada. Düzenli. Yan yan değil. Avrupa yağmuru."]
          ] }
        ] },
        { t: "Stajyeri al, ona Cenova'yı göster.", fx: { money: -9, moral: 6, rel: { intern: 3 } }, then: [
          { t: 'scene', lines: [
            ['intern', "Kaptanım! Liman! Fener! Lanterna! Kitaplarda okudum! Kolomb buradan!"],
            ['hero', "Kolomb buradan. Ben de buradayım. İkimiz de yanlış yere gittik."],
            ['intern', "Kaptanım, bu focaccia dünyanın en güzel şeyi! İkinci en güzel. Birincisi gemi!"],
            ['hero', "...Evet. Fena değil. Focaccia fena değil."]
          ] }
        ] },
        { t: "Kamarana dön, iki saat uyu.", fx: { sleep: 25, moral: -4 }, then: [
          { t: 'scene', lines: [
            ['hero', "Avrupa'da uyudum. Cenova'da, Avrupa'nın içinde, lomboz camında yağmur, uyudum."],
            ['hero', "Bunu kimseye söylemeyeceğim. Ama en iyi iki saatimdi."]
          ] }
        ] }
      ] }
    ],
    reward: { rep: 2 }
  },

  // ---------------------------------------------------------------- days 13-14
  {
    id: 'blackout', days: [13, 14], at: 1320, region: 'ligurian', weather: 'cloudy',
    title: 'Akdeniz: Karartma', subtitle: 'Gece · ana pano düştü',
    steps: [
      { t: 'scene', lines: [
        ['hero', "Saat on bir. Köprüde sessizlik. Radar yeşil. Gözlerim kapanıyor... kapanıyor..."],
        ['radio', "*KLİK* ... (her şey sönüyor: ışıklar, radar, gyro, makine sesi)"],
        ['hero', "...Siktir. SİKTİR. Karartma! Amına koyayım, tam da şimdi!"],
        ['intern', "Kaptanım! Her yer karanlık! Yıldızlar daha parlak görünüyor! ...Bu kötü bir şey mi?"]
      ] },
      { t: 'radio', from: 'chief', text: "KARARTMA! Efendi kaptan, ana jeneratör trip attı, acil jeneratör kendi kalkmadı! Makineye! Dümende kimse kalmasın diye stajyeri bırakın, siz gelin!" },
      { t: 'scene', lines: [
        ['hero', "Umut, dümen sende. Hiçbir şey yapma. Hiçbir şeye dokunma. 'Restricted in ability to maneuver' ışıklarını... ışık yok. Tamam. Sadece dur."],
        ['intern', "Emredersiniz Kaptanım! Hiçbir şey yapmayacağım! Bu çok önemli bir görev!"],
        ['hero', "Gemi sürüklenecek. Rota yok, makine yok, radar yok. Akdeniz'in ortasında bir paslı kütük. Rüyam gerçek oluyor."]
      ] },
      { t: 'goto', loc: 'engine_gen', hint: "Jeneratör dairesi: acil jeneratörü elle çalıştır, sonra ana jeneratörü yeniden devreye al." },
      { t: 'mini', game: 'blackoutRestart', params: { sequence: ['acil jeneratör', 'acil pano', 'ön yağlama', 'jeneratör 1 start', 'senkron', 'şalter'] },
        win: [['chief', "Jeneratör bir devrede! Frekans 60, voltaj 440. Efendi kaptan... doğru sırayla yaptınız. Ön yağlamayı unutmadınız!"], ['hero', "Unutmadım. Uykusuzum ama unutmadım. Unutsaydım krank yatağını eritirdik, Gülizar da beni eritirdi."]],
        lose: [['chief', "Ön yağlamasız start mı?! Evlat! Efendi kaptan! Yatağı yakacaksınız! Durdurun, baştan!"], ['hero', "Baştan. Baştan. Karanlıkta baştan."]],
        retry: true },
      { t: 'goto', loc: 'engine_control', hint: "Kontrol odası: ana panoda atan sigortaları bul, tüketicileri sırayla devreye al." },
      { t: 'mini', game: 'fusePanel', params: { order: ['dümen makinesi', 'seyir ışıkları', 'gyro', 'radar', 'soğutma pompaları', 'mutfak'] },
        win: [['chief', "Dümen makinesi, seyir ışıkları, gyro, radar... sırayla! Mutfağı en sona bıraktınız. Aşçı ağlayacak."], ['cook', "Balıklar çözülüyor! BALIKLARIM!"]],
        lose: [['chief', "Mutfağı önce açtınız! Aşçının fritözü jeneratörü tekrar düşürdü! Bu gemide öncelik balık değil!"], ['cook', "Bu gemide öncelik her zaman balık!"]],
        retry: true },
      { t: 'scene', lines: [
        ['radio', "(ışıklar yanıyor, radar açılıyor, Gülizar homurdanarak dönmeye başlıyor)"],
        ['captain', "Efendi kaptan, on dört dakika. Karartmadan çıkış on dört dakika. Bunu kayda... geçirelim. İyi anlamda."],
        ['intern', "Kaptanım! Hiçbir şeye dokunmadım! Ama yıldızları saydım: dört yüz on iki!"],
        ['hero', "Dört yüz on iki. Ben de dört yüz on iki küfür ettim. Berabereyiz."]
      ] },
      { t: 'fx', fx: { flag: 'blackoutDone', rel: { chief: 2, intern: 1 } } }
    ],
    reward: { money: 100, rep: 6 }
  },

  // ---------------------------------------------------------------- days 18-19
  {
    id: 'cargoHeat', days: [18, 19], at: 780, region: 'alboran', weather: 'clear',
    title: 'Ambarda kızışma', subtitle: '3 no.lu ambar · odun peleti',
    steps: [
      { t: 'radio', from: 'mate', text: "Efendi kaptan, üç numara ambarın sıcaklık kaydı. Barselona'da yüklediğimiz odun peleti. Dün 31 derece, bugün 44. Ve CO ölçeri bip ediyor." },
      { t: 'scene', lines: [
        ['hero', "Odun peleti. IMSBC kodunda Grup B. Kendiliğinden ısınır, oksijen tüketir, karbon monoksit salar. Ambara girilmez. Ambara girilmez. AMBARA GİRİLMEZ."],
        ['bosun', "Kardeşim, ambar kapağının altından duman gibi bir şey var. Ben bir girip bakayım mı?"],
        ['hero', "SAKIN! Kapalı alan! Gaz ölçümü yok, izin yok, kurtarma ekibi yok! Orada oksijen yüzde on beş, CO tavan! Girersen çıkamazsın, amına koyayım!"],
        ['intern', "Kaptanım... okulda kapalı alan eğitiminde dediler ki kurtarmaya giren kişi ikinci kurban olur. Doğru mu?"],
        ['hero', "Doğru. İlk defa biri bu gemide doğru bir şey söyledi. Umut, sen kaptan olacaksın."]
      ] },
      { t: 'goto', loc: 'hatch3', hint: "3 no.lu ambar: sıcaklık sondalarını oku. Ambara girmeden, sonda borularından." },
      { t: 'mini', game: 'tempProbe', params: { probes: 6, hotspot: true },
        win: [['mate', "Sıcak nokta kıç tarafta, beş metre derinlikte, 58 derece. Kayıt tamam. Efendi kaptan, harita gibi çıkarmışsınız."], ['hero', "Sıcak nokta. Tıpkı benim kafam gibi."]],
        lose: [['mate', "Okumalar karışık. Hangi sonda hangi borudaydı? Efendi kaptan, baştan."], ['hero', "Yanıyor ambar, ben de yanıyorum. Baştan."]],
        retry: true },
      { t: 'scene', lines: [
        ['captain', "Ambarı mühürleyeceğiz. Havalandırma kapakları kapalı, oksijen kesilecek. Sonra sabit CO2 sistemiyle ambar üçe gaz vereceğiz. Kimse içeride değil, değil mi? SAYIM!"],
        ['mate', "Sayım tamam. Yirmi bir kişi. Stajyer dahil. Kedi Kerteriz dahil."],
        ['chief', "CO2 odası kıç tarafta. Efendi kaptan, vanaları sırayla. Önce alarm, sonra ana vana, sonra ambar üç seçici vanası. Yanlış ambara verirseniz... ikiye vermeyin, orada çelik var, boşa gider."]
      ] },
      { t: 'goto', loc: 'deck_aft', hint: "CO2 odası (kıç güverte): uyarı alarmı, ana vana, ambar 3 seçici vanası. Sırayla." },
      { t: 'mini', game: 'co2Valves', params: { target: 3, steps: ['alarm', 'pilot şişe', 'ana vana', 'seçici: ambar 3'] },
        win: [['chief', "CO2 ambar üçe gitti. Basınç düşüyor, akış iyi. Sıcaklık on iki saatte düşer."], ['captain', "Efendi kaptan... kimse yaralanmadı, kimse ambara girmedi. Bu gemide bu bir ilk."]],
        lose: [['chief', "Seçici vanayı yanlış açtınız! Ambar iki! Çeliğe CO2 verdik! Yeniden, ambar üç!"], ['hero', "Çelik artık yanmaz. Hiç yanmayacak. Garantili çelik."]],
        retry: true },
      { t: 'scene', lines: [
        ['hero', "Ertesi sabah: 44 derece. Sonra 38. Sonra 33. Ambar sakinleşiyor. Ben sakinleşmiyorum ama ambar sakinleşiyor."],
        ['bosun', "Kardeşim, girmeme izin vermedin. Teşekkür ederim. Bahsi de kaybettim, girerim diye oynamıştım."],
        ['hero', "Kendi ölümüne bahis mi oynadın lan?!"],
        ['bosun', "Oranlar iyiydi kardeşim."]
      ] },
      { t: 'fx', fx: { flag: 'cargoSaved', rel: { bosun: 2, captain: 1 } } }
    ],
    reward: { money: 150, rep: 8 }
  },

  // ---------------------------------------------------------------- day 22
  {
    id: 'gibraltar', days: [22, 22], at: 1380, region: 'gibraltar', weather: 'clear',
    title: 'Cebelitarık gece geçişi', subtitle: 'Tarifa TSS · batı yönlü şerit',
    steps: [
      { t: 'radio', from: 'radio', text: "ÇİLE, this is Tarifa Traffic. You are entering the westbound lane. Heavy crossing traffic: Tanger Med ferries. Keep watch on channel 10." },
      { t: 'scene', lines: [
        ['captain', "Efendi kaptan, geçiş sizde. Ben buradayım, ama yokum. Kahvemle buradayım."],
        ['hero', "Gece. Cebelitarık. Sağda Afrika, solda Avrupa. Tarifa'nın ışıkları. Avrupa'nın ışıkları. Şuracıkta, iki mil."],
        ['intern', "Kaptanım, radarda yüz tane gemi var! Bayram gibi!"],
        ['hero', "Bayram değil Umut, kıyamet. Şu feribot sancaktan geliyor, otuz knot. Çatışma rotası. Kural 15: sancaktan gelen gemi varsa yol veren biziz."]
      ] },
      { t: 'goto', loc: 'bridge_radar', hint: "Radar: her hedefin CPA'sını oku, COLREG'e göre manevra yap. Geniş ve erken." },
      { t: 'mini', game: 'colregRadar', params: { scenario: 'tss_crossing', targets: 7, rules: [15, 16, 17, 10] },
        win: [['radio', "ÇİLE, Tarifa Traffic. Thank you for your early action. Good watch."], ['captain', "Erken ve belirgin manevra. Sancağa, kıç tarafından geçerek. Kitap gibi, efendi kaptan."], ['hero', "Kitap gibi. İlk kez biri bana kitap gibi dedi. Tarifa trafik bana teşekkür etti. İngilizce! Kibar! Avrupa bana teşekkür etti lan!"]],
        lose: [['radio', "ÇİLE, ÇİLE, Tarifa Traffic! What are your intentions?! You are on collision course with the ferry!"], ['captain', "Efendi kaptan, sancak otuz! Hemen! Kahvem döküldü!"]],
        retry: true },
      { t: 'scene', lines: [
        ['intern', "Kaptanım, solda o ışıklar Avrupa mı?"],
        ['hero', "Evet. Tarifa. İspanya. Avrupa'nın en güney ucu. Orada şu an biri sahil kafesinde oturmuş, gece yarısı, sangria içiyor."],
        ['intern', "Siz de bir gün orada oturacaksınız Kaptanım. Ben bilirim."],
        ['hero', "...Sus ve gözcülüğe dön. (Ama söylediğin için sağ ol.)"]
      ] },
      { t: 'fx', fx: { flag: 'gibraltarClean', rel: { intern: 1 } } }
    ],
    reward: { money: 90, rep: 6 }
  },

  // ---------------------------------------------------------------- days 27-30 (3 parts)
  {
    id: 'biscay', group: 'biscay', part: 1, parts: 3, days: [27, 27], at: 480, region: 'biscay', weather: 'storm',
    title: 'Biskay fırtınası (1/3)', subtitle: 'Bağlama · güney batı 9',
    steps: [
      { t: 'radio', from: 'radio', text: "Météo-France, avis de grand frais à tempête: Biskay, güneybatı 9, yer yer 10. Dalga 7 ila 9 metre. Tüm gemiler dikkat." },
      { t: 'scene', lines: [
        ['captain', "Efendi kaptan, Biskay bizi bekliyor. Güvertedeki her şey bağlanacak. Ambar kapakları, can salları, varillerin hepsi."],
        ['hero', "Biskay. Denizcilerin kâbusu. Rüyamdaki gemi de Biskay'da batmıştı galiba. Ya da Ege'de. Fark etmez, batmıştı."],
        ['mate', "Bağlama kontrol listesi kırk madde. Hepsine paraf."],
        ['intern', "Kaptanım, Biskay! Kitaplarda resmini görmüştüm! Dalgalar böyle mi oluyor gerçekten? Bina gibi?"]
      ] },
      { t: 'goto', loc: 'deck_mid', hint: "Ana güverte: varilleri ve ambar kapağı kilitlerini bağla. Can hattına kancanı tak." },
      { t: 'mini', game: 'lashing', params: { items: 8, swell: 'heavy' },
        win: [['bosun', "Kardeşim her şey sağlam! Varilleri zincirledin, kapak kilitleri kapalı. Ben de kendimi bağladım, kusuyorum ama bağlıyım."], ['hero', "Bağlandı. Hepsi bağlandı. Bir tek ben çözülüyorum."]],
        lose: [['bosun', "Bir varil koptu kardeşim! Güverte boyunca yuvarlanıyor! Kaç!"], ['hero', "Varil peşimde amına koyayım, Indiana Jones gibi!"]],
        retry: true },
      { t: 'scene', lines: [
        ['hero', "Güverte bağlandı. Dalgalar başladı. Umut camdan bakıyor, ağzı açık. Ben kovaya bakıyorum, ağzım açık."]
      ] }
    ],
    reward: { money: 60, rep: 3 }
  },
  {
    id: 'biscay_2', group: 'biscay', part: 2, parts: 3, days: [28, 28], at: 1260, region: 'biscay', weather: 'storm',
    title: 'Biskay fırtınası (2/3)', subtitle: 'Gece · ağır dümen',
    steps: [
      { t: 'radio', from: 'captain', text: "Efendi kaptan, köprüye! Otopilot bu denizde tutmuyor. Elle dümen. Dalgaya 20-30 derece baş verin, parametrik yalpaya girmeyelim!" },
      { t: 'scene', lines: [
        ['hero', "Gece. Fırtına. Dalga sekiz metre. Pruva havaya kalkıyor, sonra boşluğa düşüyor. Her düşüşte gemi inliyor. Ben de."],
        ['intern', "Kaptanım, yanınızda durabilir miyim? Bir şeye dokunmayacağım. Sadece görmek istiyorum."],
        ['hero', "Tutun bir yere. Ve kusarsan sağa kus, radar solda."]
      ] },
      { t: 'goto', loc: 'bridge', hint: "Dümen: dalgaya açıyla baş ver. Sörf yapma, yan yatma." },
      { t: 'mini', game: 'heavyHelm', params: { wave: 8, avoid: ['beam', 'following'] },
        win: [['captain', "İyi tutuyorsunuz efendi kaptan. Yalpa yirmi derecenin altında. Seksen yedide ben otuz beşe yatırmıştım. Kahvem hâlâ fincanda. Neredeyse."], ['intern', "Kaptanım... gemiyi dalganın üstünde dans ettiriyorsunuz. Siz dans ediyorsunuz!"]],
        lose: [['captain', "Dalgayı borda aldık! Yalpa otuz! Tutunun! Efendi kaptan, sancak yirmi, toparla!"], ['cook', "TENCERELER! BÜTÜN TENCERELER UÇTU!"]],
        retry: true },
      { t: 'scene', lines: [
        ['hero', "Dört saat. Dört saat dümen. Kollarım yok. Ellerim dümenin şeklini aldı."],
        ['hero', "Ama bir an, bir an... dalganın tepesinde gemi durdu ve aşağıyı gördüm. Ve korkmadım. Bu çok tuhaf. Bunu kimseye söylemeyeceğim."],
        ['intern', "Kaptanım, siz bir an gülümsediniz! Gördüm!"],
        ['hero', "Gülümsemedim. Mide kasılması."]
      ] }
    ],
    reward: { money: 80, rep: 4 }
  },
  {
    id: 'biscay_3', group: 'biscay', part: 3, parts: 3, days: [29, 30], at: 660, region: 'biscay', weather: 'storm',
    title: 'Biskay fırtınası (3/3)', subtitle: 'Baş kasarada su',
    steps: [
      { t: 'radio', from: 'chief', text: "Efendi kaptan! Baş depoda su seviyesi alarmı! Hava firarı kapağı kırılmış, her dalgada su dolduruyor! Pompaya, hemen!" },
      { t: 'scene', lines: [
        ['hero', "Baş depoda su. Rüyamda da böyle başlamıştı. Ambar iki, ambar üç... SİKTİR, bu rüya değil!"],
        ['captain', "Efendi kaptan, sakin. Su baş depoda, ambarda değil. Pompalayacağız, kapağı tıkayacağız. ÇİLE batmaz. Bugün batmaz."],
        ['bosun', "Kardeşim, kapağa ahşap tapa çakarım ben. Sen pompayı tut."]
      ] },
      { t: 'goto', loc: 'store', hint: "Baş depo: seyyar pompayı çalıştır, su seviyesini düşür." },
      { t: 'mini', game: 'pumpOut', params: { inflow: 'waves', target: 0.1 },
        win: [['chief', "Seviye düşüyor! Pompa kuru çekiyor! Efendi kaptan... iyi iş. Gülizar da gurur duydu, devri arttırdı."], ['bosun', "Tapa yerinde kardeşim! Kafama bir dalga geldi ama tapa yerinde."]],
        lose: [['chief', "Pompa hava çekiyor! Emişi su altında tutun! Efendi kaptan, emiş!"], ['hero', "Emiyorum! Hayatım boyunca emdim zaten, amına koyayım!"]],
        retry: true },
      { t: 'scene', lines: [
        ['radio', "Météo-France: alçak basınç kuzeydoğuya ilerliyor, Biskay'da rüzgâr 6'ya düşecek."],
        ['captain', "Geçti. Biskay geçti efendi kaptan. Biskay her zaman geçer. Gemi kaldıysa."],
        ['hero', "ÇİLE kaldı. Batmadı. Rüyamdaki gibi batmadı."],
        ['intern', "Kaptanım, bu benim hayatımın en güzel üç günüydü."],
        ['hero', "Umut... seni gerçekten bir doktora götürmem lazım. Ama... evet. Fena değildi. Biz fena değildik."]
      ] },
      { t: 'fx', fx: { flag: 'biscaySurvived', rel: { intern: 2, captain: 1, chief: 1 }, moral: 8 } }
    ],
    reward: { money: 150, rep: 8 }
  },

  // ---------------------------------------------------------------- day 34
  {
    id: 'mob', days: [34, 34], at: 960, region: 'brittany', weather: 'cloudy',
    title: 'Adam denize düştü', subtitle: 'Brest açıkları · su 13 derece',
    steps: [
      { t: 'scene', lines: [
        ['intern', "Kaptanım, kıç güvertede bir palamar gevşemiş, düzelteyim mi? Lostromom meşgul."],
        ['hero', "Can yeleği giy. Kancanı tak. Korkuluğa abanma."],
        ['intern', "Giyeceğim Kaptanım! Sadece bir saniye, şu halat..."],
        ['radio', "(bir dalga kıçtan güverteye biniyor)"],
        ['bosun', "ADAM DENİZE DÜŞTÜ! ADAM DENİZE DÜŞTÜ SANCAK TARAFTAN! STAJYER! UMUT!"]
      ] },
      { t: 'scene', lines: [
        ['hero', "...Hayır. Hayır hayır hayır. HAYIR AMINA KOYAYIM!"],
        ['hero', "Düşün. Düşün! Can simidi. Işıklı, dumanlı can simidi köprü kanadında. MOB butonu. Williamson dönüşü. Sancaktan düştü, sancağa dön. Gözünü ayırma. Gözcü onu göstersin!"],
        ['captain', "Efendi kaptan, MOB butonuna bastım! Can simidini atın! Ben alarm veriyorum! Lostromo gözcü, parmağını ayırma!"]
      ] },
      { t: 'goto', loc: 'bridge_wing', hint: "Köprü kanadı: ışıklı-dumanlı can simidini Umut'a doğru at. Rüzgârı hesapla." },
      { t: 'mini', game: 'lifebuoyThrow', params: { wind: 'sw', drift: true, smoke: true },
        win: [['bosun', "Can simidi yanında! Tuttu! Kardeşim, tuttu! Turuncu dumanı görüyorum!"], ['hero', "Tut Umut. Tut. Bırakma amına koyayım, bırakma!"]],
        lose: [['bosun', "Uzağa düştü kardeşim! Ama duman var, yeri belli! Bir tane daha at!"], ['hero', "Bir tane daha! Bütün can simitlerini atacağım!"]],
        retry: true },
      { t: 'goto', loc: 'bridge', hint: "Dümen: Williamson dönüşü. Sancak alabanda, 60 derece sapınca iskele alabanda, ters rotaya otur." },
      { t: 'mini', game: 'williamsonTurn', params: { side: 'starboard', deviation: 60 },
        win: [['captain', "Ters rotadayız! Pruvamızın tam önünde duman! Kusursuz Williamson, efendi kaptan! Rescue boat'u indiriyoruz!"], ['hero', "Görüyorum seni Umut. Görüyorum. Dayan. Dayan Umut."]],
        lose: [['captain', "Fazla döndük! Sapma doksan! Efendi kaptan, düzelt, dumanı kaybetme!"], ['hero', "Siktir, siktir, siktir! Düzeltiyorum! Dayan Umut!"]],
        retry: true },
      { t: 'scene', lines: [
        ['bosun', "Kurtarma botu suda! Ben ve iki tayfa! Kardeşim, sen de mi geliyorsun?!"],
        ['hero', "Geliyorum! ...Bırak beni Cemil! Bırak! O benim stajyerim!"],
        ['captain', "Efendi kaptan! Köprüde kalın! Bot ekibi alır! Siz köprüde lazımsınız!"],
        ['hero', "...Tamam. Tamam. Buradayım. Dayan Umut, siktir, dayan, amına koyayım dayan Umut..."]
      ] },
      { t: 'scene', lines: [
        ['radio', "Bot ekibi: alındı! Stajyer alındı! Bilinci açık! Hipotermi başlangıcı ama konuşuyor! Tekrar ediyorum, konuşuyor!"],
        ['intern', "(telsizden, titreyerek) Kaptanım... su çok soğukmuş... ama dalgalar çok güzeldi..."],
        ['hero', "SENİ GERİZEKALI... seni... seni... Hoş geldin. Hoş geldin Umut."]
      ] },
      { t: 'goto', loc: 'intern_cabin', hint: "Umut'un kamarası: battaniye, sıcak çay. Yanında ol." },
      { t: 'dialog', tree: {
        id: 'ev_mob_after', start: 'a',
        nodes: {
          a: { who: 'intern', text: "Kaptanım... özür dilerim. Can yeleği giymedim. 'Bir saniye' dedim. Siz söylemiştiniz.", opts: [
            { t: "Bir daha sakın. Bir daha sakın, duydun mu?", next: 'b' },
            { t: "Önemli değil. Yaşıyorsun. Gerisi önemli değil.", next: 'c', fx: { rel: { intern: 2 } } }
          ] },
          b: { who: 'intern', text: "Sakın. Söz Kaptanım. Kaptanım... ağlıyor musunuz?", opts: [
            { t: "Hayır. Tuzlu su. Gözüme kaçtı.", next: 'd' },
            { t: "Evet. Ve kimseye söylemeyeceksin.", next: 'd', fx: { rel: { intern: 2 }, moral: 4 } }
          ] },
          c: { who: 'intern', text: "Telsizden sizi duydum Kaptanım. Bütün gemi duydu. 'Dayan Umut' diyordunuz. Ve... başka şeyler de diyordunuz.", opts: [
            { t: "Onlar teknik terimlerdi.", next: 'd' }
          ] },
          d: { who: 'intern', text: "Kaptanım, denizcilik hâlâ dünyanın en güzel mesleği. Ama bugün öğrendim ki en güzel şey, birinin seni sudan çıkarmak için bağırması." }
        }
      } },
      { t: 'fx', fx: { flag: 'internSaved', rel: { intern: 4, bosun: 2, captain: 2 }, moral: 10, paranoia: -10 } },
      { t: 'scene', lines: [
        ['captain', "Efendi kaptan. Bugün... bugün iyi bir denizciydiniz. Bunu kayda geçiriyorum. Kendi el yazımla."],
        ['mate', "Ben de geçiriyorum. Yanına bir yıldız çizeceğim. Prosedüre aykırı. Umurumda değil."]
      ] }
    ],
    reward: { money: 100, rep: 12 }
  },

  // ---------------------------------------------------------------- days 38-39
  {
    id: 'channelFog', days: [38, 39], at: 420, region: 'channel', weather: 'fog',
    title: "Manş'ta sis", subtitle: 'Dover TSS · görüş 100 metre',
    steps: [
      { t: 'radio', from: 'radio', text: "Securité, securité, CROSS Gris-Nez: restricted visibility in the Dover Strait, visibility less than 0.1 mile. All vessels proceed at safe speed. Kural 19." },
      { t: 'scene', lines: [
        ['hero', "Manş. Dünyanın en yoğun deniz yolu. Günde beş yüz gemi. Ve sis. Kalın, beyaz, süt gibi bir sis."],
        ['captain', "Efendi kaptan, sis düdüğü sizde. Yolda ilerleyen makineli gemi: iki dakikayı geçmeyen aralıklarla bir uzun düdük. Kural 35."],
        ['intern', "Kaptanım, İngiltere şurada bir yerde. Fransa da şurada. Ve biz hiçbir şey görmüyoruz! Ne gizemli!"],
        ['hero', "Gizemli değil Umut. Ölümcül. Birini göremezsen o da seni göremez. Ve ikiniz de aynı yere gidiyorsunuz."]
      ] },
      { t: 'goto', loc: 'bridge_wing', hint: "Köprü kanadı: sis işaretleri. İki dakikada bir uzun düdük. Dinle: diğer gemilerin düdüklerine kulak ver." },
      { t: 'mini', game: 'fogSignal', params: { interval: 120, listen: true },
        win: [['captain', "Düzenli, net. Sancak pruvadan bir uzun duyuyorum, cevap gelmiş. Gözcüler kulak!"], ['hero', "Biri cevap verdi. Sisin içinde biri var. İngilizce düdük çaldı. Kibar bir düdük."]],
        lose: [['captain', "Aralık kaçtı efendi kaptan! Üç dakika geçti! Biri bizi duymadıysa..."], ['hero', "Duydular. Duymuşlardır. Lütfen duymuş olun."]],
        retry: true },
      { t: 'goto', loc: 'bridge_radar', hint: "Radar: sisteki hedefleri takip et. Kural 19: kısıtlı görüşte 'stand-on' yok, herkes kaçınma yapar." },
      { t: 'mini', game: 'colregRadar', params: { scenario: 'fog_rule19', targets: 6, rules: [19, 6, 7] },
        win: [['radio', "ÇİLE, Dover Coastguard. We observe your early alteration. Thank you, Captain."], ['hero', "'Thank you, Captain.' Kaptan dedi. Efendi değil. Captain. Düz. İngiliz. Ağlayacağım."]],
        lose: [['radio', "ÇİLE, Dover Coastguard! Vessel on your starboard bow at 0.4 miles, CPA zero! Alter course immediately!"], ['captain', "Sancak alabanda! Uzun düdük! Efendi kaptan, sisin içinden bir konteyner gemisi çıkıyor!"]],
        retry: true },
      { t: 'scene', lines: [
        ['hero', "Öğleye doğru sis kalktı. Bir anda. Perde gibi."],
        ['hero', "Ve sancakta... Dover'ın beyaz kayalıkları. Bembeyaz. Fotoğraflardaki gibi. Kitaptaki gibi. Rüyadaki gibi."],
        ['intern', "Kaptanım... ne güzel."],
        ['hero', "Evet. Evet, Umut. Bu sefer sana katılıyorum. Ne güzel, amına koyayım."]
      ] },
      { t: 'fx', fx: { flag: 'fogClean', moral: 10 } }
    ],
    reward: { money: 110, rep: 6 }
  },

  // ---------------------------------------------------------------- days 43-45 (2 parts)
  {
    id: 'rotterdam', group: 'rotterdam', part: 1, parts: 2, days: [43, 43], at: 540, region: 'rotterdam', weather: 'cloudy',
    title: 'Rotterdam: Yanaşma ve ikmal', subtitle: 'Eemhaven · yakıt ikmali',
    steps: [
      { t: 'radio', from: 'radio', text: "ÇİLE, Maas Approach. Kılavuz Maas Center'da biniyor. Römorkörler Maasmond'da. Welcome to Rotterdam." },
      { t: 'scene', lines: [
        ['hero', "Rotterdam. Avrupa'nın en büyük limanı. Erasmus Köprüsü. Küp evler. Bisikletler. Rotterdam lan, ROTTERDAM!"],
        ['captain', "Efendi kaptan, gözleriniz parlıyor. Önce yanaşma, sonra ikmal, sonra yükleme. Sonra kıyı izni. Belki."],
        ['hero', "Belki. Her zaman belki. Bu sefer belki değil, kesin. Kesin çıkacağım."]
      ] },
      { t: 'goto', loc: 'deck_aft', hint: "Kıç palamar: römorkör halatını al, palamarları sırayla ver. Halat bight'ına basma." },
      { t: 'mini', game: 'mooring', params: { lines: ['kıç halat', 'kıç spring', 'baş spring', 'baş halat'], tug: true },
        win: [['bosun', "Bağlandık kardeşim! Avrupa'ya bağlandık! Kardeşim ağlıyor musun?"], ['hero', "Hayır. Gözüme Hollanda girdi."]],
        lose: [['bosun', "Halat suya düştü kardeşim! Pervaneye dolanmasın! Çek, çek!"], ['captain', "Efendi kaptan, Avrupalılar izliyor. Rıhtımda bisikletli biri fotoğraf çekiyor."]],
        retry: true },
      { t: 'scene', lines: [
        ['chief', "Efendi kaptan, mavna yanaştı. Düşük kükürtlü yakıt. Sounding'leri siz alacaksınız, tank yüzde doksanı geçmeyecek. Bir damla denize gitmesin. Söz vermiştiniz."],
        ['hero', "Söz vermiştim. Bir damla dökersem Hollanda beni asar, kıyı iznimi asar, ruhumu asar."]
      ] },
      { t: 'goto', loc: 'engine', hint: "İkmal: tank seviyelerini izle, valfleri sırayla değiştir, taşırma." },
      { t: 'mini', game: 'bunkering', params: { tanks: 3, maxFill: 0.9, scupperPlugs: true },
        win: [['chief', "Üç tank, yüzde seksen dokuz, seksen sekiz, doksan. Tek damla yok. Efendi kaptan, Gülizar ilk kez Avrupa yemeği yiyor. Ağlıyorum."], ['hero', "Bir damla yok. Sıfır. Kıyı izni geliyor. KIYI İZNİ GELİYOR!"]],
        lose: [['chief', "Taşma! Hava borusundan güverteye! Frenkuyruklar tıkalı mıydı? Tıkalı! Güvertede kaldı, denize gitmedi! Temizleyin, hemen!"], ['hero', "Denize gitmedi. Güvertede. Paspas. Tabii paspas."]],
        retry: true },
      { t: 'fx', fx: { rel: { chief: 1 } } }
    ],
    reward: { money: 120, rep: 6 }
  },
  {
    id: 'rotterdam_2', group: 'rotterdam', part: 2, parts: 2, days: [44, 45], at: 600, region: 'rotterdam', weather: 'rain',
    title: 'Rotterdam: Kıyı izni', subtitle: 'İlk gerçek Avrupa günü',
    steps: [
      { t: 'radio', from: 'mate', text: "Efendi kaptan, yükleme. Vinç 1'de çelik bobin. Bitince kıyı izni listesi açılacak. Kurşun kalemle yazdım, silmedim. Henüz." },
      { t: 'goto', loc: 'crane1', hint: "Vinç 1: bobini kaldır, ambara yavaşça indir. Sallanmasın." },
      { t: 'mini', game: 'craneLoad', params: { lifts: 4, wind: 'gusty' },
        win: [['mate', "Dört kaldırma, sıfır temas. Efendi kaptan, kıyı izni listesinde adınızı kurşun kalemden tükenmez kaleme geçirdim."], ['hero', "TÜKENMEZ KALEM! Kalıcı! Ben kalıcıyım!"]],
        lose: [['mate', "Bobin ambar kenarına çarptı. Kayıt. Ama... izin iptal olmaz. Sadece bir saat kısalır."], ['hero', "Bir saat. Avrupa'dan bir saat çaldım kendimden. Siktir."]],
        retry: true },
      { t: 'scene', lines: [
        ['agent', "Goedemiddag! Acente Pieter. Kıyı izni: dört saat. Gemi gece kalkıyor. Shuttle bus terminal kapısından. Yağmur yağıyor, şemsiye yok."],
        ['hero', "Dört saat. Dört saat Avrupa. Yağmurda. Şemsiyesiz. Kabul. Her şeyi kabul."],
        ['intern', "Kaptanım! Söz vermiştiniz! Beraber!"]
      ] },
      { t: 'choice', text: "Rotterdam. Dört saat. Yağmur. Cebinde biraz euro.", opts: [
        { t: "Umut'la beraber çık. Ona Avrupa'yı göster.", fx: { rel: { intern: 3 }, flag: 'shoreWithIntern', money: -27 }, then: [
          { t: 'scene', lines: [
            ['hero', "Tramvay. Dakikasında geldi. DAKİKASINDA. Umut, bak! Ekranda 'iki dakika' yazıyordu, iki dakikada geldi!"],
            ['intern', "Kaptanım, siz tramvaya bakıp ağlıyorsunuz."],
            ['hero', "Yağmur, Umut. Yağmur."],
            ['hero', "Kafe. Üç kahve, bir appeltaart. Yirmi yedi euro. Yirmi yedi! Ama oturduk. Kimse kalkın demedi. Kimse 'efendi kaptan' demedi. Garson bana 'sir' dedi."],
            ['intern', "Kaptanım, siz burada farklı birisiniz. Omuzlarınız aşağıda. Hiç görmemiştim."],
            ['hero', "Burada kimse bana bağırmıyor Umut. Burada insanlar... sıraya giriyor. Şu fırına bak. Sıra. On kişi. Kimse itmiyor."],
            ['intern', "Kaptanım, siz de sıraya girdiniz. En arkaya. Güldünüz."],
            ['hero', "Güldüm mü? ...Güldüm."]
          ] },
          { t: 'fx', fx: { flag: 'sawEurope', moral: 20, sleep: -5 } }
        ] },
        { t: "Tek başına çık. Bisiklet kirala, Erasmus Köprüsü'ne git.", fx: { money: -18 }, then: [
          { t: 'scene', lines: [
            ['hero', "Bisiklet. Bisiklet yolu. Kırmızı asfalt. Kendi ışığı var bisikletin. Kendi trafik ışığı!"],
            ['hero', "Erasmus Köprüsü. Yağmur. Kuğu gibi. Durdum, ortasında. Kimse korna çalmadı. Kimse."],
            ['hero', "Burada yaşayabilirim. Burada yaşayabilirim. Bir oda, bir bisiklet, bir iş. Herhangi bir iş. Römorkörde. Mavnada. Fırında."],
            ['hero', "Saat. Saat doldu. Gemi. Siktir, gemi."]
          ] },
          { t: 'fx', fx: { flag: 'sawEurope', moral: 18 } },
          { t: 'fx', fx: { flag: 'dreamStay' } }
        ] },
        { t: "Gemide kal, uyu. Avrupa'yı rüyanda gör.", fx: { sleep: 40, moral: -8 }, then: [
          { t: 'scene', lines: [
            ['hero', "Uyudum. Rotterdam'da uyudum. Lombozdan liman vinçleri. Rüyamda Rotterdam'daydım. Uyanınca da Rotterdam'daydım. Ama gemideydim."],
            ['intern', "Kaptanım, size bir kartpostal aldım. Erasmus Köprüsü. Uyuyordunuz, uyandırmadım."]
          ] },
          { t: 'fx', fx: { rel: { intern: 1 } } }
        ] }
      ] },
      { t: 'scene', lines: [
        ['hero', "Gemiye döndüm. ÇİLE. Paslı, yorgun, balık kokulu. Rotterdam'ın ışıkları arkada."],
        ['bosun', "Kardeşim! Döndün! Bahsi kazandım! 'Döner' oynamıştım!"],
        ['hero', "Döndüm Cemil. Bu sefer döndüm."]
      ] }
    ],
    reward: { moral: 10 }
  },

  // ---------------------------------------------------------------- days 49-50
  {
    id: 'kiel', days: [49, 50], at: 600, region: 'kiel', weather: 'cloudy',
    title: 'Kiel Kanalı', subtitle: 'Brunsbüttel kilitleri · 98 km',
    steps: [
      { t: 'radio', from: 'radio', text: "ÇİLE, Kiel Kanal I. Brunsbüttel, yeni kilit, güney oda. Kanal kılavuzu ve kanal dümencisi biniyor. Hız sekiz knot." },
      { t: 'scene', lines: [
        ['pilot', "Guten Tag. Kanal kılavuzu Hansen. Kilit odası 310 metre, sizin gemi 180. Yanınıza bir de Danimarkalı kosterci girecek. Sıkışık ama düzenli."],
        ['hero', "Düzenli. Alman düzeni. Ne güzel kelime. Hansen bey, siz bu kanalda kaç yıldır çalışıyorsunuz?"],
        ['pilot', "Yirmi iki yıl. Her gün saat 16:00'da evdeyim. Pazar çalışmıyorum."],
        ['hero', "Her gün saat dörtte evde. Pazar tatil. Hansen bey, sizi kıskanıyorum. Saygıyla ama ciddi ciddi kıskanıyorum."]
      ] },
      { t: 'goto', loc: 'bridge', hint: "Köprü: kilide yavaşça gir, duvara değmeden dur. Palamar ekipleri hazır." },
      { t: 'mini', game: 'lockEntry', params: { width: 'tight', current: 'slight', neighbour: true },
        win: [['pilot', "Sehr gut. Duvara yirmi santim. Bu gemiyle. Bu gemiyle! Ich bin beeindruckt."], ['hero', "Beeindruckt. Etkilenmiş. Bir Alman benden etkilendi. Yazın bunu bir yere, mezar taşıma yazın."]],
        lose: [['pilot', "Ach... dolfene değdik. Hasar yok ama rapor yazacağım. Bürokrasi, verstehen Sie?"], ['mate', "Rapor! Almanca rapor! Efendi kaptan, nihayet doğru dili konuşan biri!"]],
        retry: true },
      { t: 'scene', lines: [
        ['hero', "Kanal. İki yanında yeşil çayırlar. İnekler. Bisiklet yolu kanal boyunca. Bir adam bisikletle bizimle aynı hızda gidiyor, bize el sallıyor."],
        ['intern', "Kaptanım, gemi tarlaların içinden geçiyor! Gemi karada gibi! Ne kadar güzel!"],
        ['hero', "İnekler bile medeni burada. Bak, sıraya girmişler, suya iniyorlar. Sırayla."],
        ['cook', "Dördüncü! Kanalda balık var mı? Tatlı su balığı? Yeni tarif!"],
        ['hero', "Sabri, Allah aşkına, bir gün, bir gün balık yapma. Almanya'dayız. Bir sosis. Tek bir sosis."],
        ['cook', "...Bir sosis aldım Brunsbüttel'den. Balık sosisi."]
      ] },
      { t: 'fx', fx: { moral: 8, rel: { intern: 1 } } }
    ],
    reward: { money: 90, rep: 5 }
  },

  // ---------------------------------------------------------------- days 53-54
  {
    id: 'stowaway', days: [53, 54], at: 1260, region: 'baltic', weather: 'fog',
    title: 'Baltık: Kaçak yolcu', subtitle: 'Gdańsk çıkışı · ISPS araması',
    steps: [
      { t: 'radio', from: 'mate', text: "Efendi kaptan, aşçı ekmek eksildiğini söylüyor. Gece kaşe kayıtlarında dört numara ambar girişinde ayak izi var. ISPS, kalkış sonrası kaçak yolcu araması. Sizden başlıyoruz." },
      { t: 'scene', lines: [
        ['hero', "Kaçak yolcu. Gdańsk'tan. Gemiye gizlice binmiş biri. Batıya gitmek isteyen biri."],
        ['hero', "...Batıya gitmek isteyen biri. Tanıdık geldi mi? Bana tanıdık geldi."],
        ['captain', "Efendi kaptan, ikişerli ekip. Feneri, telsizi alın. Kimseye zarar yok. Bulursak insanca davranacağız. Su, yemek, battaniye. Sonra P&I'ı ararım."]
      ] },
      { t: 'goto', loc: 'hatch4', hint: "4 no.lu ambar çevresi, baş depo, makine: ara. Sessiz ol, dinle." },
      { t: 'mini', game: 'stowawaySearch', params: { spots: 8, hints: ['ekmek kırıntısı', 'ayak izi', 'battaniye'] },
        win: [['stowaway', "Lütfen... lütfen... no police... Ben sadece... Antwerp. Work. I work. Please."], ['hero', "Sakin. Sakin ol. Kimse sana vurmayacak. Adın ne?"]],
        lose: [['bosun', "Kardeşim, bulamadık. Ama sesini duydum. Baş depoda bir şey kıpırdıyor."], ['hero', "Baş depo. Bu kez dikkatli. Korkmuş biri tehlikelidir. Biz de korkuyoruz."]],
        retry: true },
      { t: 'dialog', tree: {
        id: 'ev_stowaway_talk', start: 'a',
        nodes: {
          a: { who: 'stowaway', text: "Benim adım Andriy. Yirmi dört yaşındayım. Gdańsk'ta inşaatta çalıştım, para vermediler. Anvers'te kuzenim var. İş var dediler. Batıda her şey var dediler.", opts: [
            { t: "Batıda her şey yok. Ama anlıyorum.", next: 'b' },
            { t: "Bu yaptığın çok tehlikeli. Ambarda donabilirdin. Gazdan ölebilirdin.", next: 'c' }
          ] },
          b: { who: 'stowaway', text: "Siz de mi istiyorsunuz? Batıyı? Gözlerinizden belli.", opts: [
            { t: "Hep istedim. Hayatım boyunca.", next: 'd', fx: { moral: 2 } },
            { t: "Bu seni ilgilendirmez.", next: 'e' }
          ] },
          c: { who: 'stowaway', text: "Biliyorum. Üç gece. Çok soğuk. Bir paket kraker buldum ambar yanında. Biri bırakmış. Teşekkür ederim, kim bıraktıysa.", opts: [
            { t: "(Krakeri sen bırakmıştın, bir önceki gece, kendine.) ...Afiyet olsun.", next: 'd' }
          ] },
          d: { who: 'stowaway', text: "O zaman anlıyorsunuz. Ben sadece... çalışmak istiyorum. Bir oda. Sıraya giren insanlar. Kimse bağırmasın.", opts: [
            { t: "Kimse bağırmasın. Evet. Anlıyorum.", next: 'e', fx: { moral: -3 } }
          ] },
          e: { who: 'stowaway', text: "Ne olacak bana şimdi?" }
        }
      } },
      { t: 'choice', text: "Andriy'yi buldun. Kurallar açık: kaçak yolcu kaptana bildirilir, gemi acente ve P&I üzerinden liman devletine teslim eder. Ama onun hikâyesi seninkine benziyor.", opts: [
        { t: "Kaptana bildir. Ona su, yemek ve kuru kıyafet ver. Yanında dur.", fx: { rep: 6, moral: 4, rel: { captain: 2 }, flag: 'stowawayReported' }, then: [
          { t: 'scene', lines: [
            ['captain', "Doğru olanı yaptınız efendi kaptan. Onu bir kamaraya alıyoruz. Kilitli ama sıcak. Aşçı yemek getirecek."],
            ['cook', "Çorba getirdim. Balık çorbası. Andriy, sen balık sever misin?"],
            ['stowaway', "...Çok severim. Teşekkür ederim. Çok teşekkür ederim."],
            ['hero', "Bir kişi bu gemide balık çorbasına sevindi. Umut'tan sonra ikinci. Dünya garip."],
            ['intern', "Kaptanım, ona yeleğimi verdim. Ve Almanca sözlüğünüzü. Kızmazsınız, değil mi?"],
            ['hero', "...Kızmam. Kızmam Umut."]
          ] }
        ] },
        { t: "Onu sakla. Anvers'te kaçmasına yardım et.", fx: { rep: -8, paranoia: 10, flag: 'hidStowaway' }, then: [
          { t: 'scene', lines: [
            ['hero', "Baş depoda bir köşe. Battaniye. Su. Kimse bilmesin."],
            ['mate', "Efendi kaptan, baş depodan neden su şişesi eksik? Ve neden kilit yeni? Not ediyorum."],
            ['hero', "Biliyor. Biliyorlar. Herkes biliyor. Mahvoldum."],
            ['captain', "Efendi kaptan... gelin bir dakika. Ben biliyorum. Saklamayın. Onu bulursa liman, gemi tutulur, siz ceza yersiniz, o da daha kötü bir yere gider. Doğrusunu yapalım. Beraber."],
            ['hero', "...Haklısınız kaptanım. Haklısınız."]
          ] },
          { t: 'fx', fx: { flag: 'stowawayReported' } }
        ] }
      ] }
    ],
    reward: { money: 60, rep: 4 }
  },

  // ---------------------------------------------------------------- days 58-60 (3 parts)
  {
    id: 'finale', group: 'finale', part: 1, parts: 3, days: [58, 58], at: 600, region: 'antwerp', weather: 'rain',
    title: 'Anvers: Armatör gemiyi satıyor', subtitle: 'Son liman',
    steps: [
      { t: 'radio', from: 'captain', text: "Efendi kaptan, köprüye. Herkes köprüye. Armatör hoparlörde." },
      { t: 'scene', lines: [
        ['owner', "Merhaba arkadaşlar. Kısa tutayım, Bodrum'da hava çok güzel, tekneye geç kalıyorum."],
        ['owner', "ÇİLE satıldı. Yeni alıcı Anvers'te teslim alacak. Hurda mı olur, başka bayrak mı, bilmiyorum, artık benim değil."],
        ['owner', "Maaşlar... iki aylık maaşlar biraz gecikecek. Yeni sahip öder. Ya da ödemez. Hukuki bir süreç. Hepinize teşekkürler, iyi tatiller."],
        ['radio', "*KLİK*"]
      ] },
      { t: 'scene', lines: [
        ['hero', "İki ay. İki aylık maaş. Altmış gün. Biskay. Karartma. Kızışan ambar. Adam denize düştü. Ve 'iyi tatiller'."],
        ['hero', "OROSPU ÇOCUĞU ARMATÖR! Bodrum'da tekne! Biz burada ÇİLE'de! Hepinizin amına koyayım, hepinizin!"],
        ['captain', "Efendi kaptan... haklısınız. Bu sefer söyleyecek bir şeyim yok. Kahvem bile yok."],
        ['chief', "Gülizar'ı satmışlar. Gülizar'ı... hurdaya mı? Kırk yıl... kırk yıl..."],
        ['cook', "Benim balıklarım ne olacak? Dondurucuda iki yüz kilo balık var!"],
        ['intern', "Kaptanım... benim stajım? Defterim? Bitiremeyecek miyim?"]
      ] },
      { t: 'dialog', tree: {
        id: 'ev_finale_crew', start: 'a',
        nodes: {
          a: { who: 'captain', text: "Efendi kaptan. Hayır. Dördüncü. Ne yapalım? Siz söyleyin. Bu sefer siz söyleyin.", opts: [
            { t: "ITF'yi arayalım. Numaranız cebinizde, otuz yıldır.", next: 'b', fx: { flag: 'callITF', rel: { captain: 2 } } },
            { t: "Bilmiyorum kaptanım. Ben de bilmiyorum.", next: 'c' }
          ] },
          b: { who: 'captain', text: "Otuz yıldır cebimde. Hiç aramadım. Belki şimdi... Anvers'te ITF müfettişi var, Belçika sendikası güçlü. Maaşlar ödenmeden gemi teslim edilemez.", opts: [
            { t: "Avrupa'dayız kaptanım. Burada kurallar işler.", next: 'd', fx: { moral: 8 } }
          ] },
          c: { who: 'captain', text: "Bilmiyorsunuz. Ben de. Otuz yıldır bilmiyorum. Ama cebimde bir numara var...", opts: [
            { t: "Arayın.", next: 'b', fx: { flag: 'callITF' } }
          ] },
          d: { who: 'captain', text: "Burada kurallar işler. Bunu yıllardır söylüyorsunuz efendi kaptan. Ha. Hah. Hadi bakalım, görelim işliyor mu." }
        }
      } }
    ],
    reward: { moral: 2 }
  },
  {
    id: 'finale_2', group: 'finale', part: 2, parts: 3, days: [59, 59], at: 540, region: 'antwerp', weather: 'cloudy',
    title: 'Anvers: Son liman', subtitle: 'ITF · maaşlar · teklifler',
    steps: [
      { t: 'scene', lines: [
        ['agent', "Goeiemorgen. Acente Lotte. ITF müfettişi gemiye geldi, kaptanla görüşüyor. Bir de... Dördüncü kaptan için bir telefon var. Rotterdam'dan."],
        ['hero', "Benim için mi? Rotterdam'dan mı? Kim?"],
        ['agent', "Bir römorkör şirketi. Mürettebat arıyorlarmış. Biri sizi önermiş. Ne zaman önerdi, kim önerdi, bilmiyorum."]
      ] },
      { t: 'scene', lines: [
        ['captain', "(kenardan, kahvesini karıştırarak) ...Biri önermiş. Kim olabilir acaba. Hiç bilmiyorum efendi kaptan."],
        ['hero', "Siz mi? Siz mi önerdiniz kaptanım?"],
        ['captain', "Ben kimseyi önermem. Ben kahve içerim. Ama Rotterdam'daki römorkör şirketinin müdürü seksen yedide benim ikinci zabitimdi. Tesadüf."],
        ['mate', "Ben de bir tavsiye mektubu yazdım. Tesadüfen. Üç sayfa. Prosedürle."]
      ] },
      { t: 'scene', lines: [
        ['agent', "ITF müfettişi: gemi maaşlar ödenene kadar tutuklu. Yeni alıcı ödemeyi kabul etti. Ödemeler Anvers'te yapılacak. Ayrıca yeni sahip mürettebata sözleşme teklif ediyor. Aynı gemi, yeni ad, Batı Afrika hattı."],
        ['hero', "Ödenecek. Maaşlar ödenecek. Avrupa'da kurallar işliyor. İşliyor amına koyayım! İŞLİYOR!"],
        ['intern', "Kaptanım, stajyer olarak benim defterimi yeni gemide de imzalayabilir misiniz? Ya da... siz ne yapacaksınız?"]
      ] },
      { t: 'goto', loc: 'office', hint: "Ofis: son kayıtlar, son imzalar. Umut'un eğitim kayıt kitabı masada." },
      { t: 'mini', game: 'docsSort', params: { final: true, docs: ['Discharge Book', 'Training Record Book', 'Wage Account', 'Sign-off form'] },
        win: [['mate', "Kayıtlar tamam efendi kaptan. Stajyerin kitabında altmış imza. Her biri düz. Hiç görmemiştim sizden bu kadar düz imza."], ['intern', "Kaptanım... her sayfayı imzalamışsınız."]],
        lose: [['mate', "İmzalar karışık ama tamam. Uykusuzluk. Biliyorum. Son kez not ediyorum, sonra defteri kapatıyorum."]],
        retry: false }
    ],
    reward: { money: 200, rep: 4 }
  },
  {
    id: 'finale_3', group: 'finale', part: 3, parts: 3, days: [60, 60], at: 1200, region: 'antwerp', weather: 'clear',
    title: 'Son vardiya', subtitle: 'Gün 60 · Anvers · 20:00',
    steps: [
      { t: 'radio', from: 'captain', text: "Efendi kaptan. Son vardiya. ÇİLE'nin son vardiyası. Sizin. Köprüye." },
      { t: 'goto', loc: 'bridge', hint: "Köprü: son vardiya. Her şey bir son kez." },
      { t: 'mini', game: 'finalShift', params: { last: true },
        win: [['captain', "Son vardiya tamam. Seyir defterine son kaydı siz yazın efendi kaptan."], ['hero', "Gün 60. Anvers. Rüzgâr hafif. Deniz sakin. Gemi sağlam. Mürettebat... mürettebat iyi insanlar. Kayıt sonu."]],
        lose: [['captain', "Son vardiyada bile uyukladınız efendi kaptan. Ama tamam. Bunu kimse yazmayacak. Ben yazmayacağım."]],
        retry: false },
      { t: 'scene', lines: [
        ['captain', "Biliyor musunuz efendi kaptan, neden size efendi kaptan dedik?"],
        ['hero', "Alay etmek için."],
        ['captain', "Hayır. Çünkü bu gemide efendi olan tek kişi sizdiniz. Kızdığınızda bile sıraya girdiniz. Kimseye vurmadınız. Küfrettiniz ama hep işi yaptınız. Efendi bir adamsınız. Gerçekten."],
        ['chief', "Evet. Efendi kaptan. Gülizar da öyle diyor."],
        ['mate', "Kayıtlara geçti. Tükenmez kalemle."],
        ['bosun', "Kardeşim, bu konuda bahis yoktu. Herkes aynı şeyi oynamıştı."],
        ['hero', "...Siktir. Ağlıyorum. Herkes bakıyor. Yine herkes bana bakıyor. Bu sefer... sorun değil."]
      ] },
      { t: 'choice', text: "Gün 60. Önünde üç yol var.", opts: [
        { t: "Rotterdam'daki römorkör işini kabul et. Avrupa'da kal.", fx: { flag: 'endEscape' }, then: [
          { t: 'scene', lines: [
            ['hero', "Rotterdam. Römorkör. Her akşam evde. Pazar tatil. Bisiklet. Sıra."],
            ['intern', "Kaptanım, size kartpostal atacağım. Her limandan. Siz de bana Rotterdam'dan atın."],
            ['hero', "Atarım Umut. Her hafta. Avrupa pulu yapıştıracağım. Dokuz euro olsa da."]
          ] }
        ] },
        { t: "Yeni sözleşmeyi imzala. ÇİLE'nin yeni adıyla devam.", fx: { flag: 'endRenew' }, then: [
          { t: 'scene', lines: [
            ['hero', "Batı Afrika hattı. Aynı gemi. Yeni ad. Aynı Gülizar. Aynı balık."],
            ['hero', "Neden imzaladım bilmiyorum. Belki... belki bu paslı kütüğü seviyorum. Bunu kimseye söylemeyin."],
            ['intern', "Kaptanım! Ben de imzaladım! Stajımı yeni gemide bitireceğim! Sizinle!"]
          ] }
        ] },
        { t: "Maaşı al, eve dön. Önce uyu. Sonra düşün.", fx: { flag: 'endHome' }, then: [
          { t: 'scene', lines: [
            ['hero', "Eve. Anneme. Kedime. Kendi yatağıma. Sallanmayan bir yatağa."],
            ['hero', "Avrupa kaçmaz. Avrupa bekler. Sıraya girer, beni bekler."],
            ['intern', "Kaptanım, sizi özleyeceğim. Ama siz önce uyuyun. Çok uyuyun. Sonra bana yazın."]
          ] }
        ] }
      ] }
    ],
    reward: { money: 300, rep: 10 }
  }
];
