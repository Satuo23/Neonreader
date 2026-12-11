'use strict';

const banks = {
  en: passages.map((p, i) => [...p, ...secondEnglish[i]]).concat(extraEnglish),
  tr: turkish
};

// The two codes follow the order of each passage's questions.
// D = detail, I = inference, M = main idea, V = vocabulary in context.
const difficulty = {
  en: [3,3,3,2,2,3,2,4,4,2,4,1,2,2,4,4,3,1,2,1],
  tr: [3,2,1,1,2,4,3,4,4,2,3,1,2,2,4]
};
const skills = {
  en: ['MD','MD','VI','ID','MD','MD','DV','ID','II','VI','MD','MI','MD','ID','DD','DM','VD','DD','DI','DD'],
  tr: ['DD','DI','ID','DD','MD','DM','MD','MI','DM','DM','DD','DM','MD','DM','DM']
};

function replaceQuestion(lang, index, slot, code, question, explanation) {
  banks[lang][index].splice(3 + slot * 4, 4, ...question);
  explanationBank[lang][index][slot] = explanation;
  const pair = [...skills[lang][index]];
  pair[slot] = code;
  skills[lang][index] = pair.join('');
}

replaceQuestion('en', 0, 1, 'V', ['What does “habitual” suggest about an error?', 'It has become a repeated pattern', 'It is always intentional', 'It happens only once'],
  'The musician slows down because repeated practice has made the mistaken movement familiar.');
replaceQuestion('en', 5, 1, 'V', ['When water “lingers” in pools, what does it do?', 'Stays there for a while', 'Runs straight downstream', 'Immediately evaporates'],
  'Water held in pools reaches the river more slowly, softening the pulse downstream.');
replaceQuestion('tr', 0, 1, 'V', ['Metinde sesleri “geri planda bırakmak” ne anlama gelir?', 'Onlara daha az dikkat etmek', 'Onların kaynağını araştırmak', 'Hepsini kaydetmek'],
  'Fincan sesleri sürerken arkadaşının sesine odaklanabilirsin. Diğer sesler daha az dikkat çeker.');
replaceQuestion('tr', 3, 1, 'I', ['Ece’nin kutuyu iki eliyle taşıması neyi düşündürür?', 'Annesini hatırlatan fincanı korumak istiyor', 'Kutudan kurtulmak istiyor', 'Yeni bir fincan almak istiyor'],
  'Annesinin çatlağa rağmen kullandığı fincanı özenle sarması, fincanın Ece için taşıdığı değeri gösterir.');
replaceQuestion('tr', 7, 1, 'V', ['Metindeki “ipucu” sözcüğü neyi anlatır?', 'Yorum yapmayı kolaylaştıran belirtiyi', 'Kesin olarak kanıtlanmış bir yargıyı', 'Mektubun teslim tarihini'],
  'Tarihçi, kullanılan sözcüklerden dönemin ilişkilerine dair çıkarımlar yapabilir.');
replaceQuestion('tr', 12, 1, 'I', ['İlk dönemde kütüphane kapalı kaldıysa artış neye bağlı olabilir?', 'İkinci dönemde daha fazla gün açık olmasına', 'Kitapların kesinlikle ucuzlamasına', 'Binanın taşınmış olmasına'],
  'Açık kalınan gün sayısı arttığında günlük ilgi aynı kalsa bile toplam ziyaretçi sayısı artabilir.');

function academic(lang, domain, title, body, pair, first, second, notes) {
  banks[lang].push([banks[lang][domain][0], title, body, ...first, ...second]);
  explanationBank[lang].push(notes);
  skills[lang].push(pair);
  difficulty[lang].push(5);
}
academic('en', 2, 'The unobserved alternative',
  'An evaluation of a commuter subsidy attributed a subsequent increase in employment to the policy. Yet the municipalities that adopted the subsidy were already experiencing unusually rapid growth. The inferential difficulty concerns the counterfactual trajectory of employment in those municipalities had the intervention never occurred. One strategy estimates this trajectory using changes in otherwise comparable municipalities that declined to participate. Its credibility depends on a substantive assumption. In the absence of the subsidy, the two groups would have followed parallel trends, even if their initial employment levels differed. Similar movements before adoption lend plausibility to that assumption. A coincident expansion of childcare exclusively in participating municipalities, however, would undermine the attribution by introducing an independent explanation for the observed divergence.',
  'VI', ['What does “counterfactual trajectory” refer to?', 'How employment would have evolved without the subsidy', 'The observed cost of the program', 'The number of new commuters'],
  ['Which finding would most weaken the causal interpretation?', 'Only participating towns simultaneously expanded childcare', 'The groups initially had different employment levels', 'Both groups had similar trends before adoption'],
  ['The missing comparison is the outcome for the same towns in the absence of the intervention.', 'Childcare could independently raise employment in the treated towns, affecting the comparison.']);
