'use strict';
// Order is part of the on-device bookmark format. Append new stories at the end.
const TrueStories = [
  {
    "key": "parkes",
    "source": {
      "label": "Petroff et al. · MNRAS 2015",
      "url": "https://academic.oup.com/mnras/article/451/4/3933/1119649",
      "extra": {
        "label": "arXiv · 1504.02165",
        "url": "https://arxiv.org/abs/1504.02165"
      }
    },
    "en": {
      "title": "Why did the universe keep calling at lunchtime?",
      "hook": "In January 2015, the Parkes radio telescope in Australia caught three mysterious bursts in one week. Higher radio frequencies arrived first, as they might after a long journey through space. But the old records held an awkward clue. Why did so many bursts arrive around lunch?",
      "choices": [
        "The midday Sun was interfering",
        "Someone was opening a door"
      ],
      "payoff": "The door belonged to a microwave oven. The team could reproduce a burst by interrupting the heating cycle. For a fleeting instant as the oven shut down, it gave off a radio chirp the telescope could pick up at the right angle. Even the lunch pattern sharpened when the researchers adjusted the clocks for daylight saving.\n\nThat discovery put a much bigger prize in doubt. Had the observatory’s famous 2001 burst come from the same kitchen? The team checked the geometry and signal. Those ovens couldn’t account for it. Solving the everyday mystery made the cosmic one harder to dismiss.",
      "teaser": "At a radio telescope in Australia, even the signals seemed to know about daylight saving.",
      "topic": "Space",
      "bridges": [
        "Another strange signal",
        "An unlikely reply",
        "Lunch in Sydney"
      ]
    },
    "tr": {
      "title": "Evren neden hep öğle arasında arıyordu?",
      "hook": "Avustralya’daki Parkes radyo teleskobu Ocak 2015’te bir haftada üç tuhaf sinyal yakaladı. Yüksek frekanslı radyo dalgaları önce geliyordu. Uzayı aşan bir sinyalde de bu sıralama görülebilirdi. Ama eski kayıtlarda garip bir ayrıntı vardı. Neden bu sinyallerin çoğu öğle arasına denk geliyordu?",
      "choices": [
        "Öğle güneşi parazit yapıyordu",
        "Biri bir kapak açıyordu"
      ],
      "payoff": "Kapak bir mikrodalga fırına aitti. Ekip, yemek ısınırken kapağı açarak sinyali yeniden üretebildi. Fırın dururken bir anlığına radyo dalgaları yayıyor, teleskop da uygun açıdaysa bunları yakalıyordu. Kayıt saatlerini yaz saatine göre düzelttiklerinde sinyallerin öğle arasında toplandığı daha da belirginleşti.\n\nBu kez çok daha büyük bir keşif şüphe altındaydı. Gözlemevinin 2001’de yakaladığı ünlü sinyal de aynı mutfaktan mı gelmişti? Ekip teleskobun baktığı yönü ve sinyalin özelliklerini inceledi. O fırınlar bu sinyali açıklayamıyordu. Mutfaktaki gizem çözülünce gökyüzündeki gizemi ciddiye almak için bir neden daha ortaya çıktı.",
      "teaser": "Avustralya’da bir teleskoba gelen sinyaller bile yaz saatine uyuyor gibiydi.",
      "topic": "Uzay",
      "bridges": [
        "Bir başka sinyal",
        "Beklenmedik yanıt",
        "Sidney’de öğle vakti"
      ]
    },
    "correct": 1,
    "doors": [
      25,
      29,
      39
    ]
  },
  {
    "key": "pulsar",
    "source": {
      "label": "Jocelyn Bell Burnell · Proceedings of Science",
      "url": "https://pos.sissa.it/099/014/pdf#page=3",
      "extra": {
        "label": "PBS · A Science Odyssey",
        "url": "https://www.pbs.org/wgbh/aso/databank/entries/dp67be.html"
      }
    },
    "en": {
      "title": "What was ticking every 1.33 seconds?",
      "hook": "In Cambridge in 1967, a young researcher named Jocelyn Bell spotted half a centimetre of odd markings in a sky survey that used 128 metres of paper. A closer look revealed a beat of astonishing precision. The team suspected local interference. Which clock did the signal actually keep?",
      "choices": [
        "The time kept by the stars",
        "The time on a wristwatch"
      ],
      "payoff": "An Earth-bound machine on a daily timer would follow the wristwatch. The signal did something stranger. It returned with the stars, a little earlier each day. A separate telescope heard it too. Bell’s team even entertained the possibility of a transmission from another civilisation.\n\nThen she found a second patch of strange marks in a different part of the sky. This one pulsed every 1.25 seconds. A whole family of celestial clocks came into view. Today we call them pulsars. Picture a spinning neutron star whose beam sweeps past Earth like the light from a lighthouse.",
      "teaser": "On a 128-metre roll of paper, Jocelyn Bell noticed a mark half a centimetre long.",
      "topic": "Space",
      "bridges": [
        "A dot on paper",
        "A signal falls silent",
        "A missing beat"
      ]
    },
    "tr": {
      "title": "Gökyüzünde 1,33 saniyede bir neyin nabzı atıyordu?",
      "hook": "1967’de Cambridge’de genç bir araştırmacı olan Jocelyn Bell, tek bir gökyüzü taraması için kullanılan 128 metrelik kâğıtta yarım santimlik tuhaf bir iz fark etti. Yakından bakınca şaşırtıcı derecede düzenli bir ritim ortaya çıktı. Ekip yakındaki bir cihazdan şüpheleniyordu. Peki sinyal hangi saate uyuyordu?",
      "choices": [
        "Yıldızların tuttuğu saate",
        "Kolumuzdaki saate"
      ],
      "payoff": "Dünya’daki bir zamanlayıcı kol saatimize uyardı. Oysa sinyal yıldızlarla birlikte, her gün biraz daha erken dönüyordu. Başka bir teleskop da onu yakaladı. Bell’in ekibi, sinyalin başka bir uygarlıktan gelmiş olabileceğini bile düşündü.\n\nSonra Bell, göğün bambaşka bir köşesinde benzer izler gördü. Bu kez ritim 1,25 saniyeydi. Gökyüzünde sanki bir saat ailesi belirmişti. Bugün onlara pulsar diyoruz. Kendi çevresinde dönen bir nötron yıldızı düşün. Yaydığı ışın tıpkı bir deniz fenerinin ışığı gibi her dönüşte Dünya’yı tarıyor.",
      "teaser": "Jocelyn Bell, 128 metrelik kâğıtta yarım santimlik bir iz fark etti.",
      "topic": "Uzay",
      "bridges": [
        "Kâğıtta bir nokta",
        "Sinyal susunca",
        "Eksik bir vuruş"
      ]
    },
    "correct": 0,
    "doors": [
      27,
      26,
      7
    ]
  },
  {
    "key": "voyager",
    "source": {
      "label": "NASA Jet Propulsion Laboratory · 2024",
      "url": "https://www.jpl.nasa.gov/news/nasas-voyager-1-resumes-sending-engineering-updates-to-earth/"
    },
    "en": {
      "title": "How do you fix a computer 24 billion km away?",
      "hook": "For five months Voyager 1 could hear us, but its replies made no sense. One memory chip had stopped working. The spacecraft needed the software it had lost, and no single free space was big enough to hold it. Which part of the conversation did NASA restore first?",
      "choices": [
        "The scientific observations",
        "The spacecraft’s own health report"
      ],
      "payoff": "The team needed Voyager to tell them how it was doing. They split the damaged section of code into pieces, found a home for each and rewrote the directions that allowed one piece to find another. On 18 April 2024, they sent the change for the engineering reports.\n\nThen came the part nobody could speed up. The command took about 22½ hours to get there. Its reply needed another 22½. On 20 April the engineers could finally read the state of the spacecraft. Imagine waiting two days for your computer to answer a single question. Did that work?",
      "teaser": "Voyager 1 was still listening. For five months, nobody could make sense of its replies.",
      "topic": "Space",
      "bridges": [
        "Waiting for a reply",
        "Limits of memory",
        "A growing delay"
      ]
    },
    "tr": {
      "title": "24 milyar km uzaktaki bilgisayar nasıl onarılır?",
      "hook": "Voyager 1 beş aydır komutlarımızı alıyor ama anlaşılmaz yanıtlar yolluyordu. Bellek yongalarından biri bozulmuştu. Uzay aracının kaybettiği yazılıma ihtiyacı vardı ve bellekte onu tek parça hâlinde alacak kadar büyük bir boşluk yoktu. NASA önce hangi bilgiyi geri getirdi?",
      "choices": [
        "Bilimsel gözlemleri",
        "Aracın kendi durum raporunu"
      ],
      "payoff": "Ekibin önce Voyager’ın nasıl olduğunu öğrenmesi gerekiyordu. Kaybolan kodu parçalara ayırıp her birine ayrı bir yer buldular. Parçaların birbirini bulabilmesi için adresleri de değiştirdiler. 18 Nisan 2024’te teknik durum raporlarını hazırlayan bölüm için ilk düzeltmeyi yolladılar.\n\nSıra kimsenin hızlandıramayacağı aşamaya gelmişti. Komutun araca ulaşması yaklaşık 22 buçuk saat sürdü. Yanıtın dönüşü de bir o kadar. 20 Nisan’da mühendisler sonunda aracın ne durumda olduğunu okuyabildi. Bilgisayarına tek bir soru sorup cevabı için iki gün beklediğini düşün. İşe yaradı mı?",
      "teaser": "Voyager 1 hâlâ bizi duyuyordu. Beş ay boyunca kimse yanıtlarını çözemedi.",
      "topic": "Uzay",
      "bridges": [
        "Yanıt beklerken",
        "Belleğin sınırları",
        "Büyüyen gecikme"
      ]
    },
    "correct": 1,
    "doors": [
      29,
      32,
      12
    ]
  },
  {
    "key": "neptune",
    "source": {
      "label": "NASA History · 2021",
      "url": "https://www.nasa.gov/history/175-years-ago-astronomers-discover-neptune-the-eighth-planet/",
      "extra": {
        "label": "ABC Science · 2009",
        "url": "https://www.abc.net.au/science/archive/articles/2009/07/27/3169109.htm"
      }
    },
    "en": {
      "title": "Could you find a planet with a pencil?",
      "hook": "Something was tugging on Uranus. Even after accounting for the known planets, astronomers could not quite get its orbit right. In Paris, Urbain Le Verrier worked backwards from those tiny errors. In September 1846, an astronomer in Berlin pointed a telescope where his calculations suggested. How close was the prediction?",
      "choices": [
        "Within about one degree",
        "Only the right half of the sky"
      ],
      "payoff": "Johann Galle found Neptune about one degree from the predicted position. Hold your little finger at arm’s length. Its width gives you a rough sense of the gap. In England, John Couch Adams had also worked out a location independently.\n\nThe strangest part is how long Neptune had been hiding in plain sight. Galileo had already seen it through a telescope in 1612. Against the background of the stars it moved so slowly that he missed what it was. More than two centuries separated a human eye seeing that dot and a human mind knowing where to look for a planet.",
      "teaser": "A man in Paris sent a letter to Berlin telling an astronomer where to look that night.",
      "topic": "Space",
      "bridges": [
        "Same man, new planet",
        "In plain sight",
        "What maps hide"
      ]
    },
    "tr": {
      "title": "Kalemle bir gezegen bulabilir misin?",
      "hook": "Bir şey Uranüs’ü kendine çekiyordu. Gökbilimciler bilinen gezegenlerin etkisini hesaba katınca bile yörünge tam tutmuyordu. Paris’te Urbain Le Verrier bu küçük sapmalardan yola çıkarak hesabı tersten yaptı. Eylül 1846’da Berlin’de bir gökbilimci teleskobunu onun işaret ettiği yere çevirdi. Tahmin ne kadar isabetliydi?",
      "choices": [
        "Yaklaşık bir derece şaştı",
        "Sadece göğün doğru yarısını tutturdu"
      ],
      "payoff": "Johann Galle, Neptün’ü tahmin edilen noktadan yaklaşık bir derece ötede buldu. Kolunu uzatıp serçe parmağını göğe tut. Aradaki fark kabaca o genişlikteydi. İngiltere’de John Couch Adams da bağımsız olarak bir konum hesaplamıştı.\n\nİşin tuhafı, Neptün bunca yıldır gözümüzün önündeydi. Galileo 1612’de teleskobuyla onu görmüştü bile. Gezegen, arkasındaki yıldızlara göre o kadar yavaş hareket ediyordu ki Galileo neye baktığını anlayamadı. Bir insanın o noktayı görmesiyle orada bir gezegen araması gerektiğini bilmesi arasında iki asırdan fazla zaman geçti.",
      "teaser": "Paris’ten Berlin’e bir mektup gitti. Bir gökbilimci o gece nereye bakacağını artık biliyordu.",
      "topic": "Uzay",
      "bridges": [
        "Aynı adam, yeni gezegen",
        "Gözümüzün önünde",
        "Haritanın sakladıkları"
      ]
    },
    "correct": 0,
    "doors": [
      28,
      31,
      15
    ]
  },
  {
    "key": "vulcan",
    "source": {
      "label": "Sheehan & Misch · The Antiquarian Astronomer, 2016",
      "url": "https://societyforthehistoryofastronomy.com/wp-content/uploads/2018/07/aa10.pdf#page=4",
      "extra": {
        "label": "Smithsonian Magazine",
        "url": "https://www.smithsonianmag.com/smart-news/why-everyone-went-wild-goose-chase-looking-planet-vulcan-180964822/"
      }
    },
    "en": {
      "title": "What became of the Sun’s missing planet?",
      "hook": "The man whose calculations had led observers to Neptune found a tiny error in Mercury’s orbit. Then a French doctor wrote to him. The doctor had seen a dark spot crossing the Sun. Urbain Le Verrier travelled to question him and came away convinced. Which discovery finally explained Mercury’s odd behaviour?",
      "choices": [
        "A belt of unseen rocks",
        "A different theory of gravity"
      ],
      "payoff": "The proposed planet even had a name, Vulcan. Yet observers could never reliably find it. Mercury’s orbit kept turning a little farther than the old calculations allowed. The unexplained difference amounted to just 43 arcseconds over a whole century.\n\nIn 1915 Einstein accounted for that tiny discrepancy with general relativity. The Sun’s mass changes the geometry of the space and time around it. In that geometry Mercury followed the observed path without any help from Vulcan. With Uranus, the missing piece had been a planet. With Mercury, it was a better account of gravity.",
      "teaser": "A doctor saw a dot cross the Sun. One of Europe’s best astronomers went to his house.",
      "topic": "Space",
      "bridges": [
        "Letting go of a theory",
        "Defending a choice",
        "Closer to home"
      ]
    },
    "tr": {
      "title": "Merkür’ün yörüngesinin içindeki gezegen nereye gitti?",
      "hook": "Hesaplarıyla Neptün’ün bulunmasını sağlayan Urbain Le Verrier bu kez Merkür’ün yörüngesinde küçük bir sapma fark etti. Derken Fransız bir doktordan mektup geldi. Doktor Güneş’in önünden geçen karanlık bir nokta görmüştü. Le Verrier onunla görüşmeye gitti ve ikna olmuş hâlde döndü. Peki Merkür’ün tuhaf hareketini sonunda ne açıkladı?",
      "choices": [
        "Görünmeyen bir kaya kuşağı",
        "Farklı bir kütleçekim kuramı"
      ],
      "payoff": "Varsayılan gezegene bir ad bile verilmişti. Vulkan. Ama gözlemciler onu güvenilir biçimde tekrar bulamadı. Merkür’ün yörüngesi, eski hesapların öngördüğünden biraz daha fazla dönüyordu. Açıklanamayan fark, koca bir yüzyılda yalnızca 43 yay saniyesiydi.\n\n1915’te Einstein genel görelilik kuramıyla bu küçücük sapmayı açıkladı. Güneş’in kütlesi çevresindeki uzayın ve zamanın geometrisini değiştiriyordu. Bu geometride Merkür, Vulkan’ın yardımı olmadan gözlenen yolu izliyordu. Uranüs’ün hesabında eksik olan bir gezegendi. Merkür’ün hesabında ise kütleçekimi daha iyi açıklayan bir kuram.",
      "teaser": "Bir doktor Güneş’in önünden geçen bir nokta gördü. Ünlü bir gökbilimci onu ziyarete geldi.",
      "topic": "Uzay",
      "bridges": [
        "Bir teoriden vazgeçmek",
        "Bir seçimi savunmak",
        "Sandığından yakın"
      ]
    },
    "correct": 1,
    "doors": [
      2,
      30,
      24
    ]
  },
  {
    "key": "dream",
    "source": {
      "label": "Konkoly et al. · 2021",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8162929/"
    },
    "en": {
      "title": "Can you answer a question from inside a dream?",
      "hook": "One moment he was in a car park at night. The next, it was broad daylight and he was inside his favourite video game. Back in the sleep lab, a researcher asked the sleeping 19-year-old to subtract six from eight. When did the team get an answer?",
      "choices": [
        "While he was still dreaming",
        "Only after he woke up"
      ],
      "payoff": "Within three seconds, his eyes swept left and right twice. That was the code for two. The researcher asked again. Two more sweeps. The monitors showed he was still in REM sleep.\n\nAcross four teams, 158 attempts to reach people who knew they were dreaming yielded just 29 correct answers. Most questions got no response at all. But this particular exchange left two records to compare. When he woke up, the young man thought he’d heard three problems. The recording had two. Asleep, he’d got the arithmetic exactly right. Awake, he’d lost count.",
      "teaser": "A teenager dreams he’s in a video game. A scientist asks him to subtract six from eight.",
      "topic": "Mind",
      "bridges": [
        "Words before speech",
        "A code in the dark",
        "When time stretches"
      ]
    },
    "tr": {
      "title": "Rüyadayken dışarıdan gelen bir soruyu yanıtlayabilir misin?",
      "hook": "Gece vakti bir otoparktaydı. Birden hava aydınlandı ve genç kendini en sevdiği video oyununun içinde buldu. O sırada uyku laboratuvarındaki araştırmacı, uyumakta olan 19 yaşındaki gence sekizden altı çıkarsa kaç kalacağını sordu. Sence araştırma ekibi bu sorunun yanıtını ilk kez ne zaman aldı?",
      "choices": [
        "Genç hâlâ rüya görürken",
        "Ancak genç uyandıktan sonra"
      ],
      "payoff": "Üç saniye içinde genç gözlerini iki kez sola ve sağa çevirdi. Uyumadan önce araştırmacılarla bir şifre kararlaştırmışlardı. İki kez gözlerini gezdirmesi, cevabın iki olduğu anlamına geliyordu. Araştırmacı soruyu tekrarladı. Gencin gözleri iki kez daha gidip geldi. Cihazlara göre genç hâlâ REM uykusundaydı.\n\nDört araştırma ekibi, rüya gördüğünün farkında olan kişilere toplam 158 kez ulaşmayı denedi. Yalnızca 29 doğru yanıt alabildiler. Çoğu soru yanıtsız kaldı. Bu seferse gencin anlattıklarını laboratuvar kaydıyla karşılaştırma şansları vardı. Genç uyandığında üç soru duyduğunu sanıyordu. Kayıtta iki soru vardı. Uykusunda hesabı doğru yapmış, uyanınca kaç kez hesap yaptığını şaşırmıştı.",
      "teaser": "Rüyasında bir video oyununun içinde. O sırada bir bilim insanı sekizden altı çıkarmasını istiyor.",
      "topic": "Zihin",
      "bridges": [
        "Konuşmadan önce",
        "Karanlıkta bir şifre",
        "Zaman uzadığında"
      ]
    },
    "correct": 0,
    "doors": [
      33,
      25,
      6
    ]
  },
  {
    "key": "jam",
    "source": {
      "label": "Hall et al. · 2010",
      "url": "https://www.lucs.lu.se/fileadmin/user_upload/lucs/2011/01/Hall-et-al.-2010-Magic-at-the-Marketplace-Choice-Blindness-for-the-Taste-of-Jam-and-the-Smell-of-Tea.pdf#page=1"
    },
    "en": {
      "title": "Would you defend a jam you just turned down?",
      "hook": "At a supermarket stand, you taste two jams, pick a favourite and get a second spoonful to help explain why you chose it. The jar looks right. The spoon holds the jam you rejected. In the actual experiment, how often did shoppers flag the switch straight away?",
      "choices": [
        "About twice in three swaps",
        "About once in seven swaps"
      ],
      "payoff": "The trick was in the bottom of the jar. Two glass containers were joined base to base, with a paper band hiding the seam. A quick flip put a different jam under the lid. Shoppers spoke up immediately in just 14.4% of swapped jam trials.\n\nCount even a passing remark that the flavour had changed, or a suspicion voiced afterwards, and the figure rose to a third. One pairing pitted bitter grapefruit against cinnamon apple. Imagine trying to put your finger on why you picked the apple while tasting grapefruit.",
      "teaser": "Two jars, a spoon and a hidden seam put supermarket shoppers’ taste buds on trial.",
      "topic": "Mind",
      "bridges": [
        "A bigger switch",
        "A sweeter choice",
        "Protecting a belief"
      ]
    },
    "tr": {
      "title": "Az önce beğenmediğin reçeli savunur muydun?",
      "hook": "Marketteki tadım standında iki reçeli deniyor, birini seçiyorsun. Neden onu beğendiğini anlatman için sana aynı kavanozdan bir kaşık daha veriyorlar. En azından kavanoz aynı görünüyor ama kaşıktaki reçel az önce geri çevirdiğin reçel. Gerçek deneyde müşteriler, reçelin değiştirildiği tadımların kaçında hemen itiraz etti?",
      "choices": [
        "Yaklaşık her üç seferden ikisinde",
        "Yaklaşık her yedi seferden birinde"
      ],
      "payoff": "İşin sırrı kavanozun dibindeydi. Araştırmacılar iki cam kavanozu tabanlarından birbirine yapıştırıp ek yerini bir kâğıt şeritle gizlemişti. Kavanozu ters çevirdikleri anda kapağın altındaki reçel değişiyordu. Reçelin değiştirildiği denemelerin yalnızca %14,4’ünde müşteriler o an bir terslik olduğunu söylediler.\n\nTadın biraz değiştiğinden söz edenleri ve şüphelerini sonradan dile getirenleri de hesaba katınca oran üçte bire çıktı. Üstelik bu reçellerin birbirine çok benzemesi de gerekmiyordu. Bir tadımda kaşığın birinde acımsı greyfurt, öbüründe tarçınlı elma vardı. Düşünsene, ağzında hâlâ greyfurt tadı varken elmalı reçeli neden daha çok sevdiğini anlatmaya çalışıyorsun.",
      "teaser": "İki kavanoz, bir kaşık ve gizli bir ek yeri. Markette damak tadın sınanıyor.",
      "topic": "Zihin",
      "bridges": [
        "Daha büyük bir değişim",
        "Daha tatlı bir seçim",
        "İnancı korumak"
      ]
    },
    "correct": 1,
    "doors": [
      31,
      38,
      0
    ]
  },
  {
    "key": "door",
    "source": {
      "label": "Simons & Levin · 1998",
      "url": "https://link.springer.com/article/10.3758/BF03208840"
    },
    "en": {
      "title": "Would you notice a new face halfway through a chat?",
      "hook": "A stranger with a campus map stops you for directions. Ten seconds in, two men carrying a door squeeze between you. Behind it, the stranger trades places with one of them. When researchers asked real pedestrians what struck them as odd, what did most mention?",
      "choices": [
        "How rude the door carriers were",
        "The new man holding the map"
      ],
      "payoff": "The interruption got plenty of complaints. Only seven of the fifteen pedestrians said they’d spotted the switch, even after the researchers asked directly. The men wore different clothes, sounded different and differed in height by about five centimetres. Each carried an identical map.\n\nThe door blocked the view for about a second. Once it passed, people typically looked the replacement in the eye before going on with their directions. And here’s why you couldn’t tell who’d seen through the trick just by watching. Even some people who caught the switch carried on helping the second stranger.",
      "teaser": "A stranger stops you for directions. For one second, you lose sight of his face.",
      "topic": "Mind",
      "bridges": [
        "Attention has a cost",
        "A face to remember",
        "Trust your taste"
      ]
    },
    "tr": {
      "title": "Sana yol soran kişi bir anda değişse fark eder misin?",
      "hook": "Elinde kampüs haritası olan bir yabancı seni durdurup yol soruyor. Sen yolu tarif etmeye başlayalı henüz on saniye olmuşken kapı taşıyan iki adam aranızdan geçiyor. Kapının arkasında yabancı, adamlardan biriyle yer değiştiriyor. Deneyin sonunda araştırmacılar tuhaflarına giden bir şey olup olmadığını sorunca yayaların çoğu neyi dile getirdi?",
      "choices": [
        "Kapıyı taşıyanların kabalığını",
        "Haritayı artık başkasının tuttuğunu"
      ],
      "payoff": "Aralarından geçen adamların kabalığından yakınan çoktu. Araştırmacılar açıkça sorduğunda bile on beş yayadan yalnızca yedisi yer değişikliğini fark ettiğini söyledi. İki adamın kıyafetleri de sesleri de farklıydı. Aralarında yaklaşık beş santim boy farkı vardı. Ellerindeki haritalar ise birbirinin aynıydı.\n\nKapı, karşılarındaki adamı yaklaşık bir saniye boyunca gizlemişti. Kapı geçince yayalar genellikle yeni gelen adamın gözlerinin içine bakıp yolu tarif etmeyi sürdürdü. Peki ya sen bu konuşmayı dışarıdan izleseydin kimin numarayı fark ettiğini kolayca anlayabilir miydin? İşi çözenlerin bile bir kısmı ikinci yabancıya yolu tarif etmeye devam etmişti.",
      "teaser": "Bir yabancı sana yol soruyor. Bir saniyeliğine yüzünü göremiyorsun.",
      "topic": "Zihin",
      "bridges": [
        "Dikkatin bedeli",
        "Unutulmayan bir yüz",
        "Damak tadına güven"
      ]
    },
    "correct": 0,
    "doors": [
      5,
      41,
      30
    ]
  },
  {
    "key": "taxi",
    "source": {
      "label": "Woollett & Maguire · 2011",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC3268356/"
    },
    "en": {
      "title": "Can you memorise a city and forget a sketch?",
      "hook": "To earn a London taxi licence, trainees had to learn the layout of some 25,000 streets. Researchers gave the newly qualified drivers a smaller challenge. Reproduce an unfamiliar, intricate drawing from memory after half an hour. How did they score against men who hadn’t trained?",
      "choices": [
        "The drivers scored higher",
        "The drivers scored lower"
      ],
      "payoff": "Before training, the groups had scored much the same on memory tests. Three to four years later, the 39 men who qualified beat the comparison group at judging distances between London landmarks. On the delayed drawing test, the advantage went the other way.\n\nBrain scans showed an increase in grey matter in the back of the hippocampus, a region involved in navigation, among those who qualified. That doesn’t prove that learning London crowded out other memories. It does leave a lovely puzzle. How can a whole city be easier to hold in mind than a few lines on paper?",
      "teaser": "After years of memorising London, the drivers faced a test with no streets at all.",
      "topic": "Mind",
      "bridges": [
        "A different navigator",
        "What survives forgetting",
        "A twist in the map"
      ]
    },
    "tr": {
      "title": "Koca bir şehri ezberleyip bir çizimi unutabilir misin?",
      "hook": "Londra’da taksi şoförü olmak isteyenlerin yaklaşık 25 bin sokağın birbirine nasıl bağlandığını öğrenmesi gerekiyordu. Araştırmacılar, sınavı geçenlere daha küçük bir görev verdi. İlk kez gördükleri karmaşık bir şekli yarım saat sonra akıllarından çizeceklerdi. Sence taksiciler bu testte, eğitim almayan diğer katılımcılara kıyasla nasıl bir puan aldı?",
      "choices": [
        "Taksicilerin puanı daha yüksekti",
        "Taksicilerin puanı daha düşüktü"
      ],
      "payoff": "Eğitimden önce iki grubun hafıza testlerindeki puanları birbirine yakındı. Aradan üç dört yıl geçti. Sınavı kazanan 39 şoför, Londra’nın tanınmış yerleri arasındaki mesafeleri tahmin etmede diğer grubu geride bıraktı. Yarım saat önce gördükleri şekli çizmeye gelince sonuç tersine döndü.\n\nBeyin görüntülerinde de bir değişiklik vardı. Başarılı adaylarda, yön bulmada rol oynayan hipokampusun arka kısmında gri madde miktarı artmıştı. Buradan Londra’yı öğrenmenin başka anılara yer bırakmadığı sonucunu çıkaramayız. Yine de insan merak ediyor. Nasıl oluyor da koca bir şehri aklında tutan biri kâğıt üzerindeki birkaç çizgide zorlanabiliyor?",
      "teaser": "Yıllarca Londra’yı ezberleyen taksicilerin önünde şimdi bir kâğıt ve kalem var.",
      "topic": "Zihin",
      "bridges": [
        "Başka bir yol bulucu",
        "Unuttuktan sonra kalan",
        "Haritadaki sapma"
      ]
    },
    "correct": 1,
    "doors": [
      42,
      33,
      15
    ]
  },
  {
    "key": "language",
    "source": {
      "label": "Choi, Broersma & Cutler · 2017",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC5514759/"
    },
    "en": {
      "title": "What stays of a language you heard before you spoke?",
      "hook": "Fourteen babies left Korea for Dutch homes at just three to five months old. As adults, they had no conscious knowledge of Korean. Researchers invited them and other listeners to learn to tell three Korean consonants apart. Where would a trace of those first months show up?",
      "choices": [
        "In their very first scores",
        "In how quickly they learned"
      ],
      "payoff": "To Dutch ears, all three consonants can sound like a single ‘t’. At first, the 29 adults adopted from Korea and the 29 Dutch listeners in the comparison group performed about equally. Halfway through practice, the adoptees had already made clear gains. The other group took longer to get going.\n\nThe pattern held even for those who had left Korea before six months of age. By the final test the gap between groups was too small to rule out chance. And none of the adoptees showed any recall of the Korean childhood words tested. Test everyone just once at the start and you’d have missed the story.",
      "teaser": "They left Korea as babies. Decades later, three sounds put their memories to the test.",
      "topic": "Mind",
      "bridges": [
        "An unexpected conversation",
        "Learning without words",
        "Years of practice"
      ]
    },
    "tr": {
      "title": "Konuşmadan önce duyduğun bir dilden geriye ne kalır?",
      "hook": "On dört bebek henüz üç ila beş aylıkken Kore’den ayrılıp Hollandalı ailelerin yanında büyüdü. Yetişkin olduklarında Koreceye dair hiçbir şey hatırlamıyorlardı. Araştırmacılar onlara ve başka katılımcılara Korecedeki üç ünsüzü birbirinden ayırt etmeyi öğretti. Sence o ilk ayların izi nerede ortaya çıktı?",
      "choices": [
        "İlk testte aldıkları puanlarda",
        "Sesleri ayırt etmeyi öğrenme hızlarında"
      ],
      "payoff": "Ana dili Hollandaca olan biri bu üç sesi de aynı ‘t’ sesi gibi duyabilir. Başlangıçta Kore’den evlat edinilen 29 yetişkinle karşılaştırma grubundaki 29 Hollandalının puanları birbirine çok yakındı. Çalışmanın yarısına gelindiğinde evlat edinilenler belirgin bir ilerleme kaydetmişti. Diğer grubun ilerleme göstermesi biraz daha uzun sürdü.\n\nKore’den henüz altı aylık bile olmadan ayrılanlarda da durum aynıydı. Son testte gruplar arasındaki fark artık istatistiksel açıdan anlamlı değildi. Oysa evlat edinilenlerden hiçbiri, çocukların küçük yaşta öğrendiği Korece kelimelerle yapılan testte bu kelimeleri hatırladığına dair bir işaret vermemişti. Araştırmacılar tek bir test yapıp bıraksalardı o ilk aylardan kalan izi hiç göremeyeceklerdi.",
      "teaser": "Kore’den bebekken ayrıldılar. Yıllar sonra hafızaları üç sesle sınandı.",
      "topic": "Zihin",
      "bridges": [
        "Beklenmedik bir sohbet",
        "Sözsüz öğrenmek",
        "Yıllarca pratik"
      ]
    },
    "correct": 1,
    "doors": [
      29,
      40,
      32
    ]
  },
  {
    "key": "fine",
    "source": {
      "label": "Uri Gneezy & Aldo Rustichini · 2000",
      "url": "https://rady.ucsd.edu/_files/faculty-research/uri-gneezy/fine.pdf"
    },
    "en": {
      "title": "Can you put a price on a teacher’s patience?",
      "hook": "It’s four o’clock in Haifa. The day care centre is closing, and one teacher has to wait for the last parent to arrive. Six centres posted a new rule that put a ten-shekel fine on the monthly bill for each pickup more than ten minutes late. Which way did the number of late pickups go?",
      "choices": [
        "Late pickups rose",
        "Late pickups fell"
      ],
      "payoff": "Within weeks, late pickups settled at nearly twice the original rate. The four centres that kept their old rules saw no comparable surge. Then the researchers took the fine away. For the remaining four weeks of the study, the parents kept coming late.\n\nImagine having to look a tired teacher in the eye and ask for a favour. Now imagine ticking a box for extra time on the monthly bill. The researchers thought the fine might have turned one experience into the other. Taking down the notice was easy. How do you make it a favour again?",
      "teaser": "A day care tried fining parents who arrived late. Then it took the fine away.",
      "topic": "Choices",
      "bridges": [
        "What a penny buys",
        "Honesty at a price",
        "Too much correction"
      ]
    },
    "tr": {
      "title": "Bir öğretmenin sabrına fiyat biçilir mi?",
      "hook": "Hayfa’da saat öğleden sonra dört. Kreş kapanıyor ama bir öğretmen son çocuğun ailesi gelene kadar beklemek zorunda. Altı kreşte panoya asılan duyuruya göre çocuğunu almaya on dakikadan fazla gecikenlerin aylık faturasına her seferinde on şekel ceza eklenecek. Sence gecikme sayısı nasıl değişti?",
      "choices": [
        "Gecikme sayısı arttı",
        "Gecikme sayısı azaldı"
      ],
      "payoff": "Birkaç hafta içinde gecikme sayısı eski düzeyinin neredeyse iki katına çıktı ve orada kaldı. Kuralları değişmeyen diğer dört kreşte benzer bir artış görülmedi. Derken araştırmacılar cezayı kaldırdı. Araştırmanın kalan dört haftasında da veliler geç gelmeye devam etti.\n\nYorgun bir öğretmenin yüzüne bakıp ondan bir iyilik istediğini düşün. Şimdi de kayıt formunda bir kutucuğu işaretliyorsun ve küçük bir ücret karşılığında çocuğun kreşte biraz daha kalabiliyor. Araştırmacılara göre ceza, velilerin gözünde ilk durumu ikinciye dönüştürmüş olabilirdi. Panodaki kâğıdı indirmek kolaydı. Peki bir kez fiyat biçtiğin o iyiliği nasıl geri getirirdin?",
      "teaser": "Bir kreş geç kalan velilere para cezası koydu. Sonra cezayı kaldırdı.",
      "topic": "Seçimler",
      "bridges": [
        "Bir kuruşun değeri",
        "Dürüstlüğün bedeli",
        "Ayarı kaçırmak"
      ]
    },
    "correct": 0,
    "doors": [
      38,
      35,
      13
    ]
  },
  {
    "key": "wallet",
    "source": {
      "label": "University of Michigan · 2019",
      "url": "https://www.si.umich.edu/about-umsi/news/moral-concerns-override-desire-profit-finding-lost-wallet"
    },
    "en": {
      "title": "Would cash help a lost wallet find its owner?",
      "hook": "A stranger hurries into a hotel, hands the receptionist a wallet they say they found outside and rushes off. Through the clear front you can see a shopping list and three business cards with an email address. In one version there’s also about $13 in cash. Across hundreds of cities and all kinds of workplaces, which wallet was more likely to prompt an email?",
      "choices": [
        "The wallet with cash",
        "The wallet without cash"
      ],
      "payoff": "The researchers handed over 17,303 wallets at hotels, banks and other institutions in 355 cities. Across the study, people contacted the owner 40% of the time when there was no money inside. Slip in the small sum and the figure rose to 51%. The same pattern appeared in 38 of 40 countries.\n\nA message can’t tell you whether every banknote made it home. But a separate survey turned up a clue about that first decision. As the amount rose, staying silent felt more like stealing. The cash made the wallet worth keeping and harder to keep.",
      "teaser": "Across 355 cities, researchers handed in 17,303 wallets and waited by their inboxes.",
      "topic": "Choices",
      "bridges": [
        "The price of being late",
        "Somebody else’s money",
        "A deal on the reef"
      ]
    },
    "tr": {
      "title": "Bir cüzdanın içindeki para sahibini bulmayı kolaylaştırır mı?",
      "hook": "Biri telaşla otele giriyor, dışarıda bulduğunu söylediği cüzdanı resepsiyona bırakıp çıkıyor. Şeffaf kapaktan bir alışveriş listesi ve üzerinde e-posta adresi yazan üç kartvizit görünüyor. Deneyin bir başka versiyonunda cüzdanda yaklaşık 13 dolar değerinde nakit de var. Yüzlerce şehirde, farklı işyerlerinde tekrarlanan bu deneyde kime haber verilme ihtimali daha yüksekti?",
      "choices": [
        "Cüzdanında para olana",
        "Cüzdanında para olmayana"
      ],
      "payoff": "Araştırmacılar 355 şehirde otellere, bankalara ve başka kurumlara toplam 17.303 kayıp cüzdan teslim etti. İçinde para olmayan cüzdanları teslim alanların %40’ı cüzdanın sahibine ulaştı. Araya biraz para sıkıştırıldığında bu oran %51’e çıktı. Kırk ülkenin 38’inde sonuç aynı yöndeydi.\n\nBir e-posta, her banknotun sahibine geri döndüğünü göstermez. Ama ayrı bir ankette o ilk karara ilişkin bir ipucu çıktı. Cüzdandaki para arttıkça, sahibine haber vermemek insanların gözünde hırsızlığa daha çok benziyordu. Para, cüzdanı alıkoymayı bir yandan daha cazip hâle getiriyor, bir yandan da insanın bunu kendine açıklamasını zorlaştırıyordu.",
      "teaser": "Araştırmacılar 355 şehirde 17.303 kayıp cüzdan teslim edip e-posta beklemeye başladı.",
      "topic": "Seçimler",
      "bridges": [
        "Geç kalmanın bedeli",
        "Başkasının parası",
        "Resifte bir anlaşma"
      ]
    },
    "correct": 0,
    "doors": [
      34,
      37,
      43
    ]
  },
  {
    "key": "song",
    "source": {
      "label": "Salganik, Dodds & Watts · 2006",
      "url": "https://www.bitbybitbook.com/en/1st-ed/running-experiments/exp-advice/zero-variable-cost/"
    },
    "en": {
      "title": "Would the same song win in eight parallel worlds?",
      "hook": "Researchers built eight versions of a music site and sent listeners to one at random. All eight offered the same 48 tracks, but visitors saw only the download counts from their own world. In one, a band called 52Metro took first place with Lockdown. Did the song stay in the top half everywhere?",
      "choices": [
        "It made the top half every time",
        "It slipped into the bottom half"
      ],
      "payoff": "In another world, Lockdown finished 40th. Just eight songs did worse. Nobody changed the recording or swapped out a rival. All it took to get a different chart was a different crowd watching what the people before them had picked.\n\nA separate group chose songs without seeing download counts. The tracks those listeners loved rarely sank to the bottom elsewhere, so taste still mattered. But on a public chart, your download changes what the next stranger sees. Think of a song you found because it was already everywhere. Who heard it when the counter still read zero?",
      "teaser": "Same 48 tracks. Eight separate charts. Each listener could see only one of them.",
      "topic": "Choices",
      "bridges": [
        "Watching a neighbour",
        "How a trick spreads",
        "Following the crowd"
      ]
    },
    "tr": {
      "title": "Sekiz paralel evrende de aynı şarkı mı kazanırdı?",
      "hook": "Araştırmacılar bir müzik sitesinin sekiz kopyasını hazırladı. Dinleyiciler rastgele birine yönlendirildi ve aynı 48 şarkının yalnızca kendi evrenlerinde kaç kez indirildiğini görebildi. Bir evrende 52Metro grubunun Lockdown adlı şarkısı birinci oldu. Peki diğer yedi evrenin hepsinde ilk 24’e girebildi mi?",
      "choices": [
        "Her seferinde ilk 24’e girdi",
        "İlk 24’ü kaçırdığı da oldu"
      ],
      "payoff": "Bir başka evrende Lockdown 40. sırada kaldı. Altında yalnızca sekiz şarkı vardı. Kayıt aynıydı, rakiplerden tek biri bile değişmemişti. Bambaşka bir liste ortaya çıkması için, kendinden öncekilerin seçimlerini gören farklı bir dinleyici kitlesi yetmişti.\n\nAyrı bir grup, indirme sayılarını görmeden seçim yaptı. O grubun çok sevdiği parçalar diğer listelerde nadiren dibe vurdu. Demek ki müzik zevkinin hâlâ payı vardı. Ama listenin herkese açık olduğu bir dünyada, indirdiğin her şarkı senden sonra gelenin gördüğü ekranı değiştiriyor. Her yerde çaldığı için keşfettiğin bir şarkıyı düşün. Sayaç henüz sıfırdayken onu kim dinledi?",
      "teaser": "Aynı 48 şarkı. Sekiz ayrı liste. Her dinleyici yalnızca birini görebiliyordu.",
      "topic": "Seçimler",
      "bridges": [
        "Komşunun etkisi",
        "Yayılan bir numara",
        "Kalabalığa uymak"
      ]
    },
    "correct": 1,
    "doors": [
      37,
      39,
      10
    ]
  },
  {
    "key": "ticket",
    "source": {
      "label": "Kuhn et al. · IZA, 2010",
      "url": "https://www.iza.org/publications/dp/4950"
    },
    "en": {
      "title": "Can a lottery change a life next door?",
      "hook": "In the Dutch Postcode Lottery, a single draw can make winners of several neighbours at once. Imagine your next-door neighbour has just won a cash prize. You never bought a ticket, so your bank balance hasn’t moved. What happened to car buying in households like yours over the next six months?",
      "choices": [
        "They were more likely to buy a car",
        "Their car buying barely changed"
      ],
      "payoff": "Having a winner right next door raised the estimated chance of buying a car by nearly seven percentage points. Researchers saw the effect among households that hadn’t even entered the draw. Their main cars were also about six months younger, on average.\n\nIt’s tempting to picture a gleaming prize BMW in the next driveway and call it envy. Most winners of those BMWs actually sold them or took cash instead. A survey of what people drive can’t tell us what they said over the fence. What passed between those houses is still a mystery.",
      "teaser": "You never bought a ticket. Six months later, researchers want to see your driveway.",
      "topic": "Choices",
      "bridges": [
        "The power of popularity",
        "Money changes the rules",
        "Reading the room"
      ]
    },
    "tr": {
      "title": "Piyango yan komşuya çıkarsa sana ne olur?",
      "hook": "Hollanda’da posta koduna göre çekilen bir piyangoda aynı sokaktan birkaç kişi birden ikramiye kazanabiliyor. Diyelim ki bu kez para hemen yanındaki komşuya çıktı. Sen bilet bile almamıştın, hesabındaki para da yerli yerinde duruyor. Sonraki altı ayda senin durumundaki ailelerin otomobil alma ihtimali nasıl değişti?",
      "choices": [
        "Otomobil alma ihtimalleri arttı",
        "Kayda değer bir değişiklik olmadı"
      ],
      "payoff": "Araştırmacıların hesabına göre hemen yan evde birinin ikramiye kazanması, bir ailenin otomobil satın alma olasılığını yaklaşık yedi puan artırdı. Bu fark, her yüz ailede fazladan yedi otomobil alıcısı demek. Üstelik bu etki, çekilişe hiç katılmayan ailelerde görülüyordu. En çok kullandıkları otomobiller de ortalama altı ay daha yeniydi.\n\nİnsanın aklına yan evin önünde pırıl pırıl bir BMW geliyor. Komşular birbirine özenmiş olmalı, değil mi? Oysa piyangodan BMW kazananların çoğu arabayı satmış ya da yerine nakit almıştı. Kapının önünde hangi arabanın durduğunu anketle öğrenebilirsin. İki komşunun o kapının önünde ne konuştuğu ise hâlâ bir sır.",
      "teaser": "Bilet bile almadın. Altı ay sonra araştırmacılar kapının önünde hangi araba var diye soruyor.",
      "topic": "Seçimler",
      "bridges": [
        "Popülerliğin gücü",
        "Para kuralları değiştirince",
        "Ortamı sezmek"
      ]
    },
    "correct": 0,
    "doors": [
      36,
      34,
      1
    ]
  },
  {
    "key": "free",
    "source": {
      "label": "Shampanier, Mazar & Ariely · 2007",
      "url": "https://people.duke.edu/~dandan/webfiles/PapersPI/Zero%20as%20a%20Special%20Price.pdf"
    },
    "en": {
      "title": "Can one cent flip a chocolate vote?",
      "hook": "At an MIT cafeteria till, customers could add one chocolate to their order, a Hershey’s Kiss for a cent or a Lindt truffle for fourteen. Most chocolate takers picked Lindt. Researchers knocked a cent off each price, leaving the gap exactly the same. Which treat won the new vote?",
      "choices": [
        "The Lindt truffle at 13 cents",
        "The free Hershey’s Kiss"
      ],
      "payoff": "Among customers who took a chocolate, Lindt’s share plunged from 79% to 29%. The price signs changed roughly every forty minutes, so the researchers were comparing different groups of people. We can’t tell how any one shopper would have picked on a second visit.\n\nHere’s why the lunch mattered. Everyone was paying for something anyway. Nobody needed to dig out a wallet just to buy a sweet. The gap was still thirteen cents, but look at what the Lindt now cost you. To take it home, you had to turn down a gift.",
      "teaser": "At an MIT cafeteria, two prices fell. The gap between them stayed exactly the same.",
      "topic": "Choices",
      "bridges": [
        "Another taste test",
        "A free hour",
        "Cash left behind"
      ]
    },
    "tr": {
      "title": "Bir sent çikolata yarışının galibini değiştirir mi?",
      "hook": "MIT’de bir kafeteryanın kasasında yemeğinin yanına tek bir çikolata alabiliyordun. Hershey’s Kiss bir sent, Lindt trüf ise on dört sentti ve çikolata alanların çoğu Lindt’i seçti. Araştırmacılar iki fiyatı da birer sent indirince aradaki fark yine aynı kaldı. Bu kez çoğunluk hangisini seçti?",
      "choices": [
        "On üç sentlik Lindt trüfü",
        "Bedava Hershey’s Kiss’i"
      ],
      "payoff": "Çikolata alanlar arasında Lindt’i seçenlerin oranı %79’dan %29’a düştü. Fiyat etiketleri yaklaşık kırk dakikada bir değişiyordu. Yani bu rakamlar farklı müşteri gruplarının seçimlerini gösteriyor. Aynı kişilerin iki ayrı fiyat karşısında nasıl karar vereceğini bilmiyoruz.\n\nPeki deneyi neden yemek sırasında yaptılar? Kasaya gelen herkes zaten bir şeylerin parasını ödeyecekti. Kimsenin sırf çikolata için cüzdanını çıkarması gerekmiyordu. Aradaki fiyat farkı da hâlâ on üç sentti. Ama bir de Lindt’i seçmenin artık sana neye mal olduğunu düşün. O çikolatayı almak için sana uzatılan bir hediyeyi geri çevirmen gerekiyordu.",
      "teaser": "MIT’de bir kafeteryada iki fiyat da düştü. Aradaki fark hiç değişmedi.",
      "topic": "Seçimler",
      "bridges": [
        "Bir tadım daha",
        "Bedava bir saat",
        "Geride kalan para"
      ]
    },
    "correct": 1,
    "doors": [
      30,
      4,
      35
    ]
  },
  {
    "key": "cockatoos",
    "source": {
      "label": "Max Planck Institute of Animal Behavior · 2021",
      "url": "https://www.mpg.de/17217291/0718-ornr-clever-cockatoos-learn-through-social-interaction-987453-x"
    },
    "en": {
      "title": "Who taught Sydney’s cockatoos to raid the bins?",
      "hook": "A sulphur-crested cockatoo prises up a wheelie bin lid, braces it with one foot and sidesteps along the rim until the lid flips over. In Sydney, by the end of 2019, people in 44 areas had seen birds opening bins. Which suburbs tended to report the trick next?",
      "choices": [
        "Those near an earlier sighting",
        "Scattered suburbs across the city"
      ],
      "payoff": "The reports spread fastest between neighbours. Then the researchers spotted something a map couldn’t show. Birds in different suburbs had developed local styles for handling practically identical lids. The evidence points to cockatoos picking up the trick from each other, though one bird in northern Sydney appears to have invented it independently.\n\nAt three popular raiding spots, researchers marked around 500 birds with tiny dots of paint. Only about one in ten could open a bin. The others had a perfectly good way to get lunch. They waited for a specialist to arrive.",
      "teaser": "In one suburb, a bird learns a trick. Soon, whole neighbourhoods have their own styles.",
      "topic": "Wildlife",
      "bridges": [
        "Another clever pupil",
        "A hit goes viral",
        "Word gets around"
      ]
    },
    "tr": {
      "title": "Sidney’de kakadulara çöp kutusu açmayı kim öğretti?",
      "hook": "Sarı tepeli bir kakadu, tekerlekli çöp kutusunun kapağını gagasıyla kaldırıyor. Bir ayağıyla kapağı tutup kutunun kenarında yan yan ilerliyor ve kapak geriye düşüyor. 2019 yılının sonuna gelindiğinde Sidney’in 44 semtinden bu yönde haber gelmişti. Peki bu numara en hızlı nerelere yayılıyordu?",
      "choices": [
        "Daha önce görüldüğü semtlerin çevresine",
        "Şehrin dört yanına dağılmış semtlere"
      ],
      "payoff": "Haberler en hızlı komşu semtlerden geliyordu. Sonra araştırmacılar haritaya bakarak göremeyecekleri bir ayrıntı fark etti. Kapaklar hemen hemen aynıydı ama her semtin kuşları onları açmak için kendilerine özgü bir yol bulmuştu. Bulgular, kakaduların birbirlerini izleyerek öğrendiğine işaret ediyor. Hatta Sidney’in kuzeyinde bir kuş bu numarayı kendi başına keşfetmiş gibi görünüyor.\n\nAraştırmacılar kuşların sık uğradığı üç bölgede yaklaşık 500 kakaduyu küçük boya noktalarıyla işaretledi. Her on kuştan yalnızca biri kapağı açabiliyordu. Geri kalanların da öğle yemeği için gayet iyi bir planı vardı. İşin ustası gelene kadar bekliyorlardı.",
      "teaser": "Bir semtte bir kuş yeni bir numara öğreniyor. Derken her mahallenin kendi usulü ortaya çıkıyor.",
      "topic": "Yaban hayatı",
      "bridges": [
        "Başka bir zeki öğrenci",
        "Bir şarkının yükselişi",
        "Haber yayılıyor"
      ]
    },
    "correct": 0,
    "doors": [
      40,
      36,
      41
    ]
  },
  {
    "key": "bumblebees",
    "source": {
      "label": "Bridges et al. · Nature · 2024",
      "url": "https://chittkalab.sbcs.qmul.ac.uk/2024/s41586-024-07126-4.htm"
    },
    "en": {
      "title": "Could a bee learn a move that paid nothing?",
      "hook": "Inside a puzzle box sat a drop of sugar water. A bumblebee could reach it by pushing a red tab, but a blue tab blocked the way. Moving blue earned nothing. One colony had 24 days to try. Other bees spent far less time with a trained partner. Which group managed to open the box?",
      "choices": [
        "Bees with weeks of unaided practice",
        "Some bees with a trained partner"
      ],
      "payoff": "Across three colonies working without a trained bee, nobody opened a box. Of the 15 bees paired with an experienced forager, five later solved it on their own. Even the experienced bees had needed a temporary sweet reward under the blue tab during training. Their pupils never got that bonus.\n\nThen the team looked at the footage. All five successful learners had worked with bees that squeezed between the parts, almost merging the two moves. The sample was small, but it raises a lovely question. How much depends on which teacher you get?",
      "teaser": "To get the sugar, a bee had to move two tabs in order. One colony had 24 days to try.",
      "topic": "Wildlife",
      "bridges": [
        "Learning on the move",
        "A city catches on",
        "A different sweet reward"
      ]
    },
    "tr": {
      "title": "Bir arı, ödül getirmeyen hamleyi öğrenebilir mi?",
      "hook": "Kutunun içinde bir damla şekerli su var. Bir bombus arısının ona ulaşmak için kırmızı parçayı itmesi gerekiyor ama önünde mavi bir parça duruyor. Maviyi oynatmanın ödülü yok. Bir koloni 24 gün boyunca denedi, başka arılarsa işi bilen bir eşle çok daha kısa süre çalıştı. Kutuyu kim açabildi?",
      "choices": [
        "Haftalarca kendi başına deneyenler",
        "İşi bilen bir eşle çalışanların bir kısmı"
      ],
      "payoff": "Eğitimli bir arının bulunmadığı üç kolonide tek bir kutu bile açılmadı. Deneyimli bir eşle çalışan 15 arıdan beşi ise daha sonra kutuyu tek başına açtı. Üstelik araştırmacılar, işi öğreten arıları eğitirken mavi parçanın altına bir süreliğine tatlı bir ödül koymak zorunda kalmıştı. Öğrenciler bu ödülü hiç almadı.\n\nGörüntülerde ilginç bir ayrıntı vardı. Başarılı beş arının da öğretmeni, parçaların arasına sıkışarak iki hamleyi neredeyse tek harekette yapıyordu. Bu kadar az örnekle kesin bir sonuca varmak güç. Yine de insan merak ediyor. Acaba öğretmenimiz değişse neleri başarırdık?",
      "teaser": "Şekere ulaşmak için iki parçayı sırayla itmek gerekiyordu. Bir arı kolonisine 24 gün verildi.",
      "topic": "Yaban hayatı",
      "bridges": [
        "Yolda öğrenmek",
        "Bir şehir öğreniyor",
        "Başka bir tatlı ödül"
      ]
    },
    "correct": 1,
    "doors": [
      42,
      39,
      38
    ]
  },
  {
    "key": "crows",
    "source": {
      "label": "Cornell, Marzluff & Pecoraro · 2012",
      "url": "https://pubmed.ncbi.nlm.nih.gov/21715408/"
    },
    "en": {
      "title": "How far can a bad reputation travel among crows?",
      "hook": "Near Seattle, researchers wore a distinctive mask while catching wild crows, fitting them with identification bands and letting them go. Afterwards, the birds squawked when that face came back. At one site the team kept coming back for five years. What happened to the uproar?",
      "choices": [
        "The scolding grew more frequent",
        "The scolding gradually died away"
      ],
      "payoff": "The rate of scolding doubled. The warning spread at least 1.2 kilometres from where the birds had been caught. Some crows with no band on their legs sounded the alarm even when alone. Youngsters that had learned the warning from their parents could deliver it independently.\n\nThe rumour lost a little precision along the way. When researchers brought out other masks, birds that had actually been caught were better at telling the faces apart. Imagine the advantage of getting a warning before you’ve ever met someone. Now imagine being the person who looks a bit like them.",
      "teaser": "For five years, the same masked face kept turning up near Seattle. The crows had opinions.",
      "topic": "Wildlife",
      "bridges": [
        "Mistaken identity",
        "An early memory",
        "A protective neighbour"
      ]
    },
    "tr": {
      "title": "Kargalar arasında kötü şöhret ne kadar uzağa gider?",
      "hook": "Seattle yakınlarında araştırmacılar, yabani kargaları yakalayıp ayaklarına tanıtım halkası takarken yüzlerine ayırt edici bir maske geçirdi. Serbest kalan kargalar daha sonra bu maskeyi kimin yüzünde görseler bağırmaya başladı. Ekip bir bölgede beş yıl boyunca ziyaretlerini sürdürdü. Zamanla bu yaygaraya ne oldu?",
      "choices": [
        "Giderek sıklaştı",
        "Giderek seyrekleşti"
      ],
      "payoff": "Kargaların maskeye bağırma sıklığı iki katına çıktı. Tepki, kuşların yakalandığı yerden en az 1,2 kilometre öteye yayıldı. Ayağında halka olmayan bazı kargalar, yanlarında başka kuş yokken bile alarm veriyordu. Anne babalarından bu tepkiyi öğrenen yavrular da maskeyi görünce kendi başlarına bağırmaya başlıyordu.\n\nFakat haber kulaktan kulağa yayılırken bir ayrıntı bulanıklaşmıştı. Araştırmacılar farklı maskelerle ortaya çıkınca yüzleri en iyi ayırt edenler, bizzat yakalanmış olan kuşlardı. Biriyle daha karşılaşmadan onun hakkında uyarı almanın ne büyük avantaj olduğunu düşün. Şimdi de o kişiye birazcık benzeyen birinin yerinde olduğunu hayal et.",
      "teaser": "Seattle yakınlarında beş yıl boyunca aynı maskeli yüz belirdi. Kargaların da söyleyecekleri vardı.",
      "topic": "Yaban hayatı",
      "bridges": [
        "Karışan yüzler",
        "Eski bir anı",
        "Koruyucu bir komşu"
      ]
    },
    "correct": 0,
    "doors": [
      31,
      33,
      43
    ]
  },
  {
    "key": "bats",
    "source": {
      "label": "Current Biology · 2022",
      "url": "https://www.sciencedirect.com/science/article/pii/S0960982221015347"
    },
    "en": {
      "title": "Can a passenger learn a route upside down?",
      "hook": "An Egyptian fruit bat pup spent two hours in a tree beside its cave. On earlier nights its mother had carried it upside down to a particular tree 850 metres away. Tonight the pup would fly alone. With dozens of fruit trees along the route, where would it stop first?",
      "choices": [
        "At the familiar drop-off tree",
        "At a nearer fruit tree"
      ],
      "payoff": "The GPS track followed a highway the pup could have seen on those rides. It turned off at the right place, flew past dozens of fruit trees and landed where its mother had left it on earlier nights. It visited a new tree on the return trip.\n\nSix young bats tracked on their first independent journeys headed for their last drop-off trees. The tracks can’t tell us exactly which landmarks they used. But think about the view from that upside-down seat. A passenger can be learning every turn long before anyone hands over the wheel.",
      "teaser": "A young bat heads out alone for the first time. Its mother used to carry it along this road.",
      "topic": "Wildlife",
      "bridges": [
        "A tougher route",
        "Old paths in water",
        "A winged apprentice"
      ]
    },
    "tr": {
      "title": "Baş aşağı giderken yol öğrenebilir misin?",
      "hook": "Bir Mısır meyve yarasası yavrusu mağaranın yanındaki ağaçta iki saat geçirdi. Önceki gecelerde annesine baş aşağı asılıp 850 metre ötedeki bir ağaca kadar yolculuk etmişti. Bu gece annesi yanında olmadan tek başına uçacaktı. Yol boyunca onlarca meyve ağacı vardı. İlk nerede duracaktı?",
      "choices": [
        "Annesinin onu bıraktığı tanıdık ağaçta",
        "Daha yakındaki bir meyve ağacında"
      ],
      "payoff": "GPS kaydında yavrunun, annesiyle yolculuk ederken görmüş olabileceği bir otoyolu izlediği görülüyordu. Tam yerinde yön değiştirdi, onlarca meyve ağacını geçti ve annesinin önceki gecelerde onu bıraktığı ağaca kondu. Yeni bir ağaca uğramayı dönüş yoluna sakladı.\n\nİlk bağımsız yolculuklarında izlenen altı yavrunun her biri, annesinin onu en son bıraktığı ağaca yöneldi. Karanlıkta yollarını bulurken tam olarak hangi işaretlerden yararlandıklarını GPS kaydından anlayamıyoruz. Yine de dünyaya bir an o baş aşağı yolcunun gözünden bak. Bazen bir yolcu, direksiyona geçmesine daha çok varken bile yolun her dönüşünü öğreniyor.",
      "teaser": "Yavru yarasa ilk kez tek başına uçuyor. Daha önce bu yoldan annesine tutunarak geçti.",
      "topic": "Yaban hayatı",
      "bridges": [
        "Daha zor bir rota",
        "Sudaki eski yollar",
        "Kanatlı bir çırak"
      ]
    },
    "correct": 0,
    "doors": [
      32,
      20,
      40
    ]
  },
  {
    "key": "reef",
    "source": {
      "label": "Nature Communications · 2020",
      "url": "https://www.nature.com/articles/s41467-020-19958-5.pdf#page=3",
      "extra": {
        "label": "PubMed Central · 2020",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7721709/"
      }
    },
    "en": {
      "title": "What drew a swarm back to an underwater farm?",
      "hook": "On a reef in Belize, a small fish called the longfin damselfish tends a patch of algae. By day, tiny shrimp-like animals called mysids gather above some of these gardens. At night they vanish. Researchers tested the smells that might guide them back. Which scent attracted them?",
      "choices": [
        "The algae growing in the garden",
        "The fish guarding the garden"
      ],
      "payoff": "In the scent tests, mysids showed no preference for the smell of the algae. They were drawn to the fish. When researchers temporarily removed the resident fish from its patch, attacks on the swarm jumped. The gardener was also a bodyguard.\n\nAnd the bodyguard appeared to get paid. Fish with swarms chased intruders more often and fed less frequently, yet showed signs of greater energy reserves. One possible explanation drifted down from the swarm itself. The animals’ waste supplies nutrients that can fertilise the crop. Imagine tenants who pay rent simply by digesting lunch.",
      "teaser": "On a reef in Belize, tiny tenants vanish after dark. By day they gather above the same crop.",
      "topic": "Wildlife",
      "bridges": [
        "Another way to eat",
        "A favour for a stranger",
        "A living shelter"
      ]
    },
    "tr": {
      "title": "Sürüyü su altındaki tarlaya hangi koku çekiyordu?",
      "hook": "Belize açıklarında bir mercan resifinde, küçük bir balık kendine ayırdığı alanda yosun yetiştiriyor. Gündüzleri bu bahçelerin bazılarının üstünde karidesi andıran, misid denen minik canlılar toplanıyor. Geceleri ortadan kayboluyorlar. Araştırmacılar geri dönerken onlara yol gösterebilecek kokuları sınadı. Misidleri hangi koku kendine çekti?",
      "choices": [
        "Bahçede yetişen yosunun kokusu",
        "Bahçeyi koruyan balığın kokusu"
      ],
      "payoff": "Koku deneylerinde yosunun kokusu misidlerin ilgisini çekmedi. Balığın kokusuna ise yöneldiler. Araştırmacılar bahçenin sahibi olan balığı bir süreliğine uzaklaştırınca sürüye yönelik saldırılar birden arttı. Bahçıvan aynı zamanda sürünün korumalığını yapıyordu.\n\nGörünüşe bakılırsa balık da emeğinin karşılığını alıyordu. Bahçesinde sürü bulunan balıklar daha sık davetsiz misafir kovalıyor, daha seyrek besleniyordu. Buna rağmen vücutlarında daha fazla enerji depoladıklarına dair işaretler vardı. Olası açıklamalardan biri, yukarıdaki sürüden usulca dibe çöküyordu. Misidlerin atıklarındaki besin maddeleri yosunlara gübre olabiliyordu. Bir düşün, bu kiracıların kirayı ödemek için öğle yemeğini sindirmeleri yeterli.",
      "teaser": "Belize’de bir resifin minik kiracıları hava kararınca kayboluyor. Gündüz aynı tarlada toplanıyorlar.",
      "topic": "Yaban hayatı",
      "bridges": [
        "Başka bir sofra",
        "Bir yabancıya iyilik",
        "Canlı bir barınak"
      ]
    },
    "correct": 1,
    "doors": [
      39,
      35,
      21
    ]
  }
];
