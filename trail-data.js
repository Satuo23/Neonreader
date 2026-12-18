'use strict';

// Array positions are permanent trail IDs. Append entries rather than reordering.
// Each row pairs the same discovery across languages. The three destinations
// go deeper, change perspective, then make a connection across subjects.
const TrailData = (() => {
  const psychology = ['Psychology', 'Psikoloji'];
  const attention = ['Attention', 'Dikkat'];
  const economics = ['Economics', 'Ekonomi'];
  const systems = ['Systems', 'Sistemler'];
  const perception = ['Perception', 'Algı'];
  const nature = ['Nature', 'Doğa'];
  const rows = [
    // 0
    [psychology, [1, 2, 9],
      'Why do we protect beliefs that make us unhappy?',
      `The ticket tears along the fold. You know exactly when the lights will go down in this little theatre. You also know you’ve spent the last six Fridays wishing you were somewhere else.

On the walk home, a friend asks whether you still love the place. You hear yourself defending the director. It takes a block to work out why. You met half your friends here. You organised the fundraiser. If the theatre has lost its magic, who are you on a Friday night?

Try changing just one sentence. “I love what we built here. I don’t enjoy these plays.” Which part of that sentence would be hardest to say to your friends?`,
      'Bizi mutsuz eden inançlara neden tutunuruz?',
      `Bilet, kat yerinden yırtılıyor. Bu küçük tiyatroda ışıkların tam ne zaman söneceğini ezbere biliyorsun. Son altı cuma akşamını başka bir yerde olmayı dileyerek geçirdiğini de.

Eve dönerken bir arkadaşın hâlâ burayı sevip sevmediğini soruyor. Bir de bakmışsın, yönetmeni savunuyorsun. Nedenini ancak sokağın sonuna gelince anlıyorsun. Arkadaşlarının yarısıyla burada tanıştın. Tiyatro kapanmasın diye bağış gecesini sen düzenledin. Buranın büyüsü kaybolduysa cuma akşamları sen kimsin?

Şimdi arkadaşına şöyle dediğini hayal et. “Burada birlikte kurduğumuz şeyi seviyorum. Son zamanlarda oyunlardan hiç keyif almıyorum.” Bu iki cümleden hangisini söylemek daha zor gelirdi? Neyi kaybetmekten çekinirdin?`],
    // 1
    [psychology, [2, 12, 14],
      'Can a whole room disagree in silence?',
      `At rehearsal the director suggests cutting the last scene. You love the ending. You glance around the table. Nobody objects, so you lower your hand. Across from you, someone has just watched you do it.

Each person has access to one private opinion and a roomful of public gestures. If everyone takes silence as agreement, even a room full of dissenters can look unanimous. There’s a name for that gap between what people privately think and what they imagine others think. It’s called pluralistic ignorance.

Rewind the rehearsal. Before anyone speaks, each actor writes down the scene they would fight to keep. Imagine the director opening the first four slips and finding the same ending.`,
      'Bir odada herkes sessizce karşı çıkabilir mi?',
      `Provada yönetmen son sahneyi çıkarmayı öneriyor. Sen o sona bayılıyorsun. Masanın etrafına bakıyorsun. Kimseden ses çıkmayınca elini indiriyorsun. Tam karşında oturan oyuncu da seni izliyor.

Herkes kendi düşüncesini biliyor. Başkalarının aklından geçenleri anlamak içinse yüzlere, ellere, duraksamalara bakıyor. Herkes sessizliği onay sayarsa tek bir kişinin bile istemediği bir karar oybirliğiyle alınmış gibi görünebilir. İnsanların gerçekte ne düşündüğüyle grubun fikri sandıkları şey arasındaki bu uçuruma “çoğulcu cehalet” deniyor.

Provayı başa sar. Bu kez kimse konuşmadan önce bütün oyuncular vazgeçemeyecekleri bir sahneyi kâğıda yazıyor. Yönetmenin ilk dört kâğıdı açtığında hepsinde aynı son sahneyi gördüğünü düşün.`],
    // 2
    [psychology, [3, 15, 10],
      'Which answer would change your mind?',
      `Your friend thinks the theatre’s new posters brought in a bigger audience. You blame the rain. The next wet Friday sells out. You both celebrate being right.

Two explanations can make exactly the same prediction. Collecting more evenings like that one might fill a notebook without settling the argument. Look for an evening on which your predictions part company. What do you each expect on a dry Friday with the new posters still up?

Write down your answers before the doors open. One evening won’t settle it. The cast, the ticket price and a dozen other things could change. But now you know which observation would make each of you pause.`,
      'Hangi cevap fikrini değiştirirdi?',
      `Arkadaşın tiyatroya daha çok seyirci gelmesini yeni afişlere bağlıyor. Sana göre sebep yağmur. Ertesi cuma yine yağmur yağıyor ve gişede tek bilet kalmıyor. İkiniz de haklı çıktığınıza seviniyorsunuz.

İki ayrı açıklama bazen tıpatıp aynı sonucu öngörür. Böyle akşamları kaydederek koca bir defteri doldurabilir, yine de bir sonuca varamayabilirsiniz. Tahminlerinizin ayrılacağı bir akşam düşünün. Afişler hâlâ asılıyken hava açık olursa cuma akşamı salon ne kadar dolar?

Kapılar açılmadan tahminlerinizi yazın. Tek bir gece meseleyi çözmez elbette. Oyuncular, bilet fiyatları ve başka birçok şey değişebilir. Ama artık hangi sonucun hanginizi durup düşünmeye zorlayacağını biliyorsunuz.`],
    // 3
    [psychology, [5, 0, 20],
      'Why does a surprise feel obvious tomorrow?',
      `The detective turns over a photograph. Of course it was the pianist. You remember the missing glove, the locked piano, the way she looked at the clock. You’re sure you knew it halfway through.

Then you find the message you sent your sister at the interval. “It has to be the gardener.”

Once you know the ending, it’s easy to arrange the clues along a single clean line. The muddy boots and the broken gate that once seemed so important barely register. That’s the trick of hindsight. Next time a mystery pauses for an interval, send yourself two messages. Name your suspect in one. In the other, make the strongest case for someone else.`,
      'Dün şaşırdığımız şey bugün neden apaçık gelir?',
      `Dedektif fotoğrafı çeviriyor. Tabii ya, suçlu piyanist! Kayıp eldiveni, kilitli piyanoyu, kadının saate nasıl baktığını hatırlıyorsun. Oyunun yarısında çözdüğüne eminsin.

Sonra arada kardeşine gönderdiğin mesajı buluyorsun. “Kesin bahçıvan.”

Sonu öğrenince ipuçlarını tek bir çizgi üzerinde sıralamak kolaylaşıyor. Bir saat önce sana çok önemli görünen çamurlu çizmelerle kırık bahçe kapısı şimdi aklına bile gelmiyor. Geriye dönüp bakmanın böyle bir tuzağı var. Bir dahaki sefere böyle bir oyun izlerken perde arasında kendine iki kısa mesaj gönder. Birine en çok kimden şüphelendiğini yaz. Diğerinde bambaşka birinin suçlu olabileceğine dair elindeki en güçlü ipuçlarını sırala.`],
    // 4
    [attention, [5, 9, 11],
      'How much does a free hour cost?',
      `At nine, a meeting disappears from your calendar. A bird is balancing on the wire outside. You could take the long way to the bakery, call your brother or finally open the book beside your bed. At ten, you’re still answering email.

An economist would ask which of those alternatives you would actually have chosen. The value of the best one you gave up is the opportunity cost of the hour. Adding up the walk, the call and the book would charge you three times for the same sixty minutes.

Next time a meeting vanishes, give the hour a name before opening your inbox. See whether the price of one more quick reply feels different.`,
      'Boş bir saatin bedeli nedir?',
      `Saat dokuzda bir toplantı takviminden siliniyor. Pencerenin önündeki telde bir kuş dengede durmaya çalışıyor. Yolu uzatıp fırına yürüyebilir, kardeşini arayabilir ya da başucundaki kitabı nihayet açabilirsin. Saat on olduğunda hâlâ e-postalara cevap veriyorsun.

Bir iktisatçı, bunların arasından gerçekten hangisini seçeceğini sorardı. Vazgeçtiğin en iyi seçeneğin değeri, o saatin fırsat maliyeti. Yürüyüşü, telefon görüşmesini ve kitabı üst üste toplarsan aynı altmış dakikanın bedelini üç kere hesaba katmış olursun.

Bir dahaki sefere toplantın iptal olursa gelen kutunu açmadan önce o saate bir isim ver. Bakalım bir mesaja daha hızlıca cevap vermenin bedeli sana farklı gelecek mi?`],
    // 5
    [attention, [6, 16, 10],
      'What disappears when you start counting?',
      `Look away from the screen and count the straight edges in the room. Stop at ten. Without looking up again, where was the largest patch of blue?

Maybe you know immediately. Maybe you could draw the entire bookshelf and still have no idea what colour the curtains are. The interesting part is how much work a simple question did before you even started looking. It gave you a rule for what deserved a second glance.

Try the same experiment with a paragraph. Read it once looking for the author’s strongest claim. Read it again looking for a word that softens that claim. Notice which sentence seems to carry the whole argument each time.`,
      'Saymaya başlayınca gözünden ne kaçar?',
      `Başını ekrandan kaldır ve odadaki düz kenarları say. Ona gelince dur. Şimdi başını yeniden kaldırmadan cevap ver. Odada gördüğün en büyük mavi alan neredeydi?

Belki hemen cevap verebilirsin. Belki kitaplığın her rafını çizebildiğin hâlde perdelerin rengini hiç hatırlamıyorsun. İşin ilginç yanı, daha etrafa bakmadan küçücük bir sorunun bakışlarını yönlendirmiş olması. Neye ikinci kez bakmaya değeceğini o soru belirledi.

Şimdi aynı deneyi bir paragrafla yap. İlk okuyuşta yazarın en iddialı cümlesini ara. İkinci okuyuşta bu iddiayı yumuşatan bir kelime bulmaya çalış. Her seferinde metnin bütün ağırlığını hangi cümle taşıyor gibi geliyor?`],
    // 6
    [attention, [7, 1, 13],
      'When did the clock stop ticking?',
      `At the first tick you notice the clock. At the fifth you wonder whether you can move it. Half a chapter later the room seems perfectly quiet. Then the clock stops for real, and you look up.

A steady sound can slip out of attention while a change in that sound draws you back. Two people sitting beside the same clock might describe the room very differently. One is reading a novel. The other is waiting for an auction to close.

Listen for the most regular sound around you. Stay with it for three beats. Now imagine you had been asked to report the instant it stopped. How quiet does the room feel?`,
      'Saatin sesi ne zaman kesildi?',
      `İlk tik sesinde duvardaki saati fark ediyorsun. Beşincide saati başka bir yere taşısam mı diye düşünüyorsun. Kitabın daha ilk bölümünün yarısına gelmeden oda sana sessiz gelmeye başlıyor. Derken saat gerçekten duruyor. Başını kaldırıyorsun.

Düzenli bir ses dikkatinin dışına kayabilir. O sesteki bir değişiklikse dikkatini yeniden çekebilir. Aynı saatin yanında oturan iki kişi odayı çok farklı tarif edebilir. Biri roman okuyor. Diğeri açık artırmanın bitmesini bekliyor.

Çevrende en düzenli tekrarlanan sesi bul. Üç kez tekrarlanana kadar ona kulak ver. Şimdi birinin senden ses kesilir kesilmez haber vermeni istediğini düşün. Oda kulağına hâlâ aynı ölçüde sessiz geliyor mu?`],
    // 7
    [attention, [19, 11, 23],
      'Can you hear a missing beat?',
      `Tap the table four times, evenly. Repeat the pattern twice. On the next round, lift your finger for the fourth tap and leave it in the air.

That empty instant has a remarkably precise location. If someone had walked into the room at that moment, they would have heard nothing. You may have felt a beat land exactly where a sound should have been. The earlier taps gave the gap its shape.

A writer can borrow the same trick. Three mornings in a row, a character finds a letter under the door. On the fourth morning the reader is already looking at the floor. How little would the writer need to say?`,
      'Eksik bir vuruşu duyabilir misin?',
      `Parmağınla masaya eşit aralıklarla dört kez vur. Aynı ritmi iki kez daha tekrarla. Sonraki turda dördüncü vuruş için parmağını kaldır ve havada tut.

O boşluğun zamanı ne kadar da kesin. Tam o anda biri odaya girse hiçbir şey duymazdı. Sense sesin gelmesi gereken yerde bir vuruş hissetmiş olabilirsin. Önceki vuruşlar boşluğa biçim verdi.

Bir yazar da aynı numarayı kullanabilir. Bir hikâyenin kahramanı üç sabah üst üste kapının altında bir mektup buluyor. Dördüncü sabah daha kahraman yataktan kalkmadan okurun gözü yerde. Yazarın o sabah bir şeylerin değiştiğini anlatmak için kaç kelimeye ihtiyacı var?`],
    // 8
    [economics, [11, 9, 21],
      'Why can an empty seat get more expensive?',
      `At noon a seat on the night train costs forty dollars. At six it costs seventy. You board and count twelve empty seats. Surely the railway should have been offering a bargain?

Imagine selling the tickets yourself. At noon you have forty seats left. By six there are twelve, and a cancelled flight could still send a crowd to your platform. Selling a cheap ticket now means giving up the chance to sell that seat to a late arrival willing to pay more.

That’s one reason a fare can rise. The gamble is visible after departure. As the non-stop train pulls away, the last chance to sell those empty seats for this trip disappears.`,
      'Boş bir koltuğun fiyatı neden artar?',
      `Öğlen baktığında gece treninin bileti dört yüz lira. Akşam altıda yedi yüz. Trene bindiğinde on iki boş koltuk sayıyorsun. Biletlerin ucuzlaması gerekmez miydi?

Biletleri senin sattığını düşün. Öğlen elinde kırk koltuk kalmış. Akşam altıda bu sayı on ikiye düşmüş. İptal edilecek tek bir uçuş bile peronu yolcularla doldurabilir. Şimdi ucuza satacağın bir koltuğu, son anda gelen ve daha fazla ödemeye hazır bir yolcuya satma şansından vazgeçmiş olacaksın.

Fiyatların yükselmesinin olası nedenlerinden biri bu. Aldığın riskin boyutu tren kalkınca ortaya çıkıyor. İki şehir arasında hiç durmayan bu trende boş kalan koltukların o sefer için artık alıcısı yok.`],
    // 9
    [economics, [4, 0, 20],
      'When is it worth walking out?',
      `The film has another hour to run. The jokes are painful. Your friend whispers that the last ferry leaves in twenty minutes. You stay because the tickets cost a fortune.

Now imagine finding the same tickets in a giveaway. Same film, same seats, same ferry. Would you still stay?

If your answer changes, the money you spent may be making a second decision for you. A non-refundable ticket is a sunk cost. Walking out won’t recover its price. Staying won’t recover it either. There could be excellent reasons to wait for the credits, especially if your friend’s name is in them. Which reasons are still ahead of you?`,
      'Ne zaman kalkıp gitmeye değer?',
      `Filmin bitmesine daha bir saat var. Esprilere dayanmak zor. Yanındaki arkadaşın son vapurun yirmi dakika sonra kalkacağını fısıldıyor. Biletlere bir servet ödediğin için koltuğundan kalkmıyorsun.

Şimdi o biletlerin sana bir çekilişte çıktığını düşün. Aynı film, aynı koltuklar, aynı vapur. Yine kalır mıydın?

Cevabın değiştiyse ödediğin para senin yerine ikinci bir karar veriyor olabilir. İade edemeyeceğin biletin ücreti batık maliyet. Çıkıp gitsen de kalsan da o parayı geri alamayacaksın. Yine de filmin sonunu beklemek için harika sebeplerin olabilir. Hele arkadaşının adı kapanış jeneriğinde ilk kez görünecekse. Kalma sebeplerinden hangileri henüz yaşamadığın şeylerle ilgili?`],
    // 10
    [economics, [11, 2, 22],
      'Why does everyone remember a crowded café?',
      `For one hour a café serves two customers. In the next hour it serves twenty. Everyone stays for the full hour they arrive in. Ask the owner how busy the café was. Half the time it was quiet.

Now ask a random customer. Twenty of the twenty-two customers were there during the rush. Almost everyone you interview will remember a crowd. Both accounts can be completely honest.

The owner sampled hours. You sampled people. Busy hours put more names into your hat. Think of a train you often find packed. If you wanted to know how many carriages the operator should run, whose version of the day would you need?`,
      'Kafeyi neden herkes kalabalık hatırlıyor?',
      `Küçük bir kafede ilk saat iki müşteri var. Onlar çıkınca ikinci saat yirmi kişi geliyor. Herkes tam bir saat kalıyor. Kafenin sahibine bu iki saatin nasıl geçtiğini sor. Zamanın yarısında ortalık sakindi.

Şimdi müşterilerden birini rastgele seç. Yirmi iki kişiden yirmisi kafeyi en yoğun saatinde gördü. Kime sorsan büyük ihtimalle kalabalığı hatırlayacak. Her iki taraf da doğruyu söylüyor olabilir.

İşletmeci saatleri saydı. Sen insanları saydın. Kalabalık saat, çekiliş torbana daha çok isim bıraktı. Sık sık tıklım tıklım bindiğin bir treni düşün. O hatta kaç vagon çalışacağına karar verecek olsan günü kimin gözünden görmek isterdin?`],
    // 11
    [economics, [12, 8, 21],
      'What does an empty table earn?',
      `A tiny restaurant has four tables. At seven, every one of them is booked for an hour. At eight, four more groups are due. On paper the plan fits perfectly.

At one table a birthday cake arrives late. At another, two old friends order coffee. By eight fifteen, two families are waiting in the rain. The manager moves tomorrow’s bookings fifteen minutes apart and leaves a short gap before the second sitting.

An empty table can look expensive in a photograph. In a film of the entire evening, you might see what that time buys. It gives a small delay somewhere to end before it becomes somebody else’s problem.`,
      'Boş bir masa ne kazandırır?',
      `Küçük bir lokantada dört masa var. Akşam yedide hepsi birer saatliğine ayrılmış. Saat sekizde dört grup daha gelecek. Kâğıt üzerinde her şey tam yerine oturuyor.

Bir masaya doğum günü pastası geç geliyor. Başka bir masada iki eski dost kahve söylüyor. Sekizi çeyrek geçe iki aile yağmur altında bekliyor. İşletmeci ertesi gün rezervasyonların başlangıç saatlerini on beşer dakika arayla düzenliyor. İkinci grup gelmeden önce de masalara biraz zaman payı bırakıyor.

Tek bir fotoğrafta boş masa pahalıya mal oluyor gibi görünebilir. Akşamın tamamını filme alsan belki o boşluğun ne kazandırdığını görürdün. Küçük bir gecikme, başkasının derdine dönüşmeden orada sona erebilir.`],
    // 12
    [systems, [13, 1, 7],
      'Why does a clear road suddenly stop?',
      `Red lights bloom across the motorway. You crawl for ten minutes, pass the last patch of traffic and find an empty road. No cones. No broken car. Where did the jam go?

Picture a line of cars travelling close together. One driver eases off. The next notices a moment later and brakes a little harder. By the tenth car, someone has to stop. Meanwhile the first driver is already back at speed.

From a hill you could watch two journeys at once. Each car heads towards the city. The patch of brake lights travels back towards the countryside. A traffic jam can move in the opposite direction to every person in it.`,
      'Önü açık bir yol neden birden tıkanır?',
      `Otoyolda birden kırmızı ışıklar yanıyor. On dakika boyunca ağır ağır ilerliyorsun. Sonra önün açılıyor. Ne yol çalışması var ne de bozulmuş bir araba. Trafik sıkışıklığı nereye gitti?

Birbirine yakın giden bir dizi araba düşün. İlk sürücü ayağını gazdan hafifçe çekiyor. Arkadaki bunu bir an sonra fark ediyor ve biraz daha sert fren yapıyor. Sıra onuncu arabaya geldiğinde birinin tamamen durması gerekiyor. Bu sırada ilk sürücü çoktan eski hızına dönmüş.

Bir tepeden baksan aynı anda iki yolculuk izleyebilirdin. Arabaların hepsi şehre doğru gidiyor. Fren ışıklarının oluşturduğu dalga ise kırlara doğru ilerliyor. Bir trafik sıkışıklığı, içindeki herkesin ters yönüne gidebilir.`],
    // 13
    [systems, [14, 6, 8],
      'Why does the shower keep fooling you?',
      `You turn the shower dial a fraction. Still cold. Another turn. Nothing. You turn it a third time, and a moment later the water is far too hot. Now the dance begins in reverse.

Imagine a long pipe between the mixer and the shower head. Your hand is adjusting the water entering the pipe. Your skin is reporting on the water that entered several seconds ago. The dial and your skin are talking about different moments.

The same puzzle turns up when a shop orders more stock before yesterday’s delivery has arrived. Before making another adjustment, try to name the change that might still be travelling through the pipe.`,
      'Duşun sıcaklığı neden bir türlü tutmaz?',
      `Musluğu biraz çeviriyorsun. Su hâlâ soğuk. Biraz daha çeviriyorsun. Değişen bir şey yok. Üçüncü kez çevirdikten az sonra su birden fazla sıcak geliyor. Şimdi aynı dans ters yönde başlıyor.

Suyun karıştığı yerle duş başlığı arasında uzun bir boru olduğunu düşün. Elin şu anda boruya giren suyu ayarlıyor. Teninse birkaç saniye önce boruya giren suyun haberini veriyor. Elinle tenin iki ayrı zamandan söz ediyor.

Dün sipariş ettiği ürünler daha yoldayken yeniden sipariş veren bir dükkân sahibi de aynı bilmeceyle karşı karşıya. Bir ayarı yeniden değiştirmeden önce kendine sor. Daha önce yaptığım hangi değişiklik hâlâ yolda olabilir?`],
    // 14
    [systems, [20, 15, 0],
      'Who designed the shortcut?',
      `A new park opens on Monday. A ribbon of paving curls around the lawn. On Tuesday someone in a hurry cuts across the corner. By winter a diagonal stripe of bare earth points straight at the station.

The first walker chose a route across grass. The hundredth walker found a path. Each crossing made the next one easier to spot and a little more inviting. A choice changed the landscape in which the next choice was made.

Now imagine the council wants to plant a tree there. Counting footprints would tell them which route people use today. How could they find out which route people would choose if the grass were smooth again?`,
      'Kestirme yolu kim çizdi?',
      `Pazartesi günü yeni bir park açılıyor. Taş döşeli yol çimenliğin çevresinde kıvrılıyor. Salı günü acelesi olan biri köşeyi çimlerin üzerinden kesiyor. Kış geldiğinde istasyona doğru çapraz uzanan toprak bir şerit var.

İlk geçen kişi çimenlerin üzerinde bir yön seçti. Yüzüncü kişi önünde hazır bir patika buldu. Her geçiş, yolu biraz daha görünür ve biraz daha davetkâr hâle getirdi. Bir seçim, sıradaki kişinin seçim yapacağı ortamı değiştirdi.

Şimdi belediyenin oraya bir ağaç dikmek istediğini düşün. Ayak izlerini saymak bugün hangi yolun kullanıldığını gösterir. Peki çimler eskisi gibi dümdüz olsaydı insanların nereden geçeceğini nasıl öğrenebilirdik?`],
    // 15
    [systems, [17, 2, 23],
      'Can a distorted map tell the truth?',
      `Two stations sit at opposite ends of a long loop on the metro map. You change trains twice to get from one to the other. On the way out, you recognise the bakery across the street from where you started.

The designer stretched one part of the city to fit the station names and squeezed another to fit the page. For a traveller asking where to change lines, the diagram did its job beautifully. For a traveller asking whether to walk, it hid the most useful fact.

Pick a map you use often. What question does it answer at a glance? What question would make you fold it up and ask a stranger?`,
      'Çarpıtılmış bir harita doğruyu söyleyebilir mi?',
      `Metro şemasında iki istasyon uzun bir kıvrımın iki ucunda duruyor. Birinden ötekine gitmek için iki kez aktarma yapıyorsun. Çıkışta bir de bakıyorsun, yola çıktığın yerdeki fırın caddenin hemen karşısında.

Tasarımcı istasyon adlarını sığdırabilmek için şehrin bir bölümünü genişletmiş, sayfaya sığması için de başka bir bölümünü daraltmış. Nerede aktarma yapacağını soran yolcu için şema işini harika yaptı. Yürüyerek gitsem mi diye düşünen yolcu içinse en değerli bilgiyi sakladı.

Telefonunda sık sık açıp baktığın bir haritayı düşün. Hangi soruya tek bakışta cevap veriyor? Hangi soruyu yanıtlamak için haritayı katlayıp yoldan geçen birine seslenirdin?`],
    // 16
    [perception, [17, 5, 23],
      'What colour is a shadow?',
      `In the last light of a winter afternoon, the snow on a hillside turns gold. A fence casts a row of long blue bars across it. Take a handful from each side of the line and hold them next to each other in the sun. The difference disappears.

The fence blocked the low, warm sunlight. The snow in its shadow still received light from the blue sky overhead. That light had been falling on the bright snow too. It was easier to notice when the direct sunlight was gone.

Imagine painting the scene with a box of twelve colours. Which pencil would you have reached for before stepping outside?`,
      'Gölge ne renktir?',
      `Bir kış günü akşamüstü tepedeki kar altın rengine bürünüyor. Bir çitin uzun, mavi gölgeleri karın üzerine çizgi çizgi düşüyor. Çizginin iki yanından birer avuç kar alıp güneşte yan yana tutuyorsun. Aradaki renk farkı kayboluyor.

Çit, alçalan güneşin sıcak renkli ışığını kesmişti. Gölgede kalan karın üzerine hâlâ mavi gökyüzünden ışık düşüyordu. Aynı ışık güneşli taraftaki kara da ulaşıyordu. Doğrudan gelen güneş ışığı aradan çekilince göğün rengini fark etmek kolaylaştı.

Şimdi elinde on iki renkli bir boya kalemi kutusuyla bu manzarayı çizdiğini hayal et. Dışarı çıkmadan önce gölgeleri boyamak için hangi kaleme uzanırdın?`],
    // 17
    [perception, [18, 15, 4],
      'How can a mountain hide behind your thumb?',
      `Hold up your thumb at arm’s length and close one eye. Line it up with a distant building. Now bring your thumb halfway back towards your face. Whole windows disappear.

Your thumb hasn’t grown. It takes up a wider angle from where you’re looking. A mountain far enough away can fit inside that angle just as easily as a house. A photograph taken from one spot can leave you guessing which object is larger in the world.

Now keep your hand perfectly still and switch eyes. Your thumb seems to jump across the building. That tiny sideways shift gives you a clue the first view couldn’t offer on its own.`,
      'Bir dağ başparmağının arkasına nasıl sığar?',
      `Kolunu ileri uzat, başparmağını kaldır ve bir gözünü kapat. Parmağını uzaktaki bir binayla aynı hizaya getir. Şimdi elini yüzüne doğru mesafenin yarısı kadar yaklaştır. Birkaç pencere birden kayboluyor.

Parmağın büyümedi. Baktığın yerden artık daha geniş bir açı kaplıyor. Yeterince uzaktaki bir dağ da tıpkı bir ev gibi o açının içine sığabilir. Tek bir noktadan çekilmiş bir fotoğrafa bakarak iki nesneden hangisinin gerçekte daha büyük olduğunu anlamak bazen güçtür.

Şimdi elini hiç oynatmadan kapalı gözünü açıp diğerini kapat. Parmağın binanın üzerinde yana sıçramış gibi görünüyor. Bu küçük kayma ilk bakışta elinde olmayan bir ipucu veriyor.`],
    // 18
    [perception, [19, 12, 8],
      'Can one eye see how far away things are?',
      `Watch the landscape through a train window with one eye closed. Fence posts flick past. A farmhouse slides slowly along the horizon. The hills behind it hardly seem to move.

Each metre the train travels changes your view of a nearby post much more than it changes your view of a distant hill. This difference in apparent motion is called motion parallax. Even with one eye, you can get a sense of which objects are closer.

Now imagine a second train pulling alongside yours at exactly the same speed. Its windows hang perfectly still beside you. What assumption about the landscape did that second train quietly break?`,
      'Tek gözle uzaklığı sezebilir misin?',
      `Bir gözünü kapatıp trenin penceresinden dışarı bak. Çit direkleri göz açıp kapayıncaya kadar geçiyor. Bir çiftlik evi ufuk boyunca ağır ağır kayıyor. Arkasındaki tepeler ise neredeyse yerinden kıpırdamıyor.

Trenin ilerlediği her metre, yakındaki bir direğe baktığın açıyı uzaktaki bir tepeye baktığın açıdan çok daha fazla değiştiriyor. Görünürdeki bu hareket farkına hareket paralaksı deniyor. Hangi nesnelerin daha yakında olduğunu tek gözünle bile sezebiliyorsun.

Şimdi yanındaki hatta seninle tamamen aynı hızda giden ikinci bir tren düşün. Pencereleri hemen yanı başında, havada asılı gibi duruyor. Az önce manzaraya bakarken farkında olmadan yaptığın hangi varsayım bu tren için geçerli değil?`],
    // 19
    [perception, [2, 3, 14],
      'Where did the missing line go?',
      `Draw a long straight line on a piece of paper. Place a coin over the middle. You probably see one line running behind a coin. How much of that line can you actually see?

Lift the coin, erase the hidden section and put the coin back in exactly the same place. From above, the picture looks identical. Under the coin, two very different versions of the drawing can explain the same view.

Now slide the coin a millimetre. Suddenly one version has a problem. Sometimes the most useful move in a disagreement is to find the smallest part of the scene that both explanations would reveal differently.`,
      'Eksik çizgi nereye gitti?',
      `Bir kâğıda uzun, düz bir çizgi çiz. Ortasına bir madeni para koy. Muhtemelen paranın altından geçen tek bir çizgi görüyorsun. Peki o çizginin ne kadarı gerçekten gözünün önünde?

Parayı kaldır, altındaki kısmı sil ve parayı tam aynı yere geri koy. Yukarıdan bakınca görüntüde hiçbir fark yok. Paranın altında birbirinden çok farklı iki çizim olabilir ve ikisi de gördüğün manzaraya uyar.

Şimdi parayı bir milimetre kaydır. Birden açıklamalardan biri zor durumda kalıyor. Bazen bir tartışmada atılacak en yararlı adım, iki açıklamanın farklı sonuç vereceği en küçük noktayı bulmaktır. Sen parayı hangi yönde kaydırırdın?`],
    // 20
    [nature, [14, 3, 13],
      'How does a river remember?',
      `From the air, a narrow crescent of water lies beside a winding river. On an old map the river runs straight through the crescent. Did the cartographer make a mistake?

On a broad floodplain, water can wear away the outside of a bend and leave sediment on the inside. Over time the loop can grow until its two arms almost touch. During a flood the river may cut across the narrow neck. Sediment can seal off the old loop, leaving a curved lake behind.

The river has moved on. The land still carries a record of the route. Imagine trying to reconstruct that journey with only today’s blue line on a map.`,
      'Bir nehir nasıl hatırlar?',
      `Yukarıdan bakınca kıvrıla kıvrıla akan bir nehrin yanında incecik, hilal biçiminde bir göl görüyorsun. Eski bir haritada nehir tam o hilalin içinden geçiyor. Haritayı çizen kişi hata mı yapmış?

Geniş bir ovada su, bir kıvrımın dış kıyısını aşındırırken iç kıyısında kum ve çakıl biriktirebilir. Zamanla kıvrım öyle büyür ki iki kolu neredeyse birbirine değer. Bir taşkında su aradaki dar kara parçasını yarıp kestirmeden akmaya başlayabilir. Biriken tortu eski kıvrımın iki ucunu kapatınca geriye hilal biçiminde bir göl kalır.

Nehir yolunu değiştirdi. Toprak eski güzergâhın izini hâlâ taşıyor. Elinde yalnızca bugünkü haritanın mavi çizgisi olsaydı bu yolculuğun ne kadarını görebilirdin?`],
    // 21
    [nature, [22, 11, 9],
      'What can a fallen tree still do?',
      `A storm drops a tree across a forest floor. If your job is to count the living trees, the forest has just lost one. If you’re a beetle looking for damp wood, a whole neighbourhood has arrived.

Rain soaks into the softening trunk. Fungi spread through the wood. In a wet forest, seeds that land on the decaying log can find a moist place to grow above a deep carpet of leaves. Years later a row of young trees might trace the outline of a trunk that has almost vanished.

Imagine taking two photographs from the same spot, thirty years apart. What would you have to count to describe what the forest gained?`,
      'Devrilmiş bir ağaç hâlâ ne işe yarar?',
      `Bir fırtına ormanda bir ağacı deviriyor. Görevin canlı ağaçları saymaksa ormanda bir ağaç eksildi. Nemli odun arayan bir böceksen az önce yepyeni bir mahalle kuruldu.

Yağmur, yumuşamaya başlayan gövdeye işliyor. Mantarlar odunun içinde yayılıyor. Yağışlı bir ormanda çürüyen gövdeye düşen tohumlar, kalın yaprak örtüsünün üzerinde filizlenebilecekleri nemli bir yer bulabiliyor. Yıllar sonra yan yana büyüyen genç ağaçlar, neredeyse tamamen yok olmuş gövdenin yerdeki şeklini gösterebilir.

Otuz yıl arayla aynı noktadan iki fotoğraf çektiğini hayal et. İlk fotoğrafta neyin kaybolduğunu görmek kolay. İkincisinde ormanın ne kazandığını anlatabilmek için neleri saymak gerekirdi?`],
    // 22
    [nature, [23, 10, 4],
      'Who gets the first patch of sunlight?',
      `A tall tree falls and a shaft of sunlight reaches the forest floor. Which seed will win the race to fill the gap? Look closely. One competitor already has leaves.

A small sapling may have spent years growing slowly in the shade. When the canopy opens, it already has roots in the soil and leaves ready to catch the light. A new seed arriving on the wind still has to germinate. Other changes, including drier soil, could yet favour a different plant.

If you started filming on the morning of the storm, you might call the winner fast. How far back would you have to rewind to see its head start?`,
      'İlk güneş ışığı kime düşer?',
      `Uzun bir ağaç devriliyor. Yaprakların arasından süzülen güneş ışığı ormanın zeminine ulaşıyor. Açılan boşluğu doldurma yarışını hangi tohum kazanacak? Biraz daha yakından bak. Yarışmacılardan birinin şimdiden yaprakları var.

Küçük bir fidan yıllarını gölgede ağır ağır büyüyerek geçirmiş olabilir. Tepesinde bir boşluk açıldığında kökleri çoktan toprağa tutunmuş, yaprakları ışığı yakalamaya hazırdır. Rüzgârla yeni gelen bir tohumun ise önce çimlenmesi gerekiyor. Toprağın kuruması gibi başka değişiklikler yine de farklı bir bitkiye avantaj sağlayabilir.

Çekime fırtınanın olduğu sabah başlasan yarışı kazanan bitkinin çok hızlı büyüdüğünü düşünebilirsin. Yarışa ne kadar önde başladığını görmek için filmi ne kadar geriye sarman gerekirdi?`],
    // 23
    [nature, [15, 7, 16],
      'Where does the sea end?',
      `At breakfast you draw a line in the sand where the waves reach your toes. By lunch the line is underwater. A crab has walked across the spot where you left your shoes.

A map needs a coastline that stays put long enough to print. One way to draw it is to choose a reference water level and trace where that level meets the land. A crab living between the high and low tides would have a different use for the map. It might want the whole band shaded, with the hours each pool reconnects to the sea.

What would your map look like if the important question were “when can I cross?”`,
      'Deniz nerede biter?',
      `Kahvaltı vakti dalgaların ayaklarına değdiği yere kumda bir çizgi çekiyorsun. Öğleye doğru çizgi sular altında kalıyor. Sabah ayakkabılarını bıraktığın yerden az önce bir yengeç geçti.

Bir harita basabilmek için kâğıt üzerinde yerinde duran bir kıyı çizgisi gerekiyor. Bunun bir yolu, belirli bir su seviyesini esas alarak o seviyenin karayla buluştuğu yerleri çizmek. Gelgitle birlikte su altında kalıp yeniden açığa çıkan bölgede yaşayan bir yengecin haritadan beklentisi farklı olurdu. Belki bütün şeridi boyatır, her küçük havuzun denizle yeniden buluştuğu saatleri de üzerine yazdırırdı.

Senin için en önemli soru “Buradan ne zaman geçebilirim?” olsaydı nasıl bir harita çizerdin?`]
  ];
  const localise = i => rows.map(([topic, doors, en, bodyEn, tr, bodyTr]) => ({
    topic: topic[i], title: i ? tr : en, body: i ? bodyTr : bodyEn, doors: [...doors]
  }));
  function edition(lang,i) {
    const originals=localise(i);
    if(typeof TrueStories==='undefined')return originals;
    // Old bookmark IDs stay put. Offer crossovers into the new collection.
    for(const [id,next] of [[19,31],[10,36],[7,25],[23,43],[3,30]])originals[id].doors[2]=next;
    return originals.concat(TrueStories.map(s=>{
      const edition=s[lang];
      return {...edition,key:s.key,correct:s.correct,source:s.source,
        doors:[...s.doors],body:edition.hook+'\n\n'+edition.payoff};
    }));
  }
  return { en: edition('en',0), tr: edition('tr',1) };
})();
