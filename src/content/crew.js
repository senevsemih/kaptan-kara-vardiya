// Crew of M/V ÇİLE: ambient lines and dialog trees.
// Captain, mate and chief call the hero "Efendi kaptan" with mocking politeness.

export const CREW = {
  captain: {
    name: 'Kaptan Haydar',
    title: 'KAPTAN',
    calls: 'Efendi kaptan',
    color: '#d9b45a',
    bio: 'Otuz yıllık kaptan. Kahvesiz konuşmaz, armatörün telefonunu açmaz, her şeyin "geçeceğine" inanır. Dördüncü\'yü sever ama bunu ölse söylemez.',
    lines: {
      greet: [
        "Günaydın efendi kaptan. Uyudunuz mu? Yüzünüz uyumadığınızı söylüyor.",
        "Efendi kaptan! Tam da sizi düşünüyordum. Kötü bir şey değil. Henüz.",
        "Kahvem bitti, efendi kaptan. Bu bir bilgi değil, bir ima.",
        "Ooo efendi kaptan, teşrif ettiniz. Köprü sizsiz yetim kaldı.",
        "Gemi sağlam, hava güzel, siz perişan. Her şey normal.",
        "Efendi kaptan, saçınız bir tarafa yatmış. Uyudunuz demek. Kıskandım."
      ],
      busy: [
        "Şimdi değil efendi kaptan, armatörün mesajını görmezden geliyorum.",
        "Meşgulüm. Kahve içiyorum. Bu da bir iş.",
        "Sonra, efendi kaptan, sonra. Ufka bakıyorum.",
        "Rapor yazıyorum. Yani yazıyormuş gibi yapıyorum, aynı şey."
      ],
      night: [
        "Gece nöbeti gençlere ait, efendi kaptan. Siz gençsiniz. Tebrikler.",
        "Uyuyamıyorum. Siz de uyuyamıyorsunuz. Ama ben kaptanım.",
        "Ay ne güzel. Fark ettiniz mi? Etmediniz. Radara bakıyorsunuz.",
        "Gece sessiz, efendi kaptan. Sessizlik iyidir. Ta ki bozulana kadar."
      ],
      storm: [
        "Fırtına geçer, efendi kaptan. Kaptan geçmez.",
        "Sıkı tutunun! Ben de tutunuyorum, kahveme.",
        "Bu daha bir şey değil. Seksen yedide Biskay'da... neyse, sonra anlatırım.",
        "Paniğe gerek yok efendi kaptan. Panik benim işim, içimden yapıyorum."
      ],
      port: [
        "Liman, efendi kaptan! Kıyı izni... bakarız. Acente ne der bilmem.",
        "Evrak tam mı? Tam değilse kıyı izni de tam olmaz.",
        "Avrupa'ya geldik, efendi kaptan. Camdan bakabilirsiniz, bedava.",
        "Limanda ağırbaşlı olun. Avrupalılar bizi izliyor. Ben de."
      ],
      afterIntern: [
        "Stajyer sizi örnek alıyor efendi kaptan. Allah ikinizi de korusun.",
        "Çocuk 'Kaptanım' diyor size. Ben otuz yılda duymadım bunu kimseden.",
        "Umut bugün bana pas sevgisini anlattı. Siz ne yaptınız ona?",
        "Stajyere küfür öğretmeyin efendi kaptan. Kendisi öğrenir zamanla."
      ]
    },
    topics: [
      {
        id: 'cap_wakeup', minDay: 1, maxDay: 3, start: 'a',
        nodes: {
          a: { who: 'captain', text: "Efendi kaptan, sabah sabah bağırarak uyanmışsınız. Bütün koridor duydu. 'Batıyoruz' diyormuşsunuz.", opts: [
            { t: "Rüya gördüm. ÇİLE batıyordu. Siz de içindeydiniz.", next: 'b', fx: { moral: 2 } },
            { t: "Kim söyledi? Kim yaydı bunu?!", next: 'c', fx: { paranoia: 4 } },
            { t: "Kırk sekiz saatte iki saat uyudum kaptanım, rüya değil halüsinasyon.", next: 'd', fx: { rel: { captain: 1 } } }
          ] },
          b: { who: 'captain', text: "Ben içindeysem batmaz. Ben gemiyi bırakmam, gemi beni bırakır. Bu da otuz yılda olmadı.", opts: [
            { t: "Bu sizi rahatlatıyor mu?", next: 'e' },
            { t: "Tamam kaptanım.", next: 'f' }
          ] },
          c: { who: 'captain', text: "Kimse yaymadı efendi kaptan. Sesiniz yaydı. Makine dairesinde Başmühendis bile duymuş, ki o sağır." },
          d: { who: 'captain', text: "İki saat mi? Bizim zamanımızda hiç uyumazdık. Sonra da... neyse, bak ben iyiyim.", opts: [
            { t: "Belli oluyor kaptanım.", next: 'f' }
          ] },
          e: { who: 'captain', text: "Hayır. Ama söylemesi güzel. Hadi, kahvemi getirin. Rüyada batan gemi gerçekte kahve ister." },
          f: { who: 'captain', text: "Bir kahve için, kendinize gelin. Bugün güzel bir gün. Ambarlı'dan çıkıyoruz, Avrupa'ya gidiyoruz efendi kaptan.", opts: [
            { t: "Avrupa mı? Gerçekten mi?!", next: 'g', fx: { moral: 8, flag: 'knowsEurope' } },
            { t: "Nereye gidersek gidelim, gemi yine ÇİLE.", next: 'h' }
          ] },
          g: { who: 'captain', text: "Pire, Cenova, Barselona, Rotterdam, Hamburg, Gdańsk, Anvers. Gözleriniz parladı efendi kaptan. Söneceğini de bilin, ama şimdilik parlasın." },
          h: { who: 'captain', text: "İşte bu. Denizci ruhu. Karamsar ama haklı." }
        }
      },
      {
        id: 'cap_efendi', minDay: 2, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'captain', text: "Efendi kaptan, bir dakikanız var mı?", opts: [
            { t: "Kaptanım, lütfen bana 'efendi' demeyin.", next: 'b' },
            { t: "Var kaptanım. Hep var. Başka hiçbir şeyim yok ama dakikam var.", next: 'c' }
          ] },
          b: { who: 'captain', text: "Neden? Saygı ifadesi bu. Eski usul. Babam da bana derdi.", opts: [
            { t: "Babanız size alay ederek mi diyordu?", next: 'd' },
            { t: "Alay ettiğinizi herkes biliyor kaptanım.", next: 'e', fx: { rel: { captain: -1 }, paranoia: 2 } },
            { t: "Peki. Siz bilirsiniz, Efendi Kaptan Haydar.", next: 'f', fx: { rel: { captain: 2 }, moral: 4 } }
          ] },
          c: { who: 'captain', text: "Güzel. O zaman kahvemi tazeleyin. Sonra da yükleme planına bakın. Sonra da kahvemi tazeleyin." },
          d: { who: 'captain', text: "...Evet. Haklısınız. Gelenek budur efendi kaptan. Bir gün siz de stajyerinize diyeceksiniz." },
          e: { who: 'captain', text: "Herkes mi? Kim herkes? Kimse bir şey bilmiyor. Siz yorgunsunuz, her şeyi üstünüze alıyorsunuz efendi kaptan." },
          f: { who: 'captain', text: "Ha! Hah! İşte bu! Bunu Birinci Zabit'e de söyleyin, onun yüzü düşer. Efendi Kaptan Haydar... güzel. Bunu seveceğim." }
        }
      },
      {
        id: 'cap_europe', minDay: 4, maxDay: 40, start: 'a',
        nodes: {
          a: { who: 'captain', text: "Efendi kaptan, haritaya öyle bakıyorsunuz ki sanki sevgilinizin fotoğrafı.", opts: [
            { t: "Avrupa kaptanım. Hep orada yaşamak istedim.", next: 'b', fx: { moral: 3 } },
            { t: "Rota kontrolü yapıyorum, o kadar.", next: 'c' }
          ] },
          b: { who: 'captain', text: "Ben de istedim. Yetmiş dokuzda Hamburg'da bir kıza aşık oldum. Gemi kalktı. Ben kalkmadım ama gemi kalktı, beni de götürdü.", opts: [
            { t: "Neden kalmadınız?", next: 'd' },
            { t: "Bu hikâye bana iyi gelmedi kaptanım.", next: 'e' }
          ] },
          c: { who: 'captain', text: "Yalan. Kırmızı kalemle Rotterdam'ın etrafına kalp çizmişsiniz." },
          d: { who: 'captain', text: "Korktum. Orada herkes kurala uyuyordu. Ben kural bilmem, denizden başka. Siz bilir misiniz efendi kaptan?", opts: [
            { t: "Bilirim. Sıraya girerim, çöpü ayırırım, kırmızıda geçmem.", next: 'f', fx: { moral: 5, rel: { captain: 1 } } },
            { t: "Öğrenirim. Ne kadar zor olabilir?", next: 'f' }
          ] },
          e: { who: 'captain', text: "Hikâyeler iyi gelmez, öğretir. Kahvem soğudu bu arada." },
          f: { who: 'captain', text: "O zaman belki siz yaparsınız. Ama önce bu gemiyi Anvers'e götüreceğiz. Sonra Avrupa sizin, efendi kaptan." }
        }
      },
      {
        id: 'cap_owner', minDay: 8, maxDay: 56, start: 'a',
        nodes: {
          a: { who: 'captain', text: "Telefon titriyor efendi kaptan. Armatör. Üçüncü kez.", opts: [
            { t: "Açın kaptanım, maaşları soralım.", next: 'b' },
            { t: "Açmayın. Ben de açmazdım.", next: 'c', fx: { rel: { captain: 1 } } }
          ] },
          b: { who: 'captain', text: "Maaşlar... 'yolda' diyor. İki aydır yolda. Bizden yavaş gidiyor o para.", opts: [
            { t: "Avrupa'da bu olsa sendika ayağa kalkardı.", next: 'd', fx: { moral: -2 } },
            { t: "Yolda kaybolmasın da.", next: 'e' }
          ] },
          c: { who: 'captain', text: "Doğru. Açmayınca kötü haber gelmiyor. Felsefem bu." },
          d: { who: 'captain', text: "Sendika... ha. Bizim sendika benim. Ben de kahve içiyorum. Grev bu." },
          e: { who: 'captain', text: "Kaybolursa İTF'yi ararız. Numarası cebimde. Otuz yıldır cebimde, hiç aramadım, ama cebimde efendi kaptan.", opts: [
            { t: "Ararız kaptanım. Bu sefer ararız.", next: 'f', fx: { flag: 'knowsITF' } }
          ] },
          f: { who: 'captain', text: "Hah. Siz değişik bir adamsınız. Hadi, köprüye." }
        }
      },
      {
        id: 'cap_storm', minDay: 1, maxDay: 60, cond: { weather: 'storm' }, start: 'a',
        nodes: {
          a: { who: 'captain', text: "Barometre düşüyor efendi kaptan. Siz de düşüyorsunuz, ama barometre daha önemli.", opts: [
            { t: "Rotayı değiştirelim mi kaptanım?", next: 'b' },
            { t: "Gemi dayanır mı?", next: 'c', fx: { paranoia: 2 } }
          ] },
          b: { who: 'captain', text: "Rotayı değiştirirsek gecikiriz, armatör kızar. Değiştirmezsek batarız, armatör yine kızar. Değiştirin.", opts: [
            { t: "Emredersiniz.", next: 'd', fx: { rep: 2 } }
          ] },
          c: { who: 'captain', text: "ÇİLE kırk yaşında. Kırk yıldır dayanıyor. Rüyanızda batıyor, gerçekte inatla yüzüyor." },
          d: { who: 'captain', text: "Bu arada iyi tespit. Kayda geçmez, ama iyi tespit efendi kaptan." }
        }
      },
      {
        id: 'cap_intern', minDay: 11, maxDay: 60, cond: { flag: 'internOnboard' }, start: 'a',
        nodes: {
          a: { who: 'captain', text: "Efendi kaptan, stajyer size bağlı. Ona bir şey öğretin. Küfür dışında.", opts: [
            { t: "Ne öğreteyim? Kaçmayı mı?", next: 'b' },
            { t: "Tamam kaptanım. Dümeni öğretirim.", next: 'c', fx: { rel: { captain: 1, intern: 1 } } }
          ] },
          b: { who: 'captain', text: "Kaçmayı da öğretin. Ama önce dümen. Kaçmak için önce gemiyi sürmek lazım." },
          c: { who: 'captain', text: "Aferin. Biliyor musunuz, o çocuk size benziyor. Siz ilk geldiğinizde..." , opts: [
            { t: "Ben hiç öyle değildim.", next: 'd' },
            { t: "Nasıldım?", next: 'e' }
          ] },
          d: { who: 'captain', text: "Öyleydiniz. Fırtınada güverteye koşup 'bakın ne güzel' demiştiniz. Ben gördüm efendi kaptan." },
          e: { who: 'captain', text: "Mutluydunuz. Sonra uykusuz kaldınız. Uyku geri gelir, efendi kaptan. Mutluluk da gelir belki. Önce uyku." }
        }
      },
      {
        id: 'cap_night', minDay: 5, maxDay: 60, cond: { night: true }, start: 'a',
        nodes: {
          a: { who: 'captain', text: "Uyuyamadım. Köprüye çıktım. Sizi uyandırmadım, merak etmeyin. Zaten uyanıktınız.", opts: [
            { t: "Kaptanım, siz neden hâlâ bu işi yapıyorsunuz?", next: 'b' },
            { t: "Nöbet bende, gidip yatabilirsiniz.", next: 'c', fx: { rel: { captain: 1 } } }
          ] },
          b: { who: 'captain', text: "Karada uyuyamıyorum. Yatak sallanmıyor. Hiç denediniz mi sallanmayan yatakta yatmayı?", opts: [
            { t: "Her gün hayal ediyorum.", next: 'd', fx: { moral: 3 } }
          ] },
          c: { who: 'captain', text: "Yatarım. Önce şu ışığa bakalım. Balıkçı mı, şamandıra mı? ...Balıkçı. Gece de çalışan var, efendi kaptan, yalnız değilsiniz." },
          d: { who: 'captain', text: "Hayal güzel. Bir gün olur. O gün beni de davet edin. Sallanmayan bir yatakta uyuyamam ama kahvenizi içerim." }
        }
      }
    ]
  },

  mate: {
    name: 'Birinci Zabit Nevzat',
    title: 'BİRİNCİ ZABİT',
    calls: 'Efendi kaptan',
    color: '#7fa7c9',
    bio: 'Formların, çizelgelerin ve cetvelin adamı. Her şeyi kayda geçirir, en çok da Dördüncü\'yü. Gizli gizli şiir yazar; hepsi prosedür hakkında.',
    lines: {
      greet: [
        "Efendi kaptan. Saat 06:02. İki dakika geç kaldınız, not ettim.",
        "Efendi kaptan, gömleğinizin düğmesi yanlış iliklenmiş. Kayda geçmez. Şimdilik.",
        "Günaydın efendi kaptan. Formunuz masanızda. Formun formu da altında.",
        "Ah, efendi kaptan. Tam sizinle ilgili bir şey yazıyordum. Önemli değil."
      ],
      busy: [
        "Şimdi değil, efendi kaptan. Çöp kayıt defterini hizalıyorum.",
        "Meşgulüm. Prosedür 14, madde 3.",
        "Bekleyin. Bu satırı bitirmeden konuşamam. Cetvel kayar.",
        "Sonra efendi kaptan. Sizin dosyanız açık şu an. Yani... bir dosya açık."
      ],
      night: [
        "Gece de kural kuraldır, efendi kaptan.",
        "Seyir defterine saat başı kayıt. Saat başı. Uyumak yok.",
        "Gece kayıtlarınızı sabah kontrol edeceğim. El yazınız titrek olmasın.",
        "Uykusuzluk bir mazeret değildir efendi kaptan. Bir durumdur."
      ],
      storm: [
        "Fırtınada prosedür değişmez!",
        "Bağlama kontrol listesi efendi kaptan! Kırk madde! Hepsi!",
        "Dalgalar hizaya girsin! ...Girmiyorlar. Not ettim.",
        "Islandınız mı efendi kaptan? Yağmurluk formu doldurmadınız ki."
      ],
      port: [
        "Liman formalitesi efendi kaptan. Kıyı izni ondan sonra. Belki.",
        "Gümrük, liman devleti, acente, göçmen bürosu. Sırayla. Sıraya girmeyi seversiniz, değil mi?",
        "Avrupa'da evrak eksik olmaz efendi kaptan. Bizimki de olmayacak.",
        "Kıyı izni listesinde adınız var. Kurşun kalemle."
      ],
      afterIntern: [
        "Stajyer el yazısıyla form dolduruyor efendi kaptan. Sizinkinden düzgün.",
        "Umut bana 'prosedürler çok güzel' dedi. İlk kez biri anladı beni.",
        "Stajyerin eğitim kaydı sizin sorumluluğunuzda. İmzalar eksik.",
        "Çocuk sizi örnek alıyor efendi kaptan. Bu bir uyarıdır."
      ]
    },
    topics: [
      {
        id: 'mate_forms', minDay: 1, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'mate', text: "Efendi kaptan, dün imzaladığınız atık kaydında tarih yanlış. 31 Şubat yazmışsınız.", opts: [
            { t: "Uykusuzluktan, düzeltirim.", next: 'b', fx: { rep: 1 } },
            { t: "31 Şubat da bir gün, kimse görmedi.", next: 'c', fx: { rel: { mate: -1 } } },
            { t: "Bunu bana söylemek için mi beklediniz sabahtan beri?", next: 'd', fx: { paranoia: 3 } }
          ] },
          b: { who: 'mate', text: "Düzeltin. Daksil kullanmayın, çizin, paraf atın. Yanına da açıklama: 'Uykusuzluk.' ...Hayır, onu yazmayın." },
          c: { who: 'mate', text: "Ben gördüm. Ben her şeyi görürüm. Pire'de PSC de görür. Sonra kim yanar? Kaptan. Sonra kim? Siz." },
          d: { who: 'mate', text: "Sabahtan beri değil efendi kaptan. Dünden beri. Sizi bulamadım. Uyuyordunuz herhalde.", opts: [
            { t: "İki saat uyudum!", next: 'e' }
          ] },
          e: { who: 'mate', text: "İki saat. Not ettim. Dinlenme saatleri formunda on saat yazıyor ama. Kim yalan söylüyor efendi kaptan, siz mi form mu?" }
        }
      },
      {
        id: 'mate_poem', minDay: 5, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'mate', text: "Efendi kaptan... siz okumuş adamsınız. Bir şey sorabilir miyim? Bu bir rapor değil.", opts: [
            { t: "Rapor değilse korkuyorum.", next: 'b' },
            { t: "Sorun.", next: 'b' }
          ] },
          b: { who: 'mate', text: "Bir şiir yazdım. 'Kontrol Listesi.' Dinleyin: 'Madde bir, sabah oldu / Madde iki, sen yoksun / Madde üç, imza yok.'", opts: [
            { t: "Bu... aslında güzel.", next: 'c', fx: { rel: { mate: 3 }, flag: 'matePoem' } },
            { t: "Bunu formlara gömmeyi bırakın, yayınlayın.", next: 'c', fx: { rel: { mate: 2 } } },
            { t: "Gülmemi engellemeye çalışıyorum.", next: 'd', fx: { rel: { mate: -2 } } }
          ] },
          c: { who: 'mate', text: "...Gerçekten mi? Kimseye söylemeyin. Kayıtlara geçmesin. Ama... teşekkür ederim. Efendi kaptan. Hayır, Dördüncü. Teşekkürler, Dördüncü." },
          d: { who: 'mate', text: "Anlıyorum. Not ettim. Unutun. Bu konuşma olmadı. Formda yok." }
        }
      },
      {
        id: 'mate_rest', minDay: 3, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'mate', text: "Efendi kaptan, dinlenme saatleri çizelgenizi imzalamanız lazım. On saat dinlenme, on dört saat çalışma.", opts: [
            { t: "Ben on dört saat değil yirmi iki saat çalıştım.", next: 'b' },
            { t: "İmzalarım. Yalan ama imzalarım.", next: 'c', fx: { moral: -3, rep: 2 } }
          ] },
          b: { who: 'mate', text: "Yirmi iki saat formda yok. Formda olmayan şey olmamıştır.", opts: [
            { t: "O zaman yorgunluğum da yok, değil mi?", next: 'd' },
            { t: "Bunu PSC'ye söyleyeceğim.", next: 'e', fx: { rel: { mate: -2 }, rep: -1 } }
          ] },
          c: { who: 'mate', text: "Doğru karar efendi kaptan. Kâğıt mutlu, kaptan mutlu, armatör mutlu. Bir kişi mutsuz, o da istatistiksel olarak önemsiz." },
          d: { who: 'mate', text: "Kâğıt üzerinde siz dinç bir adamsınız. Tebrikler. Gerçeği ben bilirim, siz bilirsiniz, bir de göz altlarınız." },
          e: { who: 'mate', text: "...Söyleyin. Ama o zaman 'neden imzaladınız' derler. İmzalı formu ben saklıyorum efendi kaptan. Düşünün." }
        }
      },
      {
        id: 'mate_ruler', minDay: 9, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'mate', text: "Cetvelim kayboldu efendi kaptan. Otuz santimlik, çelik. Siz mi aldınız?", opts: [
            { t: "Hayır! Neden hep beni suçluyorsunuz?", next: 'b', fx: { paranoia: 3 } },
            { t: "Lostromo'da gördüm sanki.", next: 'c', fx: { rel: { bosun: -1, mate: 1 } } },
            { t: "Belki sizi terk etti. Çizgiden bıktı.", next: 'd' }
          ] },
          b: { who: 'mate', text: "Suçlamıyorum, soruyorum. Herkese soruyorum. Listede siz birincisiniz sadece. Alfabetik değil." },
          c: { who: 'mate', text: "Lostromo! Biliyordum. Geçen ay şapkamı da... Teşekkürler efendi kaptan, not ettim. İyi anlamda." },
          d: { who: 'mate', text: "Cetveller kimseyi terk etmez efendi kaptan. Bunu bir siz yapıyorsunuz, Avrupa'ya bakıp gemiyi terk etmeyi düşünüyorsunuz. Biliyorum." }
        }
      },
      {
        id: 'mate_europe', minDay: 15, maxDay: 50, start: 'a',
        nodes: {
          a: { who: 'mate', text: "Efendi kaptan, Avrupa'yı çok seviyormuşsunuz. Herkes söylüyor.", opts: [
            { t: "Herkes mi? Kim herkes? Ne diyorlar?", next: 'b', fx: { paranoia: 5 } },
            { t: "Evet. Orada her şey düzenli.", next: 'c' }
          ] },
          b: { who: 'mate', text: "Kim dediğini kaydetmedim. Bu bir ilk. Ama 'Dördüncü Rotterdam'da gemiden kaçacak' diyorlardı. Bahis açılmış.", opts: [
            { t: "Bahis mi?! Lostromo!", next: 'd', fx: { paranoia: 3, flag: 'heardBet' } }
          ] },
          c: { who: 'mate', text: "Düzen... evet. Almanya'da bir kez bir formu yanlış doldurdum, memur bana gülümseyip yenisini verdi. Gülümseyerek! Ağladım efendi kaptan.", opts: [
            { t: "Siz de mi Avrupa'yı seviyorsunuz?", next: 'e', fx: { rel: { mate: 2 } } }
          ] },
          d: { who: 'mate', text: "Ben de oynadım. 'Kaçamaz' diye. Prosedüre aykırı çünkü. Size güveniyorum efendi kaptan." },
          e: { who: 'mate', text: "Sevmek değil. Saygı. Orada formlar okunuyor. Burada ben okuyorum, bir tek ben." }
        }
      },
      {
        id: 'mate_intern', minDay: 12, maxDay: 60, cond: { flag: 'internOnboard' }, start: 'a',
        nodes: {
          a: { who: 'mate', text: "Efendi kaptan, stajyerin eğitim kayıt kitabı. Her gün imzalanacak. Her gün.", opts: [
            { t: "Ne yazacağım? 'Bugün mutluydu' mu?", next: 'b' },
            { t: "Tamam, düzenli tutarım.", next: 'c', fx: { rel: { mate: 1, intern: 1 }, rep: 1 } }
          ] },
          b: { who: 'mate', text: "'Bugün dümen tuttu, dört saat, sapma iki derece.' Mutluluk kayda geçmez efendi kaptan. Olmayan şeyler kayda geçmez." },
          c: { who: 'mate', text: "Aferin. Çocuk bir gün kaptan olacak, o kitabı açıp sizin imzanızı görecek. Düzgün atın imzayı." }
        }
      }
    ]
  },

  chief: {
    name: 'Başmühendis Rıza',
    title: 'BAŞMÜHENDİS',
    calls: 'Efendi kaptan',
    color: '#c97a4a',
    bio: 'Makineyle evli. Ana makinenin adı "Gülizar"; ona şarkı söyler, insanlara bağırır. Yağ ve çayla yaşar. Herkese "evlat" der, Dördüncü\'ye "efendi kaptan".',
    lines: {
      greet: [
        "Efendi kaptan! Güverteden indiniz, makine sizi kokunuzdan tanıdı.",
        "Evlat... pardon, efendi kaptan. Gülizar bugün nazlı.",
        "Hoş geldiniz efendi kaptan. Kulaklık takın, takmasanız da duymazsınız zaten.",
        "Yağ kokusu yoksa gemi yok, efendi kaptan. Derin nefes alın."
      ],
      busy: [
        "Şimdi değil! Gülizar konuşuyor, dinliyorum.",
        "Elim yağda efendi kaptan, sonra tokalaşırız.",
        "Bekleyin. Separatör ağlıyor.",
        "Meşgulüm, evlat. Efendi kaptan. Neyse."
      ],
      night: [
        "Gece motorla yalnız kalırsın, deli olursun. Ben oldum.",
        "Sessizlik şüphelidir efendi kaptan. Gülizar sustuysa koş.",
        "Gece alarmı çalarsa önce ben kalkarım, sonra siz. Sonra kaptan, belki.",
        "Uyumayan iki kişi: ben ve Gülizar. Bir de siz. Üç."
      ],
      storm: [
        "Motor kızgın, ben daha kızgın!",
        "Pervane havaya kalkıyor efendi kaptan, Gülizar çığlık atıyor!",
        "Fırtınada makine dairesi tek güvenli yer. Ve en sıcak. Ve en gürültülü.",
        "Güverteyi yağmur yıkıyor, makine ter döküyor."
      ],
      port: [
        "Limandayız diye Gülizar dinlenmez. Jeneratör çalışır, ben çalışırım.",
        "Yakıt alacağız efendi kaptan. Bir damla dökülürse Avrupa bizi asar.",
        "Kıyıya çıkın efendi kaptan, ben çıkmam. Kıyıda motor yok.",
        "Avrupa limanında yağ fiyatı gördünüz mü? Ağladım."
      ],
      afterIntern: [
        "Stajyer Gülizar'a 'ne güzel motor' dedi. Bu çocuğu evlat edindim.",
        "Umut'u makineye verin efendi kaptan, güverteye yazık.",
        "Çocuk yağ kokusunu sevdiğini söyledi. Sevdiğini! Ağlayacağım.",
        "Siz de bir zamanlar böyleydiniz efendi kaptan. Hatırlarım."
      ]
    },
    topics: [
      {
        id: 'chief_gulizar', minDay: 1, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'chief', text: "Efendi kaptan, Gülizar'a selam verdiniz mi bugün?", opts: [
            { t: "Motora mı selam vereyim?", next: 'b', fx: { rel: { chief: -1 } } },
            { t: "Günaydın Gülizar.", next: 'c', fx: { rel: { chief: 2 }, moral: 2 } },
            { t: "Gülizar beni sevmiyor, biliyorum.", next: 'd', fx: { paranoia: 2 } }
          ] },
          b: { who: 'chief', text: "Motor değil, hanımefendi! 1986 yapımı, Alman. Sizden yaşlı, sizden asil. Bir dahaki sefer şapka çıkarın." },
          c: { who: 'chief', text: "Duydu! Bakın, devir sesi yumuşadı. Görüyor musunuz efendi kaptan? Sevildiğini biliyor." },
          d: { who: 'chief', text: "Sevmiyor tabii. Geçen hafta kontrol panelinin üstüne çay döktünüz. Kadın unutmaz.", opts: [
            { t: "Özür dilerim Gülizar.", next: 'c', fx: { rel: { chief: 1 } } }
          ] }
        }
      },
      {
        id: 'chief_tea', minDay: 2, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'chief', text: "Çay var efendi kaptan. Makine dairesi çayı. Elli derecede demlenmiş, yağ aromalı.", opts: [
            { t: "Alırım, ne olursa alırım.", next: 'b', fx: { sleep: 3, moral: 2 } },
            { t: "Yağ aromalı mı?!", next: 'c' }
          ] },
          b: { who: 'chief', text: "İşte! Karadeniz'de bir kaptan bu çayı içip otuz saat uyumamış. Sonra ölmüş ama otuz saat uyumamış." },
          c: { who: 'chief', text: "Yağ bir aroma değil efendi kaptan, bir yaşam biçimi. Avrupa'da bunun adını 'industrial chic' koyup on iki euroya satarlar.", opts: [
            { t: "Doğru söylüyorsunuz aslında.", next: 'b', fx: { rel: { chief: 1 } } }
          ] }
        }
      },
      {
        id: 'chief_young', minDay: 6, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'chief', text: "Efendi kaptan, siz neden denizci oldunuz? Hiç sormadım.", opts: [
            { t: "Avrupa'ya gitmek için. Gemiler Avrupa'ya gider sandım.", next: 'b' },
            { t: "Bilmiyorum. Babam istedi.", next: 'c' },
            { t: "Bir hataydı.", next: 'd' }
          ] },
          b: { who: 'chief', text: "Gider! Gemi gider. Siz gitmezsiniz, siz gemide kalırsınız. Bunu kimse söylemedi mi size?", opts: [
            { t: "Hayır. Broşürde martı vardı.", next: 'e', fx: { moral: 2 } }
          ] },
          c: { who: 'chief', text: "Benim de babam istedi. Sonra Gülizar'la tanıştım. Babamı unuttum. Siz de birini bulursunuz efendi kaptan. Motor olmasa da olur." },
          d: { who: 'chief', text: "Hata değil, kader. Hata düzelir, kader yağlanır. Yağlayın kaderinizi efendi kaptan." },
          e: { who: 'chief', text: "Martı! Ha! Martılar da kıyıda yaşar, akıllı hayvanlar. Bir gün siz de kıyıya inersiniz evlat. Efendi kaptan." }
        }
      },
      {
        id: 'chief_blackout', minDay: 15, maxDay: 60, cond: { flag: 'blackoutDone' }, start: 'a',
        nodes: {
          a: { who: 'chief', text: "Karartmada jeneratörü siz mi devreye aldınız, yoksa Gülizar size mi acıdı?", opts: [
            { t: "Ben aldım. Sırayla. Prosedürle.", next: 'b', fx: { rel: { chief: 2 }, rep: 2 } },
            { t: "Gülizar acıdı herhalde.", next: 'c', fx: { rel: { chief: 1 } } }
          ] },
          b: { who: 'chief', text: "Prosedürle! Birinci Zabit duysa ağlar. Ben de az kalsın ağlıyordum. İyi işti efendi kaptan. Bunu söylediğimi kimseye söylemeyin." },
          c: { who: 'chief', text: "Acıdı tabii. O kadın merhametlidir. Ama siz de fena değildiniz. Elleriniz titriyordu ama doğru şalteri buldunuz." }
        }
      },
      {
        id: 'chief_bunker', minDay: 38, maxDay: 50, start: 'a',
        nodes: {
          a: { who: 'chief', text: "Rotterdam'da yakıt alacağız efendi kaptan. Düşük kükürtlü. Pahalı. Armatör ağlıyor, ben gülüyorum.", opts: [
            { t: "Neden gülüyorsunuz?", next: 'b' },
            { t: "Ben de Rotterdam'da kıyıya çıkacağım.", next: 'c' }
          ] },
          b: { who: 'chief', text: "Çünkü sonunda Gülizar temiz yakıt yiyecek. Kırk yıldır ne bulduysa yedi kadın. Bir kez de Avrupa yemeği yesin." },
          c: { who: 'chief', text: "Çıkın. Ama ikmal sırasında taşma olursa çıkamazsınız. Sounding'leri siz alacaksınız. Bir damla denize, sizin kıyı izni denize.", opts: [
            { t: "Bir damla dökmeyeceğim.", next: 'd', fx: { flag: 'bunkerPromise' } }
          ] },
          d: { who: 'chief', text: "Söz mü efendi kaptan? Gülizar duydu. Gülizar sözleri unutmaz." }
        }
      },
      {
        id: 'chief_intern', minDay: 12, maxDay: 60, cond: { flag: 'internOnboard' }, start: 'a',
        nodes: {
          a: { who: 'chief', text: "Efendi kaptan, sizin stajyer makineye inip Gülizar'a bir saat bakmış. Sadece bakmış. Ağzı açık.", opts: [
            { t: "Kafası biraz gidik.", next: 'b' },
            { t: "Sevmiş demek.", next: 'c', fx: { rel: { chief: 1, intern: 1 } } }
          ] },
          b: { who: 'chief', text: "Gidik değil, aşık! Bu gemide sevmek suç değil efendi kaptan. Sizin için de değil." },
          c: { who: 'chief', text: "Sevmiş. Bana 'Başmühendisim, bu ses müzik gibi' dedi. Kırk yıldır bunu bekliyordum. Siz bir kez bile demediniz." }
        }
      }
    ]
  },

  cook: {
    name: 'Aşçı Sabri',
    title: 'AŞÇI',
    calls: 'Dördüncü',
    color: '#8fbf6a',
    bio: 'Balık dışında yemek tanımaz. Her tencere bir çorba, her çorba bir balık. Kalbi iyi, tarifleri kötü. Dolabında gizli bir tavuk olduğu söylenir.',
    lines: {
      greet: [
        "Dördüncü! Bugün balık. Sürpriz yok, mutluluk var.",
        "Gel evlat, çorba sıcak. İçinde balık var, merak etme.",
        "Uykusuz musun? Balık ye, fosfor var, beyin açılır.",
        "Dördüncü, yüzün balık gibi solgun. Yakışıyor ama."
      ],
      busy: [
        "Bekle, balık pişiyor! Balık beklemez!",
        "Şimdi değil, kılçık ayıklıyorum. Bir tanesi kaçtı.",
        "Ellerim pulda Dördüncü, sonra konuşuruz.",
        "Mutfakta biri var mı diye bakıyorum. Sen değil miydin?"
      ],
      night: [
        "Gece balığı daha lezzetli olur.",
        "Uyuyamadın mı? Al, soğuk çorba. Soğuk balık çorbası. Gazpaço gibi.",
        "Gece mutfak benim. Gizli tarifler gece yazılır.",
        "Uyumam ben, balık uyumaz."
      ],
      storm: [
        "Fırtına var, tavalar uçuyor!",
        "Çorba dalgayla salınıyor! Yeni tarif: sallama çorba!",
        "Tutun tencereye Dördüncü, tencere kaçıyor!",
        "Fırtınada balık daha taze olur. Neden bilmiyorum. Olur."
      ],
      port: [
        "Limanda taze balık alacağım! Avrupa balığı! Kılçığı bile kültürlü!",
        "Kıyıya çıkarsan balık getir Dördüncü. Ya da getirme, ben alırım.",
        "Avrupa'da balığa dokuz euro diyorlar. Dokuz! Ben bedava yapıyorum.",
        "Limanda et mi? Hayır. Biz balık gemisiyiz. Kalpte."
      ],
      afterIntern: [
        "Stajyer çorbamdan iki tabak içti! İki! Dördüncü, öğren biraz.",
        "Umut bana 'Şefim' diyor. Kimse bana şef dememişti.",
        "O çocuk balığı seviyor Dördüncü. Bu gemide bir kişi daha var benim gibi.",
        "Stajyere kılçık ayıklamayı öğrettim, ilk denemede yaptı. Sen hâlâ yapamıyorsun."
      ]
    },
    topics: [
      {
        id: 'cook_menu', minDay: 1, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'cook', text: "Dördüncü! Bugünün menüsü: balık çorbası, ızgara balık, tatlı olarak... balık.", opts: [
            { t: "Tatlı olarak balık mı?!", next: 'b' },
            { t: "Bir kere, bir kere olsun tavuk.", next: 'c' },
            { t: "Kokusu güzel aslında.", next: 'd', fx: { rel: { cook: 2 }, moral: 1 } }
          ] },
          b: { who: 'cook', text: "Şekerli balık! Japonlar yapıyor. Ya da yapmıyor, bilmiyorum, ben yapıyorum." },
          c: { who: 'cook', text: "Tavuk mu? O kuş, uçar. Balık yüzer. Gemi de yüzer. Mantık bu Dördüncü!", opts: [
            { t: "Mantığınız beni korkutuyor.", next: 'e' }
          ] },
          d: { who: 'cook', text: "Güzel mi?! Yirmi yılda ilk kez biri dedi! Al, sana iki kepçe. İki!", opts: [
            { t: "Bir yeter...", next: 'e' }
          ] },
          e: { who: 'cook', text: "İki kepçe koydum bile. Geri alınmaz. Mutfak kuralı." }
        }
      },
      {
        id: 'cook_chicken', minDay: 7, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'cook', text: "Dördüncü... yaklaş. Kimse var mı? Yok. Sana bir şey göstereceğim.", opts: [
            { t: "Gizli tavuk mu?!", next: 'b', fx: { paranoia: -2 } },
            { t: "Korkutuyorsun beni Sabri.", next: 'b' }
          ] },
          b: { who: 'cook', text: "Dolapta... bir tavuk. Pire'den aldım. Kimseye söylemedim. Kaptanın doğum günü için.", opts: [
            { t: "Bana bir but ver, kimseye söylemem.", next: 'c', fx: { moral: 6, st: 8, rel: { cook: 1 }, flag: 'chickenSecret' } },
            { t: "Ağzıma kilit vurdum.", next: 'd', fx: { rel: { cook: 2 } } },
            { t: "Kaptana söyleyeceğim.", next: 'e', fx: { rel: { cook: -3 } } }
          ] },
          c: { who: 'cook', text: "Bir but! Ama yarım. Bu tavuk benim çocuğum gibi Dördüncü. Al, ye, kimse görmesin. Ağlıyor musun?" },
          d: { who: 'cook', text: "Sen iyi adamsın Dördüncü. Ben de söylemeyeceğim kimseye... şeyi... gece yemekhanede ağladığını." },
          e: { who: 'cook', text: "Söyle! Söyle de gör! Bir hafta balık kılçığı çorbası! Kılçık! Çorbası!" }
        }
      },
      {
        id: 'cook_europe', minDay: 6, maxDay: 50, start: 'a',
        nodes: {
          a: { who: 'cook', text: "Dördüncü, Avrupa'da ne yiyorlar? Sen bilirsin, hep anlatıyorsun.", opts: [
            { t: "Kruvasan. Peynir. Ekşi mayalı ekmek. Waffle.", next: 'b', fx: { moral: 3 } },
            { t: "Avrupa'da balık az yerler.", next: 'c' }
          ] },
          b: { who: 'cook', text: "Kruvasan... balıklı kruvasan yapsam? Ekşi mayalı balık? Balıklı waffle?", opts: [
            { t: "Hayır. Hayır. Kesinlikle hayır.", next: 'd' },
            { t: "Bilmiyorum, belki iyi olur.", next: 'e', fx: { rel: { cook: 2 }, moral: -2 } }
          ] },
          c: { who: 'cook', text: "Yalan! Hollandalılar ringa balığını çiğ çiğ yiyorlar, kuyruğundan tutup! Ben bile yapmam o kadarını!" },
          d: { who: 'cook', text: "Sen hayalleri yıkıyorsun Dördüncü. Avrupa'yı seviyorsun ama hayallere saygın yok." },
          e: { who: 'cook', text: "Yarın balıklı kruvasan! Senin fikrin, herkese söyleyeceğim!" }
        }
      },
      {
        id: 'cook_soup', minDay: 3, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'cook', text: "Çorbamın sırrını bilmek ister misin Dördüncü?", opts: [
            { t: "Hayır.", next: 'b' },
            { t: "Evet, ama kısa olsun.", next: 'c' }
          ] },
          b: { who: 'cook', text: "Yine de söyleyeceğim. Sır: Önce balık. Sonra biraz daha balık. Sonra kaynamış balık suyu. Sonra sevgi." },
          c: { who: 'cook', text: "Kısa: deniz suyu. Bedava. Tuzlu. Ekonomik.", opts: [
            { t: "DENİZ SUYU MU?!", next: 'd', fx: { moral: -3 } },
            { t: "Avrupa'da buna 'sürdürülebilir' derler.", next: 'e', fx: { rel: { cook: 1 } } }
          ] },
          d: { who: 'cook', text: "Şaka şaka. Ya da değil. Bilmen gereken şey şu: kimse hastalanmadı. Şimdilik." },
          e: { who: 'cook', text: "Sürdürülebilir! Bu kelimeyi menüye yazacağım. 'Sürdürülebilir balık çorbası.' Avrupalı oldum." }
        }
      },
      {
        id: 'cook_birthday', minDay: 20, maxDay: 40, start: 'a',
        nodes: {
          a: { who: 'cook', text: "Dördüncü! Yarın kaptanın doğum günü. Kimse bilmiyor. Pasta yapacağım.", opts: [
            { t: "Balıklı pasta mı?", next: 'b' },
            { t: "Yardım ederim.", next: 'c', fx: { rel: { cook: 2, captain: 1 }, flag: 'capBirthday' } }
          ] },
          b: { who: 'cook', text: "Tabii ki balıklı! Üstüne mumla 'Ç-İ-L-E' yazacağım. Hamsiden harfler." },
          c: { who: 'cook', text: "Sen hamsileri diz, ben krema yaparım. Krema da balıklı. Yalan, krema normal. Senin için." }
        }
      },
      {
        id: 'cook_intern', minDay: 11, maxDay: 60, cond: { flag: 'internOnboard' }, start: 'a',
        nodes: {
          a: { who: 'cook', text: "Dördüncü, stajyer bana 'Şefim, bu çorba annemin çorbası gibi' dedi.", opts: [
            { t: "Annesi de mi balık yapıyordu?", next: 'b' },
            { t: "Çocuk yalan söylemez. Galiba.", next: 'c', fx: { rel: { cook: 1 } } }
          ] },
          b: { who: 'cook', text: "Bilmiyorum! Sormadım! Ağladım, sormaya fırsat olmadı. Sen ne zaman ağlarsın Dördüncü?", opts: [
            { t: "Her gece. Balık yüzünden.", next: 'c' }
          ] },
          c: { who: 'cook', text: "O çocuk gemideki tek nazik insan. Ona iyi bak. Bir gün kaptan olursa bana gemisinde iş verir. Balık pişiririm." }
        }
      }
    ]
  },

  bosun: {
    name: 'Lostromo Cemil',
    title: 'LOSTROMO',
    calls: 'Kardeşim',
    color: '#b88ad1',
    bio: 'Güvertenin patronu, dedikodunun genel müdürü. Her şeyi duyar, yarısını uydurur, hepsini anlatır. Bahis oynamadan duramaz. Herkese "kardeşim" der.',
    lines: {
      greet: [
        "Kardeşim! Duydun mu? Duymadın tabii. Anlatırım.",
        "Kardeşim, yüzün sirke gibi. Gel bir sigara... yok, sen içmiyorsun. Ben içeyim.",
        "Kardeşim, bugün bir şey olacak. Hissediyorum. Bahse var mısın?",
        "Ooo kardeşim, efendi kaptan! Şaka şaka. Kızma."
      ],
      busy: [
        "Kardeşim, şimdi palamar başındayım, sonra anlatırım. Uzun.",
        "Bekle, tayfaya bağırıyorum. Bağırmak da iş.",
        "Şimdi olmaz kardeşim, Aşçıyla bir mevzu var.",
        "Sonra kardeşim, sonra. Bahis takibi yapıyorum."
      ],
      night: [
        "Gece kardeş, gece. Gece her şey duyulur.",
        "Uyku bastı, halat yumuşak.",
        "Gece bir ses duydum. Belki balık, belki sen.",
        "Kardeşim, gece köprüde kendi kendine konuşuyormuşsun. Duydum."
      ],
      storm: [
        "Dalgalar korkutuyor beni, söylemem.",
        "Fırtına halatlara iyi gelir kardeşim. Bence.",
        "Tutun kardeşim! Ben senin yerine de korkuyorum!",
        "Bu fırtınada sigara yanmaz, ben yanarım."
      ],
      port: [
        "Kardeşim, limanda bir yer biliyorum. Ucuz. Çok ucuz. Ne olduğunu sorma.",
        "Kıyı iznini kim alacak, bahis açtım. Sana oran yüksek, kardeşim.",
        "Avrupa'da sigara on iki euro. On iki! Gemi gümrüğünden alırım ben.",
        "Kardeşim, limanda kaçma ha. Bahsi kaybederim."
      ],
      afterIntern: [
        "Stajyere 'kardeşim' dedim, bana 'Lostromom' dedi. Kalbim eridi.",
        "Kardeşim, o çocuk dedikodu bile yapmıyor. Nasıl yaşıyor?",
        "Umut'a halat düğümü öğrettim, bana teşekkür mektubu yazdı. Mektup!",
        "Çocuk sana hayran kardeşim. Bunu kullan. Bana bir paket sigara aldır."
      ]
    },
    topics: [
      {
        id: 'bosun_gossip', minDay: 1, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'bosun', text: "Kardeşim, duydun mu? Birinci Zabit gece aynaya bakıp 'madde bir' diyormuş.", opts: [
            { t: "Benim hakkımda ne diyorlar?", next: 'b', fx: { paranoia: 3 } },
            { t: "İlgilenmiyorum.", next: 'c' },
            { t: "Devam et...", next: 'd', fx: { rel: { bosun: 1 } } }
          ] },
          b: { who: 'bosun', text: "Senin hakkında mı? Hiçbir şey kardeşim. Yemin ederim. ...Neden öyle bakıyorsun? Gerçekten hiçbir şey.", opts: [
            { t: "Hiçbir şey demek kesin bir şey demek.", next: 'e', fx: { paranoia: 4 } }
          ] },
          c: { who: 'bosun', text: "İlgilenmiyor musun? Sen? Kardeşim, sen bu gemide en çok kulak kabartan adamsın. Herkes biliyor." },
          d: { who: 'bosun', text: "Bir de Başmühendis motora mektup yazıyormuş. Mektup! 'Sevgili Gülizar' diye başlıyor. Ben okudum, çöpte buldum." },
          e: { who: 'bosun', text: "Peki. Bir şey diyorlar. 'Dördüncü uyumuyor' diyorlar. Bu kadar. Herkes görüyor kardeşim, gözlerin bir metre aşağıda." }
        }
      },
      {
        id: 'bosun_cups', minDay: 2, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'bosun', text: "Kardeşim, bir el bardak? Topu bul, beş euro.", opts: [
            { t: "Oynayalım.", next: 'b' },
            { t: "Geçen sefer hile yaptın.", next: 'c' }
          ] },
          b: { who: 'bosun', text: "İşte bu! Akşam yemekhanede. Getir paranı, götür... hiçbir şey. Şaka şaka." },
          c: { who: 'bosun', text: "Hile mi? Ben mi? Kardeşim... evet. Ama yaratıcı bir hileydi. Sanattı.", opts: [
            { t: "Bu sefer dürüst oyna.", next: 'd', fx: { rel: { bosun: 1 } } }
          ] },
          d: { who: 'bosun', text: "Dürüst. Söz. Sözüm sözdür. Hangi sözümse." }
        }
      },
      {
        id: 'bosun_bet', minDay: 14, maxDay: 46, start: 'a',
        nodes: {
          a: { who: 'bosun', text: "Kardeşim, bir şey itiraf edeyim. Bahis açtım. Senin hakkında.", opts: [
            { t: "BİLİYORDUM!", next: 'b', fx: { paranoia: 5 } },
            { t: "Ne bahsi?", next: 'b' }
          ] },
          b: { who: 'bosun', text: "'Dördüncü Rotterdam'da gemiden kaçar mı?' Oranlar: kaçar 3'e 1, kaçamaz 1'e 2. Kaptan bile oynadı.", opts: [
            { t: "Kaptan ne oynadı?", next: 'c' },
            { t: "Ben de oynamak istiyorum. Kaçarım'a.", next: 'd', fx: { money: -10, flag: 'betOnSelf' } }
          ] },
          c: { who: 'bosun', text: "Kaptan 'kaçamaz' oynadı. Ama gerekçesi ilginçti: 'Kaçmaz, çünkü uyuyakalır.' Yirmi euro." },
          d: { who: 'bosun', text: "Kendine bahis! Bu yasak değil mi? Değil. Ben yasaları bilmem. On euro aldım. Bol şans kardeşim, sen kazanırsan ben batarım." }
        }
      },
      {
        id: 'bosun_home', minDay: 10, maxDay: 60, cond: { night: true }, start: 'a',
        nodes: {
          a: { who: 'bosun', text: "Kardeşim... memleket aklıma düştü. Sen hiç özlüyor musun?", opts: [
            { t: "Hayır. Ben Avrupa'yı özlüyorum. Hiç görmediğim yeri.", next: 'b' },
            { t: "Annemi özlüyorum.", next: 'c', fx: { moral: 2, rel: { bosun: 1 } } }
          ] },
          b: { who: 'bosun', text: "Görmediğin yeri özlüyorsun. Ben gördüğüm yeri özlüyorum. Hangimiz daha deli kardeşim?", opts: [
            { t: "İkimiz de.", next: 'd', fx: { rel: { bosun: 2 } } }
          ] },
          c: { who: 'bosun', text: "Ara onu. Limanda kart al, ara. Ben aramadım bir kez, sonra aramaya fırsat olmadı. Ara kardeşim." },
          d: { who: 'bosun', text: "İkimiz de. Gel bir sigara... içmiyorsun. Gel bir çay. O da yok. Gel bir dur yanımda. Ufka bakalım." }
        }
      },
      {
        id: 'bosun_paint', minDay: 4, maxDay: 60, start: 'a',
        nodes: {
          a: { who: 'bosun', text: "Kardeşim, boya bitti. Tayfaya söyledim, ambar kapağını griyle boyasınlar, kahverengiyle boyadılar.", opts: [
            { t: "Kahverengi nereden çıktı?", next: 'b' },
            { t: "Kimse fark etmez.", next: 'c' }
          ] },
          b: { who: 'bosun', text: "Pas kardeşim, pas! Boyamamışlar, sadece ıslatmışlar. Parlayınca boya gibi görünüyor. Armatör çok memnun." },
          c: { who: 'bosun', text: "PSC fark eder kardeşim. Pire'de bir müfettiş var, pas görünce ağlıyormuş. Gerçekten ağlıyor, mendil taşıyor." }
        }
      },
      {
        id: 'bosun_intern', minDay: 11, maxDay: 60, cond: { flag: 'internOnboard' }, start: 'a',
        nodes: {
          a: { who: 'bosun', text: "Kardeşim, stajyere 'deniz feneri yağı' almaya gönderdim. Hâlâ arıyor.", opts: [
            { t: "Yapma Cemil, çocuk safı.", next: 'b', fx: { rel: { intern: 1 } } },
            { t: "Ben de 'sis kovası'na gönderecektim.", next: 'c', fx: { rel: { bosun: 2, intern: -1 } } }
          ] },
          b: { who: 'bosun', text: "Saf mı? Kardeşim, o çocuk aradığını buldu! Başmühendis'e sormuş, Başmühendis ona yarım saat fenerlerin tarihini anlatmış. Çocuk mutlu döndü!" },
          c: { who: 'bosun', text: "Ha! Kardeşim sen de varmışsın! Ama dikkat et, o çocuk sis kovasını bulur. Bulur ve getirir. Ne yaparsın o zaman?" }
        }
      }
    ]
  }
};
