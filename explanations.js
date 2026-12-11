// Explanations are keyed by passage order and correspond to the two questions.
const explanationBank = {
en: [
["The passage says isolating the transition gives the musician better feedback about that movement.","It notes that repeating a mistake can make the movement easier to repeat."],
["The passage recommends checking comparable prices and choosing a range before negotiating.","A reference point is most useful when established before the opening offer."],
["Opportunity cost is the value of the best alternative use of that hour: making buns.","Before a festival, the value of the buns the baker gives up may be higher."],
["Mira has rehearsed a speech, but when the tram arrives only her brother's name feels trustworthy.","The passage says she stands under the awning with a letter in her coat."],
["The light left the galaxy long ago and takes time to reach the telescope.","The passage gives the travel time from the Sun to Earth as roughly eight minutes."],
["A floodplain lets water spread, linger in pools, and soak into the ground.","The passage specifically says some water can soak into the ground."],
["A cache has limited fast storage, so it must make room for new data.","A cache keeps some useful data somewhere it can be retrieved quickly."],
["The different accounts may reveal what each writer had to gain from their version.","The passage names a court file as another source a historian might compare."],
["The stopped clock happens to show the right time, so the true belief depends on luck.","One minute later, the stopped clock would still show seven and would be wrong."],
["The people at the stop share an expectation about arrival order without a written rule.","The visitor may be accustomed to a different way of gathering for a bus."],
["The judgments reflect learned patterns about which sounds can occur together.","These patterns let speakers judge a word they have never heard."],
["A straight line does not show obstacles or the actual path a person must take.","A new crossing can remove a barrier on the route."],
["The clip was real, but an older report showed its claimed context was misleading.","The reporter found an earlier version in a report from another city."],
["The wider frame adds people beside the subject, changing the story viewers may infer.","The second print shows three people waiting beside the woman."],
["The passage says lower layers are generally older in an undisturbed sequence.","A fault can move matching layers apart after they formed."],
["Researchers investigate the reappearance of activity patterns associated with recent experience.","The passage presents sleep as one part of learning alongside practice and feedback."],
["Each additional driver adds a small delay to the people already using the bridge.","The passage identifies available alternatives and the use of toll revenue as fairness considerations."],
["Seeing the medicine beside the cereal bowl links the intended action to breakfast.","The passage says a cue that appears too often may eventually be ignored."],
["Ada finds the folded newspapers her grandfather kept under the bench.","She follows his winter practice of covering the glass panes with newspaper."],
["Leaves intercept sunlight and release water vapor, helping cool the area below.","The passage says a tree needs enough soil, water, and space, as well as ongoing care."]
],
tr: [
["Metinde, kişinin kendi adını duymasının dikkatini başka masaya kaydırabileceği söyleniyor.","Görevler arasında her geçişin zaman ve zihinsel çaba istediği belirtiliyor."],
["Deniz kapının yanındaki kaseyi gördüğünde anahtarlarını oraya bırakmayı hatırlıyor.","Başka kapıdan girmek, alışkanlığı hatırlatan çevre ipucunu değiştirebilir."],
["Akşam yaklaştıkça elde kalan domateslerin bozulma ihtimali artıyor.","Metinde yağmurun pazara gelen kişi sayısını azaltabileceği söyleniyor."],
["Ece rafta sapında ince bir çatlak olan mavi fincanı buluyor.","Fincanı gazeteye sarıp kutunun en üstüne yerleştiriyor."],
["Ay'ın Güneş tarafından aydınlatılan yarısının farklı bölümlerini görürüz.","Metne göre tutulma için Güneş, Dünya ve Ay özel bir dizilişe gelmelidir."],
["Ölen algleri ayrıştıran canlılar sudaki oksijeni kullanır.","Sıcaklık, su akışı ve başlangıç koşulları göletin tepkisini etkileyebilir."],
["Yöntem uygun yarıyı seçerek incelenecek alanı her adımda yaklaşık yarıya indirir.","Ortadaki değere göre yarıyı elemek için listenin sıralı olması gerekir."],
["Başka belgelerle karşılaştırma, mektubun içeriğini ve bağlamını değerlendirmeye yardımcı olur.","Bir belgenin korunmuş olması, içindeki her ifadenin doğru olduğunu göstermez."],
["Arkadaş kitabı bir hafta sonra geri verilmesi koşuluyla ödünç veriyor.","Metin, sonuçları öne çıkaran yaklaşımlarla görevleri öne çıkaranları karşılaştırıyor."],
["Bazı günler bitkiler susuz kaldığı için grup sulama görevlerini çizelgeyle paylaşıyor.","Metin, üyelerin güvenmesini ve gecikmeleri haber vermesini de önemli görüyor."],
["Metinde eski bir sözcüğün yeni anlam kazanabileceği açıklanıyor.","Gazeteler, arkadaş grupları ve çevrim içi topluluklar seçeneklerin dolaşımına katkıda bulunabilir."],
["Metin gölge, yağmurdan korunma ve oturacak yerin yolcular için önemli olduğunu söylüyor.","Konum, yaya geçitleri ve bakım birlikte değerlendirildiğinde erişim daha iyi anlaşılır."],
["Başlangıç sayısı, aynı orandaki artışın kaç ziyaretçiye karşılık geldiğini gösterir.","Dönemlerin aynı uzunlukta olup olmaması karşılaştırmayı etkiler."],
["Metinde iki karenin boyasının aynı olduğu açıkça belirtiliyor.","Karelerin çevresindeki açık ve koyu zeminler algılanan tonu değiştiriyor."],
["Duvar, kıyı boyunca taşınan kumun bir tarafta birikip diğer tarafta azalmasına yol açabilir.","Metin rüzgâr, dalga ve daha geniş alandaki tortu hareketini birlikte incelemeyi öneriyor."]
]
};
