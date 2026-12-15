'use strict';
// Each pair is a self-contained question and explanation in English and Turkish.
const DiscoveryData = [
  {
    "id": "behaviour",
    "cases": [
      [
        "Mina leaves a book next to the kettle. Every morning she reads while the water boils. Which part of her routine could cue the reading?",
        "Mina su ısıtıcısının yanına bir kitap bırakıyor. Her sabah su kaynarken okuyor. Bu düzende okumasını ne tetikliyor olabilir?"
      ],
      [
        "Mina changes jobs and starts drinking tea at work. Design a new cue that fits her morning.",
        "Mina iş değiştiriyor ve çayını işte içmeye başlıyor. Yeni sabah düzenine uygun bir ipucu tasarla."
      ],
      [
        "Mina reads more in her first week at work. What else changed besides the cue? How would you separate the two explanations?",
        "Mina yeni işindeki ilk haftasında daha çok okuyor. İpucunun dışında ne değişmiş olabilir? Bu iki açıklamayı nasıl ayırt edersin?"
      ]
    ],
    "en": "Understanding human behaviour",
    "tr": "İnsan davranışını anlamak",
    "icon": "heart",
    "refs": [
      "learn",
      "social"
    ],
    "lessons": [
      [
        "What makes a habit easy to repeat? A stable cue can bring the same action to mind each time.",
        "Bir alışkanlığın tekrarını ne kolaylaştırır? Değişmeyen bir ipucu her seferinde aynı davranışı hatırlatabilir."
      ],
      [
        "Why does a bell make a dog expect dinner? Pairing the sound with food can teach an association.",
        "Zil çalınca köpek neden yemek bekler? Sesin yemekle eşleşmesi aralarında bağ kurulmasını sağlayabilir."
      ],
      [
        "What turns a consequence into reinforcement? It increases the future frequency of a behaviour in similar circumstances.",
        "Bir sonucu pekiştireç yapan nedir? Benzer koşullarda davranışın tekrarlanma sıklığını artırması."
      ],
      [
        "Can relief teach a habit? Removing an unpleasant sound can reinforce the action that stopped it.",
        "Rahatlama bir alışkanlık öğretebilir mi? Rahatsız edici bir sesin kesilmesi, onu durduran davranışı pekiştirebilir."
      ],
      [
        "How can you learn before trying? Watching someone solve a task can provide a sequence to imitate.",
        "Denemeden nasıl öğrenebilirsin? Birinin işi nasıl yaptığını izlemek örnek alacağın bir sıra sunar."
      ],
      [
        "Why copy the queue at a new station? Other passengers offer clues about an unfamiliar rule.",
        "Yeni bir istasyonda neden sıraya girersin? Diğer yolcular bilmediğin bir kural hakkında ipucu verir."
      ],
      [
        "What is a social norm? A shared expectation guides behaviour even when no sign states the rule.",
        "Sosyal norm nedir? Yazılı bir kural olmasa da davranışa yön veren ortak beklentidir."
      ],
      [
        "Where does a role come from? A position such as host carries expectations about what to do.",
        "Bir rol nereden doğar? Ev sahipliği gibi bir konum beraberinde davranış beklentileri getirir."
      ],
      [
        "What does an attribution explain? It offers a cause for an action, such as a motive or a constraint.",
        "Bir davranışa neden atfetmek ne demektir? Davranışı bir güdüye ya da koşula bağlamaktır."
      ],
      [
        "Why might an audience change a performance? Being observed can affect an easy routine differently from an unfamiliar skill.",
        "Seyirci performansı neden değiştirebilir? İzlenmek kolay bir işi ve yeni öğrenilen bir beceriyi farklı etkileyebilir."
      ],
      [
        "A bus driver gives a short reply. Rude? A tight timetable could also explain the brevity.",
        "Otobüs şoförü kısa cevap verdi. Kaba mı? Sıkışık sefer saatleri de kısa konuşmasını açıklayabilir."
      ],
      [
        "Why put a book beside the kettle? An existing morning routine can cue a new reading habit.",
        "Kitabı neden çaydanlığın yanına koymalı? Sabah rutini yeni okuma alışkanlığını hatırlatabilir."
      ],
      [
        "A child tidies only after praise. What should you count? Track tidying on later occasions to see whether praise reinforced it.",
        "Çocuk övgüden sonra odasını topluyor. Neyi saymalı? Övgünün etkisini anlamak için sonraki toplama davranışlarını izle."
      ],
      [
        "Why would a potter praise an uneven bowl? Rewarding successive approximations can shape a complex skill.",
        "Çömlekçi eğri bir kâseyi neden övebilir? Hedefe adım adım yaklaşmayı ödüllendirmek karmaşık bir beceriyi geliştirebilir."
      ],
      [
        "Why might a child fear a second vacuum cleaner? A learned response can generalise to similar sounds.",
        "Çocuk ikinci bir elektrikli süpürgeden neden korkabilir? Öğrenilmiş tepki benzer seslere genellenebilir."
      ],
      [
        "How does a cat distinguish two cupboard doors? Only one reliably predicts food, allowing discrimination.",
        "Kedi iki dolap kapağını nasıl ayırt eder? Yalnızca birinin açılması düzenli olarak yemek haberi verir."
      ],
      [
        "Everyone votes yes in public. Is agreement certain? A private ballot may reveal pressure to conform.",
        "Herkes açık oylamada evet dedi. Fikir birliği kesin mi? Gizli oylama uyma baskısını açığa çıkarabilir."
      ],
      [
        "Nobody picks up a fallen sign. Why ask one person? Naming a helper makes responsibility clearer.",
        "Düşen tabelayı kimse kaldırmıyor. Neden bir kişiden yardım istemeli? Birine doğrudan seslenmek sorumluluğu netleştirir."
      ],
      [
        "A team slows down as it grows. What could you test? Make contributions visible and compare effort on equal tasks.",
        "Ekip büyüdükçe yavaşlıyor. Neyi sınarsın? Katkıları görünür kılıp eşdeğer görevlerde çabayı karşılaştır."
      ],
      [
        "Why rotate the meeting chair? It lets the team see how a role changes who gets heard.",
        "Toplantı başkanını neden değiştirmeli? Rolün kimin sesini duyurduğunu görmeyi sağlar."
      ],
      [
        "A reward stopped working. Did learning disappear? Changing needs can change the value of a consequence.",
        "Ödül artık işe yaramıyor. Öğrenme silindi mi? Değişen ihtiyaçlar bir sonucun değerini değiştirebilir."
      ],
      [
        "Why can an old response return after a break? Extinction can leave earlier associations available for spontaneous recovery.",
        "Eski tepki aradan sonra neden dönebilir? Sönme sonrasında önceki bağlar kendiliğinden geri dönmeye elverişli kalabilir."
      ],
      [
        "How can silence become a misleading norm? Each person mistakes others’ private doubts for agreement.",
        "Sessizlik nasıl yanıltıcı bir norma dönüşür? Herkes başkalarının gizli kuşkularını onay sanabilir."
      ],
      [
        "Does a model need to be rewarded directly? Observers can learn an action before any visible consequence occurs.",
        "Örnek alınan kişi ödül almalı mı? Gözlemci görünür bir sonuç olmadan da davranışı öğrenebilir."
      ],
      [
        "How would you separate imitation from a shared cue? Vary the model’s action while keeping the setting fixed.",
        "Taklidi ortak ipucundan nasıl ayırırsın? Ortam sabitken örnek kişinin davranışını değiştir."
      ],
      [
        "Can helping bring a private benefit? Satisfaction can accompany genuine concern. Motives can coexist.",
        "Yardım etmek kişiye de yarar mı? İçten ilgiye doyum eşlik edebilir. Birden fazla güdü birlikte bulunabilir."
      ],
      [
        "Why compare the same person across settings? It reveals variation hidden by a single personality label.",
        "Aynı kişiyi neden farklı ortamlarda karşılaştırmalı? Tek bir kişilik etiketinin gizlediği farklılıklar ortaya çıkar."
      ],
      [
        "A group grew more extreme after debate. How? Repeated arguments on one side can shift the group further that way.",
        "Grup tartışmadan sonra nasıl daha uç bir görüşe kayabilir? Aynı yöndeki gerekçelerin tekrarı grubu o yöne çekebilir."
      ],
      [
        "Could a prediction change what it predicts? Expecting poor work can reduce opportunities to practise, contributing to the outcome.",
        "Bir öngörü sonucu değiştirebilir mi? Başarısızlık beklentisi alıştırma fırsatlarını azaltıp sonuca katkıda bulunabilir."
      ],
      [
        "How would you test a new classroom routine fairly? Compare similar groups, record a baseline and look for changes after the novelty fades.",
        "Yeni sınıf düzenini adil biçimde nasıl sınarsın? Benzer grupları karşılaştır, başlangıcı kaydet ve yenilik etkisi geçince tekrar ölç."
      ]
    ]
  },
  {
    "id": "attention",
    "cases": [
      [
        "You follow a friend’s voice in a busy café. A stranger says your name and you turn. Which shift in attention was deliberate?",
        "Kalabalık bir kafede arkadaşının sesini takip ediyorsun. Bir yabancı adını söylüyor ve dönüyorsun. Dikkatindeki hangi değişim bilinçliydi?"
      ],
      [
        "A message arrives halfway through a difficult sentence. Where do you resume? Try it once with a paper bookmark and once without.",
        "Zor bir cümlenin ortasında mesaj geliyor. Okumaya nereden devam edersin? Bir kez kâğıt ayraçla, bir kez de ayraçsız dene."
      ],
      [
        "You finish faster in a quiet room. Choose a second measure to see whether you understood the text. What would make the comparison fairer?",
        "Sessiz bir odada daha hızlı bitiriyorsun. Metni anlayıp anlamadığını gösteren ikinci bir ölçü seç. Karşılaştırmayı nasıl daha adil yaparsın?"
      ]
    ],
    "en": "The architecture of attention",
    "tr": "Dikkatin mimarisi",
    "icon": "brain",
    "refs": [
      "attention"
    ],
    "lessons": [
      [
        "How do you follow one voice at a crowded table? Selective attention gives one stream priority over competing speech.",
        "Kalabalık sofrada tek bir sesi nasıl izlersin? Seçici dikkat bir konuşmaya diğerleri karşısında öncelik verir."
      ],
      [
        "What is sustained attention? Keeping a task in focus over time, even when little changes.",
        "Sürdürülen dikkat nedir? Pek az şey değişse bile dikkati zaman içinde görevde tutmaktır."
      ],
      [
        "What does divided attention demand? Two tasks must share limited processing resources.",
        "Bölünmüş dikkat ne gerektirir? İki görev sınırlı işlem kaynaklarını paylaşır."
      ],
      [
        "Can attention move without your eyes moving? You can attend to a light beside a fixed gaze. This is covert attention.",
        "Gözlerin hareket etmeden dikkatin kayabilir mi? Sabit bakışın yanındaki ışığa odaklanabilirsin. Buna örtük dikkat denir."
      ],
      [
        "What guides a deliberate search? A goal such as finding a green bag gives matching features priority.",
        "Bilinçli aramayı ne yönlendirir? Yeşil çanta bulma hedefi eşleşen özelliklere öncelik verir."
      ],
      [
        "Why does sudden motion pull your gaze? A conspicuous change can attract attention without a prior goal.",
        "Ani hareket bakışını neden çeker? Belirgin bir değişim önceden hedef olmasa da dikkat çekebilir."
      ],
      [
        "What does a cue do before a target appears? It directs expectations toward a likely place or time.",
        "Hedeften önce gelen ipucu ne yapar? Beklentiyi olası bir yere veya zamana yöneltir."
      ],
      [
        "Why practise a familiar routine? Some steps can become automatic, reducing demands on deliberate control.",
        "Tanıdık bir işi neden tekrarlamalı? Bazı adımlar otomatikleşerek bilinçli denetim ihtiyacını azaltabilir."
      ],
      [
        "What is a distractor? Something competing with information that matters to the current task.",
        "Dikkat dağıtıcı nedir? O anki görev için önemli bilgiyle yarışan bir uyarandır."
      ],
      [
        "What is a switch cost? Changing tasks can temporarily increase errors or response time.",
        "Görev değiştirme maliyeti nedir? Görevi değiştirmek geçici olarak hatayı veya yanıt süresini artırabilir."
      ],
      [
        "Which stands out among grey circles, a red circle or a grey oval? A unique colour often pops out when the shape difference is subtle.",
        "Gri daireler arasında kırmızı daire mi gri oval mi daha belirgindir? Şekil farkı küçükse özgün renk genellikle daha çabuk seçilir."
      ],
      [
        "Why is finding a blue square among blue circles and red squares harder? Both features must be matched together.",
        "Mavi dairelerle kırmızı kareler arasında mavi kare bulmak neden zor? İki özelliği birlikte eşleştirmek gerekir."
      ],
      [
        "You notice your name in another conversation. What does that suggest? Some unattended information can still influence awareness.",
        "Diğer konuşmada adını duydun. Bu ne düşündürür? Dikkat etmediğin bazı bilgiler farkındalığını etkileyebilir."
      ],
      [
        "Why might a proofreader miss the meaning? A search for spelling errors can give individual letters priority over the argument.",
        "Düzeltmen anlamı neden kaçırabilir? Yazım hatası ararken harflere ana düşünceden fazla öncelik verebilir."
      ],
      [
        "You count passes and miss a visitor. What happened? An unexpected visible object escaped attention during another task.",
        "Pasları sayarken sahaya gireni kaçırdın. Ne oldu? Görünür ama beklenmeyen bir nesne görev sırasında gözden kaçtı."
      ],
      [
        "A film cuts and the cup changes colour. Why miss it? The cut can hide the signal that normally draws attention to a change.",
        "Filmde sahne kesilince fincanın rengi değişti. Neden fark etmedin? Kesinti değişimi haber veren görsel sinyali gizleyebilir."
      ],
      [
        "Why can a wrong arrow slow detection? Attention must disengage from the cued location and move again.",
        "Yanlış ok algılamayı neden yavaşlatır? Dikkatin gösterilen yerden ayrılıp yeniden yönelmesi gerekir."
      ],
      [
        "Why is naming the ink of a conflicting colour word slow? Automatic word reading competes with colour naming.",
        "Farklı renkte yazılmış renk adının mürekkebini söylemek neden yavaştır? Otomatik okuma renk adlandırmayla yarışır."
      ],
      [
        "Two targets flash in quick succession. Which might be missed? Processing the first can briefly reduce detection of the second.",
        "İki hedef art arda belirdi. Hangisi kaçabilir? İlkini işlemek kısa süreliğine ikincinin fark edilmesini zorlaştırabilir."
      ],
      [
        "Why separate reading from message checking? Batching messages reduces repeated switches back into the argument.",
        "Okumayı mesaj kontrolünden neden ayırmalı? Mesajları topluca kontrol etmek metne tekrar tekrar dönme ihtiyacını azaltır."
      ],
      [
        "Can faster search mean worse attention? A reader might respond sooner by accepting more false alarms.",
        "Daha hızlı arama daha kötü dikkat anlamına gelebilir mi? Kişi daha çok yanlış alarmı göze alarak erken yanıt verebilir."
      ],
      [
        "How would you measure the cost of interruptions? Compare matched tasks with and without interruptions, including errors and resumption time.",
        "Kesintilerin maliyeti nasıl ölçülür? Eşdeğer işleri kesintili ve kesintisiz karşılaştır, hata ve dönüş süresini ölç."
      ],
      [
        "What control belongs in a cue experiment? A neutral cue helps separate the benefit of a correct hint from the cost of an incorrect one.",
        "İpucu deneyinde hangi kontrol gerekir? Nötr ipucu doğru yönlendirmenin yararını yanlış yönlendirmenin maliyetinden ayırır."
      ],
      [
        "Does fixation prove comprehension? Eyes can stay on a line while thoughts drift elsewhere.",
        "Bakışın sabit olması anlamayı kanıtlar mı? Düşünce başka yerdeyken gözler satırda kalabilir."
      ],
      [
        "What might a miss on a very rare target reflect? A tendency to answer absent can contribute alongside detection difficulty.",
        "Çok seyrek bir hedefi kaçırmak neyi gösterebilir? Algılama güçlüğüne ek olarak yok deme eğilimi de rol oynayabilir."
      ],
      [
        "Why test a familiar skill under a new rule? Automatic responses may interfere when the mapping changes.",
        "Tanıdık beceri neden yeni kuralla sınanır? Eşleşme değişince otomatik yanıtlar engel olabilir."
      ],
      [
        "Does practice on one search task transfer to reading? Only a separate reading test can establish that transfer.",
        "Arama görevindeki alıştırma okumaya aktarılır mı? Aktarımı göstermek için ayrı bir okuma testi gerekir."
      ],
      [
        "How can you distinguish a lapse from a hard passage? Compare repeated samples of similar difficulty and mark where your thoughts wandered.",
        "Dikkat kaymasını zor metinden nasıl ayırırsın? Benzer zorluktaki örnekleri karşılaştır ve düşüncenin dağıldığı yeri işaretle."
      ],
      [
        "What could make a narrow reading guide unhelpful? It may hide context needed to compare distant clauses.",
        "Dar bir okuma kılavuzu ne zaman yararsız olabilir? Uzak cümlecikleri karşılaştırmak için gereken bağlamı gizleyebilir."
      ],
      [
        "How would you test whether Focus helps you? Alternate comparable new texts with the guide on and off. Compare recall as well as pace.",
        "Odak modunun yararını nasıl sınarsın? Benzer yeni metinlerde kılavuzu sırayla açıp kapat. Hızla birlikte hatırlamayı karşılaştır."
      ]
    ]
  },
  {
    "id": "economy",
    "cases": [
      [
        "A bakery has one oven. It can bake 12 loaves or 18 pies in an hour. What does an extra batch of pies cost in loaves?",
        "Bir fırıncı tek fırınında saatte 12 ekmek veya 18 turta yapabiliyor. Bir parti daha turta yapmanın ekmek cinsinden maliyeti nedir?"
      ],
      [
        "Flour gets more expensive while a festival brings new customers. Draw the two changes separately. Which effect on quantity is ambiguous?",
        "Un pahalanırken bir festival yeni müşteriler getiriyor. İki değişimi ayrı ayrı çiz. Satılan miktarın yönü neden belirsiz?"
      ],
      [
        "Sales rise after the bakery borrows to buy a second oven. Which costs and alternative explanations would you check before judging the decision?",
        "Fırıncı borç alıp ikinci fırını satın aldıktan sonra satışlar artıyor. Kararı değerlendirmeden önce hangi maliyetlere ve başka hangi açıklamalara bakarsın?"
      ]
    ],
    "en": "Economics and financial markets",
    "tr": "Ekonomi ve finans piyasaları",
    "icon": "chart",
    "refs": [
      "scarce",
      "supply",
      "markets",
      "assets"
    ],
    "lessons": [
      [
        "Why does a free seat have a cost? Using it can displace another passenger. A price of zero can hide scarcity.",
        "Ücretsiz koltuğun neden maliyeti var? Başkası o koltuğa oturamaz. Sıfır fiyat kıtlığı gizleyebilir."
      ],
      [
        "What is the opportunity cost of an evening class? The value of the best alternative use of that time.",
        "Akşam dersinin fırsat maliyeti nedir? O zamanın vazgeçilen en iyi kullanımının değeri."
      ],
      [
        "What does a marginal decision compare? The extra benefit and cost of one additional unit.",
        "Marjinal karar neyi karşılaştırır? Bir birim daha eklemenin yararıyla maliyetini."
      ],
      [
        "What does a demand curve hold fixed? Other influences such as income stay constant while the price changes.",
        "Talep eğrisi neyi sabit tutar? Fiyat değişirken gelir gibi diğer etkenler sabit kalır."
      ],
      [
        "What can shift supply? Lower input costs may let sellers offer more at each price.",
        "Arzı ne kaydırabilir? Girdi maliyetleri düşünce satıcılar her fiyatta daha fazla sunabilir."
      ],
      [
        "When is a market in equilibrium? Quantity offered equals quantity demanded at the prevailing price.",
        "Piyasa ne zaman dengededir? Geçerli fiyatta arz edilen miktar talep edilene eşit olduğunda."
      ],
      [
        "What does a bond represent? A borrower promises payments under specified terms.",
        "Tahvil neyi temsil eder? Borçlu belirli koşullarda ödeme sözü verir."
      ],
      [
        "What does an ordinary share represent? An ownership interest with a residual claim on the firm.",
        "Adi hisse neyi temsil eder? Şirketin yükümlülükleri sonrasında kalan değerde ortaklık payını."
      ],
      [
        "What is liquidity? The ease of selling quickly without a large price concession.",
        "Likidite nedir? Büyük bir fiyat indirimi olmadan hızla satabilme kolaylığı."
      ],
      [
        "What does a price index track? Changes in the cost of a defined basket over time.",
        "Fiyat endeksi neyi izler? Belirli bir sepetin maliyetinin zamanla değişimini."
      ],
      [
        "A stall earned 90 and spent 65. What could the 25 omit? The owner's unpaid time may have another valuable use.",
        "Tezgâh 90 kazandı, 65 harcadı. Kalan 25 neyi atlayabilir? Sahibinin ücretsiz emeğinin başka bir değeri olabilir."
      ],
      [
        "Why run a nearly empty late ferry? Extra fares may cover the additional trip costs even if average costs are higher.",
        "Geç saatte boş sayılan vapur neden çalışabilir? Ek gelir, ortalama maliyet yüksek olsa da ek sefer maliyetini karşılayabilir."
      ],
      [
        "Rent rises and fewer rooms are rented. Has demand shifted? A movement along a demand curve could explain the quantity change.",
        "Kira arttı, tutulan oda azaldı. Talep kaydı mı? Talep eğrisi üzerinde hareket de miktar değişimini açıklayabilir."
      ],
      [
        "A frost destroys fruit. Which curve moves first? Available supply falls at each price, other things equal.",
        "Don meyveyi yok etti. Önce hangi eğri kayar? Diğer koşullar sabitken her fiyatta arz azalır."
      ],
      [
        "A fixed ticket price leaves a queue. What might the queue signal? More people want tickets than the available supply at that price.",
        "Sabit bilet fiyatında kuyruk ne gösterebilir? O fiyatta bilet isteyenlerin sayısı mevcut bileti aşıyor olabilir."
      ],
      [
        "Why might a shop borrow in spring? It pays for stock before summer sales bring in cash.",
        "Dükkân baharda neden borçlanabilir? Yaz satışları para getirmeden önce stok alır."
      ],
      [
        "A lender receives 105 after lending 100 for a year. What is the simple rate? Five divided by one hundred gives 5%.",
        "Bir yılda verilen 100 yerine 105 dönüyor. Basit faiz oranı nedir? Beşin yüze bölümü yüzde beştir."
      ],
      [
        "What happens to 100 after two periods at 10% compounded? It becomes 121 because the second gain includes a return on the first.",
        "100 birim iki dönem yüzde 10 bileşik artarsa ne olur? İlk kazanç da getiri sağladığı için 121 olur."
      ],
      [
        "Income and all prices double together. What changes in buying power? The same basket is affordable if everything else stays equal.",
        "Gelir ve tüm fiyatlar ikiye katlanırsa alım gücü nasıl değişir? Diğer koşullar aynıysa aynı sepet alınabilir."
      ],
      [
        "A firm sells new shares. Who receives the funds? The issuer receives proceeds. Later trades usually pay the selling investor.",
        "Şirket yeni hisse satıyor. Para kime gider? Gelir ihraççıya gider. Sonraki işlemlerde parayı genellikle satan yatırımcı alır."
      ],
      [
        "Why can an old fixed payment fall in value when rates rise? A smaller sum today can now grow into the same future payment.",
        "Faiz yükselince sabit ödemenin bugünkü değeri neden düşebilir? Artık daha küçük bir tutar gelecekte aynı ödemeye ulaşabilir."
      ],
      [
        "Is a high promised yield a guaranteed gain? Missed payments can leave the realised return far below the promise.",
        "Yüksek getiri vaadi kazancı garantiler mi? Aksayan ödemeler gerçekleşen getiriyi çok düşürebilir."
      ],
      [
        "How can two profitable firms have different prices? Expected future cash flows, timing and uncertainty can differ.",
        "Kâr eden iki şirketin değerleri neden farklı olabilir? Gelecekteki nakit akışı, zamanlama ve belirsizlik farklı olabilir."
      ],
      [
        "Can many holdings share one risk? Ten seaside shops may all depend on the same tourist season.",
        "Çok sayıda varlık tek bir risk taşıyabilir mi? On sahil dükkânı aynı turizm sezonuna bağlı olabilir."
      ],
      [
        "Why can a last trade mislead a large seller? Few buyers may be willing to take the entire quantity at that price.",
        "Son işlem büyük satıcıyı neden yanıltabilir? Tüm miktarı o fiyattan alacak az sayıda alıcı olabilir."
      ],
      [
        "A workshop owes 80 against assets of 100. What does a fall to 90 do to equity? It halves equity from 20 to 10 if debt stays fixed.",
        "100 varlığa karşı 80 borç var. Varlık 90 olursa özkaynak ne olur? Borç sabitse 20’den 10’a inerek yarıya düşer."
      ],
      [
        "Can a solvent business miss a payment? Assets can exceed debts while cash arrives too late.",
        "Varlıkları borçlarını aşan işletme ödemeyi kaçırabilir mi? Nakit gereken tarihten sonra gelebilir."
      ],
      [
        "A price rises as sales grow. Has the supply law failed? A demand increase can move the market along the supply curve.",
        "Satış ve fiyat birlikte artarsa arz yasası bozulur mu? Talep artışı piyasayı arz eğrisi boyunca taşıyabilir."
      ],
      [
        "Why compare returns over equal intervals? Gains over one month and three years imply different rates of change.",
        "Getiriler neden eşit sürelerde karşılaştırılır? Bir ay ve üç yıldaki kazançlar farklı değişim hızlarına işaret eder."
      ],
      [
        "Can a higher market price prove a project benefits everyone? Prices may leave out effects such as noise borne by neighbours.",
        "Yüksek piyasa fiyatı projenin herkese yararını kanıtlar mı? Komşuların katlandığı gürültü gibi etkiler fiyata girmeyebilir."
      ]
    ]
  },
  {
    "id": "reason",
    "cases": [
      [
        "“Our busiest branch has a reading club, so every branch needs one.” Identify the conclusion and an assumption it depends on.",
        "“En kalabalık şubemizde kitap kulübü var, dolayısıyla her şubeye bir tane lazım.” Sonucu ve dayandığı bir varsayımı bul."
      ],
      [
        "Imagine that the busiest branch also stays open later. Write two explanations that fit the same observation.",
        "En yoğun şubenin diğerlerinden daha geç kapandığını düşün. Aynı gözlemle uyumlu iki açıklama yaz."
      ],
      [
        "Choose one piece of evidence that could change your mind about the club. Would it also change the mind of someone who disagrees?",
        "Kulüp hakkında fikrini değiştirebilecek bir kanıt seç. Sana karşı çıkan birinin de fikrini değiştirir miydi?"
      ]
    ],
    "en": "The art of critical thinking",
    "tr": "Eleştirel düşünme sanatı",
    "icon": "scale",
    "refs": [
      "arguments",
      "fallacies"
    ],
    "lessons": [
      [
        "What is a claim? A statement that can be evaluated as true or false.",
        "İddia nedir? Doğru ya da yanlış olarak değerlendirilebilen bir önermedir."
      ],
      [
        "What job does a premise do? It offers support for another claim.",
        "Öncül ne işe yarar? Başka bir iddiaya dayanak sağlar."
      ],
      [
        "How do you find the conclusion? Ask which claim the other statements are meant to support.",
        "Sonucu nasıl bulursun? Diğer önermelerin hangi iddiayı desteklediğini sor."
      ],
      [
        "Why define a key term? Readers can agree on words while using different meanings.",
        "Anahtar kavram neden tanımlanır? Okurlar aynı sözcükle farklı şeyler kastedebilir."
      ],
      [
        "What is a counterexample? A case that fits a rule’s conditions but breaks its prediction.",
        "Karşı örnek nedir? Kuralın koşullarını karşılayıp öngörüsüne uymayan durumdur."
      ],
      [
        "What does deductive validity guarantee? True premises cannot lead to a false conclusion through a valid deduction.",
        "Geçerli tümdengelim neyi garanti eder? Doğru öncüllerden yanlış sonuç çıkamaz."
      ],
      [
        "What makes a deductive argument sound? It has a valid structure and true premises.",
        "Tümdengelimsel bir argümanı sağlam yapan nedir? Geçerli biçim ve doğru öncüller."
      ],
      [
        "How does induction work? Observed cases support a broader conclusion that remains uncertain.",
        "Tümevarım nasıl işler? Gözlenen örnekler kesin olmayan daha genel bir sonucu destekler."
      ],
      [
        "What does an analogy rely on? Similarities relevant to the particular inference.",
        "Benzetmeye dayalı çıkarım neye dayanır? Çıkarımla ilgili benzerliklere."
      ],
      [
        "What is a hidden assumption? An unstated premise needed to bridge evidence and conclusion.",
        "Gizli varsayım nedir? Kanıtla sonucu bağlamak için gereken söylenmemiş öncüldür."
      ],
      [
        "All tickets are numbered. Is every numbered thing a ticket? A numbered locker is a counterexample.",
        "Tüm biletler numaralıysa her numaralı şey bilet mi? Numaralı dolap karşı örnektir."
      ],
      [
        "The pavement is wet. Must it have rained? A sprinkler offers a competing explanation.",
        "Kaldırım ıslaksa yağmur yağmış olmalı mı? Fıskiye başka bir açıklama sunar."
      ],
      [
        "If the lamp is on, the room is lit. The room is dark. What follows? Given that rule, the lamp is off.",
        "Lamba yanıyorsa oda aydınlıktır. Oda karanlık. Ne çıkar? Bu kurala göre lamba sönük."
      ],
      [
        "A café says everyone loves its tea. What would refute that? A single customer who dislikes it defeats the universal claim.",
        "Kafe çayı herkes seviyor diyor. Ne çürütür? Beğenmeyen tek bir müşteri evrensel iddiayı çürütür."
      ],
      [
        "Why question a poll taken at a fan club? Members may differ systematically from the intended population.",
        "Taraftar kulübündeki anket neden sorgulanır? Üyeler hedef kitleden sistemli biçimde farklı olabilir."
      ],
      [
        "The clock struck and the train arrived. Did the clock cause arrival? A common timetable could explain both events.",
        "Saat çaldı ve tren geldi. Gelişe saat mi yol açtı? İkisini ortak bir tarife açıklayabilir."
      ],
      [
        "A critic questions a plan. Why avoid attacking their manners? The criticism can be sound regardless of tone.",
        "Bir eleştirmenin üslubuna saldırmak neden yetersiz? Eleştiri kaba bir dille de sağlam olabilir."
      ],
      [
        "Must a museum close or double prices? Shorter hours provide a third possibility worth testing.",
        "Müze ya kapanmalı ya fiyatı ikiye mi katlamalı? Daha kısa açık kalmak araştırılacak üçüncü seçenektir."
      ],
      [
        "Why does a reliable tale need more than a reliable narrator? Even an honest witness can misperceive an event.",
        "Güvenilir anlatıcı neden tek başına yetmez? Dürüst bir tanık da olayı yanlış algılayabilir."
      ],
      [
        "Is a bestseller automatically accurate? Sales measure demand. Check the underlying evidence separately.",
        "Çok satan kitap mutlaka doğru mu? Satış talebi ölçer. Dayanakları ayrıca incele."
      ],
      [
        "A rule calls every dissenter confused. Can dissent test it? Treating disagreement as proof shields the rule from criticism.",
        "Kural her itiraz edeni şaşkın sayıyor. İtiraz onu sınayabilir mi? İtirazı kanıt saymak kuralı eleştiriden korur."
      ],
      [
        "How can a true conclusion rest on faulty reasoning? A lucky guess may land on truth even if its support fails.",
        "Doğru sonuç hatalı akıl yürütmeye dayanabilir mi? Dayanak zayıfken de şans eseri doğru tahmin yapılabilir."
      ],
      [
        "What weakens an expert appeal? Expertise in one field may not extend to the specific question.",
        "Uzmana başvuruyu ne zayıflatır? Uzmanlık belirli sorunun alanına uzanmayabilir."
      ],
      [
        "One writer cites three papers. Are there three independent tests? All three may analyse one dataset.",
        "Üç makale üç bağımsız sınama mıdır? Üçü de aynı veri kümesini inceleyebilir."
      ],
      [
        "A proposal requests a pilot. Is rejecting permanent adoption enough? The objection addresses a stronger claim than the proposal.",
        "Deneme önerisine kalıcı uygulamayı reddetmek yeter mi? İtiraz asıl öneriden daha güçlü bir iddiayı hedefler."
      ],
      [
        "How can a circular definition hide? Two unfamiliar terms can appear to explain each other without outside criteria.",
        "Döngüsel tanım nasıl gizlenir? İki yabancı terim dış ölçüt olmadan birbirini açıklıyor gibi görünebilir."
      ],
      [
        "What distinguishes a necessary entry condition from a sufficient one? A ticket may be required while an ID is also needed.",
        "Gerekli giriş koşulu yeterli koşuldan nasıl ayrılır? Bilet zorunlu olabilir ama ayrıca kimlik gerekebilir."
      ],
      [
        "Is an absence of evidence informative? A missing trace matters more when a reliable search should have found it.",
        "Kanıt yokluğu bilgi verir mi? Güvenilir bir aramanın bulması gereken iz yoksa bu anlamlıdır."
      ],
      [
        "How could you compare two explanations? Look for an observation they predict differently and check it.",
        "İki açıklamayı nasıl karşılaştırırsın? Farklı öngördükleri bir gözlem bul ve kontrol et."
      ],
      [
        "What makes a revision intellectually honest? State which evidence changed your judgement and what remains unresolved.",
        "Dürüst bir fikir değişikliği nasıl anlatılır? Yargını değiştiren kanıtı ve çözümsüz kalan noktaları belirt."
      ]
    ]
  },
  {
    "id": "mind",
    "cases": [
      [
        "Two people agree a tile is blue. What can each describe publicly, and what part of seeing it can only be reported by that person?",
        "İki kişi bir çininin mavi olduğunda anlaşıyor. Hangisini herkes tarif edebilir, hangisini yalnızca o rengi gören kişi kendi deneyimi olarak anlatabilir?"
      ],
      [
        "A camera sorts the same tiles by colour. Does matching the human labels settle whether it experiences blue? State the premise behind your answer.",
        "Bir kamera aynı çinileri renge göre ayırıyor. İnsanlarla aynı adları seçmesi maviyi deneyimleyip deneyimlemediğini çözer mi? Yanıtının dayandığı öncülü belirt."
      ],
      [
        "Two theories predict identical reports about the tiles. Propose a case where their predictions might differ, or explain why no case would do.",
        "İki kuram çinilerle ilgili aynı anlatımları öngörüyor. Öngörülerinin ayrışabileceği bir durum öner veya bunun neden mümkün olmadığını açıkla."
      ]
    ],
    "en": "Philosophy of consciousness",
    "tr": "Bilinç felsefesi",
    "icon": "feather",
    "refs": [
      "conscious",
      "qualia",
      "neural"
    ],
    "lessons": [
      [
        "What is a first-person account? It describes experience from the subject’s own perspective.",
        "Birinci şahıs anlatımı nedir? Deneyimi yaşayanın kendi bakışından betimler."
      ],
      [
        "What is phenomenal consciousness? Philosophers use it for what an experience feels like from within.",
        "Fenomenal bilinç nedir? Filozoflar bu kavramla deneyimin içeriden nasıl hissedildiğini anlatır."
      ],
      [
        "What is access consciousness? Information is available for uses such as reasoning and deliberate action.",
        "Erişim bilinci nedir? Bilginin akıl yürütme ve bilinçli eylem için kullanılabilir olmasıdır."
      ],
      [
        "What is a quale? A term for a felt quality such as the particular taste of a pear.",
        "Quale ne demektir? Armudun kendine özgü tadı gibi yaşanan bir nitelik için kullanılan terimdir."
      ],
      [
        "What does intentionality mean in philosophy? A thought can be about something, even a fictional place.",
        "Felsefede yönelimsellik nedir? Düşünce hayalî bir yer bile olsa bir şey hakkında olabilir."
      ],
      [
        "What does introspection examine? One’s own mental states, such as a present doubt.",
        "İçebakış neyi inceler? Kişinin o anki kuşkusu gibi kendi zihinsel durumlarını."
      ],
      [
        "What is a neural correlate of experience? A pattern of neural activity associated with a particular conscious state.",
        "Deneyimin sinirsel bağıntısı nedir? Belirli bir bilinç durumuyla ilişkili sinirsel etkinlik örüntüsüdür."
      ],
      [
        "What does physicalism propose? Broadly, mental facts depend entirely on the physical world.",
        "Fizikselcilik ne önerir? Genel olarak zihinsel olguların bütünüyle fiziksel dünyaya dayandığını."
      ],
      [
        "What is substance dualism? The view that mind and matter are distinct kinds of substance.",
        "Töz ikiciliği nedir? Zihin ve maddenin farklı türde tözler olduğu görüşüdür."
      ],
      [
        "What does functionalism emphasise? The role a mental state plays among inputs, other states and behaviour.",
        "İşlevselcilik neyi vurgular? Zihinsel durumun girdiler, diğer durumlar ve davranış arasındaki rolünü."
      ],
      [
        "Two people call a tile red. Do they feel the same red? The shared label alone cannot settle that question.",
        "İki kişi bir karoya kırmızı diyor. Aynı kırmızıyı mı yaşıyorlar? Ortak ad tek başına bunu çözmez."
      ],
      [
        "Why imagine a colour scientist raised in monochrome? The story asks if physical knowledge captures what seeing colour is like.",
        "Renksiz bir ortamda büyüyen renk bilimcisi neden hayal edilir? Fiziksel bilginin renk görme deneyimini kapsayıp kapsamadığını sınamak için."
      ],
      [
        "What might the scientist gain at first sight of red? Some say a new fact, others a new ability or acquaintance.",
        "Bilimci ilk kez kırmızı görünce ne kazanabilir? Kimine göre yeni olgu, kimine göre yeni beceri veya tanışıklık."
      ],
      [
        "Can a dream have vivid contents without an external scene? A dream landscape illustrates how experience and surroundings can diverge.",
        "Dışarıda karşılığı olmadan düş canlı olabilir mi? Düşteki manzara deneyimin çevreden ayrılabileceğini gösterir."
      ],
      [
        "Why distinguish wakefulness from awareness of a tune? One describes a general state, the other a particular content.",
        "Uyanıklığı ezginin farkında olmaktan neden ayırmalı? Biri genel durumu, diğeri belirli içeriği anlatır."
      ],
      [
        "A listener notices a hum only when it stops. Was it conscious before? Retrospective reports may not distinguish prior awareness from later inference.",
        "Dinleyici uğultuyu kesilince fark etti. Önce de bilincinde miydi? Geriye dönük anlatım önceki farkındalıkla sonradan çıkarımı ayıramayabilir."
      ],
      [
        "Could the same role be realised in different materials? Functionalists allow that possibility if relevant causal relations are preserved.",
        "Aynı rol farklı maddelerde gerçekleşebilir mi? İşlevselciler ilgili nedensel ilişkiler korunursa bunu mümkün görür."
      ],
      [
        "A camera detects blue. Does detection imply experience? Classification establishes a capacity, leaving subjective experience open.",
        "Kamera maviyi algılıyor. Bu deneyimi gerektirir mi? Sınıflandırma bir yetiyi gösterir, öznel deneyim sorusu açık kalır."
      ],
      [
        "A person says they are certain. What is directly reported? A feeling of confidence, which can accompany a mistaken answer.",
        "Bir kişi emin olduğunu söylüyor. Doğrudan aktarılan nedir? Yanlış yanıta da eşlik edebilen güven duygusu."
      ],
      [
        "What does a mirror test require beyond self-awareness? Vision, movement and motivation can influence the observed response.",
        "Ayna testi öz farkındalık dışında ne gerektirir? Görme, hareket ve güdü gözlenen yanıtı etkileyebilir."
      ],
      [
        "Why compare identical images with different percepts? Keeping input fixed helps isolate changes associated with experience.",
        "Aynı görüntünün farklı algılarını neden karşılaştırmalı? Girdiyi sabit tutmak deneyimle ilişkili değişimi ayırmaya yardım eder."
      ],
      [
        "Why might a brain signal reflect reporting? Pressing a button adds decision and movement processes to the experiment.",
        "Beyin sinyali neden bildirme eylemini yansıtabilir? Düğmeye basmak deneye karar ve hareket süreçleri ekler."
      ],
      [
        "Can removing a report solve every measurement problem? Indirect measures still require assumptions about what they track.",
        "Sözlü bildirimi kaldırmak her ölçüm sorununu çözer mi? Dolaylı ölçüler de neyi izlediklerine dair varsayımlar gerektirir."
      ],
      [
        "What is the explanatory gap? Some philosophers see a missing step between describing a mechanism and explaining how it feels.",
        "Açıklama boşluğu nedir? Bazı filozoflar mekanizmayı betimlemekle nasıl hissedildiğini açıklamak arasında eksik adım görür."
      ],
      [
        "Why ask what being a bat is like? An unfamiliar sensory world tests the limits of imagining another perspective.",
        "Yarasa olmanın nasıl olduğu neden sorulur? Yabancı bir duyu dünyası başka bir bakışı hayal etmenin sınırlarını sınar."
      ],
      [
        "What is the inverted spectrum puzzle? It asks whether different colour experiences could support identical outward judgements.",
        "Ters renk tayfı bilmecesi nedir? Farklı renk deneyimlerinin dışarıdan aynı görünen yargıları destekleyip destekleyemeyeceğini sorar."
      ],
      [
        "Why is conceivability disputed as proof? Imagining a scenario may overlook hidden contradictions or necessary connections.",
        "Tasarlanabilirlik neden tartışmalı bir kanıttır? Bir senaryoyu hayal ederken gizli çelişkiler veya zorunlu bağlar gözden kaçabilir."
      ],
      [
        "What challenge faces a theory of separate interacting substances? It must explain how a mental event can influence bodily motion.",
        "Etkileşen ayrı tözler kuramını hangi güçlük bekler? Zihinsel olayın bedensel hareketi nasıl etkilediğini açıklamalıdır."
      ],
      [
        "Does a neural correlation establish identity? Distinct theories can predict the same association for different reasons.",
        "Sinirsel bağıntı özdeşliği gösterir mi? Farklı kuramlar aynı ilişkiyi farklı nedenlerle öngörebilir."
      ],
      [
        "How can two theories of awareness face a useful test? Specify conditions where they predict different reports or behaviour before collecting data.",
        "İki farkındalık kuramı nasıl verimli sınanır? Veri toplamadan önce farklı bildirim veya davranış öngördükleri koşulları belirle."
      ]
    ]
  },
  {
    "id": "systems",
    "cases": [
      [
        "A public library has 80 unprocessed returns. Six more arrive each hour and ten are shelved. Which numbers are flows?",
        "Bir kütüphanede rafa dönmeyi bekleyen 80 kitap var. Saatte altı kitap iade ediliyor, on kitap rafa yerleştiriliyor. Hangi sayılar akışı gösteriyor?"
      ],
      [
        "Shelving speeds up, but readers now wait longer at the desk. Trace how moving one staff member could shift the queue.",
        "Kitaplar daha hızlı yerleştiriliyor ama okurlar bankoda daha uzun bekliyor. Bir çalışanın görevini değiştirmenin sırayı nasıl etkileyebileceğini izle."
      ],
      [
        "A self-service desk shortens one queue and creates another. Which waiting times and delays would you track before expanding it?",
        "Otomatik işlem noktası bir sırayı kısaltıp başka bir sıra oluşturuyor. Uygulamayı yaygınlaştırmadan önce hangi bekleme sürelerini ve gecikmeleri izlersin?"
      ]
    ],
    "en": "Systems thinking",
    "tr": "Sistem düşüncesi",
    "icon": "map",
    "refs": [
      "meadows"
    ],
    "lessons": [
      [
        "What is a stock? An amount accumulated at one time, such as books on a shelf.",
        "Stok nedir? Raftaki kitaplar gibi belirli bir anda birikmiş miktardır."
      ],
      [
        "What is a flow? A quantity per unit of time, such as returns per day.",
        "Akış nedir? Günlük iade sayısı gibi zaman birimi başına miktardır."
      ],
      [
        "When does a stock rise? Total inflow must exceed total outflow over the interval.",
        "Stok ne zaman artar? İncelenen sürede toplam giriş toplam çıkışı aşarsa."
      ],
      [
        "Why draw a system boundary? It states which relationships are included and which influences come from outside.",
        "Neden sistem sınırı çizilir? Hangi ilişkilerin içeride, hangi etkilerin dışarıda kaldığını belirtir."
      ],
      [
        "What closes a feedback loop? A change travels through a chain and influences its own starting point.",
        "Geri besleme döngüsü nasıl kapanır? Değişim bir zincir boyunca ilerleyip başlangıç noktasını etkiler."
      ],
      [
        "What makes a loop reinforcing? Its response amplifies the original change, including a decrease.",
        "Döngüyü pekiştirici yapan nedir? Azalma dâhil başlangıçtaki değişimi büyütmesi."
      ],
      [
        "What makes a loop balancing? Its response opposes a deviation from a target.",
        "Dengeleyici döngü nasıl işler? Hedeften sapmaya karşı yönde tepki verir."
      ],
      [
        "What does a delay separate? A decision and the appearance of its consequences.",
        "Gecikme neyi ayırır? Kararla sonuçlarının görünür hâle gelmesini."
      ],
      [
        "What is a buffer? A reserve that absorbs fluctuations between incoming and outgoing flows.",
        "Tampon nedir? Giriş ve çıkıştaki dalgalanmaları karşılayan yedek miktardır."
      ],
      [
        "What is a leverage point? A place where changing one relationship can strongly affect system behaviour.",
        "Kaldıraç noktası nedir? Bir ilişkiyi değiştirmenin sistem davranışını güçlü biçimde etkileyebildiği yerdir."
      ],
      [
        "Twelve readers join and five leave today. How does membership change? It grows by seven if there are no other flows.",
        "Bugün on iki okur katıldı, beşi ayrıldı. Üyelik nasıl değişir? Başka akış yoksa yedi artar."
      ],
      [
        "Fewer requests arrive yet the queue grows. How? Completion fell even further below arrivals.",
        "İstekler azalırken sıra nasıl uzar? Tamamlanan iş sayısı gelenlerin daha da altında kalır."
      ],
      [
        "Why does an overcorrected shower alternate hot and cold? Repeated adjustments arrive before the previous change is felt.",
        "Duş neden bir sıcak bir soğuk olur? Önceki değişim hissedilmeden yeni ayarlar yapılır."
      ],
      [
        "How can a waiting list feed itself? Fear of delay can lead to duplicate requests that add more work.",
        "Bekleme listesi kendini nasıl büyütebilir? Gecikme korkusu işi artıran mükerrer başvurulara yol açabilir."
      ],
      [
        "Why does a thermostat need a sensor? The controller needs feedback about the gap between target and actual temperature.",
        "Termostat neden algılayıcı ister? Denetleyici hedef ile gerçek sıcaklık arasındaki farkı bilmelidir."
      ],
      [
        "What happens when only the fastest desk speeds up? Output may stay unchanged if a slower desk limits completion.",
        "Yalnızca en hızlı masa hızlanırsa ne olur? Daha yavaş masa işi sınırlıyorsa toplam çıktı değişmeyebilir."
      ],
      [
        "Why display available seats at the entrance? Timely information lets visitors redirect themselves before joining a long queue.",
        "Girişte boş koltuklar neden gösterilir? Güncel bilgi ziyaretçinin uzun sıraya girmeden yön değiştirmesini sağlar."
      ],
      [
        "Can a spare room improve reliability? It can absorb a temporary surge even when empty on ordinary days.",
        "Yedek oda güvenilirliği artırır mı? Normalde boş kalsa bile geçici yoğunluğu karşılayabilir."
      ],
      [
        "Why count unresolved cases after rewarding fast closures? The rule may encourage early closure and repeat requests.",
        "Hızlı kapatmayı ödüllendirince çözülmemiş işleri neden saymalı? Kural erken kapatmayı ve tekrar başvuruyu artırabilir."
      ],
      [
        "How might a shared garden replenish itself? Harvested seeds become inputs for the next season.",
        "Ortak bahçe kendini nasıl yenileyebilir? Toplanan tohumlar sonraki mevsimin girdisi olur."
      ],
      [
        "Why can a growing team initially slow down? Teaching newcomers temporarily draws time from experienced members.",
        "Büyüyen ekip başlangıçta neden yavaşlayabilir? Yeni gelenlere öğretmek deneyimlilerin zamanını alır."
      ],
      [
        "Can a stable level hide rapid change? Equal large flows can replace most contents while the total stays constant.",
        "Sabit düzey hızlı değişimi gizler mi? Büyük ve eşit akışlar toplam sabitken içeriğin çoğunu yenileyebilir."
      ],
      [
        "Why track the age of a backlog? A steady count may conceal a few requests that never move.",
        "Bekleyen işlerin yaşı neden izlenir? Sabit sayı hiç ilerlemeyen birkaç isteği gizleyebilir."
      ],
      [
        "How could local efficiency harm the whole? Sending full batches saves one desk time but can leave another waiting.",
        "Yerel verimlilik bütüne nasıl zarar verir? Toplu gönderim bir masaya zaman kazandırırken diğerini bekletebilir."
      ],
      [
        "When does a short fix weaken a lasting remedy? Repeated relief may divert resources from removing the cause.",
        "Kısa çözüm kalıcı çareyi ne zaman zayıflatır? Geçici rahatlama kaynakları nedeni ortadan kaldırmaktan uzaklaştırabilir."
      ],
      [
        "Why distinguish a target from a rule? A target specifies success. A rule governs which actions are allowed.",
        "Hedefle kural neden ayrılır? Hedef başarıyı tanımlar. Kural hangi eylemlere izin verildiğini belirler."
      ],
      [
        "How could changing the goal alter a transport plan? Measuring access to jobs can favour shorter trips over faster vehicles.",
        "Hedef değişikliği ulaşım planını nasıl etkiler? İşe erişimi ölçmek hızlı araçlar yerine kısa yolculukları öne çıkarabilir."
      ],
      [
        "What if two balancing loops pursue different targets? Their actions may counteract each other and waste effort.",
        "İki dengeleyici döngü farklı hedefler izlerse ne olur? Eylemleri birbirini etkisizleştirip emek kaybettirebilir."
      ],
      [
        "Why test a model against a surprising episode? A failure to reproduce it can expose a missing link or delay.",
        "Model şaşırtıcı bir olayla neden sınanır? Olayı üretememesi eksik bağ veya gecikmeyi ortaya çıkarabilir."
      ],
      [
        "How would you evaluate a new system rule? Track intended outcomes, displaced costs and delayed effects across the boundary.",
        "Yeni sistem kuralı nasıl değerlendirilir? Hedeflenen sonuçları, aktarılan maliyetleri ve sınır ötesindeki gecikmeli etkileri izle."
      ]
    ]
  },
  {
    "id": "bias",
    "cases": [
      [
        "A panel sees one candidate’s glowing reference before reading any work samples. Which early impression might colour later judgments?",
        "Bir kurul iş örneklerini okumadan önce adaylardan biri için yazılmış övgü dolu referansı görüyor. Hangi ilk izlenim sonraki kararları etkileyebilir?"
      ],
      [
        "Design a review order that lets each member record an independent view before hearing the group.",
        "Her üyenin grubu dinlemeden önce kendi değerlendirmesini kaydetmesini sağlayan bir inceleme sırası tasarla."
      ],
      [
        "The chosen candidate excels. Does that establish that the process was fair? Name evidence that would let you evaluate it independently.",
        "Seçilen aday çok başarılı oluyor. Bu, sürecin adil olduğunu gösterir mi? Süreci sonuçtan bağımsız değerlendirmeni sağlayacak bir kanıt söyle."
      ]
    ],
    "en": "Cognitive biases",
    "tr": "Bilişsel yanlılıklar",
    "icon": "target",
    "refs": [
      "bias",
      "judgement"
    ],
    "lessons": [
      [
        "What is a heuristic? A shortcut that simplifies a judgement and sometimes introduces systematic error.",
        "Sezgisel kestirme nedir? Yargıyı kolaylaştıran ve bazen sistemli hataya yol açan kısa yol."
      ],
      [
        "What distinguishes bias from random noise? Bias tends in a direction. Random errors can scatter both ways.",
        "Yanlılığı rastgele hatadan ne ayırır? Yanlılık bir yöne eğilimlidir. Rastgele hatalar iki yana dağılabilir."
      ],
      [
        "What is an anchor? An initial reference that can pull a later estimate toward it.",
        "Çapa nedir? Sonraki tahmini kendine çekebilen başlangıç referansıdır."
      ],
      [
        "Why can vivid events feel common? Ease of recall may stand in for actual frequency.",
        "Canlı olaylar neden sıkmış gibi gelir? Kolay hatırlama gerçek sıklığın yerine geçebilir."
      ],
      [
        "What is confirmation bias? Seeking or interpreting evidence to favour an existing belief.",
        "Doğrulama yanlılığı nedir? Kanıtı mevcut inancı destekleyecek biçimde aramak veya yorumlamaktır."
      ],
      [
        "What does a base rate describe? How common an event is in a relevant reference group.",
        "Taban oranı ne anlatır? Bir olayın ilgili karşılaştırma grubundaki sıklığını."
      ],
      [
        "What is framing? Different presentations of equivalent information can influence choices.",
        "Çerçeveleme nedir? Eşdeğer bilginin farklı sunumları seçimleri etkileyebilir."
      ],
      [
        "What is hindsight bias? An outcome can seem more predictable once you know it.",
        "Geri görüş yanlılığı nedir? Sonucu öğrenince önceden daha kolay tahmin edilebilir sanmaktır."
      ],
      [
        "What is overconfidence in forecasting? Stated certainty exceeds the observed success rate over many comparable predictions.",
        "Tahminde aşırı güven nedir? Belirtilen kesinliğin çok sayıda benzer tahmindeki başarı oranını aşmasıdır."
      ],
      [
        "What is a sunk cost? A past expense that no current choice can recover.",
        "Batık maliyet nedir? Bugünkü hiçbir seçimin geri getiremeyeceği geçmiş harcamadır."
      ],
      [
        "An arbitrary wheel shows 80. Why estimate before spinning? It limits the influence of an irrelevant number.",
        "Rastgele çark 80 gösteriyor. Neden önce tahmin etmeli? İlgisiz bir sayının etkisini sınırlar."
      ],
      [
        "A dramatic delay dominates your commute story. What would you count? Record punctual and delayed trips over the same period.",
        "Çarpıcı gecikme yolculuk anına hâkim. Neyi sayarsın? Aynı sürede zamanında ve geç varılan yolculukları kaydet."
      ],
      [
        "Your theory says all swans are white. Which search is informative? Seek places likely to contain a different colour.",
        "Kuramına göre tüm kuğular beyaz. Nerede aramak öğretici? Farklı renk bulma olasılığı yüksek yerlerde."
      ],
      [
        "A quiet reader seems like a librarian. What is missing? The relative number of librarians and other workers in the sample.",
        "Sessiz okur kütüphaneciye benziyor. Ne eksik? Örneklemde kütüphanecilerle diğer çalışanların göreli sayıları."
      ],
      [
        "Is 90% on time different from 10% late? They coincide when every arrival is counted in exactly one category.",
        "Yüzde 90 zamanında ile yüzde 10 geç farklı mı? Her varış yalnız bir sınıfa giriyorsa eşdeğerdir."
      ],
      [
        "Why save a prediction before a match? A dated record resists later edits to memory.",
        "Maçtan önce tahmin neden kaydedilir? Tarihli kayıt sonradan değişen belleğe karşı dayanak olur."
      ],
      [
        "You dislike a prepaid concert. Should the ticket price decide whether you stay? Compare the remaining music with other uses of your evening.",
        "Bileti ödenmiş konseri sevmedin. Kalma kararını bilet fiyatı mı belirlemeli? Kalan müziği akşamın diğer seçenekleriyle karşılaştır."
      ],
      [
        "Every visible shop survived. Which stories are missing? Shops that closed before your survey cannot appear in it.",
        "Gördüğün her dükkân ayakta. Hangi öyküler eksik? Araştırmadan önce kapanan dükkânlar görünmez."
      ],
      [
        "An elegant speaker seems reliable. What could you check separately? Verify the claims without relying on delivery style.",
        "Etkileyici konuşmacı güvenilir görünüyor. Neyi ayrıca sınarsın? Sunum tarzından bağımsız olarak iddiaları doğrula."
      ],
      [
        "Everyone accepts a preset option. How can you test preference? Change the default for a comparable group and observe choices.",
        "Herkes varsayılan seçeneği kabul etti. Tercihi nasıl sınarsın? Benzer grupta varsayılanı değiştir ve seçimleri izle."
      ],
      [
        "When does familiarity become misleading? Repeated claims can feel credible even when repetition adds no evidence.",
        "Aşinalık ne zaman yanıltır? Tekrar yeni kanıt sunmasa da iddia inandırıcı gelebilir."
      ],
      [
        "Can a shortcut outperform lengthy analysis? In a stable setting a reliable cue may be enough. Test it against alternatives.",
        "Kestirme uzun analizden iyi olabilir mi? Kararlı ortamda güvenilir bir ipucu yetebilir. Alternatiflerle karşılaştır."
      ],
      [
        "Why hide previous scores from a new judge? Independent scoring reduces the chance of inheriting an earlier anchor.",
        "Önceki puanlar yeni hakemden neden gizlenir? Bağımsız puanlama eski çapanın aktarılmasını azaltır."
      ],
      [
        "Does disagreement establish the other person’s bias? Different evidence or priorities can produce reasonable disagreement.",
        "Fikir ayrılığı karşı tarafın yanlılığını kanıtlar mı? Farklı kanıtlar veya öncelikler makul ayrılıklar yaratabilir."
      ],
      [
        "Why list failures beside success stories? Both counts are needed to estimate the chance of success.",
        "Başarı öykülerinin yanına başarısızlıklar neden yazılır? Başarı olasılığını hesaplamak için iki sayı da gerekir."
      ],
      [
        "Is every price comparison anchoring? A genuine market comparison can supply useful information. Test irrelevant starting numbers separately.",
        "Her fiyat karşılaştırması çapalama mı? Gerçek piyasa karşılaştırması bilgi sunabilir. İlgisiz başlangıç sayılarını ayrıca sına."
      ],
      [
        "Why seek an alternative before gathering data? It suggests evidence that could distinguish competing accounts.",
        "Veri toplamadan önce neden alternatif aramalı? Rakip açıklamaları ayıracak kanıtı düşünmeyi sağlar."
      ],
      [
        "How could you check 80% confidence? Group many forecasts made at 80% and compare their actual hit rate.",
        "Yüzde 80 güveni nasıl denetlersin? Bu güvenle yapılmış çok sayıda tahmini grupla ve gerçekleşme oranına bak."
      ],
      [
        "Why can selecting extreme performers mislead? A second score can move toward average simply because the first included unusual luck.",
        "Uç performansları seçmek neden yanıltır? İlk puandaki olağan dışı şans yüzünden ikincisi ortalamaya yaklaşabilir."
      ],
      [
        "What protects a review from outcome bias? Judge the decision using only information available when it was made.",
        "Değerlendirmeyi sonuç yanlılığından ne korur? Kararı yalnızca alındığı anda var olan bilgiyle değerlendir."
      ]
    ]
  },
  {
    "id": "emotion",
    "cases": [
      [
        "A teammate pauses and looks away. Say what you observed without assigning a feeling or motive.",
        "Bir ekip arkadaşın duraksayıp başka tarafa bakıyor. Gördüğünü, bir duygu veya niyet yüklemeden anlat."
      ],
      [
        "Write one question that lets your teammate say whether they want a pause, suggestions or someone to listen.",
        "Arkadaşının ara mı vermek istediğini, öneri mi beklediğini yoksa dinlenmeye mi ihtiyacı olduğunu söylemesine fırsat veren bir soru yaz."
      ],
      [
        "The next conversation feels easier to you. How could you check whether your teammate also felt heard without pressuring them to agree?",
        "Sonraki konuşma sana daha kolay geliyor. Arkadaşına baskı kurmadan onun da dinlendiğini hissedip hissetmediğini nasıl anlarsın?"
      ]
    ],
    "en": "Emotional intelligence",
    "tr": "Duygusal zekâ",
    "icon": "heart",
    "refs": [
      "emotion",
      "social"
    ],
    "lessons": [
      [
        "What does noticing emotion involve? Attending to feelings, expressions and context before interpreting them.",
        "Duyguyu fark etmek ne içerir? Yorumdan önce hislere, ifadelere ve bağlama dikkat etmeyi."
      ],
      [
        "Why name a feeling precisely? Disappointment and anger can point to different concerns.",
        "Duyguyu neden kesin adlandırmalı? Hayal kırıklığı ve öfke farklı kaygılara işaret edebilir."
      ],
      [
        "What is emotional valence? The pleasant or unpleasant quality of an experience.",
        "Duygusal değerlik nedir? Deneyimin hoş veya nahoş niteliği."
      ],
      [
        "What is arousal in emotion? The level of activation, which can be high in both fear and excitement.",
        "Duygusal uyarılma nedir? Korkuda da heyecanda da yüksek olabilen etkinleşme düzeyi."
      ],
      [
        "Can two feelings coexist? A farewell can bring pride in a friend and sadness at their departure.",
        "İki duygu birlikte bulunabilir mi? Vedada arkadaşınla gurur duyarken gidişine üzülebilirsin."
      ],
      [
        "What is an appraisal? An interpretation of what an event means for your goals.",
        "Bilişsel değerlendirme nedir? Bir olayın hedeflerin için ne anlama geldiğine dair yorumdur."
      ],
      [
        "What is perspective taking? Trying to understand another person’s viewpoint while keeping it distinct from yours.",
        "Bakış açısı almak nedir? Başkasının bakışını kendininkinden ayırarak anlamaya çalışmaktır."
      ],
      [
        "What can a facial expression tell you? It offers a clue whose meaning depends on situation and person.",
        "Yüz ifadesi ne anlatabilir? Anlamı kişiye ve duruma bağlı bir ipucu sunar."
      ],
      [
        "What does regulating emotion mean? Influencing when a feeling arises, how it unfolds or how it is expressed.",
        "Duygu düzenlemek nedir? Duygunun ne zaman doğduğunu, seyrini veya ifadesini etkilemektir."
      ],
      [
        "What is reappraisal? Revisiting an interpretation to see a situation in another light.",
        "Yeniden değerlendirme nedir? Bir durumu başka açıdan görmek için yorumu gözden geçirmektir."
      ],
      [
        "A friend goes silent. What is an observation? They have not replied. Anger is one possible explanation.",
        "Arkadaşın sessizleşti. Gözlem nedir? Yanıt vermedi. Öfke olası açıklamalardan biri."
      ],
      [
        "Why might two speakers experience the same applause differently? One expected silence and another expected a standing ovation.",
        "İki konuşmacı aynı alkışı neden farklı yaşar? Biri sessizlik, diğeri ayakta alkış beklemiştir."
      ],
      [
        "An invitation brings unease and excitement. What distinction helps? Both may involve high activation with different meanings.",
        "Davet hem tedirginlik hem heyecan verdi. Hangi ayrım yararlı? İkisinde de yüksek uyarılma farklı anlamlar taşıyabilir."
      ],
      [
        "A colleague frowns during a talk. How can you check your interpretation? Ask which part needs clarification without assigning a feeling.",
        "Meslektaşın kaşlarını çattı. Yorumunu nasıl sınarsın? Duygu atfetmeden hangi kısmın açıklanmasını istediğini sor."
      ],
      [
        "Someone misses a deadline and feels ashamed. What response invites detail? Ask what got in the way and listen before proposing a solution.",
        "Teslimi geciken kişi utanıyor. Hangi yanıt ayrıntıya alan açar? Ne engel olduğunu sor ve çözüm önermeden dinle."
      ],
      [
        "Why separate an urge from an action? Wanting to interrupt leaves open the choice of writing down the point.",
        "Dürtüyle eylemi neden ayırmalı? Söz kesme isteği varken bile düşünceni not almayı seçebilirsin."
      ],
      [
        "Noise makes a meeting frustrating. What changes the situation itself? Moving to a quieter room changes an input to the frustration.",
        "Gürültü toplantıyı zorlaştırıyor. Durumun kendisini ne değiştirir? Sessiz odaya geçmek rahatsızlığın bir kaynağını değiştirir."
      ],
      [
        "A delayed train ruins a plan. What could reappraisal preserve? The disappointment can remain while you notice a chance to call a friend.",
        "Geciken tren planı bozdu. Yeniden değerlendirme neyi koruyabilir? Hayal kırıklığı sürerken bir arkadaşını arama fırsatını görebilirsin."
      ],
      [
        "Does a calm face guarantee a calm experience? A person can change expression while the feeling continues.",
        "Sakin yüz sakin deneyimi garantiler mi? Duygu sürerken kişi ifadesini değiştirebilir."
      ],
      [
        "Why ask whether a friend wants suggestions? Their immediate goal may be to feel understood.",
        "Arkadaşa öneri isteyip istemediği neden sorulur? O andaki amacı anlaşılmak olabilir."
      ],
      [
        "How can enthusiasm distort planning? Excitement about a goal may draw attention away from obstacles worth checking.",
        "Coşku planlamayı nasıl etkileyebilir? Hedef heyecanı dikkati incelenmesi gereken engellerden uzaklaştırabilir."
      ],
      [
        "What is the risk of projecting empathy? Assuming another person shares your response can obscure what they actually report.",
        "Empatide yansıtmanın riski nedir? Karşındakinin seninle aynı tepkiyi verdiğini varsaymak anlattıklarını gölgeleyebilir."
      ],
      [
        "Can disagreement coexist with validation? Acknowledging that an event hurt someone leaves room to dispute its cause.",
        "Anlaşmazlıkla duyguyu kabul etmek bağdaşır mı? Bir olayın incittiğini kabul ederken nedenini tartışabilirsin."
      ],
      [
        "Why compare emotion strategies by context? A pause useful during a talk might delay a needed conversation later.",
        "Duygu stratejileri neden bağlama göre karşılaştırılır? Konuşmada yararlı bir duraklama sonra gerekli bir görüşmeyi geciktirebilir."
      ],
      [
        "Why might a team hide bad news? Repeated criticism of messengers can shape what feels safe to report.",
        "Ekip kötü haberi neden gizleyebilir? Haberi getirene sürekli eleştiri yöneltmek anlatılabilir görülen şeyleri değiştirir."
      ],
      [
        "What distinguishes confidence in reading faces from accuracy? Accuracy requires checking interpretations against independent information.",
        "Yüz okuma güveniyle doğruluk nasıl ayrılır? Doğruluk için yorumları bağımsız bilgiyle karşılaştırmak gerekir."
      ],
      [
        "Why compare a self-report with a task? Perceived skill and demonstrated performance can diverge.",
        "Öz bildirimi görevle neden karşılaştırmalı? Algılanan beceri ve gösterilen performans farklı olabilir."
      ],
      [
        "Does a single emotion label explain a conflict? Competing goals, history and constraints may also matter.",
        "Tek bir duygu etiketi çatışmayı açıklar mı? Çelişen hedefler, geçmiş ve kısıtlar da etkili olabilir."
      ],
      [
        "How can one check a repair attempt? Ask whether the other person’s concern was understood and what remains unresolved.",
        "Bir telafi girişimi nasıl değerlendirilir? Karşı tarafın kaygısının anlaşılıp anlaşılmadığını ve neyin açık kaldığını sor."
      ],
      [
        "What would improvement in listening look like? More accurate summaries confirmed by the speaker provide one observable sign.",
        "Dinlemede ilerleme nasıl görünür? Konuşanın doğruladığı daha isabetli özetler gözlenebilir bir işarettir."
      ]
    ]
  },
  {
    "id": "history",
    "cases": [
      [
        "A merchant’s ledger lists paper arriving at a port. What does it establish about the shipment? What does it leave unknown about readers?",
        "Bir tüccarın defterinde limana ulaşan kâğıt kayıtlı. Bu kayıt sevkiyat hakkında neyi gösteriyor? Okurlar hakkında neyi belirsiz bırakıyor?"
      ],
      [
        "Find two routes by which a text might travel from a port to an inland classroom. Who could change its meaning along the way?",
        "Bir metnin limandan iç kesimlerdeki bir sınıfa ulaşabileceği iki yol düşün. Yolda kimler metnin anlamını değiştirebilir?"
      ],
      [
        "A new translation appears just before a reform. What earlier debates and other sources would you examine before claiming a causal link?",
        "Bir reformdan hemen önce yeni bir çeviri çıkıyor. Neden sonuç bağı kurmadan önce geçmişteki hangi tartışmaları ve başka hangi kaynakları incelersin?"
      ]
    ],
    "en": "History’s greatest ideas",
    "tr": "Tarihin büyük fikirleri",
    "icon": "landmark",
    "refs": [
      "sources",
      "ocean",
      "routes",
      "light",
      "industry"
    ],
    "lessons": [
      [
        "What makes a letter a primary source? It is direct evidence of what its writer communicated at the time.",
        "Bir mektubu birincil kaynak yapan nedir? Yazarının o dönemde ilettiği şeyin doğrudan kanıtı olması."
      ],
      [
        "Why did written accounts matter for exchange? Recorded obligations could survive a meeting and be checked later.",
        "Yazılı hesaplar alışverişte neden önemliydi? Kaydedilen yükümlülükler görüşmeden sonra da denetlenebilirdi."
      ],
      [
        "What did a standard unit make possible? Distant traders could compare quantities using a shared reference.",
        "Standart ölçü neyi mümkün kıldı? Uzak tüccarlar ortak bir ölçütle miktarları karşılaştırabildi."
      ],
      [
        "Why was knowing the monsoon useful? Seasonal wind patterns helped Indian Ocean sailors plan departures and returns.",
        "Musonu bilmek neden yararlıydı? Mevsimlik rüzgâr düzeni Hint Okyanusu denizcilerinin gidiş dönüş planını kolaylaştırdı."
      ],
      [
        "How can a port transmit an idea? Merchants and interpreters exchange techniques alongside goods.",
        "Liman bir fikri nasıl iletir? Tüccarlar ve çevirmenler mallarla birlikte teknikleri de aktarır."
      ],
      [
        "What advantage did paper offer readers? A portable writing surface helped texts circulate between communities.",
        "Kâğıt okurlara ne sağladı? Taşınabilir yazı yüzeyi metinlerin topluluklar arasında dolaşmasını kolaylaştırdı."
      ],
      [
        "Why carve a page into a woodblock? Once prepared, the block can reproduce the same page many times.",
        "Sayfa neden ahşap kalıba oyulur? Hazırlanan kalıp aynı sayfayı defalarca çoğaltabilir."
      ],
      [
        "What changes with movable type? Individual signs can be rearranged to compose another page.",
        "Hareketli harflerle ne değişir? Tek tek işaretler başka sayfa oluşturmak için yeniden dizilebilir."
      ],
      [
        "Why translate a technical manual? It gives new readers access to methods first described in another language.",
        "Teknik kılavuz neden çevrilir? Yeni okurlara başka dilde anlatılan yöntemlere erişim sağlar."
      ],
      [
        "What is a historical period? A way to organise time around selected patterns of continuity and change.",
        "Tarihsel dönem nedir? Zamanı seçilmiş süreklilik ve değişim örüntülerine göre düzenleme yoludur."
      ],
      [
        "Why might a merchant wait months in a foreign harbour? A favourable return wind could matter more than immediate departure.",
        "Tüccar yabancı limanda neden aylarca bekleyebilir? Dönüşe uygun rüzgâr hemen yola çıkmaktan önemli olabilir."
      ],
      [
        "Imported pottery appears inland. Did its maker travel there? Several traders could carry it through a chain of exchanges.",
        "İthal çömlek iç bölgede bulundu. Ustası oraya gitmiş mi? Birkaç tüccar onu elden ele taşımış olabilir."
      ],
      [
        "Why can two copies share the same error? One damaged printing block can reproduce a mistake across an entire edition.",
        "İki kopya neden aynı hatayı taşıyabilir? Hasarlı baskı kalıbı hatayı tüm baskıya yayabilir."
      ],
      [
        "What did an encyclopaedia promise Enlightenment readers? Organised access to knowledge across crafts and fields of inquiry.",
        "Ansiklopedi Aydınlanma okuruna ne vadetti? Zanaat ve araştırma alanları arasında düzenlenmiş bilgiye erişim."
      ],
      [
        "How could a salon spread an argument? Discussion brought writers and readers into contact and carried debates beyond books.",
        "Salon bir savı nasıl yayabilirdi? Tartışma yazarla okuru buluşturup fikirleri kitap dışına taşıdı."
      ],
      [
        "What does social contract thinking ask? Under what conditions people could agree to legitimate political authority.",
        "Toplum sözleşmesi düşüncesi neyi sorar? İnsanların hangi koşullarda siyasal otoriteyi meşru kabul edebileceğini."
      ],
      [
        "Why divide public powers? Separate institutions can restrain one another and limit concentrated authority.",
        "Kamu yetkileri neden bölünür? Ayrı kurumlar birbirini sınırlayıp yetkinin tek elde toplanmasını önleyebilir."
      ],
      [
        "Why compare a declaration with election rules? A broad promise of equality may coexist with restricted participation.",
        "Bildirgeyle seçim kuralları neden karşılaştırılır? Geniş eşitlik vaadi sınırlı katılımla bir arada olabilir."
      ],
      [
        "What did telegraphy change about distance? A message could travel ahead of the ship carrying the goods.",
        "Telgraf mesafenin anlamını nasıl değiştirdi? Haber malları taşıyan gemiden önce ulaşabildi."
      ],
      [
        "Why did rail networks value shared time? Coordinated clocks made timetables across towns easier to interpret.",
        "Demiryolları ortak saate neden önem verdi? Eşgüdümlü saatler şehirler arası tarifelerin anlaşılmasını kolaylaştırdı."
      ],
      [
        "Does the earliest surviving page prove the first invention? Older examples may have disappeared or remain undiscovered.",
        "En eski korunmuş sayfa ilk icadı kanıtlar mı? Önceki örnekler kaybolmuş veya henüz bulunmamış olabilir."
      ],
      [
        "Why might trade records understate domestic labour? A ledger often records priced exchanges while unpaid work leaves other traces.",
        "Ticaret kayıtları ev emeğini neden eksik yansıtır? Hesap defteri fiyatlı işlemleri kaydeder, ücretsiz emek başka izler bırakır."
      ],
      [
        "Can similar tools prove contact? Independent invention remains possible. Dates and routes help distinguish explanations.",
        "Benzer araçlar teması kanıtlar mı? Bağımsız icat mümkündür. Tarih ve güzergâh açıklamaları ayırmaya yardım eder."
      ],
      [
        "Why study a translator’s choices? A new term can shift how readers understand the original concept.",
        "Çevirmenin seçimleri neden incelenir? Yeni bir terim okurların özgün kavramı anlayışını değiştirebilir."
      ],
      [
        "Did wider printing guarantee wider participation? Literacy, price and censorship could still limit access.",
        "Baskının yayılması katılımı garantiledi mi? Okuryazarlık, fiyat ve sansür erişimi hâlâ sınırlayabilirdi."
      ],
      [
        "Whose freedom counted in Enlightenment debates? Compare universal language with exclusions affecting women and enslaved people.",
        "Aydınlanma tartışmalarında kimin özgürlüğü sayıldı? Evrensel ifadeleri kadınların ve köleleştirilmiş insanların dışlanmasıyla karşılaştır."
      ],
      [
        "Did a new machine alone create an industry? Energy, trained workers, finance and transport also shaped adoption.",
        "Tek başına yeni makine sanayi yarattı mı? Enerji, eğitimli emek, finansman ve ulaşım da benimsenmesini etkiledi."
      ],
      [
        "Why separate invention from diffusion? A first working example may precede widespread use by generations.",
        "İcatla yayılmayı neden ayırmalı? İlk çalışan örnek yaygın kullanımdan kuşaklar önce ortaya çıkabilir."
      ],
      [
        "How could standard time redistribute control? Central timetables could constrain local schedules while improving coordination.",
        "Ortak saat denetimi nasıl değiştirebilir? Merkezi tarifeler eşgüdümü artırırken yerel programları sınırlayabilir."
      ],
      [
        "How would you trace one idea across centuries? Follow dated uses, translations and changes in meaning, recording gaps explicitly.",
        "Bir fikri yüzyıllar boyunca nasıl izlersin? Tarihli kullanımları, çevirileri ve anlam değişimlerini izle, boşlukları açıkça kaydet."
      ]
    ]
  },
  {
    "id": "uncertain",
    "cases": [
      [
        "Of 100 morning ferries, 12 arrived late. What information would help you use that record to estimate a delay tomorrow?",
        "Sabah kalkan 100 vapurdan 12’si geç vardı. Yarınki gecikme olasılığını tahmin etmek için bu kayda ek olarak hangi bilgi işine yarar?"
      ],
      [
        "The earlier ferry costs you 20 minutes. Missing the connection costs two hours. At what chance of a missed connection are the expected time costs equal?",
        "Önceki vapura binmek 20 dakikana mal oluyor. Aktarmayı kaçırırsan iki saat kaybediyorsun. Hangi kaçırma olasılığında beklenen süre kayıpları eşit olur?"
      ],
      [
        "You miss the connection after making a careful choice. Write down what you knew before leaving. Would the same decision still make sense next time?",
        "Dikkatli bir seçimden sonra aktarmayı kaçırıyorsun. Yola çıkmadan önce bildiklerini yaz. Bir dahaki sefere aynı karar yine mantıklı olur mu?"
      ]
    ],
    "en": "Decisions under uncertainty",
    "tr": "Belirsizlik altında karar verme",
    "icon": "compass",
    "refs": [
      "probability",
      "expect",
      "judgement"
    ],
    "lessons": [
      [
        "What does a probability of zero mean in a finite fair draw? No possible ticket in that draw gives the event.",
        "Sonlu ve eş olasılıklı çekilişte sıfır olasılık ne demek? Hiçbir bilet o olayı gerçekleştirmez."
      ],
      [
        "Three of ten equal tickets win. What is the chance of winning? Three tenths, or 30%.",
        "On eş şanslı biletten üçü kazanıyor. Kazanma olasılığı ne? Onda üç, yani yüzde 30."
      ],
      [
        "A delivery is 70% likely to arrive today. What is the complementary chance? A 30% chance it does not arrive today.",
        "Teslimatın bugün gelme olasılığı yüzde 70. Tümleyeni nedir? Bugün gelmeme olasılığı yüzde 30."
      ],
      [
        "What is an outcome? One possible result of a process, such as rolling a four.",
        "Çıktı nedir? Zarın dört gelmesi gibi bir sürecin olası sonuçlarından biri."
      ],
      [
        "What is an event? A collection of possible outcomes, such as rolling any even number.",
        "Olay nedir? Zarın çift gelmesi gibi olası sonuçlardan oluşan bir küme."
      ],
      [
        "When are two events mutually exclusive? They cannot both occur in the same trial.",
        "İki olay ne zaman ayrık olur? Aynı denemede birlikte gerçekleşemediklerinde."
      ],
      [
        "When are events independent? Learning that one occurred leaves the probability of the other unchanged.",
        "Olaylar ne zaman bağımsızdır? Birinin gerçekleştiğini bilmek diğerinin olasılığını değiştirmediğinde."
      ],
      [
        "What does a conditional probability specify? The chance of an event given particular information.",
        "Koşullu olasılık neyi belirtir? Belirli bilgi verildiğinde olayın gerçekleşme olasılığını."
      ],
      [
        "Why label every branch of a decision tree? Each branch separates a possible choice or outcome and its consequences.",
        "Karar ağacının dalları neden etiketlenir? Her dal bir seçim veya sonucu ve etkilerini ayırır."
      ],
      [
        "What is an expected value? The sum of possible values weighted by their probabilities.",
        "Beklenen değer nedir? Olası değerlerin olasılıklarıyla ağırlıklandırılmış toplamı."
      ],
      [
        "Two fair independent coins are tossed. Chance of two heads? Half times half gives one quarter.",
        "İki bağımsız adil para atılıyor. İkisinin de yazı gelme olasılığı nedir? Yarım çarpı yarım, dörtte bir."
      ],
      [
        "Two of five balls are blue. After drawing one blue without replacement, what remains? One blue among four gives a one in four chance.",
        "Beş toptan ikisi mavi. Bir mavi çekilip geri konmazsa sıradakinin mavi olasılığı nedir? Geriye dört top kalır. Yalnızca biri mavi olduğu için olasılık dörtte birdir."
      ],
      [
        "A fair die pays six points only on a six. What is the expected score? Six times one sixth gives one point per roll on average.",
        "Adil zar yalnız altıda altı puan veriyor. Beklenen puan nedir? Altı çarpı altıda bir, ortalama bir puan."
      ],
      [
        "Can an expected score be impossible in a single round? Equal chances of zero and ten give an average of five, which never occurs.",
        "Beklenen puan tek turda imkânsız olabilir mi? Eş olasılıklı sıfır ve onun ortalaması hiç gelmeyen beştir."
      ],
      [
        "Four of ten late trains came from the north. Does that make 40% of northern trains late? You need the total number of northern trains.",
        "On geç trenden dördü kuzeyden geldi. Kuzey trenlerinin yüzde 40’ı geç mi? Kuzeyden gelen tüm trenlerin sayısı gerekir."
      ],
      [
        "What is the chance of an ace or a heart in a standard deck? Count four aces and thirteen hearts, subtract their overlap once, giving 16 of 52.",
        "Standart destede as veya kupa olasılığı nedir? Dört as ve on üç kupadan ortak kartı bir kez çıkar, 52’de 16."
      ],
      [
        "A forecast says 20% rain and it rains. Was it disproved? Rain was possible. Check many similar forecasts for calibration.",
        "Tahmin yüzde 20 yağmur dedi ve yağdı. Yanlışlandı mı? Yağmur mümkündü. Benzer birçok tahminin isabetini incele."
      ],
      [
        "Why list the worst outcome beside the average? A rare large loss can matter when resources are limited.",
        "Ortalamanın yanına en kötü sonuç neden yazılır? Kaynak sınırlıyken seyrek ama büyük kayıp önemli olabilir."
      ],
      [
        "What does a pilot trial buy? Information that might change a later decision before full commitment.",
        "Pilot deneme ne kazandırır? Tüm kaynakları bağlamadan sonraki kararı değiştirebilecek bilgi."
      ],
      [
        "How does a reversible choice differ? It preserves an option to change direction when new evidence arrives.",
        "Geri alınabilir seçimin farkı nedir? Yeni kanıt gelince yön değiştirme imkânı bırakır."
      ],
      [
        "Two deliveries share a ferry. Why avoid multiplying delay rates blindly? One cancelled sailing can delay both, creating dependence.",
        "İki teslimat aynı vapurda. Gecikme oranlarını neden doğrudan çarpmamalı? Tek sefer iptali ikisini de geciktirerek bağımlılık yaratır."
      ],
      [
        "An alarm finds 9 real faults and flags 21 good parts. What fraction of alarms are genuine? Nine of thirty, or 30%.",
        "Alarm dokuz gerçek kusur ve 21 sağlam parça bildirdi. Alarmların ne kadarı gerçek? Otuzda dokuz, yüzde 30."
      ],
      [
        "Why can a rare fault produce many false alarms? A small false-positive rate applies to a very large pool of intact items.",
        "Seyrek kusur neden çok yanlış alarm üretebilir? Küçük yanlış pozitif oranı çok sayıda sağlam parçaya uygulanır."
      ],
      [
        "Route A takes 30 minutes. B takes 10 or 50 equally often. Which is more predictable? A has the same average with less variation.",
        "A yolu 30, B eş sıklıkla 10 veya 50 dakika. Hangisi daha öngörülebilir? Aynı ortalamayla daha az değişen A."
      ],
      [
        "When does extra information have no decision value? If every possible report leaves the best action and payoff unchanged, it cannot improve that choice.",
        "Ek bilginin karar değeri ne zaman sıfırdır? Olası her raporda en iyi eylem ve getiri aynı kalıyorsa seçim iyileşmez."
      ],
      [
        "What is a sensitivity check? Change one uncertain assumption and see whether the preferred option switches.",
        "Duyarlılık kontrolü nedir? Belirsiz bir varsayımı değiştirip tercih edilen seçeneğin değişip değişmediğine bakmaktır."
      ],
      [
        "A backup costs two points and prevents a ten-point loss. At what risk does it break even? At 20%, assuming complete protection and linear scoring.",
        "Yedek iki puana on puanlık kaybı önlüyor. Hangi riskte başa baş olur? Tam koruma ve doğrusal puanlamada yüzde 20."
      ],
      [
        "Why write down alternatives before seeing the result? It preserves what could reasonably be chosen at the time.",
        "Sonucu görmeden seçenekleri neden yazmalı? O anda makul şekilde seçilebilecek yolları korur."
      ],
      [
        "How can a small sample fool a planner? Chance variation can dominate a short run, making an unstable rate look precise.",
        "Küçük örneklem planlayıcıyı nasıl yanıltır? Kısa seride rastlantı ağır basıp oynak oranı kesin gösterebilir."
      ],
      [
        "What makes a decision robust across scenarios? It remains acceptable under several plausible assumptions even when the best option changes.",
        "Kararı farklı senaryolarda dayanıklı yapan nedir? En iyi seçenek değişse de makul varsayımların birkaçında kabul edilebilir kalması."
      ]
    ]
  }
];
if (typeof module !== 'undefined') module.exports = DiscoveryData;