academic('en', 0, 'Signals across scales',
  'Functional imaging studies frequently aggregate responses across participants to identify regions implicated in a cognitive operation. Aggregation can attenuate idiosyncratic noise, yet its interpretability depends on the correspondence between anatomical coordinates and functional organization. Suppose a narrowly selective region occupies a slightly different position in each participant. Averaging signals at identical coordinates could produce an apparently diffuse response even if individual responses were sharply circumscribed. An alternative is to identify the relevant region separately for each participant using an independent task, then quantify its response to the experimental manipulation. Independence matters because selecting a region for its unusually strong response and subsequently evaluating that response on the same observations can inflate the estimated effect.',
  'MI', ['What is the central concern?', 'How combining and selecting signals can shape interpretation', 'How imaging changes anatomical coordinates', 'Why individual responses are always diffuse'],
  ['Why use separate observations for localization and measurement?', 'To reduce bias from selecting unusually strong signals', 'To eliminate every source of noise', 'To force all regions into identical positions'],
  ['Averaging can blur localized effects, while selection can magnify them.', 'Reusing the observations that made a region stand out would favor unusually high estimates.']);
academic('tr', 10, 'Derlemde görünmeyen çeşitlilik',
  'Bir sözcüğün kullanım sıklığındaki artışı dilsel değişimin göstergesi sayabilmek için karşılaştırılan derlemlerin hangi metinlerden oluştuğunu incelemek gerekir. Örneğin erken döneme ait örneklemin çoğunu gazete haberleri, sonraki döneme ait örneklemin çoğunu ise kişisel yazışmalar oluşturuyorsa, gündelik bir ifadenin ikinci derlemde daha sık görülmesi beklenebilir. Bu fark, her bir metin türünün kendi içindeki kullanım oranı sabit kalsa bile ortaya çıkabilir. Araştırmacılar, türlerin iki dönemdeki ağırlıklarını eşitleyerek bileşimden kaynaklanan etkiyi sınırlandırabilir. Bununla birlikte, yazışmaları arşivlerde korunmuş kişilerin eğitim düzeyi dönemler arasında değişiyorsa aynı tür içinde de temsil sorunu sürebilir. Dolayısıyla ağırlıklandırmanın sağladığı düzeltmenin kapsamı, örneklem hakkında hangi bilgilerin mevcut olduğuna bağlıdır.',
  'MI', ['Yazarın temel savı nedir?', 'Sıklık farkını yorumlarken derlemin bileşimi hesaba katılmalıdır', 'Gazete haberleri dil değişimini her zaman tam olarak yansıtır', 'Yazışmaların sayısı her dönemde aynıdır'],
  ['Metin türlerinin oranı eşitlendikten sonra hangi sorun sürebilir?', 'Yazarların eğitim düzeyleri bakımından farklı grupları temsil etmesi', 'Her türün ağırlığının eşitlenmesi', 'Metin türlerinin adlandırılamaması'],
  ['Metin türlerinin oranı değiştiğinde sözcük sıklığı da değişebilir.', 'Tür ağırlıklarını eşitlemek, aynı türde yazan kişilerin özelliklerini eşitlemez.']);
academic('tr', 5, 'Gözlem ile varlık arasındaki mesafe',
  'Sulak alanlarda yürütülen kuş sayımlarında bir türün kayda geçme olasılığı, hem o alanda bulunma hem de bulunduğu takdirde gözlemci tarafından saptanma olasılığına bağlıdır. Sazlıkların yoğunlaşması, kuşların barınabileceği alanı genişletirken gözlemcinin görüşünü kısıtlayabilir. Bu durumda kayıtlardaki azalmayı doğrudan yaşam alanı kaybına bağlamak yanıltıcı olur. Araştırmacılar aynı noktayı kısa aralıklarla yeniden ziyaret ederek bir türün kimi ziyaretlerde saptanıp kimilerinde gözden kaçma sıklığını kestirebilir. Bu kestirimin yorumlanabilmesi için ziyaretler boyunca türün ilgili alandaki varlık durumunun değişmediği varsayılır. Sayımların göç dönemine yayılması ise bu varsayımı zayıflatır. Gözlemler arasındaki farkın ne kadarının yer değiştirmeden kaynaklandığını ayırmak böylece güçleşir.',
  'VI', ['Metindeki “kestirim” ne anlama gelir?', 'Gözlemlerden yararlanılarak yapılan tahmin', 'Gözlem noktasının değiştirilmesi', 'Bitki örtüsünün kesilmesi'],
  ['Göç dönemindeki tekrarlar neden sorun yaratabilir?', 'Bir kuş gerçekten ayrılmış da olabilir, gözden kaçmış da', 'Sazlıkların yoğunluğu mutlaka azalır', 'Gözlemcilerin sayısı her zaman artar'],
  ['Tekrarlanan ziyaretler gözden kaçma olasılığını tahmin etmeye yarar.', 'Göç sırasında alandaki varlık değişebildiği için saptama güçlüğünü ayırmak zorlaşır.']);
