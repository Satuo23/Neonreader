'use strict';
const Collision = (() => {
// Each pair is a prompt for discussion. The bridge is one possible reading.
// The topic names match both language banks, so a change of language keeps the same pair.
const collisionPairs = [
  {
    id:'sold-out', a:['Confirmation bias','Doğrulama yanlılığı'], b:['Price signals','Fiyat sinyalleri'],
    left:['Psychology','Psikoloji'], right:['Economics','Ekonomi'],
    whyA:['We tend to favour clues that fit what we already believe.','İnandığımız şeyi destekleyen ipuçlarına daha çok ağırlık verme eğilimindeyiz.'],
    whyB:['A price can tell us something about supply and demand.','Fiyat, arz ve talep hakkında ipucu verebilir.'],
    question:['A fan says rising ticket prices prove her band is getting better. This year the venue has half the seats. How would you test her claim?','Bir hayran, biletlerin pahalanmasını grubun daha iyi çalmasına bağlıyor. Yeni salonda koltuk sayısı yarıya düştü. İddiasını nasıl sınarsın?'],
    bridge:['I’d ask people to rate two recordings without knowing the dates. Fewer seats could explain the higher price even if the band sounded exactly the same.','İki kaydı tarihlerini söylemeden dinletip puan isterdim. Grup aynı düzeyde çalsa bile koltuk sayısının azalması fiyat artışını açıklayabilir.'],
    follow:['What result would make you change your own mind?','Hangi sonuç senin fikrini değiştirirdi?'],
    topics:['Psychology','Economics','Psikoloji','Ekonomi']
  },
  {
    id:'one-minute', a:['Selective attention','Seçici dikkat'], b:['Opportunity cost','Fırsat maliyeti'],
    left:['Neuroscience','Nörobilim'], right:['Economics','Ekonomi'],
    whyA:['Focusing on one signal can make another easier to miss.','Bir işarete odaklanınca diğerini gözden kaçırmak kolaylaşabilir.'],
    whyB:['A choice costs you the best alternative you give up.','Bir seçimin bedeli, vazgeçtiğin en iyi seçeneğin değerini de içerir.'],
    question:['You answer a message during the best minute of a live concert. The reply took ten seconds. What did it cost you?','Konserin en güzel dakikasında bir mesaja cevap verdin. Yazman on saniye sürdü. Bunun sana maliyeti neydi?'],
    bridge:['I might have missed the moment the audience took over the chorus. Ten seconds of typing tells me little about the value of what happened in those seconds.','Belki de seyircilerin nakaratı devraldığı anı kaçırdım. On saniye yazmış olmam o sırada yaşananların değerini pek anlatmıyor.'],
    follow:['What kind of message would be worth that trade?','Nasıl bir mesaj bu bedele değerdi?'],
    topics:['Neuroscience','Economics','Nörobilim','Ekonomi']
  },
  {
    id:'chess-feed', a:['Feedback loop','Geri besleme döngüsü'], b:['Recommendation systems','Öneri sistemleri'],
    left:['Systems Thinking','Sistem Düşüncesi'], right:['Computer Science','Bilgisayar Bilimi'],
    whyA:['A result feeds back into the process that produced it.','Bir sonuç, kendisini doğuran süreci etkiler.'],
    whyB:['A program ranks what to show you using clues from past behaviour.','Bir program geçmiş davranışlarından aldığı ipuçlarıyla sana göstereceklerini sıralar.'],
    question:['You watch one street chess clip out of curiosity. Ten clips later your whole feed is chess. What can the app honestly say about your interests?','Meraktan bir sokak satrancı videosu izledin. On video sonra bütün akışın satranç oldu. Uygulama ilgi alanların hakkında gerçekten ne söyleyebilir?'],
    bridge:['It knows I watched chess when it offered chess. Each click helped remove the alternatives that could have revealed a stronger interest.','Karşıma satranç çıktığında izlediğimi biliyor. Her tıklamam, daha çok ilgimi çekebilecek seçeneklerin biraz daha azalmasına yol açtı.'],
    follow:['Which two clips would you show next to learn something new?','Yeni bir şey öğrenmek için sırada hangi iki videoyu gösterirdin?'],
    topics:['Systems Thinking','Computer Science','Sistem Düşüncesi','Bilgisayar Bilimi']
  },
  {
    id:'unfinished-violin', a:['Sunk cost','Batık maliyet'], b:['Personal identity','Kişisel kimlik'],
    left:['Economics','Ekonomi'], right:['Philosophy','Felsefe'],
    whyA:['Some costs are gone whichever option you choose next.','Geçmişte ödediğin bazı bedelleri bundan sonra ne seçersen seç geri alamazsın.'],
    whyB:['What makes you the same person as your life changes?','Hayatın değişirken seni yine sen yapan nedir?'],
    question:['After nine years of violin, Ece wants to sing. She says quitting would waste nine years. Which parts of those years could she take with her?','Dokuz yıldır keman çalan Ece artık şarkı söylemek istiyor. Bırakırsa dokuz yılın boşa gideceğini düşünüyor. O yıllardan neleri yanında götürebilir?'],
    bridge:['She keeps her ear for pitch, her friendships and her history as a musician. She still gets to choose how to spend next Tuesday evening.','Sesleri ayırt etme becerisi, dostlukları ve müzisyen olarak geçmişi onda kalır. Gelecek salı akşamını nasıl geçireceğine hâlâ kendisi karar verebilir.'],
    follow:['Which past commitment still matters because someone depends on it?','Geçmişteki hangi sözün, sana güvenen biri olduğu için bugün hâlâ önemli?'],
    topics:['Economics','Philosophy','Ekonomi','Felsefe']
  },
  {
    id:'second-take', a:['Retrieval practice','Hatırlama alıştırması'], b:['Language production','Dil üretimi'],
    left:['Psychology','Psikoloji'], right:['Linguistics','Dilbilim'],
    whyA:['Try bringing an idea to mind before looking it up.','Bir fikre yeniden bakmadan önce onu hatırlamayı denersin.'],
    whyB:['Speaking or writing requires you to find the words yourself.','Konuşurken veya yazarken sözcükleri kendin bulursun.'],
    question:['You recognise every English word on a menu. When the waiter asks what you want, you point. What would you practise before tomorrow’s lunch?','İngilizce menüdeki her kelimeyi tanıyorsun. Garson ne istediğini sorunca parmağınla gösteriyorsun. Yarınki öğle yemeğine kadar ne çalışırdın?'],
    bridge:['I’d close the menu and order aloud, then ask for one change. That gives me practice finding words when the page is no longer helping.','Menüyü kapatıp sesli sipariş verir, ardından bir değişiklik isterdim. Böylece sayfanın yardımı olmadan sözcükleri bulmayı denerdim.'],
    follow:['How would you practise for the dish being sold out?','İstediğin yemek kalmadığında ne diyeceğini nasıl çalışırdın?'],
    topics:['Psychology','Linguistics','Psikoloji','Dilbilim']
  },
  {
    id:'family-photo', a:['Consent','Rıza'], b:['Audience','Hedef kitle'],
    left:['Philosophy','Felsefe'], right:['Visual Arts','Görsel Sanatlar'],
    whyA:['Agreement can depend on the exact use someone has in mind.','Bir şeye izin vermek, onun her kullanımını kabul etmek anlamına gelmez.'],
    whyB:['Who sees a picture shapes what the picture means.','Bir fotoğrafın anlamı, ona kimin baktığına göre değişebilir.'],
    question:['Your sister loves the photograph you took of her in your grandmother’s kitchen. A gallery wants it for a citywide poster. What would you ask before saying yes?','Kardeşin, anneannenin mutfağında çektiğin fotoğrafına bayılıyor. Bir galeri bunu şehirdeki afişlerde kullanmak istiyor. Kabul etmeden önce ne sorardın?'],
    bridge:['I’d show her the poster and where it would hang. She might love sharing that kitchen with the family and still want strangers to leave it alone.','Ona afişi gösterip nerelere asılacağını anlatırdım. O mutfağı ailesiyle paylaşmaktan hoşlanabilir ve yine de yabancıların görmesini istemeyebilir.'],
    follow:['Would your answer change if the kitchen were empty?','Fotoğrafta mutfak boş olsaydı cevabın değişir miydi?'],
    topics:['Philosophy','Visual Arts','Felsefe','Görsel Sanatlar']
  },
  {
    id:'shortcut', a:['External costs','Dışsal maliyetler'], b:['Street design','Sokak tasarımı'],
    left:['Economics','Ekonomi'], right:['Urban Planning','Şehir Planlama'],
    whyA:['Some costs fall on people who had no say in the decision.','Bir kararın bedelinin bir kısmını kararda söz sahibi olmayanlar ödeyebilir.'],
    whyB:['The shape of streets affects how people move through them.','Sokakların düzeni insanların nasıl hareket ettiğini etkiler.'],
    question:['A new shortcut saves each driver two minutes. Children now wait twice as long to cross the street. What would you count before calling it a success?','Yeni kestirme yol sürücüye iki dakika kazandırıyor. Çocuklar karşıya geçmek için eskisinin iki katı bekliyor. Başarıyı nasıl ölçerdin?'],
    bridge:['I’d count crossing attempts as well as waiting time. A child who stops walking to school vanishes from the queue and could make the numbers look better.','Bekleme süresiyle birlikte kaç çocuğun karşıya geçmeye çalıştığını da sayardım. Okula yürüyerek gitmekten vazgeçen bir çocuk kuyruktan kaybolur ve sonuç daha iyi görünebilir.'],
    follow:['Whose experience would a traffic camera miss?','Trafik kamerası kimin yaşadıklarını gözden kaçırırdı?'],
    topics:['Economics','Urban Planning','Ekonomi','Şehir Planlama']
  },
  {
    id:'station-code', a:['Working memory','Çalışma belleği'], b:['Interface design','Arayüz tasarımı'],
    left:['Neuroscience','Nörobilim'], right:['Computer Science','Bilgisayar Bilimi'],
    whyA:['We hold a small amount of information in mind while using it.','Bir işi yaparken sınırlı miktarda bilgiyi zihnimizde tutabiliriz.'],
    whyB:['An interface determines what you can see and do at each step.','Arayüz her adımda neyi görebileceğini ve ne yapabileceğini belirler.'],
    question:['A ticket machine hides the train number just before asking you to type it. Travellers make mistakes. What would you change, and how would you test it?','Bilet makinesi, tren numarasını yazmanı istemeden hemen önce numarayı gizliyor. Yolcular hata yapıyor. Önce neyi değiştirir, işe yaradığını nasıl anlardın?'],
    bridge:['I’d keep the train number beside the box and compare first attempts on both screens. Fewer corrections would suggest the old design made people carry too much in their heads.','Tren numarasını kutunun yanında tutar, iki ekrandaki ilk denemeleri karşılaştırırdım. Düzeltmelerin azalması eski tasarımın belleğe fazla yük bindirdiğini düşündürürdü.'],
    follow:['What else could still cause a wrong entry?','Başka ne yanlış numara girilmesine yol açabilir?'],
    topics:['Neuroscience','Computer Science','Nörobilim','Bilgisayar Bilimi']
  },
  {
    id:'missing-letters', a:['Archival silence','Arşivdeki boşluklar'], b:['Source selection','Kaynak seçimi'],
    left:['History','Tarih'], right:['Journalism','Gazetecilik'],
    whyA:['Some lives leave fewer traces in the records that survive.','Günümüze ulaşan kayıtlarda bazı insanların hayatı daha az iz bırakır.'],
    whyB:['Who gets a voice shapes the story that readers hear.','Kime söz verdiğin, okurun duyacağı hikâyeyi şekillendirir.'],
    question:['Every surviving letter praises the old factory. The owner’s family donated the letters. How would you tell the story of working there?','Eski fabrikadan kalan tüm mektuplar fabrikayı övüyor. Mektupları sahibinin ailesi bağışlamış. Orada çalışmanın nasıl bir şey olduğunu nasıl anlatırdın?'],
    bridge:['I’d look for workers’ diaries and local papers. The family could have kept only happy letters without a single writer telling a lie.','İşçilerin günlüklerini ve yerel gazeteleri arardım. Herkes doğruyu yazmış olsa bile aile yalnızca güzel haberler içeren mektupları saklamış olabilir.'],
    follow:['What could a pay slip tell you that a letter might leave out?','Bir maaş bordrosu, mektupta eksik kalan neyi gösterebilir?'],
    topics:['History','Journalism','Tarih','Gazetecilik']
  },
  {
    id:'quiet-room', a:['Group norms','Grup normları'], b:['Pluralistic ignorance','Çoğulcu cehalet'],
    left:['Sociology','Sosyoloji'], right:['Psychology','Psikoloji'],
    whyA:['A group develops expectations about how members should act.','Bir grupta üyelerin nasıl davranması gerektiğine dair beklentiler oluşur.'],
    whyB:['People can privately share a doubt while each thinks they are alone.','Aynı şüpheyi taşıyan insanlar, böyle düşünen tek kişinin kendileri olduğunu sanabilir.'],
    question:['Nobody asks a question in class. Afterwards six people separately ask you to explain the same slide. How could you change tomorrow’s class?','Derste kimse soru sormuyor. Sonra altı kişi ayrı ayrı gelip senden aynı slaytı açıklamanı istiyor. Yarınki derste neyi değiştirirdin?'],
    bridge:['I’d have everyone write down one unclear point, then read out repeated questions without names. The first person to speak would already know they had company.','Herkesten anlamadığı bir noktayı yazmasını ister, tekrarlanan soruları isim vermeden okurdum. İlk söz alan kişi yalnız olmadığını baştan bilirdi.'],
    follow:['When would silence be a good sign?','Sessizlik ne zaman iyiye işaret olurdu?'],
    topics:['Sociology','Psychology','Sosyoloji','Psikoloji']
  },
  {
    id:'first-bloom', a:['Time delays','Zaman gecikmeleri'], b:['Seasonal timing','Mevsimsel zamanlama'],
    left:['Systems Thinking','Sistem Düşüncesi'], right:['Ecology','Ekoloji'],
    whyA:['The effects of a change can take time to appear.','Bir değişikliğin etkileri zamanla ortaya çıkabilir.'],
    whyB:['Events such as flowering happen at particular times of year.','Çiçeklenme gibi olaylar yılın belirli dönemlerinde gerçekleşir.'],
    question:['A school plants wildflowers for bees. A month later the garden is green and empty of bees. What would make the next count more useful?','Bir okul arılar için kır çiçekleri ekiyor. Bir ay sonra bahçe yemyeşil ama ortada arı yok. Bir sonraki sayımı nasıl daha anlamlı kılardın?'],
    bridge:['I’d count open flowers alongside visiting bees each week. A garden with only leaves may simply be too early in its first season to judge.','Her hafta bahçeye gelen arılarla birlikte açan çiçekleri de sayardım. Henüz sadece yapraklar varsa bahçeyi değerlendirmek için erken olabilir.'],
    follow:['What would you compare if the flowers opened and the bees still stayed away?','Çiçekler açtığı hâlde arılar gelmezse neyi karşılaştırırdın?'],
    topics:['Systems Thinking','Ecology','Sistem Düşüncesi','Ekoloji']
  },
  {
    id:'late-light', a:['Light travel time','Işığın yolculuk süresi'], b:['Photo captions','Fotoğraf altı yazıları'],
    left:['Astronomy','Astronomi'], right:['Journalism','Gazetecilik'],
    whyA:['The farther away a star is, the longer its light takes to reach us.','Bir yıldız ne kadar uzaktaysa ışığının bize ulaşması o kadar uzun sürer.'],
    whyB:['A caption gives a picture a time, place and context.','Fotoğraf altı yazısı görüntünün zamanını, yerini ve bağlamını açıklar.'],
    question:['Tonight a telescope records a flash from a star 80 light-years away. The headline reads “A star flashed tonight.” What would you write instead?','Bu gece bir teleskop 80 ışık yılı uzaktaki bir yıldızdan gelen parlamayı kaydetti. Manşet “Bu gece bir yıldız parladı.” Sen ne yazardın?'],
    bridge:['“Tonight we saw a flash from 80 years ago.” Both dates matter. One belongs to the star and the other to the people looking up.','“Bu gece 80 yıl önceki bir parlamayı gördük.” İki tarih de önemli. Biri yıldıza, diğeri gökyüzüne bakanlara ait.'],
    follow:['Which date would go in the telescope log?','Teleskobun gözlem defterine hangi tarihi yazardın?'],
    topics:['Astronomy','Journalism','Astronomi','Gazetecilik']
  },
  {
    id:'dry-square', a:['Runoff','Yüzey akışı'], b:['Public space','Kamusal alan'],
    left:['Earth Science','Yer Bilimleri'], right:['Urban Planning','Şehir Planlama'],
    whyA:['Water that stays on the surface can flow downhill after rain.','Yağmurdan sonra yüzeyde kalan su yokuş aşağı akabilir.'],
    whyB:['A shared place has to serve different people and uses.','Ortak bir alan, farklı insanlara ve amaçlara hizmet eder.'],
    question:['After a redesign, the town square dries in minutes. Shopkeepers downhill now spend mornings mopping. Where would you draw the edge of the project?','Yenilenen meydan birkaç dakikada kuruyor. Yokuşun aşağısındaki esnaf artık sabahları yerleri kuruluyor. Projenin sınırını nereden geçirirdin?'],
    bridge:['I’d follow the water to its destination and compare similar storms before and after the work. A line around the square could hide a problem that moved down the hill.','Suyun nereye gittiğini izler, çalışma öncesi ve sonrasındaki benzer yağışları karşılaştırırdım. Sınırı meydanda çizersem aşağıya taşınan bir sorunu kaçırabilirim.'],
    follow:['Who would you invite on a rainy walk?','Yağmurlu bir günde kiminle yürüyüşe çıkardın?'],
    topics:['Earth Science','Urban Planning','Yer Bilimleri','Şehir Planlama']
  },
  {
    id:'late-friend', a:['Unreliable narrator','Güvenilmez anlatıcı'], b:['Self-serving bias','Kendine hizmet eden yanlılık'],
    left:['Literary English','Edebiyat'], right:['Psychology','Psikoloji'],
    whyA:['A storyteller can give us reasons to question their own account.','Anlatıcı, anlattıklarından şüphe etmemiz için bize ipuçları verebilir.'],
    whyB:['We may explain events in ways that protect our image of ourselves.','Olayları kendimiz hakkındaki olumlu görüşümüzü koruyacak şekilde açıklayabiliriz.'],
    question:['“I was late because of traffic. Ali was late because he never cares.” What one detail could a novelist add to make you doubt this narrator?','“Ben trafik yüzünden geciktim. Ali ise hiçbir şeyi umursamadığı için gecikti.” Bir yazar hangi ayrıntıyla bu anlatıcıdan şüphe etmeni sağlayabilir?'],
    bridge:['“We got off the same bus.” It gives both friends a shared obstacle and leaves the narrator to explain why only one deserves a break.','“Aynı otobüsten indik.” İkisi de aynı engelle karşılaştıysa anlatıcı neden yalnızca birinin mazur görülmesi gerektiğini açıklamalı.'],
    follow:['What detail could restore your trust in the narrator?','Hangi ayrıntı anlatıcıya yeniden güvenmeni sağlardı?'],
    topics:['Literary English','Psychology','Edebiyat','Psikoloji']
  },
  {
    id:'open-window', a:['Implied meaning','Örtük anlam'], b:['Responsibility','Sorumluluk'],
    left:['Linguistics','Dilbilim'], right:['Philosophy','Felsefe'],
    whyA:['Listeners use context to work out what a speaker leaves unsaid.','Dinleyen kişi, açıkça söylenmeyeni anlamak için bağlamdan yararlanır.'],
    whyB:['We ask what someone could reasonably have understood and done.','Birinin neyi anlamasını ve yapmasını beklemenin makul olduğunu sorgularız.'],
    question:['You say “It’s cold in here” beside an open window. Your friend hands you a coat. Who misunderstood whom?','Açık pencerenin yanında “Burası soğuk” diyorsun. Arkadaşın sana bir mont uzatıyor. Kim kimi yanlış anladı?'],
    bridge:['My friend heard a request for warmth and offered it. If I wanted the window shut because of the noise too, I left out the one clue that mattered.','Arkadaşım ısınmak istediğimi düşünüp bana yardım etti. Pencerenin gürültü yüzünden de kapanmasını istiyorsam asıl ipucunu ben atlamışım.'],
    follow:['How would a glance at the window change the request?','Pencereye doğru bir bakış, bu isteği nasıl değiştirirdi?'],
    topics:['Linguistics','Philosophy','Dilbilim','Felsefe']
  },
  {
    id:'fast-coffee', a:['Incentives','Teşvikler'], b:['Proxy measures','Dolaylı ölçütler'],
    left:['Economics','Ekonomi'], right:['Systems Thinking','Sistem Düşüncesi'],
    whyA:['A reward can change which part of a task people prioritise.','Bir ödül, insanların işin hangi kısmına öncelik verdiğini değiştirebilir.'],
    whyB:['We often track an easy number to stand in for a harder goal.','Ölçülmesi zor bir hedefi izlemek için daha kolay ölçülen bir sayı kullanırız.'],
    question:['A café rewards fast service. Staff now tap “ready” before pouring the milk. The timer shows a record. How would you find out what customers gained?','Bir kafe hızlı servise ödül veriyor. Çalışanlar artık sütü koymadan “hazır” tuşuna basıyor. Sayaç rekor gösteriyor. Müşterilerin ne kazandığını nasıl anlardın?'],
    bridge:['I’d time a few orders from joining the queue to the first sip. The reward made it useful to move the button press earlier, even if the coffee arrived just as late.','Birkaç siparişte sıraya girişten ilk yuduma kadar geçen süreyi ölçerdim. Kahve aynı anda teslim edilse bile ödül, tuşa erken basmayı cazip kıldı.'],
    follow:['What could get worse even if the queue got shorter?','Kuyruk kısalsa bile ne kötüye gidebilir?'],
    topics:['Economics','Systems Thinking','Ekonomi','Sistem Düşüncesi']
  },
  {
    id:'last-in-line', a:['Scheduling','İş zamanlama'], b:['Fairness','Adalet'],
    left:['Computer Science','Bilgisayar Bilimi'], right:['Philosophy','Felsefe'],
    whyA:['A rule decides which waiting job runs next.','Bir kural, bekleyen işlerden hangisinin önce yapılacağını belirler.'],
    whyB:['A fair rule needs a reason for giving someone priority.','Adil bir kural, birine öncelik vermek için geçerli bir neden gerektirir.'],
    question:['A library printer always takes the shortest job first. One student’s thesis has waited all day. What rule would you post above the printer?','Kütüphane yazıcısı hep en kısa işi önce basıyor. Bir öğrencinin tezi bütün gün bekledi. Yazıcının üstüne hangi kuralı asardın?'],
    bridge:['I’d let short jobs skip ahead until any job has waited ten minutes. Then the oldest job goes next. A long document finally gets a turn even on a busy day.','Bir iş on dakika bekleyene kadar kısa işlere öncelik verirdim. Sonra en uzun süre bekleyen işi basardım. Böylece yoğun bir günde bile uzun bir belgeye sıra gelir.'],
    follow:['Who pays for that guarantee in extra waiting time?','Bu güvencenin bedelini daha uzun bekleyerek kim öder?'],
    topics:['Computer Science','Philosophy','Bilgisayar Bilimi','Felsefe']
  },
  {
    id:'red-scarf', a:['Change blindness','Değişim körlüğü'], b:['Composition','Kompozisyon'],
    left:['Neuroscience','Nörobilim'], right:['Visual Arts','Görsel Sanatlar'],
    whyA:['A change in a scene can escape notice across a brief interruption.','Kısa bir kesinti sırasında görüntüdeki değişiklik gözden kaçabilir.'],
    whyB:['The arrangement of a picture helps guide the eye.','Görüntüdeki öğelerin düzeni bakışımıza yön verir.'],
    question:['Across a cut in a film, a red scarf disappears. Everyone is watching a hand open a letter. How could you make the missing scarf the whole story?','Filmde bir plandan diğerine geçerken kırmızı bir atkı kayboluyor. Herkes mektubu açan ele bakıyor. Kaybolan atkıyı nasıl hikâyenin merkezine alırdın?'],
    bridge:['I’d show the hand reaching for the scarf before the cut, then closing on empty air. Now the same absence interrupts an action we expected to finish.','Kesmeden önce elin atkıya uzandığını, sonra da boşluğu kavradığını gösterirdim. Artık aynı eksiklik, tamamlanmasını beklediğimiz bir hareketi yarıda bırakıyor.'],
    follow:['How would you test your edit with someone seeing it for the first time?','Kurgunu filmi ilk kez izleyen biriyle nasıl sınardın?'],
    topics:['Neuroscience','Visual Arts','Nörobilim','Görsel Sanatlar']
  },
  {
    id:'berry-path', a:['Common resources','Ortak kaynaklar'], b:['Regeneration','Yenilenme'],
    left:['Economics','Ekonomi'], right:['Ecology','Ekoloji'],
    whyA:['Many people share a resource that one person can use up.','Bir kişinin tüketebileceği bir kaynağı pek çok kişi paylaşır.'],
    whyB:['Living things can replace what is lost, given time and suitable conditions.','Canlılar yeterli zaman ve uygun koşullarla kayıplarını telafi edebilir.'],
    question:['Everyone on your street picks one bowl of berries from a shared hedge each week. Then half the hedge dies. What should happen to the one-bowl rule?','Sokaktaki herkes ortak çalılıktan haftada bir kâse böğürtlen topluyor. Sonra çalıların yarısı kuruyor. Bir kâse kuralı nasıl değişmeli?'],
    bridge:['I’d check how much fruit ripens between visits, then agree on a smaller shared harvest. A rule that gives everyone an equal bowl can still leave the hedge bare.','İki ziyaret arasında ne kadar meyve olgunlaştığına bakar, daha az toplamak için komşularla anlaşırdım. Herkese eşit pay veren bir kural bile dalda tek meyve bırakmayabilir.'],
    follow:['How would you include the neighbours who can only come on Sundays?','Yalnızca pazar günleri gelebilen komşuları nasıl hesaba katardın?'],
    topics:['Economics','Ecology','Ekonomi','Ekoloji']
  },
  {
    id:'broken-vase', a:['Passive voice','Edilgen çatı'], b:['Attribution','Eylemi kimin yaptığını belirtme'],
    left:['Linguistics','Dilbilim'], right:['Journalism','Gazetecilik'],
    whyA:['A sentence can put the thing affected first and leave the actor unnamed.','Bir cümle yapılan işi öne çıkarıp işi yapanı söylemeyebilir.'],
    whyB:['A report should make clear who did what and how we know.','Bir haber, kimin ne yaptığını ve bunu nasıl bildiğimizi açıklamalıdır.'],
    question:['“A vase was broken during the move.” When is that a careful headline, and when does it let someone off the hook?','“Taşınma sırasında bir vazo kırıldı.” Bu başlık ne zaman özenli bir tercih olur, ne zaman birinin sorumluluğunu örter?'],
    bridge:['If the reporter only saw the pieces, the wording leaves a real gap open. If a video shows the director dropping it, the same wording hides a useful fact.','Muhabir yalnızca parçaları gördüyse bu ifade belirsizliği korur. Bir kayıt müdürün vazoyu düşürdüğünü gösteriyorsa aynı ifade önemli bir bilgiyi saklar.'],
    follow:['What could the video still leave unexplained?','Görüntüde bile ne açıklığa kavuşmayabilir?'],
    topics:['Linguistics','Journalism','Dilbilim','Gazetecilik']
  },
  {
    id:'drum-lesson', a:['Motor learning','Motor öğrenme'], b:['Feedback timing','Geri bildirimin zamanlaması'],
    left:['Neuroscience','Nörobilim'], right:['Systems Thinking','Sistem Düşüncesi'],
    whyA:['Practice can change how precisely we perform a movement.','Alıştırma yapmak, bir hareketi ne kadar hassas yapabildiğimizi değiştirebilir.'],
    whyB:['When information arrives affects which action we can adjust.','Bilginin ne zaman geldiği, hangi hareketi düzeltebileceğimizi etkiler.'],
    question:['Your drum tutor says you rush one beat in every song. You only hear this at the end of the lesson. What would you ask for next time?','Davul öğretmenin her parçada bir vuruşu erken yaptığını söylüyor. Bunu ancak dersin sonunda öğreniyorsun. Bir dahaki sefere ne isterdin?'],
    bridge:['I’d ask to hear the exact bar again and tap it back. Then I’d play the whole song alone to see whether I could keep time without a cue.','Hangi ölçüde acele ettiğimi duymak ve o ölçüyü tekrarlamak isterdim. Sonra yardım almadan tempoyu koruyabiliyor muyum diye parçayı tek başıma çalardım.'],
    follow:['When might interrupting a player do more harm than good?','Çalan kişiyi durdurmak ne zaman yarardan çok zarar getirir?'],
    topics:['Neuroscience','Systems Thinking','Nörobilim','Sistem Düşüncesi']
  },
  {
    id:'ferry-dock', a:['Historical context','Tarihsel bağlam'], b:['Hindsight bias','Sonradan bilme yanlılığı'],
    left:['History','Tarih'], right:['Psychology','Psikoloji'],
    whyA:['To understand a choice, reconstruct the world in which it was made.','Bir kararı anlamak için verildiği dönemin koşullarını göz önüne alırız.'],
    whyB:['Knowing the outcome can make it seem easier to predict than it was.','Sonucu bilmek, onu tahmin etmenin baştan beri kolay olduğu izlenimini verebilir.'],
    question:['An old diary mocks a mayor for building a ferry dock just before a bridge opened. Which date would you look up before laughing along?','Eski bir günlük, köprü açılmadan hemen önce bir vapur iskelesi yaptıran belediye başkanıyla dalga geçiyor. Sen de gülmeden önce hangi tarihi araştırırdın?'],
    bridge:['I’d compare the dock contract with the first public announcement of the bridge. If the town had already paid for the dock, the mayor faced a different choice from the one in the diary.','İskele sözleşmesinin tarihiyle köprü planının ilk duyuru tarihini karşılaştırırdım. Belediye iskele için çoktan ödeme yaptıysa başkanın önündeki seçenekler günlükte anlatılandan farklıydı.'],
    follow:['What evidence would make the diary’s criticism stronger?','Hangi kanıt günlükteki eleştiriyi güçlendirirdi?'],
    topics:['History','Psychology','Tarih','Psikoloji']
  },
  {
    id:'two-meanings', a:['Ambiguity','Çok anlamlılık'], b:['Search ranking','Arama sonuçlarını sıralama'],
    left:['Linguistics','Dilbilim'], right:['Computer Science','Bilgisayar Bilimi'],
    whyA:['The same word can point to different things.','Aynı kelime farklı şeylere işaret edebilir.'],
    whyB:['A search tool decides which matches appear first.','Arama aracı, hangi sonuçların önce görüneceğini belirler.'],
    question:['You search for “mouse” and get a page of electronics. You’re drawing a picture book. How could the search tool help without looking at your history?','“Fare” diye aratınca elektronik ürünler çıkıyor. Oysa resimli bir kitap çiziyorsun. Arama aracı geçmişine bakmadan nasıl yardımcı olabilir?'],
    bridge:['I’d offer two choices above the results, “animal” and “computer accessory”. One tap would tell the tool what I mean today, even if I bought a keyboard yesterday.','Sonuçların üstüne “hayvan” ve “bilgisayar aksesuarı” seçeneklerini koyardım. Dün klavye almış olsam bile tek dokunuşla bugün neyi kastettiğimi anlatabilirim.'],
    follow:['When would asking for clarification become annoying?','Açıklama istemek ne zaman can sıkıcı olmaya başlar?'],
    topics:['Linguistics','Computer Science','Dilbilim','Bilgisayar Bilimi']
  },
  {
    id:'last-page', a:['Narrative closure','Anlatıda kapanış'], b:['Collective memory','Kolektif bellek'],
    left:['Literary English','Edebiyat'], right:['Sociology','Sosyoloji'],
    whyA:['An ending tells us which questions a story considers settled.','Bir son, hikâyenin hangi soruları çözülmüş saydığını gösterir.'],
    whyB:['Groups shape a shared account of the past through the stories they retell.','Topluluklar tekrar tekrar anlattıkları hikâyelerle geçmişe dair ortak bir anlatı kurar.'],
    question:['A town’s favourite story ends when its last train departs. A cleaner stays behind to lock the station. What changes if she gets the last page?','Kasabanın en sevdiği hikâye son trenin kalkışıyla bitiyor. İstasyonu kilitlemek için bir temizlik görevlisi geride kalıyor. Son sayfayı ona verirsen ne değişir?'],
    bridge:['I’d end with her putting the keys through a letterbox and walking home. People might begin to remember the closing as someone’s last day of work as well as a final journey.','Onun anahtarları posta kutusuna bırakıp eve yürümesiyle bitirirdim. Belki kasaba artık kapanışı son yolculuğun yanında birinin son iş günü olarak da hatırlar.'],
    follow:['Whose first day might begin on the next page?','Bir sonraki sayfada kimin ilk günü başlayabilir?'],
    topics:['Literary English','Sociology','Edebiyat','Sosyoloji']
  }
];


  const title=()=>text('Collision Engine','Fikir Çarpışması');
  const label=pair=>text(...pair);
  function order(){
    const now=new Date();
    const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
    const topics=new Set(readingPlan()?.topics||[]);
    const fields=new Map(bank().map(([name,title])=>[title,name]));
    for(const r of qualifiedRuns().sort((a,b)=>b.at-a.at).slice(0,8)) topics.add(fields.get(r.title));
    // Alternate subjects from recent reading with discoveries. Rotate each
    // group independently so a small set of preferences cannot pin one pair.
    const familiar=[],fresh=[];
    for(const p of collisionPairs)(p.topics.some(t=>topics.has(t))?familiar:fresh).push(p);
    const alternating=familiar.length && fresh.length;
    const rotate=list=>{
      if(!list.length)return [];
      const offset=(alternating?Math.floor(day/2):day)%list.length;
      return list.slice(offset).concat(list.slice(0,offset));
    };
    const a=rotate(familiar),b=rotate(fresh);
    return day%2?[...b,...a]:[...a,...b];
  }
  function today(){
    const pair=order()[0], button=document.createElement('button');
    button.id='daily-collision';
    button.innerHTML=`<svg viewBox="0 0 176 104" class="col-orbit" aria-hidden="true">
      <defs><radialGradient id="col-glow"><stop stop-color="#fff"/><stop offset=".14" stop-color="#ffeeba"/><stop offset=".38" stop-color="#ffc78a" stop-opacity=".4"/><stop offset="1" stop-color="#ff925d" stop-opacity="0"/></radialGradient></defs>
      ${['#7dfae1','#c6a6ff'].map((color,k)=>`<g transform="translate(${k?113:63} 52) rotate(${k?29:-29})" fill="none" stroke="${color}">
        ${Array.from({length:6},(_,i)=>`<ellipse rx="${48-i*2}" ry="${30-i*2.7}" stroke-opacity="${.8-i*.12}" transform="rotate(${i*5})"/>`).join('')}
        <circle cx="${k?48:-48}" r="3" fill="${color}"/></g>`).join('')}
      <circle cx="88" cy="52" r="33" fill="url(#col-glow)"/><path d="M88 34l2 16 13 2-13 2-2 16-2-16-13-2 13-2z" fill="#fff6e9"/></svg>
      <span class="col-copy"><small>${title()} <span aria-hidden="true">·</span> ${text('Daily pair','Günün ikilisi')}</small>
        <strong>${esc(label(pair.a))} <i>×</i> ${esc(label(pair.b))}</strong></span>
      <span class="col-go">${text('Find the link','Bağlantıyı bul')} <span aria-hidden="true"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16 16 4M5 4h11v11"/></svg></span></span>`;
    button.onclick=()=>open(pair);
    $('overview').querySelector('.today-totals').before(button);
  }
  function curated(p){
    return {left:label(p.a)+' — '+label(p.whyA),right:label(p.b)+' — '+label(p.whyB),
      question:label(p.question),bridge:label(p.bridge),follow:label(p.follow),pair:p,answer:''};
  }
  const shortDate=seconds=>new Date(seconds*1000).toLocaleDateString(language==='tr'?'tr-TR':'en-AU',
    {year:'numeric',month:'short',day:'numeric'});
  const sources=CollisionSources;
  const kindName=row=>sources.label(row.kind,language);
  const stale=()=>text('A source changed or was removed. Choose it again.','Bir kaynak değişti ya da kaldırıldı. Tekrar seç.');
  const chosen=(row,match='')=>({...row,excerpt:sources.windowAt(row.body,match)});
  function pair(a,b){
    const rows=sources.current(), first=rows.get(sources.key(a)), second=rows.get(sources.key(b));
    if(!first || !second || first.key===second.key)return pick(a);
    open(null,[chosen(first),chosen(second)]);
  }
  // Both slots use the same search. Only the active result window is rendered.
  function pick(ref,prior=[],back=null){
    const rows=sources.current(), available=[...rows.values()];
    const seed=ref && rows.get(sources.key(ref));
    const slots=prior.length?prior.map(x=>({...x})):[seed?chosen(seed):null,null];
    let active=Number(!!slots[0]&&!slots[1]),shown=12,passages;
    const t=text;
    const tool=t('Connect in Galaxy','Galakside bağla');
    Studio.sheet(tool,`<div id="col-picker">
      <div class="cp-slots">
        <button id="cp-first" data-side="0"></button>
        <span aria-hidden="true">×</span>
        <button id="cp-second" data-side="1"></button>
      </div>
      <div id="cp-preview"></div>
      <div id="cp-ready">
        <span id="col-picker-status" role="status"></span>
        <button id="col-start" class="primary">${glyph('galaxy',18)} ${t('Explore the link','Bağı keşfet')}</button>
        ${back?`<button id="cp-back">${t('Back to my answer','Yanıtıma dön')}</button>`:''}
      </div>
      <div class="cp-choices">
        <label>${glyph('search',18)}<input id="col-search" type="search" maxlength="120" autocomplete="off" spellcheck="false"
          aria-label="${t('Search your material','Kayıtlarında ara')}" placeholder="${t('Search','Ara')}"></label>
        <select id="col-kind" aria-label="${t('Source type','Kaynak türü')}">
          ${options([['all',t('All saved','Kayıtlarım')],...['article','link','highlight','note','bookmark','concept','word','passage'].map(k=>[k,k==='link'?t('Saved link','Bağlantı'):sources.label(k,language)])],'all')}</select>
      </div>
      <div class="cp-sub"><small id="cp-count" role="status"></small>
        <button class="link" id="cp-write">${t('Paste text','Metin yapıştır')}</button></div>
      <div id="col-results"></div>
      <button id="cp-more">${t('Show more','Daha fazla göster')}</button>
      <p class="hint">${t('English items saved on this device. Switch language for Turkish. Pairing stays offline.','Bu cihazdaki Türkçe kayıtlar. İngilizce için dili değiştir. Eşleştirme çevrimdışı çalışır.')}</p>
    </div>`);
    const root=$('col-picker'), status=$('col-picker-status'),start=$('col-start'),box=$('cp-preview');
    const query=$('col-search'),kind=$('col-kind'),list=$('col-results'),more=$('cp-more');
    function stop(){
      if(modal.open && root.isConnected)return;
      window.removeEventListener('neon-account-clear',dismiss);
      window.removeEventListener('pagehide',dismiss);
      modal.removeEventListener('close',stop);
      if(root.isConnected)root.remove();
    }
    function dismiss(){if(root.isConnected)modal.close();stop()}
    modal.addEventListener('close',stop);
    window.addEventListener('neon-account-clear',dismiss);
    window.addEventListener('pagehide',dismiss);
    function ready(){
      const filled=slots.every(s=>s?.excerpt.trim());
      const duplicate=filled && (slots[0].key===slots[1].key || slots[0].excerpt.trim()===slots[1].excerpt.trim());
      start.disabled=!filled||duplicate;
      status.textContent=duplicate?t('Choose different excerpts.','Farklı alıntılar seç.'):
        !filled?(active?t('Choose your second source','İkinci kaynağı seç'):t('Choose your first source','İlk kaynağı seç')):
          t('On this device','Bu cihazda');
    }
    function selectSide(side){
      active=side;shown=12;
      for(const b of root.querySelectorAll('[data-side]')){
        const i=Number(b.dataset.side),s=slots[i];
        b.setAttribute('aria-pressed',String(active===i));
        b.innerHTML=`<small>${i?'B':'A'} · ${s?esc(kindName(s)):t('Source','Kaynak')}</small><strong dir="auto">${s?esc(s.name):t('Choose','Seç')}</strong>`;
      }
      const row=slots[active];
      box.innerHTML=row?`<details ${row.kind==='custom'?'open':''}><summary>${t('Check or edit excerpt','Alıntıyı incele veya düzenle')} · ${active?'B':'A'}</summary>
        <textarea id="cp-edit" rows="4" maxlength="800" autocomplete="off" dir="auto" aria-label="${t('Your excerpt','Alıntın')}"></textarea></details>`:'';
      if(row){
        const edit=$('cp-edit');
        edit.value=row.excerpt;
        edit.oninput=()=>{
          row.excerpt=edit.value;
          if(row.kind==='custom'){
            row.name=sources.trim(row.excerpt.trim(),50)||kindName(row);
            root.querySelector('[aria-pressed=true] strong').textContent=row.name;
          }
          ready();
        };
      }
      ready();render();
    }
    function render(){
      const anchor=slots[1-active];
      if(kind.value==='passage' && !passages){
        passages=bank().map(([origin,name,body],i)=>({origin,name,body,kind:'passage',key:'passage-'+i,at:0}));
      }
      const results=sources.search(kind.value==='passage'?passages:available,query.value,kind.value,anchor,language);
      $('cp-count').textContent=results.length+' '+t(results.length===1?'result':'results','sonuç')+
        (results[0]?.common.length?t(' · Shared words first',' · Ortak kelimeler önce'):'');
      list.replaceChildren();
      if(!results.length){
        const p=document.createElement('p');
        p.className='hint';
        p.textContent=!query.value&&kind.value==='all'?t('Paste a thought or choose Reader passage as a source.','Bir düşünce yapıştır veya kaynak olarak Okuma metni seç.'):t('Try a different word or source type.','Başka bir kelime ya da kaynak türü dene.');
        list.append(p);
      }
      for(const {row,common,match} of results.slice(0,shown)){
        const button=document.createElement('button');
        button.dataset.kind=row.kind;
        button.setAttribute('aria-pressed',String(slots[active]?.key===row.key));
        const preview=match?sources.windowAt(row.body,match,120):sources.trim(row.body,120);
        button.innerHTML=`<small>${esc(kindName(row))}${row.origin?' · '+esc(sources.trim(row.origin,60)):''}</small>
          <strong dir="auto">${esc(sources.trim(row.name,95))}</strong>
          ${row.name!==preview && !['highlight','note','link'].includes(row.kind)?`<span dir="auto">${esc(preview)}</span>`:''}
          ${common.length?`<em>${esc(common.join(' · '))}</em>`:''}`;
        button.onclick=()=>{
          slots[active]=chosen(row,match);
          query.value='';kind.value='all';
          selectSide(slots[1-active]?active:1-active);
          root.parentElement.scrollTop=0;
          (start.disabled?root.querySelector('[aria-pressed=true]'):start).focus({preventScroll:true});
        };
        list.append(button);
      }
      more.hidden=results.length<=shown;
    }
    for(const b of root.querySelectorAll('[data-side]'))b.onclick=()=>selectSide(Number(b.dataset.side));
    query.oninput=kind.onchange=()=>{shown=12;render()};
    more.onclick=()=>{const i=shown;shown+=12;render();list.children[i]?.focus()};
    $('cp-write').onclick=()=>{
      slots[active]={kind:'custom',name:sources.label('custom',language),excerpt:'',body:'',key:'custom-'+active};
      selectSide(active);$('cp-edit').focus();
    };
    start.onclick=()=>{
      if(start.disabled)return;
      if(!sources.valid(slots,sources.current())){status.textContent=stale();return}
      open(null,slots);
      stop();
    };
    if(back)$('cp-back').onclick=()=>{back();stop()};
    selectSide(active);
    if(ref&&!seed)status.textContent=stale();
  }
  function personal(items,angle=0){
    return {items,angle,...sources.question(items,language,angle),
      left:items[0].excerpt.trim(),right:items[1].excerpt.trim(),answer:''};
  }

  function open(start,items=null,restore=null){
    const pairs=order(), rounds=new Map();
    let index=Math.max(0,pairs.indexOf(start)), item, member=null, flight=null, preview=null;
    const lang=language;
    if(restore){
      if(items)index=restore.angle??restore.previous?.angle??0;
      rounds.set(index,restore);
    }
    else if(items)rounds.set(index,personal(items));
    function abort(){
      const pending=flight;
      flight=null;
      if(pending){clearTimeout(pending.timer);pending.controller.abort()}
    }
    function reset(){
      if(items){leave();return}
      abort();member=null;preview=null;
      if(item?.ai) {item=curated(pairs[index]);rounds.set(index,item)}
      for(const [key,value] of rounds) if(value.ai) rounds.delete(key);
      if($('col-room') && modal.open) draw();
    }
    function close(){
      if(modal.open && $('col-room'))return;
      abort();rounds.clear();preview=null;member=null;
      window.removeEventListener('neon-account-clear',reset);
      window.removeEventListener('pagehide',leave);
      modal.removeEventListener('close',close);
      if(!modal.open && $('col-room')) modal.replaceChildren();
    }
    function leave(){if($('col-room'))modal.close();close()}
    window.addEventListener('neon-account-clear',reset);
    window.addEventListener('pagehide',leave);
    modal.addEventListener('close',close);
    function draw(){
      abort();preview=null;
      if(!rounds.has(index)) rounds.set(index,curated(pairs[index]));
      item=rounds.get(index);
      const p=item.pair;
      const idea=(name,topic,detail)=>`<div><small>${esc(topic)}</small>${name?`<strong>${esc(name)}</strong>`:''}<span>${esc(detail)}</span></div>`;
      const concepts=item.items?item.items.map((row,i)=>idea(
        ['article','bookmark','passage'].includes(row.kind)?sources.trim(row.name,68):'',
        kindName(row),i?item.right:item.left)).join(''):p?idea(label(p.a),label(p.left),label(p.whyA))+idea(label(p.b),label(p.right),label(p.whyB)):
        idea('',text('Excerpt A','Alıntı A'),item.left)+idea('',text('Excerpt B','Alıntı B'),item.right);
      Studio.sheet(title(),`<div id="col-room">
        <div class="col-nav">
          <button id="col-mine">${glyph('galaxy',17)} ${items?text('Change sources','Kaynakları değiştir'):text('Pair my material','Kayıtlarımı eşleştir')}</button>
          <button id="col-galaxy">${text('Open Galaxy','Galaksi’yi aç')} →</button>
        </div>
        <div class="col-pairs">${concepts}</div>
        <div class="col-line">
          <small>${item.ai?text('AI question · Check the reasoning','YZ sorusu · Akıl yürütmeyi denetle'):items?text('Your material · Offline','Kayıtların · Çevrimdışı'):text('On this device','Bu cihazda')+' · '+(index+1)+' / '+pairs.length}</small>
          <button id="col-next">${items?text('Another angle','Başka bir açı'):text('Next pair','Sonraki ikili')} →</button>
        </div>
        <h3 id="col-question" dir="auto">${esc(item.question)}</h3>
        <label class="field">${text('Your take','Senin yorumun')}
          <textarea id="col-answer" maxlength="1000" rows="3" dir="auto" autocomplete="off" placeholder="${text('What links these ideas?','Bu fikirleri birbirine bağlayan ne?')}"></textarea></label>
        <div class="col-actions">
          <button class="primary" id="col-reveal">${text('Compare ideas','Yorumları karşılaştır')}</button>
          <button id="col-save">${glyph('concept',17)}${text('Save to Galaxy','Galaksi’ye kaydet')}</button>
        </div>
        <div id="col-bridge" aria-live="polite"></div>
        <div id="col-feedback" aria-live="polite"></div>
        <div class="col-actions">
          <button id="col-ai">${glyph('sparkles',17)}${items?text('Ask AI about this pair','İkiliyi YZ’ye sor'):text('New pair with AI','YZ ile yeni ikili')}</button>
          <button id="col-coach">${text('AI feedback','YZ geri bildirimi')}</button>
          <button id="col-prev" ${!index&&!item.ai?'hidden':''}>← ${text('Back','Geri')}</button>
        </div>
        <div id="col-tools"></div>
        <div class="col-line"><span id="col-error" role="status"></span><button id="col-cancel" hidden>${text('Cancel','İptal')}</button></div>
      </div>`);
      const answer=$('col-answer');
      answer.value=item.answer;
      answer.oninput=()=>{
        item.answer=answer.value; item.feedback=null;
        $('col-feedback').replaceChildren();
        if($('col-review')) $('col-tools').replaceChildren();
      };
      $('col-mine').onclick=()=>{
        const before=item;
        pick(null,items||[],()=>open(start,items,before));
        close();
      };
      $('col-galaxy').onclick=()=>{
        if(item.answer.trim() && !confirm(text('Leave your unsaved answer?','Kaydedilmemiş yanıtın silinsin mi?')))return;
        modal.close();navigate('galaxy');
      };
      $('col-next').onclick=()=>{
        index=(index+1)%(items?3:pairs.length);
        if(items&&!rounds.has(index))rounds.set(index,personal(items,index));
        draw();
      };
      $('col-prev').onclick=()=>{
        if(item.ai) rounds.set(index,item.previous);else index=Math.max(0,index-1);
        draw();
      };
      $('col-save').onclick=()=>{
        abort();
        const source=item.ai?text('Collision Engine · AI','Fikir Çarpışması · YZ'):p?label(p.a)+' × '+label(p.b):title();
        const originRows=(item.items||[]).filter(row=>row.ref);
        modal.removeAttribute('aria-labelledby');
        newConcept({source,depth:4,studyType:'insight',originRows,onSaved:card=>{
          if(view!=='galaxy')navigate('galaxy',false);
          if($('gx-pick')?.value!==card.id)galaxy(false,card.id);
          $('gx-detail')?.querySelector('h3')?.focus();
        }});
        // A pending handoff must not reveal an earlier account's private
        // text if this tab is restored or the reader signs out.
        const editor=$('concept-form');
        function forget(){
          window.removeEventListener('neon-account-clear',discard);
          window.removeEventListener('pagehide',discard);
          modal.removeEventListener('close',forget);
          if(editor.isConnected)editor.remove();
        }
        function discard(){if(editor.isConnected)modal.close();forget()}
        window.addEventListener('neon-account-clear',discard);
        window.addEventListener('pagehide',discard);
        modal.addEventListener('close',forget);
        $('concept-cancel').onclick=()=>{forget();open(start,items,item)};
        $('concept-question').value=item.question;
        $('concept-answer').value=item.answer;
        $('concept-answer').focus();
        close();
      };
      $('col-reveal').onclick=()=>{item.revealed=!item.revealed;reveal()};
      $('col-ai').onclick=()=>access(false);
      $('col-coach').onclick=()=>access(true);
      $('col-cancel').onclick=()=>{
        abort();busy(false);
        message(text('Cancelled here. A request already sent may still count.','Burada iptal edildi. Gönderilmiş istek kotadan düşebilir.'));
      };
      if(item.items&&!item.ai)$('col-reveal').textContent=text('Give me a hint','İpucu ver');
      if(item.revealed)reveal(false);
      feedback();
    }
    function reveal(scroll=true){
      $('col-reveal').textContent=item.revealed?text('Hide example','Örneği gizle'):text('Compare ideas','Yorumları karşılaştır');
      if(item.items&&!item.ai)$('col-reveal').textContent=item.revealed?text('Hide hint','İpucunu gizle'):text('Give me a hint','İpucu ver');
      $('col-bridge').innerHTML=item.revealed?`<div class="col-note"><small>${item.ai?text('One AI interpretation','Bir YZ yorumu'):item.items?text('Try this','Bunu dene'):text('One possible link','Olası bir bağlantı')}</small>
        <p>${esc(item.bridge)}</p><strong>${esc(item.follow)}</strong></div>`:'';
      if(scroll && item.revealed)$('col-bridge').scrollIntoView({block:'nearest'});
    }
    function feedback(){
      if(!item.feedback)return;
      $('col-feedback').innerHTML=`<div class="col-note"><small>${text('AI feedback · Check for mistakes','YZ yorumu · Hatalar olabilir')}</small>
        <p>${esc(item.feedback.feedback)}</p><strong>${esc(item.feedback.follow)}</strong></div>`;
    }
    function message(s){
      $('col-error').textContent=s;
      if(s)$('col-error').parentElement.scrollIntoView({block:'nearest'});
    }
    function busy(state){
      $('col-room').setAttribute('aria-busy',String(state));
      for(const el of $('col-room').querySelectorAll('button:not(#col-cancel),input,select,textarea')){
        if(state && !el.disabled){el.dataset.active='1';el.disabled=true}
        else if(!state && el.dataset.active){delete el.dataset.active;el.disabled=false}
      }
      $('col-cancel').hidden=!state;
    }
    function failure(err){
      if(err.code==='session'||err.status===401) return text('Sign in again under Library → Account.','Kitaplık → Hesap bölümünden tekrar giriş yap.');
      if(err.status===403) return text('AI requires an active paid membership or owner access.','YZ için etkin ücretli üyelik veya site sahibi erişimi gerekir.');
      if(err.code==='credits')return member?.role==='owner'?
        text('OpenAI has no available API credit. Check API billing before retrying. Your excerpts are still here.','OpenAI API kredisi kullanılamıyor. Tekrar denemeden önce API faturalandırmasını kontrol et. Alıntıların burada.'):
        text('AI is temporarily unavailable. Your work is here and daily pairs still work.','YZ geçici olarak kullanılamıyor. Yazdıkların burada, günün ikilisi çalışmaya devam ediyor.');
      if(err.code==='busy')return text('OpenAI is busy. Wait a minute before trying again.','OpenAI yoğun. Tekrar denemeden önce bir dakika bekle.');
      if(err.code==='cooldown') return text('Wait five seconds between requests.','İstekler arasında beş saniye bekle.');
      if(err.status===429) return text('Daily limit reached. Try again after midnight UTC.','Günlük sınıra ulaştın. UTC ile gece yarısından sonra tekrar dene.');
      if(err.code==='member')return text('No registered account for that address.','Bu adresle kayıtlı hesap bulunamadı.');
      if(err.status===400)return text('Check the fields and try again.','Alanları kontrol edip tekrar dene.');
      if(err.code==='offline'||!navigator.onLine)return text('You’re offline. Daily pairs still work.','Çevrimdışısın. Günün ikilisi çalışmaya devam eder.');
      return text('AI is unavailable right now. You can retry or keep reading offline.','YZ şu an kullanılamıyor. Yeniden deneyebilir ya da çevrimdışı devam edebilirsin.');
    }
    async function run(action,params,done){
      if(flight)return;
      if(action==='review' && item.items&&!sources.valid(item.items,sources.current())){message(stale());return}
      const controller=new AbortController(), room=$('col-room');
      const pending=flight={controller,timer:setTimeout(()=>controller.abort(),25000)};
      const current=()=>flight===pending && room.isConnected && modal.open && language===lang;
      busy(true);
      message(action==='status'?text('Checking access…','Erişim denetleniyor…'):action==='grant'?text('Updating access…','Erişim güncelleniyor…'):text('Working on your question…','Sorun hazırlanıyor…'));
      try {
        const data=await articleAccount.collision(action,params,controller.signal);
        if(!current())return;
        busy(false);message('');done(data);
      }catch(err){
        if(!current())return;
        if(member && ['generate','review'].includes(action) && err.status===503){
          member.remaining=Math.max(0,member.remaining-1);
          const label=$('col-tools').querySelector('small');
          if(label)label.textContent=text('Attempts remaining today · ','Bugün kalan istek · ')+member.remaining;
        }
        if(err.status===403 || err.status===401){member=null;$('col-tools').replaceChildren()}
        message(controller.signal.aborted?text('Timed out. Your edits are here.','Süre doldu. Düzenlemelerin burada.'):failure(err));
      }finally{
        clearTimeout(pending.timer);
        if(current()){busy(false);flight=null}
      }
    }
    function access(review){
      if(item.items&&!sources.valid(item.items,sources.current())){message(stale());return}
      if(review && !item.answer.trim()){ message(text('Write your answer first.','Önce yanıtını yaz.'));$('col-answer').focus();return }
      if(!articleAccount?.sessionTag() || !articleAccount.collision){
        message(text('Sign in through Library → Account for paid AI access. You can still use every daily pair.','Ücretli YZ erişimi için Kitaplık → Hesap bölümünden giriş yap. Günün tüm ikililerini kullanabilirsin.'));
        return;
      }
      if(!navigator.onLine){message(failure({code:'offline'}));return}
      if(member){message('');return tools(review)}
      run('status',{},data=>{
        if(!['paid','owner'].includes(data?.role)){message(failure({status:403}));return}
        member=data;tools(review);
      });
    }

    function tools(review){
      const root=$('col-tools');
      const shelf=review||items?[]:[...sources.current().values()].filter(a=>a.kind==='article');
      const source=(side,letter)=>`<label class="field">${text('Excerpt','Alıntı')} ${letter}
        <select id="col-${side}-pick" ${items?'hidden':''}><option value="">${text('Edit the text below','Aşağıdaki metni düzenle')}</option>
        ${shelf.map((a,i)=>`<option value="${i}">${esc(a.name)}</option>`).join('')}</select></label>
        <textarea dir="auto" aria-label="${text('Text','Metin')} ${letter}" id="col-${side}" rows="4" maxlength="800" autocomplete="off"></textarea>`;
      const allowed=member.ready===true && member.remaining>0;
      const admin=member.role==='owner';
      const note=text('OpenAI receives only the text shown below and the selected language. Remove personal details first. AI can make mistakes.',
        'OpenAI yalnızca aşağıdaki metni ve seçili dili alır. Önce kişisel bilgileri sil. YZ hata yapabilir.');
      root.innerHTML=`<div class="col-note">
        <small>${admin?text('Owner','Site sahibi'):text('Paid member','Ücretli üye')} · ${esc(member.remaining)} ${text('left today','istek kaldı')}
          ${member.expires?' · '+shortDate(member.expires):''}</small>
        ${allowed?`<p>${note}</p>
        ${review?`<div class="col-preview">${[item.left,item.right,item.question,item.answer].map(value=>`<p dir="auto">${esc(value)}</p>`).join('')}</div>
        <button id="col-review" class="primary">${text('Send for feedback','Yorum almak için gönder')}</button>`:
        `<p>${items?text('Check both excerpts before sending.','İki alıntıyı da kontrol et.'):text('Choose a saved article or write your own. Each excerpt can contain up to 800 characters.','Kayıtlı bir makale seç veya kendin yaz. Her alıntı en fazla 800 karakter olabilir.')}</p>
          <div class="col-fields"><div>${source('left','A')}</div><div>${source('right','B')}</div></div>
          <button id="col-generate" class="primary">${text('Send both and create a question','İkisini gönder ve soru oluştur')}</button>`}`:
          `<p>${member.ready?failure({status:429}):failure({})}</p>`}
        ${admin?`<button id="col-manage">${text('Manage paid access','Ücretli erişimi yönet')}</button><div id="col-admin"></div>`:''}
      </div>`;
      if(admin)$('col-manage').onclick=manage;
      if(allowed && review){
        $('col-review').onclick=()=>run('review',{language:lang,left:item.left,right:item.right,question:item.question,answer:item.answer},data=>{
          if(!valid(data,'feedback','follow'))throw Error();
          member.remaining=data.remaining;
          item.feedback=data;
          root.replaceChildren();feedback();
          $('col-feedback').scrollIntoView({block:'nearest'});
        });
      } else if(allowed){
        if(!preview)preview={left:item.left,right:item.right,refs:item.items?.slice()||[null,null]};
        for(const side of ['left','right']){
          const pick=$('col-'+side+'-pick'), input=$('col-'+side);
          input.value=preview[side];
          pick.onchange=()=>{
            const article=shelf[pick.value];
            preview.refs[side==='left'?0:1]=article||null;
            if(article)preview[side]=input.value=sources.windowAt(article.body);
          };
          input.oninput=()=>{preview[side]=input.value};
        }
        $('col-generate').onclick=()=>{
          const left=$('col-left').value.trim(), right=$('col-right').value.trim();
          if(!left||!right||left===right){
            message(text('Choose two different excerpts.','İki farklı alıntı seç.'));return;
          }
          const chosenRows=preview.refs.map((row,i)=>row?{...row,excerpt:i?right:left}:
            {key:'custom-'+i,kind:'custom',name:sources.label('custom',lang),body:'',excerpt:i?right:left});
          if(chosenRows[0].key===chosenRows[1].key){message(text('Choose two sources.','İki kaynak seç.'));return}
          if(!sources.valid(chosenRows,sources.current())){message(stale());return}
          run('generate',{language:lang,left,right},data=>{
            if(!valid(data,'question','bridge','follow')||data.question.length>160)throw Error();
            member.remaining=data.remaining;
            rounds.set(index,{...data,left,right,items:chosenRows,answer:'',ai:true,previous:item.previous||item});
            preview=null;
            draw();
          });
        };
      }
      root.scrollIntoView({block:'start'});
    }
    function valid(data,...keys){
      return Number.isInteger(data?.remaining)&&data.remaining>=0&&keys.every(k=>typeof data[k]==='string'&&data[k].trim());
    }
    function manage(){
      const section=$('col-admin');
      if(section.firstChild){section.replaceChildren();return}
      section.innerHTML=`<form id="col-grant" autocomplete="off">
        <p>${text('Verify payment separately. This replaces the member’s expiry from today. No payment or email is sent.',
          'Ödemeyi ayrıca doğrula. Seçilen süre bugünden itibaren geçerlidir ve eski tarihin yerine geçer. Ödeme alınmaz, e-posta gönderilmez.')}</p>
        <label class="field">${text('Registered email','Kayıtlı e-posta')}<input type="email" id="col-email" required maxlength="254"></label>
        <label class="field">${text('Access','Erişim')}<select id="col-days">
          ${[30,90,365].map(d=>`<option value="${d}">${d} ${text('days','gün')}</option>`).join('')}
          <option value="0">${text('Revoke now','Şimdi kaldır')}</option></select></label>
        <label><input type="checkbox" id="col-confirm" required> ${text('I verified this membership change.','Üyelik değişikliğini doğruladım.')}</label>
        <button type="submit">${text('Update access','Erişimi güncelle')}</button></form>`;
      const form=$('col-grant');
      form.oninput=e=>{if(e.target.id!=='col-confirm') $('col-confirm').checked=false};
      form.onsubmit=e=>{
        e.preventDefault();
        const email=$('col-email').value.trim(),days=Number($('col-days').value);
        run('grant',{email,days},data=>{
          if(!Number.isSafeInteger(data?.expires))throw Error();
          section.replaceChildren();
          message(data.expires?text('Access granted until ','Erişimin bitiş tarihi ')+shortDate(data.expires):text('Access revoked.','Erişim kaldırıldı.'));
        });
      };
      $('col-email').focus();
    }
    draw();
  }
  return {today,open,pick,pair};
})();
