// Stajyer Umut: joins at Genoa (day 10). Clean language, endless joy, calls the hero "Kaptanım".
// Arc: trust is rel.intern (grows via fx) plus milestone flags:
//   internOnboard (day 10 event) -> internTrust1 -> internSaved (mob event, day 34)
//   -> internTrust2 -> internTeases -> internTrust3 (finale-ready).

export const INTERN = {
  name: 'Umut',
  title: 'STAJYER',
  calls: 'Kaptanım',
  color: '#6fd3c4',
  bio: 'Deniz lisesi son sınıf, ilk gemisi. Kaptan olmak istiyor ve denizciliği dünyanın en güzel mesleği sanıyor. Pası, balık çorbasını, saat dört nöbetini ve fırtınayı seviyor. Her şeyi seviyor. Dördüncü\'ye hayran.',
  lines: {
    greet: [
      "Günaydın Kaptanım! Bugün de denizdeyiz, ne şans!",
      "Kaptanım! Uyandınız mı? Ben sizin için çay getirdim, biraz döküldü ama sevgiyle döküldü.",
      "İyi sabahlar Kaptanım! Güneş doğarken köprüde olmak gibisi yok, değil mi?",
      "Kaptanım, bugün bana ne öğreteceksiniz? Ne olursa!",
      "Merhaba Kaptanım! Bugün gemi çok güzel kokuyor. Yağ ve tuz!"
    ],
    wonder: [
      "Kaptanım bakın, martı! Bize eşlik ediyor!",
      "Su o kadar mavi ki Kaptanım, sanki biri boyamış.",
      "Pervane izini görüyor musunuz? Gemi denize imza atıyor!",
      "Yunuslar! Kaptanım, yunuslar! Bize selam veriyorlar!",
      "Ufuk çizgisi hiç bitmiyor Kaptanım. Ne güzel.",
      "Geminin sesi... tıkır tıkır. Kalp gibi."
    ],
    question: [
      "Kaptanım, neden sancak yeşil, iskele kırmızı?",
      "Kaptanım, bir mil neden 1852 metre? Kim karar verdi?",
      "Kaptanım, siz ilk gemide ağladınız mı? Ben mutluluktan ağladım.",
      "Kaptanım, radardaki bu nokta bir gemi mi, bir balina mı?",
      "Kaptanım, otopilot neden 'Bozuk Bey' diye etiketlenmiş?",
      "Kaptanım, kaptan olunca da pas vurulur mu?"
    ],
    follow: [
      "Peşinizdeyim Kaptanım!",
      "Bekleyin Kaptanım, merdiveni sayıyorum, ilk günden beri sayıyorum!",
      "Geliyorum Kaptanım! Not defterimi aldım!",
      "Kaptanım, siz yürürken de öğreniyorum."
    ],
    storm: [
      "Kaptanım! Dalgalar bina kadar! Ne muhteşem!",
      "Gemi dans ediyor Kaptanım! Biz de dans ediyoruz!",
      "Korkmuyorum Kaptanım, siz buradasınız.",
      "Bu fırtınayı anneme anlatacağım, inanmayacak!"
    ],
    night: [
      "Kaptanım, yıldızlar! Şehirde hiç bu kadar yıldız görmemiştim!",
      "Saat dört nöbeti en güzel nöbet Kaptanım. Dünya sadece bizim.",
      "Gece köprüde fısıldayarak konuşmak hoşuma gidiyor.",
      "Kaptanım, uyumuyorsunuz değil mi? Ben de uyumuyorum, heyecandan."
    ],
    fish: [
      "Şefimin balık çorbası şifa Kaptanım!",
      "Bugün yine balık mı? Harika!",
      "Kılçık ayıklamak meditasyon gibi Kaptanım.",
      "Balık yemek denizle bütünleşmek gibi."
    ],
    rust: [
      "Pas ne güzel desen yapıyor Kaptanım, harita gibi.",
      "Pas vurmak terapi gibi! Tak tak tak!",
      "Her pas lekesinin bir hikâyesi var bence.",
      "Turuncu ile gri... Kaptanım, bu gemi bir tablo."
    ],
    europe: [
      "Kaptanım, siz anlattıkça ben de Avrupa'yı merak ettim.",
      "Orada insanlar gerçekten sıraya mı giriyor? Ne medeni!",
      "Kaptanım, Rotterdam'da bana o kafeyi gösterir misiniz?",
      "Avrupa güzel Kaptanım ama deniz daha güzel bence. Kızmayın."
    ],
    sad: [
      "Kaptanım, bugün biraz annemi özledim. Geçer.",
      "Kaptanım, siz mutsuz olunca ben de mutsuz oluyorum.",
      "Bazen kimse bana bir şey öğretmiyor. Siz hariç.",
      "Maaşlar gerçekten yatmayacak mı Kaptanım?"
    ],
    proud: [
      "Kaptanım, bugün ilk kez tek başıma dümen tuttum!",
      "Gördünüz mü Kaptanım? Düğümü tek seferde attım!",
      "Başmühendisim bana aferin dedi! Aferin!",
      "Kaptanım, sizin gibi olmak istiyorum. Uykusuzluk hariç."
    ],
    bye: [
      "İyi nöbetler Kaptanım!",
      "Sonra görüşürüz Kaptanım, siz dinlenin!",
      "Teşekkürler Kaptanım! Not aldım!",
      "Kaptanım, bir şey lazım olursa ben buradayım!"
    ]
  },

  topics: [
    {
      id: 'int_hello', minDay: 10, maxDay: 14, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım! Kamaramı gördünüz mü? Lomboz var! Denize bakan bir pencere! Hayatımda ilk kez denize bakan bir odam var!", opts: [
          { t: "O lomboz sızdırıyor. Yatağın ıslanacak.", next: 'b' },
          { t: "Güzel. Tadını çıkar.", next: 'c', fx: { rel: { intern: 1 } } },
          { t: "Bana Kaptanım deme, Dördüncü de.", next: 'd' }
        ] },
        b: { who: 'intern', text: "Islanırsa denizle uyumuş olurum Kaptanım! Ne romantik!", opts: [
          { t: "...Sen ciddisin, değil mi?", next: 'e' }
        ] },
        c: { who: 'intern', text: "Çıkarıyorum Kaptanım! Her saniyesinin! Siz de ilk geldiğinizde böyle miydiniz?", opts: [
          { t: "Hatırlamıyorum. Uykusuzluk hafızayı siliyor.", next: 'e' }
        ] },
        d: { who: 'intern', text: "Ama siz kaptansınız! Dördüncü kaptan! Kaptan kaptandır. Kaptanım!", opts: [
          { t: "Tamam. Tamam. Kaptanım de.", next: 'e', fx: { rel: { intern: 1 } } }
        ] },
        e: { who: 'intern', text: "Kaptanım, sizinle çalışacağım için çok şanslıyım. Okulda hocalar 'ilk zabitin seni ya yapar ya yıkar' dedi. Siz beni yaparsınız, biliyorum!" }
      }
    },
    {
      id: 'int_rust', minDay: 10, maxDay: 30, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, bakın şu ambar kapağındaki pasa. Akdeniz haritası gibi! Bu kabarcık Sicilya!", opts: [
          { t: "O kabarcık bir gün kapağı delecek.", next: 'b' },
          { t: "...Gerçekten Sicilya'ya benziyor.", next: 'c', fx: { rel: { intern: 1 }, moral: 2 } }
        ] },
        b: { who: 'intern', text: "O zaman Sicilya'yı kurtaralım Kaptanım! Çekici bana verir misiniz? Pas vurmayı öğrenmek istiyorum!", opts: [
          { t: "Al. Al. Bütün çekiçler senin.", next: 'd', fx: { sleep: 5 } },
          { t: "Beraber vuralım.", next: 'e', fx: { rel: { intern: 2 } } }
        ] },
        c: { who: 'intern', text: "Değil mi?! Şurası da Sardunya. Şurası... Kaptanım, bu gemi kendi haritasını çizmiş!" },
        d: { who: 'intern', text: "Teşekkürler Kaptanım! Siz dinlenin! Ben Sicilya'yı kurtarırım!" },
        e: { who: 'intern', text: "Beraber! Tak tak! Kaptanım siz vururken neden 'amına...' diye başlayıp susuyorsunuz? Bir şey mi unuttunuz?" }
      }
    },
    {
      id: 'int_soup', minDay: 11, maxDay: 35, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, Şefimin balık çorbasından üçüncü kâseyi içtim! Sizinkini de içebilir miyim, siz bıraktınız da?", opts: [
          { t: "İç. Hepsini iç. Kazanını da iç.", next: 'b' },
          { t: "O çorbada deniz suyu var biliyor musun?", next: 'c' }
        ] },
        b: { who: 'intern', text: "Siz çok cömertsiniz Kaptanım! Ama siz de bir şey yemelisiniz, çok zayıfsınız.", opts: [
          { t: "Balık dışında bir şey olursa yerim.", next: 'd' }
        ] },
        c: { who: 'intern', text: "Gerçekten mi?! O zaman denizi içiyorum! Kaptanım bu harika bir şey değil mi? Akdeniz'i içiyorum!" },
        d: { who: 'intern', text: "Annem bana kuru yemiş koydu çantama. Gelin, size vereyim. Ama sadece siz. Şefime söylemeyin.", opts: [
          { t: "...Teşekkür ederim Umut.", next: 'e', fx: { moral: 6, st: 5, rel: { intern: 2 } } }
        ] },
        e: { who: 'intern', text: "Rica ederim Kaptanım! Ama dikkat edin, fındıklar biraz balık kokuyor. Çanta mutfakta kaldı bir gece." }
      }
    },
    {
      id: 'int_watch', minDay: 11, maxDay: 40, cond: { flag: 'internOnboard', night: true }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, saat 03:50, nöbete erken geldim! Sıfır-dört nöbeti en güzel nöbet, değil mi?", opts: [
          { t: "En güzel nöbet uyuduğun nöbettir.", next: 'b' },
          { t: "Neden en güzel?", next: 'c' }
        ] },
        b: { who: 'intern', text: "Ama uyursanız şafağı kaçırırsınız Kaptanım! Saat beşte gökyüzü pembeleşiyor. Pembe!" },
        c: { who: 'intern', text: "Çünkü herkes uyuyor, gemi bizim. Bir de şafak! Bir de Başmühendisim saat dörtte gizlice makineye şarkı söylüyor, telefondan dinleyebiliyoruz!", opts: [
          { t: "Bunu nereden biliyorsun?", next: 'd' },
          { t: "Hangi şarkıyı?", next: 'e', fx: { moral: 3 } }
        ] },
        d: { who: 'intern', text: "Lostromom söyledi! O her şeyi biliyor. Sizin hakkınızda da bir şeyler söyledi ama dedikodu yapmam, söylemem Kaptanım.", opts: [
          { t: "NE SÖYLEDİ?", next: 'f', fx: { paranoia: 4 } }
        ] },
        e: { who: 'intern', text: "'Gülizar, Gülizar, gözlerin yağ...' diye bir şey. Bence kendisi yazmış. Çok duygusal." },
        f: { who: 'intern', text: "Sizin gece köprüde 'Lizbon, Lizbon' diye mırıldandığınızı. Bence çok güzel. Lizbon güzel bir şehir mi Kaptanım?" }
      }
    },
    {
      id: 'int_why', minDay: 12, maxDay: 33, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, siz neden denizci oldunuz? Ben çocukken bir gemi resmine bakıp 'ben bunu yapacağım' dedim.", opts: [
          { t: "Avrupa'ya gitmek için. Orada yaşamak için.", next: 'b', fx: { rel: { intern: 1 } } },
          { t: "Bilmiyorum. Unuttum.", next: 'c' },
          { t: "Kimseye söyleme ama ben de bir resme bakmıştım.", next: 'd', fx: { rel: { intern: 2 }, moral: 3 } }
        ] },
        b: { who: 'intern', text: "Avrupa! Peki neden hâlâ gemidesiniz Kaptanım?", opts: [
          { t: "Çünkü gemi Avrupa'ya gidiyor ama ben gemiden inemiyorum. Kıyı izni iptal, liman dört saat, kahve dokuz euro.", next: 'e' },
          { t: "Güzel soru. Cevabı yok.", next: 'e' }
        ] },
        c: { who: 'intern', text: "Unuttunuz mu? O zaman beraber hatırlayalım Kaptanım. Belki bir gün hatırlarsınız ve bana söylersiniz." },
        d: { who: 'intern', text: "Gerçekten mi?! Ne resmiydi?", opts: [
          { t: "Bir gemi. Arkasında Amsterdam. Gemi önemli değildi, arkası önemliydi.", next: 'e', fx: { flag: 'internTrust1' } }
        ] },
        e: { who: 'intern', text: "Kaptanım... bence siz denizi de seviyorsunuz. Söylemiyorsunuz ama. Dümeni tutarken yüzünüz değişiyor. Ben gördüm.", opts: [
          { t: "Uykusuzluktan.", next: 'f', fx: { flag: 'internTrust1' } }
        ] },
        f: { who: 'intern', text: "Peki Kaptanım. Uykusuzluktan olsun. Ama ben gördüm." }
      }
    },
    {
      id: 'int_curse', minDay: 14, maxDay: 40, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, bir şey soracağım ama kızmayın. Siz pas vururken çok... şey diyorsunuz. Uzun uzun. Anlamlarını öğrenmeli miyim?", opts: [
          { t: "Hayır. Kesinlikle hayır. Kulaklarını tıka.", next: 'b' },
          { t: "Onlar teknik terimler.", next: 'c' },
          { t: "Özür dilerim. Senin yanında dikkat ederim.", next: 'd', fx: { rel: { intern: 2 }, flag: 'triesNoCurse' } }
        ] },
        b: { who: 'intern', text: "Tamam Kaptanım! Ama bir tanesini çok sevdim, 'Allah belanızı versin hepinizin'. Bunu fırtınaya söylüyorsunuz, fırtına sanki dinliyor!" },
        c: { who: 'intern', text: "Teknik terim! Not alayım. 'Amına koyayım' ne demek Kaptanım, bir manevra mı?", opts: [
          { t: "...Evet. Acil durum manevrası. Kimseye söyleme.", next: 'e' }
        ] },
        d: { who: 'intern', text: "Hayır Kaptanım, siz böylesiniz, ben sizi böyle seviyorum. Ama 'siktir' yerine 'eyvah' deseniz? Deneyelim mi?" },
        e: { who: 'intern', text: "Not ettim Kaptanım! 'Acil durum manevrası.' Birinci Zabitime de sorayım, formu var mıdır?" }
      }
    },
    {
      id: 'int_stars', minDay: 14, maxDay: 50, cond: { flag: 'internOnboard', night: true }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, sekstantla yıldız almayı bana gösterir misiniz? GPS olsa da öğrenmek istiyorum. Belki bir gün GPS bozulur!", opts: [
          { t: "GPS bozulursa ben de bozulurum. Ama tamam, gel.", next: 'b', fx: { rel: { intern: 2 } } },
          { t: "Şimdi değil Umut.", next: 'c' }
        ] },
        b: { who: 'intern', text: "Şu parlak yıldız hangisi Kaptanım?", opts: [
          { t: "Kutup Yıldızı. Hep kuzeyi gösterir. Avrupa'yı.", next: 'd' },
          { t: "Vega. Yaz üçgeni. Annenin gördüğü yıldızla aynı.", next: 'e', fx: { moral: 3 } }
        ] },
        c: { who: 'intern', text: "Tamam Kaptanım. Ben bekliyorum, yıldızlar da bekliyor. Onlar acele etmez." },
        d: { who: 'intern', text: "Kuzey hep Avrupa'yı mı gösterir? O zaman siz hep doğru yöne bakıyorsunuz Kaptanım!" },
        e: { who: 'intern', text: "Annem şu an Vega'ya bakıyor olabilir mi? Kaptanım... bu dünyadaki en güzel şey bu." }
      }
    },
    {
      id: 'int_paranoia', minDay: 16, maxDay: 50, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, mutfakta Şefim ve Lostromom sizin hakkınızda konuşuyordu.", opts: [
          { t: "BİLİYORDUM. NE DİYORLARDI? HER KELİMEYİ.", next: 'b', fx: { paranoia: 5 } },
          { t: "Söyleme, bilmek istemiyorum.", next: 'c' }
        ] },
        b: { who: 'intern', text: "'Dördüncü olmasa bu gemi çoktan batmıştı' diyorlardı. Bir de 'kimseye söylemeyin, şımarır' dediler. Ben söyledim ama. Özür dilerim.", opts: [
          { t: "...Ne? Yalan bu. Kesin alay ediyorlardı.", next: 'd' },
          { t: "Gerçekten öyle mi dediler?", next: 'e', fx: { paranoia: -8, moral: 6 } }
        ] },
        c: { who: 'intern', text: "Peki Kaptanım. Ama iyi şeylerdi. Sadece bunu bilin." },
        d: { who: 'intern', text: "Alay etmiyorlardı Kaptanım. Şefim ağlıyordu. Gerçi soğan doğruyordu. Ama bence ikisi de." },
        e: { who: 'intern', text: "Evet! Kaptanım, siz herkesin sizi sevmediğini düşünüyorsunuz ama bu gemide herkes size güveniyor. Sadece 'efendi kaptan' diyorlar çünkü... bilmiyorum. Gelenek?" }
      }
    },
    {
      id: 'int_storm', minDay: 27, maxDay: 31, cond: { flag: 'internOnboard', region: 'biscay' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım! Biskay! Kitaplarda okuduğum Biskay! Dalgaları gördünüz mü? Bembeyaz köpük!", opts: [
          { t: "Midem gördü. Ben görmedim.", next: 'b' },
          { t: "Umut, güverteye çıkma. Ciddiyim.", next: 'c', fx: { rel: { intern: 1 } } }
        ] },
        b: { who: 'intern', text: "Kaptanım, kusma torbası lazım mı? Ben üç tane hazırladım! Biri sizin, biri Lostromomun, biri yedek!" },
        c: { who: 'intern', text: "Çıkmam Kaptanım! Söz. Ama camdan bakabilir miyim? Bu kadar güzel bir şeyi görmemek günah.", opts: [
          { t: "Camdan bak. Ve tutun bir yere.", next: 'd' }
        ] },
        d: { who: 'intern', text: "Tutunuyorum Kaptanım! Size! Şaka. Korkuluğa." }
      }
    },
    {
      id: 'int_aftermob', minDay: 35, maxDay: 44, cond: { flag: 'internSaved' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım... o gün için teşekkür etmedim. Düzgün teşekkür etmedim. Su çok soğuktu ve sonra sadece sizin sesinizi hatırlıyorum.", opts: [
          { t: "Ne diyordum?", next: 'b' },
          { t: "Teşekküre gerek yok. Görevim.", next: 'c', fx: { rel: { intern: 1 } } }
        ] },
        b: { who: 'intern', text: "Çok fazla küfür ediyordunuz Kaptanım. Hiç bu kadar çok duymamıştım. Ama hepsinin arasında 'dayan Umut' diyordunuz. Her küfürden sonra 'dayan Umut'.", opts: [
          { t: "...Ben öyle bir şey hatırlamıyorum.", next: 'd', fx: { rel: { intern: 2 }, flag: 'internTrust2' } }
        ] },
        c: { who: 'intern', text: "Görevdi ama siz atladınız Kaptanım. Can simidini attınız ve sonra kendiniz de neredeyse atlıyordunuz. Lostromom sizi tuttu. Herkes gördü.", opts: [
          { t: "Uykusuzluktan dengemi kaybettim, o kadar.", next: 'd', fx: { rel: { intern: 2 }, flag: 'internTrust2' } }
        ] },
        d: { who: 'intern', text: "Peki Kaptanım. Siz öyle diyorsanız öyle. Ama ben bir gün kaptan olduğumda, birisi denize düşerse sizin gibi bağıracağım. Küfürsüz ama." }
      }
    },
    {
      id: 'int_europe', minDay: 36, maxDay: 48, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, Rotterdam yaklaşıyor. Bana Avrupa'yı anlatır mısınız? Sizin anlattığınız gibi?", opts: [
          { t: "İnsanlar sıraya giriyor. Bisikletler. Kimse bağırmıyor. Tren dakikasında geliyor.", next: 'b', fx: { moral: 4 } },
          { t: "Anlatmayacağım. Göreceğiz. Belki.", next: 'c' }
        ] },
        b: { who: 'intern', text: "Ne güzel! Ama Kaptanım, siz bunları anlatırken hep 'onlar' diyorsunuz. Hiç 'biz' demiyorsunuz. Neden?", opts: [
          { t: "Çünkü ben hiç onlardan olmadım.", next: 'd' },
          { t: "Belki bir gün 'biz' derim.", next: 'e', fx: { rel: { intern: 1 } } }
        ] },
        c: { who: 'intern', text: "Göreceğiz! İkimiz! İlk kıyı iznimde sizinle gelebilir miyim? Size o kafeyi bulacağım, siz bana Avrupa'yı göstereceksiniz!", opts: [
          { t: "...Tamam. Gelebilirsin.", next: 'e', fx: { rel: { intern: 2 }, flag: 'shoreWithIntern' } }
        ] },
        d: { who: 'intern', text: "Ama Kaptanım, siz sıraya giriyorsunuz! Yemekhanede bile! Herkes itişirken siz bekliyorsunuz. Siz zaten onlardansınız!" },
        e: { who: 'intern', text: "Söz verdiniz Kaptanım! Not ettim! Birinci Zabitim gibi!" }
      }
    },
    {
      id: 'int_tease', minDay: 40, maxDay: 58, cond: { flag: 'internTrust2' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, bugün saydım. Sabahtan beri sadece on dört küfür ettiniz. Rekor! Dün kırk birdi.", opts: [
          { t: "Sayıyor musun?!", next: 'b' },
          { t: "Günün daha yarısı geçti.", next: 'c', fx: { moral: 3 } }
        ] },
        b: { who: 'intern', text: "Birinci Zabitim tablo yapmamı önerdi. Grafik de var! Fırtına günlerinde zirve yapıyor. Biskay'da yüz yetmiş üç.", opts: [
          { t: "Umut, sen bu gemiye fazla alıştın.", next: 'd', fx: { rel: { intern: 1 }, flag: 'internTeases' } }
        ] },
        c: { who: 'intern', text: "Haklısınız Kaptanım. Aşçının bugünkü menüsünü henüz görmediniz. Balıklı kruvasan." },
        d: { who: 'intern', text: "Bu gemi beni değil, ben bu gemiyi alıştırıyorum Kaptanım. Siz bile bugün bir kez güldünüz. Not ettim. Saat 11:14." }
      }
    },
    {
      id: 'int_doubt', minDay: 44, maxDay: 57, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım... maaşlar yatmadı. Annem aradı, 'oğlum dön' dedi. İlk defa düşündüm. Yanlış meslek mi seçtim?", opts: [
          { t: "Evet. Kaç. Kaçabiliyorken kaç.", next: 'b', fx: { rel: { intern: -1 } } },
          { t: "Hayır. Sen bu meslek için doğmuşsun. Ben doğmamışım, sen doğmuşsun.", next: 'c', fx: { rel: { intern: 3 }, moral: 4, flag: 'internTrust3' } },
          { t: "Bilmiyorum Umut. Ben de bilmiyorum.", next: 'd', fx: { rel: { intern: 1 } } }
        ] },
        b: { who: 'intern', text: "...Siz de mi kaçacaksınız Kaptanım? Herkes söylüyor. Rotterdam'da, Anvers'te...", opts: [
          { t: "Belki. Bu benim hikâyem, senin değil.", next: 'd' }
        ] },
        c: { who: 'intern', text: "Kaptanım... bunu sizden duymak... Teşekkür ederim. Ama siz de doğmuşsunuz. Biskay'daki halinizi bir görseniz." },
        d: { who: 'intern', text: "Peki Kaptanım. O zaman beraber bilmeyelim. Bir de çay içelim. Şefimin çayı. Balık kokuyor ama sıcak." }
      }
    },
    {
      id: 'int_future', minDay: 50, maxDay: 60, cond: { flag: 'internTrust2' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, bir gün kaptan olduğumda gemimde Birinci Zabit siz olur musunuz?", opts: [
          { t: "Ben Avrupa'da bir kafede olacağım. Ama sana kartpostal atarım.", next: 'b' },
          { t: "Senin gemin olursa... düşünürüm.", next: 'c', fx: { rel: { intern: 2 } } },
          { t: "Sana efendi kaptan diyeceğim o zaman.", next: 'd', fx: { moral: 5, rel: { intern: 1 } } }
        ] },
        b: { who: 'intern', text: "Kartpostal! Lomboza yapıştırırım! Her gün bakarım, 'Kaptanım şimdi sırada bekliyor' derim." },
        c: { who: 'intern', text: "Gemimin adı da belli Kaptanım: 'M/V SABIR'. Sizin en çok söylediğiniz kelime. 'Ya sabır.'" },
        d: { who: 'intern', text: "Efendi kaptan! Kaptanım, şimdi anladım! Onlar size sevdikleri için diyorlar! Ben de size diyeceğim! Efendi... hayır, diyemem. Kaptanım. Kaptanım kalsın." }
      }
    },
    {
      id: 'int_last', minDay: 58, maxDay: 60, cond: { flag: 'internOnboard' }, start: 'a',
      nodes: {
        a: { who: 'intern', text: "Kaptanım, gemi satılıyormuş. Doğru mu? Benim stajım ne olacak? ÇİLE ne olacak?", opts: [
          { t: "Stajını bitireceğiz. Defterini ben imzalayacağım, her sayfayı.", next: 'b', fx: { rel: { intern: 2 }, flag: 'signedLogbook' } },
          { t: "ÇİLE hurdaya gider, biz eve. Denizcilik bu.", next: 'c' }
        ] },
        b: { who: 'intern', text: "Her sayfayı mı? Kaptanım... Birinci Zabitim 'Dördüncü hiç imza atmaz' demişti.", opts: [
          { t: "Senin defterine atarım.", next: 'd', fx: { moral: 6 } }
        ] },
        c: { who: 'intern', text: "Ama ÇİLE güzel bir gemiydi Kaptanım. Paslıydı ama güzeldi. Siz de onu sevdiniz, biliyorum. Rüyanızda batırdınız ama sevdiniz.", opts: [
          { t: "...Belki biraz.", next: 'd', fx: { moral: 3 } }
        ] },
        d: { who: 'intern', text: "Kaptanım, ne olursa olsun... teşekkür ederim. Benim ilk gemim, ilk kaptanım. Sizi hiç unutmayacağım." }
      }
    }
  ],

  // One-liners when Umut watches/helps during a minigame (general + event ids).
  reactions: {
    mop: ["Kaptanım, ıslak zemin parlıyor! Ayna gibi!", "Paspası ben de tutabilir miyim?"],
    rust: ["Tak tak! Ritim tutturdunuz Kaptanım!", "Sicilya'yı kurtarıyorsunuz!"],
    paint: ["Gri çok yakıştı Kaptanım!", "Boya kokusu bana okulun atölyesini hatırlatıyor!"],
    stamp: ["Mühür sesi ne güzel! Resmi bir ses!", "Tam ortaya Kaptanım!"],
    docsSort: ["Kaptanım, bu imza eksik! Değil mi?", "Evrak da denizciliğin parçası!"],
    helmTrack: ["İğne yeşilde Kaptanım! Siz bir sanatçısınız!", "Gemi sizi dinliyor!"],
    radarWatch: ["Şu nokta! Şu nokta Kaptanım!", "Radar ekranı yeşil yeşil, ne güzel!"],
    chartPlot: ["Kaptanım, haritada Avrupa'ya bir adım daha!", "Pergeli tutuşunuz çok profesyonel!"],
    flags: ["Kilo, Lima! Ezberledim Kaptanım!", "Bayraklar rüzgârda dans ediyor!"],
    knots: ["Kazık bağı! Okulda en sevdiğimdi!", "Kaptanım, bu düğüm ne kadar zarif!"],
    mooringLines: ["Halat gerildi! Gemi iskeleye sarıldı!", "Dikkat Kaptanım, kamçılanmasın!"],
    tea: ["Kaptanım, tam çizgide! Taşmadı!", "Kaptanımın çayı en iyi çay!"],
    fishBones: ["Kılçık meditasyonu!", "Bir tane kaldı Kaptanım, solda!"],
    engineTemp: ["Gülizar Hanım rahatladı Kaptanım!", "İbre yeşilde, makine şarkı söylüyor!"],
    oilLevel: ["Tam seviye! Başmühendisim gurur duyacak!", "Yağın rengi bal gibi Kaptanım!"],
    rats: ["Kaptanım, onlar da yaşamak istiyor! ...Ama tamam, kovalım.", "Kaçtı! Şuradan kaçtı!"],
    bilgePump: ["Sintine boşalıyor! Gemi hafifledi!", "Pompa sesi müzik gibi Kaptanım!"],
    sextant: ["Yıldızlarla konum! Kolomb gibi!", "Kaptanım, ufku yakaladınız!"],
    cups: ["Ortadaki Kaptanım! Hayır, soldaki!", "Lostromom hile yapıyor bence..."],
    sing: ["Kaptanım, sesiniz çok güzel! Gerçekten!", "Ritim! Ritim!"],
    fishing: ["Vurdu! Kaptanım vurdu!", "Sabır Kaptanım, sabır! Ya sabır!"],
    stowCrates: ["Tam oturdu! Tetris gibi!", "Kaptanım, istif sanatı bu!"],
    firefight: ["Söndü! Kaptanım kahraman!", "Rüzgârı arkanıza alın Kaptanım!"],
    lifeboatDrill: ["Filika iniyor! Ne heyecanlı!", "Kaptanım, ilk filika tatbikatım!"],
    gangway: ["Kaptanım! İşte gemim! ÇİLE! Ne güzel isim!"],
    blackoutRestart: ["Kaptanım karanlıkta bile biliyorsunuz!", "Işıklar geldi! Siz getirdiniz!"],
    fusePanel: ["Kırmızı kablo mu, mavi mi Kaptanım?!"],
    tempProbe: ["Ambar sıcak mı Kaptanım? Çorba gibi mi?"],
    co2Valves: ["Sırayla Kaptanım, sırayla! Okulda öğrendim!"],
    colregRadar: ["Sancaktan gelen yol verir mi, biz mi veririz? Biz! Değil mi?"],
    lashing: ["Sıkı bağlayın Kaptanım, dalga geliyor!"],
    heavyHelm: ["Kaptanım, dalgaya baş verin! Okulda öyle dediler!"],
    pumpOut: ["Pompa! Pompa! Su azalıyor!"],
    fogSignal: ["Bir uzun düdük! İki dakikada bir! Biliyorum!"],
    mooring: ["Rotterdam! Kaptanım, Avrupa'ya bağlandık!"],
    bunkering: ["Bir damla dökülmesin Kaptanım! Söz verdiniz!"],
    craneLoad: ["Yavaş Kaptanım, yavaş... oturdu!"],
    lockEntry: ["Kanal! Havuz! Gemi asansörde!"],
    stowawaySearch: ["Kaptanım, burada biri var gibi... sessiz olun."],
    finalShift: ["Son vardiya Kaptanım. Beraber."]
  }
};
