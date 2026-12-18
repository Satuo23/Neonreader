'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const language = $('language');
  const preference = 'neon-reader-language';
  const requested = new URLSearchParams(location.search).get('lang');
  try {
    if (localStorage.getItem(preference) === 'tr') language.value = 'tr';
    const theme = JSON.parse(localStorage.getItem('neon-reader-theme'));
    if (['purple','arctic','matrix','black','paper'].includes(theme)) document.documentElement.dataset.theme = theme;
  } catch { /* The guide also works without browser storage. */ }
  if (['tr','en'].includes(requested)) language.value = requested;
  const text = (en, tr) => language.value === 'tr' ? tr : en;

  // Each entry pairs the English and Turkish heading, then the two answers.
  const guide = {
    faq: [
      [
        'How do I get back to my reading?', 'Okumaya kaldığım yerden nasıl dönerim?',
        'Discover shows your most recent unfinished article or story in this language. Choose Continue reading or Continue trail. Start over shows the complete article. Recently opened lists other readings. Opening a daily highlight leaves your place unchanged.',
        'Keşfet bölümünde bu dilde en son yarım bıraktığın makaleyi veya öyküyü bulabilirsin. Okumaya devam et veya Keşfe devam et seçeneğine dokun. Baştan başla tüm makaleyi gösterir. Son açılanlar bölümünde diğer metinlerini bulabilirsin. Günün vurgusuna bakmak okuma konumunu değiştirmez.'
      ],
      [
        'How do I restore a deleted article?', 'Sildiğim makaleyi nasıl geri yüklerim?',
        'For articles removed in 9.5 or later, choose Undo or open Read → Recently deleted in the original browser and language. You can restore the article, its notes and your place for 30 days. Recovery copies stay on this device, outside backups and sync. Clearing site data removes them.',
        '9.5 ve sonraki sürümlerde sildiğin makaleler için Geri al seçeneğini kullan veya aynı tarayıcıda ve aynı dilde Oku → Son silinenler bölümüne gir. Makaleni, notlarını ve okuma konumunu 30 gün içinde geri yükleyebilirsin. Kurtarma kopyaları yalnızca bu cihazda kalır. Yedeklenmez veya eşitlenmez. Site verilerini temizlersen bu kopyalar silinir.'
      ],
      [
        'How do I start with Neon Rabbit Holes?', 'Neon Rabbit Holes’a nasıl başlarım?',
        'Open Discover and choose an investigation. Each chapter gives you two paths through a fictional case. Choose one to see the consequences, read the sources behind it and continue. Compare both paths without changing your choice. Open Across investigations to follow a link into another story, or try Hidden patterns in Discover to uncover the connection between two short scenes. You can read offline. Opening external sources requires an internet connection.',
        'Keşfet bölümünde bir araştırma seç. Her bölümde kurmaca bir olayın iki farklı yönünü inceleyebilirsin. Bir yol seç, sonucuna bak ve sonraki bölüme geç. Seçimini değiştirmeden iki yolu karşılaştırabilirsin. Araştırmalar arasında bölümünden başka bir hikâyeye geçebilir veya Keşfet’teki Gizli örüntüler ile iki kısa sahne arasındaki bağı bulabilirsin. Çevrimdışı okuyabilirsin. Dış kaynakları açmak için internet gerekir.'
      ],
      [
        'How do I read offline?', 'Çevrimdışı nasıl okuyabilirim?',
        'Open the reader online and check Settings → Install Neon Reader. If setup fails, choose Retry offline setup. Use Install in your browser menu or, on iPhone, Safari → Share → Add to Home Screen. Rabbit Holes, built-in readings, saved text and cards work offline. Opening the original page of a saved link still needs a connection.',
        'İnternete bağlıyken okuyucuyu aç ve Ayarlar → Neon Reader’ı yükle bölümünü kontrol et. Kurulum başarısız olursa Çevrimdışı kurulumu yeniden dene’ye dokun. Tarayıcı menüsünde Yükle’yi, iPhone’da Safari → Paylaş → Ana Ekrana Ekle’yi seç. Neon Rabbit Holes, hazır metinler, kaydettiğin yazılar ve kartlar çevrimdışı çalışır. Kayıtlı bir bağlantının özgün sayfasını açmak için internet gerekir.'
      ],
      [
        'Can I start a trail from my library?', 'Keşfe kendi kitaplığımdan başlayabilir miyim?',
        'In Read, tap Rabbit hole beside a saved article. Or open Discover → From your library → Explore all to start with a highlight, note, bookmark, idea card, insight or word. Search in the current language to jump to a passage. A saved link contributes only its title until you import or paste the text.',
        'Oku bölümünde kayıtlı bir makalenin yanındaki Keşfe çık düğmesine dokun. Bir vurgu, not, yer imi, fikir kartı, çıkarım veya kelimeden başlamak için Keşfet → Kitaplığından → Tümünü keşfet’i seç. İstediğin bölümü bulmak için seçili dilde arama yap. Bir bağlantının metnini içe aktarana veya yapıştırana kadar yalnızca başlığı kullanılır.'
      ],
      [
        'Can I try a different path?', 'Başka bir yol deneyebilir miyim?',
        'Use Back to revisit an earlier decision. Open the trail history to jump back several steps. Discover keeps the latest trail in each language. Clear trail bookmark removes the saved route without changing your saved articles, notes or cards. The old short questions are retired. Their numbers never open an unrelated chapter.',
        'Önceki bir kararı değiştirmek için Geri’ye dokun. Birkaç adım geri gitmek için keşif yolunu aç. Her dildeki son yolculuğun Keşfet bölümünde saklanır. Keşif yer imini kaldır’a basmak makalelerini, notlarını veya kartlarını değiştirmez. Eski kısa sorular kaldırıldı. Eski soru numaralarıyla ilgisiz bir bölüm açılmaz.'
      ],
      [
        'How do I set a reading goal?', 'Okuma hedefimi nasıl belirlerim?',
        'Open Settings → Reading plan. Pick a daily goal and up to three topics. For an optional reading check, read at your own pace in Classic mode and answer two questions. Each language has its own plan. You can change or reset it here.',
        'Ayarlar → Okuma planı bölümünü aç. Günlük hedefini ve en fazla üç konuyu belirle. İstersen Klasik modda kendi hızında okuyup iki soruyu yanıtlayarak seviyeni kontrol et. Her dilin ayrı bir planı var. Planını buradan değiştirebilir veya sıfırlayabilirsin.'
      ],
      [
        'How does Read by depth work?', 'Derinlemesine oku nasıl çalışır?',
        'In Read, choose a saved text or a passage under Reading practice. Select Read by depth and choose a percentage. Your device selects original sentences using paragraph position and repeated words. Tap … to see what was omitted. Short extracts can miss context, so choose 100% to check the source. Select a sentence to make an idea card. This preview leaves your place and scores unchanged.',
        'Oku bölümünde kitaplığındaki bir yazıyı veya Okuma alıştırması bölümündeki bir metni seç. Derinlemesine oku seçeneğine dokun ve bir yüzde seç. Cihazın paragraf konumuna ve tekrarlanan sözcüklere göre özgün cümleleri seçer. Atlanan yerler için … işaretine dokun. Kısa seçkiler bağlamı eksik bırakabilir. Metnin tamamı için %100’ü seç. Fikir kartı oluşturmak için bir cümle seç. Önizleme puanlarını ve kaldığın yeri değiştirmez.'
      ],
      [
        'How do I keep something from a story?', 'Bir hikâyeden nasıl fikir kaydedebilirim?',
        'Open each Original online once before travelling offline. In The Memory Ferry, switch voices, choose a depth and carry a sentence. Some lines change the possible endings. After an ending, choose Review in Neon Reader, write your thoughts and save an idea card for tomorrow. Story progress stays in this browser and is separate from learning backups and sync. Saved idea cards use the same sync and backup settings as your other cards.',
        'Çevrimdışı okumak için önce her hikâyeyi internet bağlantısıyla bir kez aç. Hatıra Vapuru’nda anlatıcıyı değiştir, derinliği seç ve bir cümle taşı. Bazı cümleler sonu değiştirir. Hikâye bitince Neon Reader’da incele seçeneğini aç, düşüncelerini yaz ve yarın için bir fikir kartı kaydet. Hikâyedeki ilerlemen bu tarayıcıda kalır, eşitleme ve öğrenme yedeğine girmez. Kaydettiğin fikir kartları diğer kartlarla aynı eşitleme ve yedekleme ayarlarını kullanır.'
      ],
      [
        'Where can I find a short lesson?', 'Kısa dersleri nerede bulabilirim?',
        'Open Discover → Short lessons. Pick a journey, think through the question, then reveal the explanation. Open the other language, save the idea to Galaxy or try the weekly challenge. Each ten-lesson stage ends with a real-life example. Your weekly answers are self-ratings. They never change quiz scores or XP.',
        'Keşfet → Kısa dersler bölümünde bir yolculuk seç. Soruyu düşün ve açıklamayı aç. Diğer dilde okuyabilir, fikri Galaksi’ye kaydedebilir veya haftalık sınavı deneyebilirsin. Her on dersin sonunda günlük hayattan bir örnek var. Haftalık yanıtlarını kendin değerlendirirsin. Test puanların ve XP değerlerin değişmez.'
      ],
      [
        'How do I highlight a sentence?', 'Bir cümleyi nasıl vurgularım?',
        'In a saved article in Classic, tap a sentence or select text, then choose Highlight. For more options in Classic or a story, tap a sentence and choose the sparkle icon. On a keyboard, focus the passage and press Enter. Close the menu to return to your text.',
        'Klasik modda kayıtlı bir makalede cümleye dokun veya metin seç, ardından Vurgula’ya bas. Klasik modda veya bir hikâyede diğer seçenekler için cümleye dokunup parıltı simgesini seç. Klavyede metne odaklanıp Enter tuşuna bas. Metne dönmek için menüyü kapat.'
      ],
      [
        'Where is the beginning of my article?', 'Makalemin başı nerede?',
        'If you resumed or followed a passage link, choose Start over above the text to read from the beginning. To check your full article without changing progress, choose Read by depth and 100% in your library. Read → Search all includes both languages on this device.',
        'Kaldığın yerden devam ettiysen veya belirli bir bölümü açtıysan metnin üstündeki Baştan başla seçeneğine dokun. İlerlemeni değiştirmeden tam metni görmek için kitaplığında Derinlemesine oku ve %100 seçeneklerini seç. Oku → Tümünde ara bu cihazdaki iki dili de kapsar.'
      ],
      [
        'Where are highlights saved?', 'Vurgular nereye kaydedilir?',
        'Highlights in your library follow your article backup and sync settings. Marks in built-in practice texts and Rabbit Holes stay in this browser. Marks in unsaved practice last for one reading. Save adds an article bookmark or keeps a quote from other readings. Explain uses nearby sentences and language cues offline. Listen needs a voice installed on this device.',
        'Kitaplığındaki vurgular için makalenin yedekleme ve eşitleme ayarları geçerlidir. Hazır alıştırma ve keşiflerdeki vurgular bu tarayıcıda kalır. Kaydedilmemiş bir metindeki vurgular okuma bitince silinir. Kaydet, makaleye yer işareti ekler veya diğer metinlerden bir alıntı saklar. Açıkla, çevrimdışı olarak çevredeki cümlelerden ve dil ipuçlarından yararlanır. Dinle için cihazda yüklü bir ses gerekir.'
      ],
      [
        'How do I adjust the reading guide?', 'Okuma kılavuzunu nasıl ayarlarım?',
        'In Classic, use the sliders button to pause and set a line, paragraph or ruler. Choose a page colour and optional background sound, then Resume. Tap a line to move the guide. Double-tap a word for dictionary options. Swipe right on a paragraph to save an insight, or use Save idea. You can undo it for 15 seconds.',
        'Klasik modda ayar simgesiyle duraklat. Satır, paragraf veya cetvel seç. Sayfa rengini ve istersen ortam sesini ayarla, ardından devam et. Kılavuzu taşımak için satıra, sözlük için kelimeye iki kez dokun. Çıkarım kaydetmek için paragrafı sağa kaydır veya Fikir kaydet’e bas. 15 saniye içinde geri alabilirsin.'
      ],
      [
        'Where is my place saved?', 'Kaldığım yer nereye kaydedilir?',
        'In Read → Reading practice, choose Continue to return to your last unfinished Classic passage in this language. Continuing and opening both languages in a course are untimed practice. You can restart a fresh timed read. Full backups and optional sync include your reading position, bookmarks, collections, plans and queue. Short lesson progress and reading guides stay in this browser.',
        'Bu dilde yarım bıraktığın son Klasik metne dönmek için Oku → Okuma alıştırması bölümünde Devam et’i seç. Kaldığın yerden devam etmek ve kursta iki dili açmak süresiz alıştırmadır. Süreli okumayı baştan başlatabilirsin. Tam yedek ve isteğe bağlı eşitleme okuma konumunu, yer imlerini, koleksiyonları, planları ve okuma sırasını içerir. Kısa derslerdeki ilerlemen ve okuma kılavuzların bu tarayıcıda kalır.'
      ],
      [
        'How do I organise my reading?', 'Okumalarımı nasıl düzenlerim?',
        'Open Read → Reading queue. Add saved articles individually or by collection. Set a goal, choose the order and save. Reading practice suggests the next unfinished article after your current read. Each language has its own list. Clearing a list keeps your articles.',
        'Oku → Okuma sırası bölümünü aç. Kayıtlı makaleleri tek tek veya koleksiyon olarak ekle. Hedefi ve sırayı seçip kaydet. Okuma alıştırması bölümünde, okumakta olduğun makaleden sonra sıradaki bitmemiş makale önerilir. Her dilin ayrı bir listesi vardır. Listeyi temizlersen makalelerin korunur.'
      ],
      [
        'Can I use my own material in Galaxy?', 'Galaksi’de kendi kayıtlarımı kullanabilir miyim?',
        'Choose Galaxy → Pair my material or Connect in Galaxy beside an article. Pick two items in the active language. Search within a long article to start near a passage, or paste your own text. A saved link uses its title only. Notes and highlighted quotes are separate choices. Save your answer as a card to add a star. Select a gold marker to revisit a source.',
        'Galaksi → Kayıtlarımı eşleştir seçeneğini veya bir makalenin yanındaki Galakside bağla düğmesini kullan. Seçili dilde iki kayıt belirle. Uzun makalede arama yaparak istediğin bölümden başla ya da kendi metnini yapıştır. Bağlantının yalnızca başlığı kullanılır. Notu ve vurguyu ayrı ayrı seçebilirsin. Yanıtını kart olarak kaydettiğinde yeni bir yıldız oluşur. Kaynağa dönmek için altın işareti seç.'
      ],
      [
        'How do I connect ideas?', 'Fikirleri nasıl bağlarım?',
        'Open Galaxy and select a concept. Compare it with a suggestion or choose another card. Suggestions come from shared words on this device. You decide whether one idea supports, contrasts with, explains, applies to or relates to another. Explore paths to see the connections you saved.',
        'Galaksiyi aç ve bir kavram seç. Önerilen veya seçtiğin bir kartla karşılaştır. Öneriler bu cihazdaki ortak sözcüklere dayanır. İki fikir arasındaki destek, çelişki, açıklama, uygulama veya ilişkiyi sen belirlersin. Kaydettiğin bağlantıları görmek için yolları incele.'
      ],
      [
        'How do I continue a course?', 'Kursa nasıl devam ederim?',
        'Choose Discover → Courses and start any lesson. For longer texts, open Read → Reading practice → Browse readings → Long reads. Finish a timed reading and answer both questions to complete the lesson. Return to Reading practice for the next lesson. English and Turkish progress are separate.',
        'Keşfet → Kurslar bölümünden istediğin derse başla. Uzun metinler için Oku → Okuma alıştırması bölümündeki metin listesinden Uzun metinler’i seç. Dersi tamamlamak için süreli okumayı bitirip iki soruyu da yanıtla. Sonraki dersi Okuma alıştırması bölümünde bulabilirsin. İngilizce ve Türkçe ilerlemen ayrı tutulur.'
      ],
      [
        'Can I listen and practise pronunciation?', 'Dinleyip telaffuz çalışabilir miyim?',
        'Start a Classic reading. Focus hides distractions. Listen uses an installed local voice in the selected language. Choose Play or Practice words to stop timing. Tap a word and repeat it aloud. No microphone is used. Listening quizzes do not add XP, speed data or course credit.',
        'Klasik okumaya başla. Odaklan ile ekrandaki ayrıntıları gizle. Dinle, seçtiğin dilde cihazda yüklü bir ses kullanır. Oynat veya Kelime çalış ile süre ölçümü biter. Bir kelimeye dokun ve sesli tekrarla. Mikrofon kullanılmaz. Dinleme testleri XP, hız ölçümü veya ders ilerlemesi sağlamaz.'
      ],
      [
        'What does Progress measure?', 'İlerleme neyi ölçer?',
        'In Remember → Progress, compare first reads of similar length at the same level and pace setting. Words counts distinct saved terms in your current deck. Select a bar to see the dates. Skills compares subjects after three different readings in each. This week compares two seven-day periods in the current language. The downloadable picture combines both languages.',
        'Hatırla → İlerleme bölümünde aynı seviye ve hız ayarında, benzer uzunluktaki ilk okumalarını karşılaştır. Kelime sayısı destendeki farklı kelimeleri gösterir. Tarihleri görmek için çubuğa dokun. Beceriler her konudan üç farklı metin okuduğunda konuları karşılaştırır. Bu hafta, seçili dilde yedişer günlük iki dönemi karşılaştırır. İndirilen görsel iki dili birleştirir.'
      ],
      [
        'How do I turn a link into an article?', 'Bir bağlantının tam metnini nasıl kaydederim?',
        'On Android, share a public link to the installed app, or paste it in Read → Save article. Choose Import full text, check the start and end of the preview, then Save to library. For a saved excerpt, check Manage. Save a copy keeps the original with its notes.',
        'Android’de herkese açık bağlantıyı yüklü uygulamayla paylaş veya Oku → Makale kaydet bölümüne yapıştır. Tam metni al’a dokun, önizlemenin başını ve sonunu kontrol et ve Kitaplığa kaydet’i seç. Kayıtlı bir alıntı için Yönet menüsüne bak. Kopya kaydet seçeneği özgün metni notlarıyla birlikte korur.'
      ],
      [
        'Why didn’t the full text load?', 'Tam metin neden yüklenmedi?',
        'The first import may take a minute. You can cancel without losing a saved link. If the service is busy, wait as directed and choose Retry import. If a publisher blocks access or only an excerpt loads, open the original and paste text you have permission to save. Open file also accepts UTF-8 TXT and HTML files up to 2 MiB. Saved text is limited to 80,000 characters.',
        'İlk işlem bir dakika sürebilir. İptal edersen kayıtlı bağlantın korunur. Hizmet yoğunsa belirtilen süre kadar bekleyip Yeniden dene’yi seç. Yayıncı erişimi kısıtlıyorsa veya yalnızca bir alıntı görünüyorsa orijinali aç ve kaydetme iznin olan metni yapıştır. Dosya aç ile en fazla 2 MiB boyutunda UTF-8 TXT ve HTML dosyalarını da kullanabilirsin. Metin sınırı 80.000 karakterdir.'
      ],
      [
        'Where is my draft?', 'Taslağımı nerede bulurum?',
        'Use the same browser and language, then choose Read → Resume draft. Check the link before saving because the editor may omit private or incomplete addresses. Discard draft leaves the library entry intact. If the editor warns it cannot save, copy your changes before closing.',
        'Aynı tarayıcı ve dilde Oku → Taslağa devam et’i seç. Özel veya eksik adresler taslağa eklenmeyebilir. Kaydetmeden önce bağlantıyı kontrol et. Taslağı sil seçeneği kitaplıktaki kaydı korur. Kayıt uyarısı görürsen kapatmadan önce değişikliklerini kopyala.'
      ],
      [
        'How do I move my work to another device?', 'Çalışmalarımı başka bir cihaza nasıl taşırım?',
        'Save drafts to the library first. In Settings → Export or restore learning data, choose Export learning backup. Transfer the private JSON file. On the other device, choose Preview backup restore, check the changes and select Restore now. The file merges with existing data. When the text matches, reading position and notes can merge separately. For matching items the latest edit wins, and this device keeps ties. Old backups can bring back deleted items.',
        'Önce taslaklarını kitaplığa kaydet. Ayarlar → Öğrenme verilerini dışa aktar veya geri yükle bölümünde Öğrenme yedeğini dışa aktar’ı seç. JSON dosyasını gizli tutarak diğer cihaza aktar. Orada Yedeği geri yükle’yi seç, değişiklikleri kontrol et ve Şimdi geri yükle’ye dokun. Veriler birleştirilir. Metin aynıysa okuma konumu ve notlar ayrı ayrı birleştirilebilir. Eşleşen kayıtlarda son değişiklik, zamanlar eşitse bu cihazdaki sürüm korunur. Eski yedekler silinen kayıtları geri getirebilir.'
      ],
      [
        'Why is a reading missing from Progress?', 'Okumam neden İlerleme’de görünmüyor?',
        'A timed result needs at least three seconds and a pace of 900 words per minute or less. You can still take the quiz for practice. If the browser cannot save a result, choose Retry save or Download session. Restore that file through the backup tools.',
        'Süreli sonuç için en az üç saniye ve dakikada en çok 900 kelimelik bir hız gerekir. Yine de alıştırma için testi çözebilirsin. Tarayıcı sonucu kaydedemezse Tekrar kaydet veya Oturumu indir’i seç. Dosyayı yedekleme araçlarıyla geri yükleyebilirsin.'
      ],
      [
        'How do idea cards work?', 'Fikir kartları nasıl çalışır?',
        'Turn a highlight or reading into a question. The first review is due in 24 hours. Try to answer before revealing the card, then rate your recall. Progress groups these ratings by actual time between reviews. Quiz accuracy is scored separately.',
        'İşaretlediğin bir bölümü veya okuduğun metni soruya dönüştür. İlk tekrar 24 saat sonra gelir. Kartı açmadan önce yanıtlamayı dene, sonra ne kadar hatırladığını değerlendir. İlerleme, bu değerlendirmeleri tekrarlar arasında geçen süreye göre gruplar. Test başarısı ayrıca hesaplanır.'
      ]
    ],
    privacy: [
      [
        'In this browser', 'Bu tarayıcıda',
        'You can read without an account. This browser stores your library, drafts, highlights, notes, cards, history and preferences. Anyone using the same browser profile may see them. Drafts stay here and are excluded from backups and sync. Search runs on this device. It skips drafts and items saved only in your account.',
        'Hesap açmadan okuyabilirsin. Kitaplığın, taslakların, işaretlemelerin, notların, kartların, geçmişin ve tercihlerin bu tarayıcıda saklanır. Aynı tarayıcı profilini kullananlar bunları görebilir. Taslaklar burada kalır, yedeklemeye ve eşitlemeye dahil edilmez. Arama bu cihazda çalışır. Taslakları ve yalnızca hesabında saklanan içerikleri atlar.'
      ],
      [
        'Neon Rabbit Holes', 'Neon Rabbit Holes',
        'These investigations run on this device. They skip drafts and material stored only in your account. The reader compares passages with chapter topics and 20 bilingual patterns. Side-by-side quotes highlight wording that may signal a change in direction, confidence, scope, percentages, negation or causality. It can suggest connections between different expressions and jump to evidence deeper in an article. These are hypotheses, not AI interpretations or proof of agreement; unfamiliar concepts may have no automatic match. Open the passages to check them. No library text goes to AI and no saved link opens automatically. This browser saves the latest trail in each language, including record IDs, offsets and story choices. Your place in Hidden patterns is also remembered locally for each language. Trails and pattern position stay out of backups and sync. Insights saved to Galaxy follow your usual backup and sync settings.',
        'İncelemeler bu cihazda çalışır. Taslaklar ve yalnızca hesabında saklanan içerikler taranmaz. Okuyucu, metinleri araştırma konuları ve 20 farklı örüntüyle karşılaştırır. İki alıntıyı yan yana getirerek yön, kesinlik, kapsam, yüzde, olumsuzluk veya nedensellik açısından farklılık olabilecek ifadelere dikkat çeker. Farklı ifadeler arasındaki bağlantıları önerebilir ve makalenin ilerleyen kısımlarındaki kanıtlara geçebilir. Bunlar yapay zekâ yorumu veya görüş birliği kanıtı değil, varsayımlardır; bilinmeyen kavramlar otomatik eşleşmeyebilir. Metinleri açıp karşılaştırabilirsin. Kitaplığın yapay zekâya gönderilmez, bağlantılar kendiliğinden açılmaz. Tarayıcı her dildeki son yolculuğun için kayıt kimliklerini, konumları ve hikâye seçimlerini saklar. Gizli örüntülerde kaldığın yer de her dil için bu cihazda tutulur. Yolculuklar ve örüntü konumu yedeklenmez veya eşitlenmez. Galaksi’ye kaydettiğin çıkarımlar normal yedekleme ve eşitleme ayarlarına tabidir.'
      ],
      [
        'Public links and Android shares', 'Herkese açık bağlantılar ve Android paylaşımları',
        'Share only public material. Android can put the title, text and link in the page address (GET). The site host may receive them before offline handling is active. The app removes the share fields from browser history. As with other web requests, hosts can see connection details such as your IP address.',
        'Yalnızca herkese açık içerik paylaş. Android, başlığı, metni ve bağlantıyı sayfa adresine ekleyebilir (GET). Çevrimdışı işleme etkinleşmeden önce bunlar site sunucusuna ulaşabilir. Uygulama, paylaşım alanlarını tarayıcı geçmişinden kaldırır. Sunucular, diğer web isteklerinde olduğu gibi IP adresi gibi bağlantı bilgilerini görebilir.'
      ],
      [
        'Importing articles', 'Makale alma',
        'Import full text sends the public URL to Neon Reader’s import service, which requests the page without your publisher login. Sites running without that service request the page directly. Never import private or signed links. Pasting text and opening files work locally. The original link can remain in the library and in exported files.',
        'Tam metni al, herkese açık bağlantıyı Neon Reader’ın metin alma hizmetine gönderir. Hizmet, sayfayı yayıncıdaki oturumunu kullanmadan ister. Bu hizmeti kullanmayan kurulumlarda sayfa doğrudan yayıncıdan istenir. Özel veya imzalı bağlantılar kullanma. Metin yapıştırma ve dosya açma cihazında gerçekleşir. Özgün bağlantı kitaplıkta ve dışa aktarılan dosyalarda kalabilir.'
      ],
      [
        'Dictionary and questions', 'Sözlük ve sorular',
        'The built-in glossary works offline. Online word lookup sends the word to Free Dictionary for English or TDK for Turkish. You can write your own questions offline.',
        'Yerleşik sözlük çevrimdışı çalışır. Çevrimiçi arama kelimeyi İngilizce için Free Dictionary, Türkçe için TDK hizmetine gönderir. Kendi sorularını çevrimdışı yazabilirsin.'
      ],
      [
        'Collision Engine and optional AI', 'Fikir Çarpışması ve isteğe bağlı yapay zekâ',
        'Daily pairs use your study topics and recent reading on this device. Pairing uses local saved items and skips drafts and account-only items. A card can keep links to both sources. Check the question and answer for private details before saving. Answers stay in the open activity unless you save a card or choose to send them. AI is for the owner and paid members. Choosing AI checks your session and membership. Each send shares the two excerpts and language with Neon Reader and OpenAI. Feedback also includes the displayed question and your answer. Remove personal details first. OpenAI may retain safety logs for up to 30 days. Neon Reader tracks access expiry and request counts. An interrupted attempt can count. Saved cards follow your usual backup and sync settings.',
        'Günün ikilisi bu cihazdaki konularına ve son okumalarına göre seçilir. Eşleştirme cihazdaki kayıtları kullanır. Taslakları ve yalnızca hesaptaki öğeleri atlar. Kart iki kaynağa da bağlanabilir. Kaydetmeden önce soru ve yanıttaki kişisel bilgileri kontrol et. Yanıtın, kart olarak kaydetmedikçe veya göndermedikçe açık etkinlikte kalır. Yapay zekâyı site sahibi ve ücretli üyeler kullanabilir. Bu seçeneği açtığında oturumun ve üyeliğin denetlenir. Her gönderimde iki alıntı ve seçili dil Neon Reader ve OpenAI ile paylaşılır. Geri bildirim için soru ve yanıtın da gönderilir. Önce kişisel bilgileri sil. OpenAI güvenlik kayıtlarını 30 güne kadar saklayabilir. Neon Reader erişim süresini ve istek sayısını kaydeder. Yarıda kalan istekler de sayılabilir. Kaydettiğin kartlar normal yedekleme ve eşitleme ayarlarına tabidir.'
      ],
      [
        'Optional account and sync', 'İsteğe bağlı hesap ve eşitleme',
        'Email sign-in uses the website and its local mail service. A browser cookie and a tab-specific value keep you signed in for up to 12 hours. The service stores a keyed identifier for your email. Temporary code and rate-limit records expire. Hosting and mail logs may contain addresses. Preview sync reads your cloud copy. Merge uploads the changes you confirm in both languages. The account shelf is separate. Cloud copies are encrypted by the server, which can also decrypt them. Use a separate browser profile on shared devices.',
        'E-posta ile giriş için site ve yerel posta hizmeti kullanılır. Tarayıcı çerezi ve sekmeye özgü bir değer oturumunu en fazla 12 saat açık tutar. E-posta adresin için anahtarlı bir tanımlayıcı saklanır. Kodların ve istek sınırı kayıtlarının süresi dolar. Sunucu ve posta günlükleri adres içerebilir. Önizleme bulut kopyanı okur. Birleştirme, iki dilde onayladığın değişiklikleri yükler. Hesap rafı ayrıdır. Sunucu bulut kopyalarını şifreler ve şifreyi çözebilir. Ortak cihazda ayrı tarayıcı profili kullan.'
      ],
      [
        'When does automatic sync run?', 'Otomatik eşitleme ne zaman çalışır?',
        'Opt in separately in each signed-in tab under Read → Account & sync. Review the first merge carefully. While this tab is visible and online, later changes sync automatically in both languages. Sync waits during reading and editing. It pauses if incompatible edits or missing records need review. Check the status before closing the tab.',
        'Oku → Hesap ve eşitleme bölümünden giriş yaptığın her sekmede ayrı ayrı etkinleştir. İlk birleştirmeyi dikkatle incele. Sekme görünür ve çevrimiçiyken sonraki değişiklikler iki dilde otomatik olarak eşitlenir. Okurken ve düzenlerken eşitleme bekler. İncelemen gereken çakışmalar veya eksik kayıtlar varsa duraklar. Sekmeyi kapatmadan önce durumu kontrol et.'
      ],
      [
        'Your account data', 'Hesap verilerin',
        'In Account & sync, download your account archive to keep the Read Later shelf and last sync copy. Export a separate learning backup for unsynced data. To delete the account, review what will be removed and confirm with a fresh email code. This erases the account, shelf and sync copy and ends all sessions. Device data and downloads remain.',
        'Hesap ve eşitleme bölümünden hesap arşivini indirerek Sonra Oku rafını ve son eşitleme kopyanı sakla. Eşitlenmemiş veriler için ayrıca öğrenme yedeği al. Hesabı silmek için silinecekleri inceleyip yeni bir e-posta koduyla onayla. Hesap, raf ve eşitleme kopyası silinir, tüm oturumlar sona erer. Cihazdaki veriler ve indirdiğin dosyalar kalır.'
      ],
      [
        'Removing copies', 'Kopyaları kaldırma',
        'Signing out leaves local data in place. After backing up anything you need, clear site data in your browser to remove local copies. Deleting an item on one device leaves other copies intact. Delete sync copy removes the synced backup only. Your account, Read Later shelf, local files and downloaded backups remain separate.',
        'Çıkış yaptığında yerel veriler kalır. Gerekli verileri yedekledikten sonra yerel kopyaları kaldırmak için tarayıcıdaki site verilerini temizle. Bir cihazdaki kaydı silmek diğer kopyaları etkilemez. Eşitleme kopyasını sil yalnızca eşitlenen yedeği kaldırır. Hesabın, Sonra Oku rafın, yerel dosyaların ve indirdiğin yedekler ayrı kalır.'
      ],
      [
        'Backups and feedback', 'Yedekler ve geri bildirim',
        'Keep backup files private. They may contain articles, links and notes. The feedback form only prepares text for you to copy or download. It adds no reading history, account details or device identifiers. Check your message before sharing it.',
        'Yedeklerini gizli tut. Makaleler, bağlantılar ve notlar içerebilirler. Geri bildirim formu yalnızca kopyalaman veya indirmen için bir metin hazırlar. Okuma geçmişini, hesap bilgilerini veya cihaz kimliğini eklemez. Paylaşmadan önce iletini kontrol et.'
      ]
    ],
    terms: [
      [
        'Using the beta', 'Beta sürümünü kullanma',
        'Neon Reader is a reading and study tool. Use the pace, quiz and recall results to guide your practice. They are estimates for personal use and cannot certify proficiency.',
        'Neon Reader bir okuma ve çalışma aracıdır. Hız, test ve hatırlama sonuçlarını alıştırmalarına yön vermek için kullan. Bunlar kişisel tahminlerdir ve yeterlilik belgesi yerine geçmez.'
      ],
      [
        'Respect authors and access limits', 'Yazarlara ve erişim sınırlarına saygı',
        'Only import, save or share material you have permission to use. Keep source credits. Don’t bypass paywalls, sign-in requirements or publisher restrictions. Check extracted text and generated questions against the original.',
        'Yalnızca kullanma iznin olan içerikleri al, kaydet veya paylaş. Kaynak bilgilerini koru. Ödeme, oturum açma veya yayıncı kısıtlamalarını aşmaya çalışma. Alınan metni ve üretilen soruları özgün kaynakla karşılaştır.'
      ],
      [
        'Protect your work and other readers', 'Çalışmalarını ve diğer okurları koru',
        'Keep sign-in codes and private files to yourself. Don’t overload the importer or try to access another person’s data. External services you choose to use have their own terms and privacy practices.',
        'Giriş kodlarını ve özel dosyalarını paylaşma. Metin alma hizmetine aşırı yük bindirme veya başkasının verilerine erişmeye çalışma. Kullanmayı seçtiğin dış hizmetlerin kendi koşulları ve gizlilik uygulamaları vardır.'
      ],
      [
        'Keep a backup', 'Yedek al',
        'Beta features can change or be unavailable. Browser storage can be cleared or run out of space. Save drafts to your library and export a private backup regularly, especially before switching devices.',
        'Beta özellikleri değişebilir veya kullanılamayabilir. Tarayıcı depolama alanı temizlenebilir veya dolabilir. Özellikle cihaz değiştirmeden önce taslaklarını kitaplığına kaydet ve düzenli olarak özel bir yedek al.'
      ]
    ]
  };

  $('language-icon').innerHTML = glyph('language',17);
  $('language-arrow').innerHTML = glyph('chevron',15);
  const links = document.querySelectorAll('nav a');
  for (const link of links) link.insertAdjacentHTML('afterbegin',glyph(link.dataset.icon,19));
  const labels = [...document.querySelectorAll('[data-tr]')].map(el => [el,el.textContent]);

  function render() {
    document.documentElement.lang = language.value;
    for (const [el,en] of labels) el.textContent = text(en,el.dataset.tr);
    $('preview').querySelector('summary').insertAdjacentHTML('beforeend',glyph('chevron',18));
    for (const [id,entries] of Object.entries(guide)) {
      const list = $(id).querySelector('.entries');
      const expanded = [...list.querySelectorAll('details')].map(el => el.open);
      list.replaceChildren();
      entries.forEach(([en,tr,answer,yanit],i) => {
        const heading = document.createElement(id === 'faq' ? 'summary' : 'h3');
        heading.textContent = text(en,tr);
        const body = document.createElement('p');
        body.textContent = text(answer,yanit);
        if (id === 'faq') {
          const details = document.createElement('details');
          details.open = expanded[i] ?? i === 0;
          heading.insertAdjacentHTML('beforeend',glyph('chevron',18));
          details.append(heading,body);
          list.append(details);
        } else list.append(heading,body);
      });
    }
    updateNote();
  }

  function showTopic(moveFocus) {
    const current = [...links].find(link => link.hash === location.hash) || links[0];
    for (const link of links) {
      $(link.hash.slice(1)).hidden = link !== current;
      if (link === current) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    const title = $(current.hash.slice(1) + '-title');
    document.title = title.textContent + ' · Neon Reader';
    if (moveFocus) {
      title.focus({preventScroll:true});
      title.parentElement.scrollIntoView({block:'start'});
    }
  }

  language.onchange = () => {
    try { localStorage.setItem(preference,language.value); } catch {}
    if (requested) {
      const url = new URL(location.href);
      url.searchParams.set('lang',language.value);
      history.replaceState(null,'',url);
    }
    render();
    showTopic(false);
  };
  window.addEventListener('hashchange',() => showTopic(true));

  const form = $('feedback-form'), message = $('message'), report = $('report'), status = $('status');
  function updateNote() {
    message.setCustomValidity('');
    status.textContent = '';
    report.value = [
      document.querySelector('.release').textContent,
      $('kind').selectedOptions[0].textContent + ' · ' + $('area').selectedOptions[0].textContent,
      '',
      message.value.trim()
    ].join('\n');
  }

  form.oninput = updateNote;
  form.onsubmit = async event => {
    event.preventDefault();
    updateNote();
    if (!message.value.trim()) {
      message.setCustomValidity(text('Write a short note first.','Önce kısa bir açıklama yaz.'));
      message.reportValidity();
      return;
    }
    if (event.submitter?.value === 'download') {
      const file = new Blob([report.value],{type:'text/plain;charset=utf-8'});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'neon-reader-feedback.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href),30000);
      status.textContent = text('Download requested. Check your downloads.','İndirme istendi. İndirilen dosyalarını kontrol et.');
      return;
    }
    try {
      await navigator.clipboard.writeText(report.value);
      status.textContent = text('Note copied.','Metin kopyalandı.');
    } catch {
      $('preview').open = true;
      report.focus();
      report.select();
      status.textContent = text('Copy the selected note manually or download it.','Seçili metni elle kopyala veya indir.');
    }
  };
  render();
  showTopic(false);
})();
