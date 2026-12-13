'use strict';

// Depth describes the question. SRS level belongs to the review scheduler.
const ConceptCards = (() => {
  const uuid = value => typeof value === 'string' &&
    /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value);

  function excerpt(value, limit) {
    return value.length > limit ? value.slice(0,limit-1).replace(/[\uD800-\uDBFF]$/, '') + '…' : value;
  }
  function stages(lang, source = '', builtIn = false) {
    const title = source.trim().replace(/\s+/gu, ' ');
    // The input's maxlength counts UTF-16 units, including surrogate pairs.
    const name = excerpt(title,72);
    const passage = name ? '“' + name + '”' : 'this passage';
    const metin = name ? '“' + name + '” metni' : 'Bu metin';
    const metinde = name ? metin + 'nde' : 'Bu metinde';
    const metnin = name ? metin + 'nin' : 'Bu metnin';
    const rows = lang === 'tr' ? [
      ['Tanıma', metinde + ' hangi kavram öne çıkıyor ve neyi ifade ediyor?',
        'Bir kavram seç ve ne anlama geldiğini kısaca yaz.'],
      ['Anlama', metnin + ' ana fikrini bir arkadaşına nasıl anlatırsın?',
        'Ana fikri kendi sözcüklerinle anlat ve bir örnek ver.'],
      ['Çıkarım', metinde + 'n hangi sonucu çıkarabilirsin? Hangi iki ipucu bu sonucu destekliyor?',
        'Açıkça söylenmeyen bir sonuç bul ve metinden iki ipucuyla destekle.'],
      ['Uygulama', metinde + 'ki fikri günlük hayatta hangi kararı verirken kullanabilirsin?',
        'Yeni bir durum düşün. Neyi farklı yapacağını ve nedenini açıkla.'],
      ['Eleştirel düşünme', metin + ' hangi varsayıma dayanıyor? Hangi kanıt bu varsayımı çürütebilir?',
        'Bir varsayım belirle ve geçerli olmayabileceği bir örnek ver.']
    ] : [
      ['Recognition', 'What key term appears in ' + passage + ', and what does it mean?',
        'Name one concept and give a short definition.'],
      ['Comprehension', 'How would you explain the main idea of ' + passage + ' to a friend?',
        'Use your own words and add an example.'],
      ['Inference', 'What can you infer from ' + passage + '? Which two clues support it?',
        'Draw a conclusion the author leaves unstated. Point to two clues in the text.'],
      ['Application', 'When could the idea in ' + passage + ' change a decision you make?',
        'Imagine a new situation. Describe what you would do differently and why.'],
      ['Critical thinking', 'What assumption does ' + passage + ' rely on? What evidence could challenge it?',
        'Name an assumption and give one example where it might fail.']
    ];
    if (builtIn && Object.hasOwn(conceptQuestions[lang],source)) {
      const questions = conceptQuestions[lang][source];
      const tips = lang === 'tr' ? [
        'Metindeki belirli bir ayrıntıyı ya da kavramı hatırla.',
        'Fikri kendi sözcüklerinle anlat.',
        'Vardığın sonucu metindeki bir ipucuyla destekle.',
        'Fikri yeni bir örnekte kullan ve seçimini açıkla.',
        'Yargını savun ve farklı bir olasılığı değerlendir.'
      ] : [
        'Recall one specific detail or concept from the reading.',
        'Explain the idea in your own words.',
        'Use a clue from the text to support your conclusion.',
        'Try the idea in a new situation. Explain your choice.',
        'Defend your view and consider a different explanation.'
      ];
      return rows.map(([label],i) => [label, questions[i], tips[i]]);
    }
    return rows;
  }

  function canLink(card, lang) {
    return card.kind === 'concept' && card.language === lang && uuid(card.id);
  }

  // Check the latest deck inside the write lock. A selected link may have
  // disappeared in another tab while the reader was composing their answer.
  function prepare(input, cards, now = Date.now()) {
    const {language, depth, articleId, linkedId, source, sourceURL, context, studyType} = input;
    const scope = uuid(articleId) ? articleId : undefined;
    const term = input.term.trim().replace(/\s+/gu, ' ');
    const answer = input.answer.trim();
    if (!['en', 'tr'].includes(language) || !Number.isInteger(depth) || depth < 1 || depth > 5 ||
        !term || term.length > 160 || !answer || answer.length > 1500) return {error:'invalid'};
    const folded = s => s.trim().normalize().replace(/\s+/gu, ' ').toLocaleLowerCase(language);
    if (cards.some(card => canLink(card,language) && card.articleId === scope && folded(card.term) === folded(term))) return {error:'duplicate'};
    if (linkedId && !cards.some(card => card.id === linkedId && canLink(card,language))) return {error:'missing'};
    const card = {
      id:crypto.randomUUID(), language, kind:'concept', term, answer, depth,
      level:0, created:now, updated:now, due:now + 86400000
    };
    if (scope) card.articleId = scope;
    if (studyType === 'insight') card.studyType = 'insight';
    if (linkedId) card.links = [linkedId];
    if (source) card.source = source;
    if (context) card.context = excerpt(context,1600);
    if (sourceURL) {
      const api = typeof module === 'undefined' ? NeonAccount : require('./account-api.js');
      const url = api.articleURL(sourceURL);
      if (url) card.sourceURL = url;
    }
    return {card};
  }
  return {stages, canLink, prepare};
})();

function conceptStage(depth) {
  return ConceptCards.stages(language)[depth - 1]?.[0] || '';
}

function newConcept({source = '', sourceURL, articleId, context = '', depth = 1, linkedId, builtIn = false, studyType, onSaved} = {}) {
  const lang = language;
  const insight = studyType === 'insight';
  const fromBank = builtIn || (!articleId && banks[lang].some(p => p[1] === source && p[2] === context));
  const stages = ConceptCards.stages(lang, source, fromBank);
  const candidates = deck().filter(card => ConceptCards.canLink(card,lang));
  modal.onclose = null;
  modal.innerHTML = `<form id="concept-form" aria-labelledby="concept-title">
    <div class="concept-head"><h2 id="concept-title">${insight ? text('Add a key insight','Önemli çıkarım ekle') : text('Create an idea card','Fikir kartı oluştur')}</h2>
      <small>${text('First review in 24 hours','İlk tekrar 24 saat sonra')}</small></div>
    <details id="concept-context" ${context ? '' : 'hidden'}>
      <summary>${text('Check the original passage','Kaynak metne bak')}</summary><blockquote></blockquote>
    </details>
    <label class="field">${text('Comprehension level','Anlama düzeyi')}
      <select id="concept-depth"></select>
    </label>
    <label class="field">${insight ? text('Recall cue for this insight','Bu çıkarımı hatırlatacak ipucu') : text('Question for your future self','Gelecekte kendine soracağın soru')}
      <textarea id="concept-question" rows="2" dir="auto" maxlength="160" required></textarea>
    </label>
    <button type="button" class="link" id="concept-suggest" hidden>${text('Use suggested question','Önerilen soruyu kullan')}</button>
    <label class="field">${insight ? text('Key insight in your own words','Kendi sözcüklerinle önemli çıkarım') : text('Answer from memory','Aklında kaldığı kadarıyla yanıtla')}
      <span id="concept-tip" aria-live="polite"></span>
      <textarea id="concept-answer" rows="3" dir="auto" maxlength="1500" required></textarea>
    </label>
    <label class="field" ${candidates.length ? '' : 'hidden'}>${text('Connect to another idea (optional)','Başka bir fikirle ilişkilendir (isteğe bağlı)')}
      <select id="concept-link"><option value="">${text('No connection','Bağlantı yok')}</option></select>
    </label>
    <p id="concept-feedback" role="alert"></p>
    <div class="actions">
      <button class="primary" id="concept-submit">${text('Save idea','Fikri kaydet')}</button>
      <button type="button" id="concept-cancel">${text('Cancel','Vazgeç')}</button>
    </div>
  </form>`;
  const form = $('concept-form');
  const level = $('concept-depth');
  const question = $('concept-question');
  const answer = $('concept-answer');
  const suggest = $('concept-suggest');
  const feedback = $('concept-feedback');
  const submit = $('concept-submit');
  const link = $('concept-link');
  form.querySelector('blockquote').textContent = context;
  stages.forEach(([label], i) => level.add(new Option((i + 1) + ' · ' + label, i + 1)));
  if (Number.isInteger(depth) && depth >= 1 && depth <= 5) level.value = String(depth);
  for (const card of candidates) link.add(new Option(card.term,card.id));
  if (candidates.some(card => card.id === linkedId)) link.value = linkedId;

  // Changing depth revises a suggested question, never the reader's own wording.
  const examples = text(
    ['What is opportunity cost?', 'Why can a free repair still cost a baker something?',
      'Why might the baker wait until Monday?', 'How would you choose between studying and a paid shift?',
      'When could the value of the missed shift be misleading?'],
    ['Fırsat maliyeti nedir?', 'Ücretsiz bir onarımın fırıncıya nasıl bir maliyeti olabilir?',
      'Fırıncı neden pazartesiyi bekleyebilir?', 'Ders çalışmak ile ek mesai arasında nasıl seçim yaparsın?',
      'Hangi durumda vazgeçilen mesainin değeri yanıltıcı olabilir?']
  );
  let proposal = '';
  function updatePrompt() {
    const [, prompt, hint] = stages[level.selectedIndex];
    if (source && !insight && (!question.value.trim() || question.value === proposal)) question.value = prompt;
    question.placeholder = examples[level.selectedIndex];
    proposal = prompt;
    $('concept-tip').textContent = hint;
    suggest.hidden = !source || question.value === proposal;
  }
  updatePrompt();
  level.onchange = updatePrompt;
  question.oninput = () => { suggest.hidden = !source || question.value === proposal; };
  suggest.onclick = () => {
    question.value = proposal;
    suggest.hidden = true;
    question.focus();
  };
  $('concept-cancel').onclick = () => modal.close();
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    feedback.textContent = '';
    const input = {source, sourceURL, articleId, context, studyType, language:lang, linkedId:link.value,
      term:question.value, answer:answer.value, depth:Number(level.value)};
    function commit() {
      if (!modal.open || !form.isConnected) return;
      const cards = JSON.parse(localStorage.getItem(Words.deckKey) ?? '[]');
      const {card, error} = ConceptCards.prepare(input,cards);
      if (error) {
        feedback.textContent = {
          invalid:text('Enter both a question and an answer.', 'Hem soru hem de yanıt gir.'),
          duplicate:text('This question is already saved. Try a more specific question.', 'Bu soru zaten kayıtlı. Daha belirgin bir soru yaz.'),
          missing:text('That idea was removed. Choose another connection.', 'Bu fikir silinmiş. Başka bir bağlantı seç.')
        }[error];
        return;
      }
      if (!save(Words.deckKey,[...cards,card])) return;
      modal.close();
      const message = document.createElement('div');
      message.className = 'concept-toast';
      message.setAttribute('role','status');
      document.querySelector('.concept-toast')?.remove();
      document.body.append(message);
      message.textContent = text('Idea saved · First review in 24 hours','Fikir kaydedildi · İlk tekrar 24 saat sonra');
      setTimeout(() => message.remove(), 3800);
      window.dispatchEvent(new CustomEvent('concept-saved',{detail:card}));
      onSaved?.();
    }
    try {
      if (navigator.locks) await navigator.locks.request(Words.deckKey,commit);
      else commit();
    } catch {
      feedback.textContent = text('Could not save this card. Check browser storage.', 'Kart kaydedilemedi. Tarayıcı depolama alanını kontrol et.');
    } finally { submit.disabled = false; }
  };
  modal.showModal();
  level.focus({preventScroll:true});
  modal.scrollTop = 0;
}

// Open questions for the first-party readings. Every set is ordered from
// recognition through critical thinking. None of these answers is auto-scored.
const conceptQuestions = {
  en: {
    'The brain at the junction': [
      'Which part of the piano phrase did the musician practise in isolation?',
      'Why can practising an entire piece leave a sticking point unresolved?',
      'A passage feels easier but the pianist still plays a wrong note. What might have become automatic?',
      'Which part of a skill you are learning would you isolate for practice? How would you check each attempt?',
      'How could you tell whether slower practice helped the pianist more than simply spending longer on the phrase?'
    ],
    'The first number': [
      'What do negotiators mean by an anchor?',
      'How can a buyer reject an opening price yet still be influenced by it?',
      'Two buyers see the same car with different starting prices. Whose final offer might be higher, and why?',
      'Before a salary discussion, how could you establish an independent range?',
      'What else besides anchoring might explain a high final price in a negotiation?'
    ],
    'The midnight bakery': [
      'What is opportunity cost?',
      'Why does repairing the oven cost the baker something even when no money changes hands?',
      'What changes before a festival that could make the same repair less attractive?',
      'If you spend three hours studying, how would you identify the opportunity cost?',
      'Can a profitable decision still leave the bakery worse off? Construct an example.'
    ],
    'The city beneath the rain': [
      'Where did Mira carry the letter as she waited for the tram?',
      'How do the words Mira rehearsed differ from the words she trusts when the tram arrives?',
      'What might the disappearing city lights suggest about Mira’s certainty?',
      'How would you use a change in the weather to suggest a shift in a character’s feelings?',
      'Does Mira’s wish to say her brother’s name prove that she forgives him? Defend a reading.'
    ],
    'Light on a long journey': [
      'Roughly how long does sunlight take to reach Earth?',
      'Why can a telescope reveal an earlier chapter of a galaxy’s history?',
      'If a star suddenly went dark, why might you still see it tonight?',
      'Light takes six years to arrive from a star. If we detect a flare in 2030, about when did it occur?',
      'Could a sharper telescope show a distant galaxy as it is right now? Explain the limit.'
    ],
    'A river with room': [
      'Where can water linger when a river spreads onto a floodplain?',
      'How can a floodplain soften the peak of a flood downstream?',
      'Why might a channel that drains one town quickly put another town at greater risk?',
      'Which two features would you compare when choosing a place to reconnect a river to its floodplain?',
      'A town reports less flooding after restoring a floodplain. What else would you check before giving it credit?'
    ],
    'The nearby shelf': [
      'What is a cache, and what does the clerk’s small shelf represent?',
      'Why does the computer have to choose which data to remove from a cache?',
      'When might removing the least recently used item slow down the next request?',
      'If you had room for five files offline, how would you choose them for a trip?',
      'What request pattern would make yesterday’s most popular books poor choices for the nearby shelf?'
    ],
    'The historian’s two witnesses': [
      'How did the merchant describe the market riot?',
      'Why might the town council and the merchant emphasise different parts of the same event?',
      'What do the two descriptions suggest each witness wanted readers to believe?',
      'How would you check two conflicting eyewitness accounts of a modern protest?',
      'Could both the council and the merchant be telling the truth? What would help you decide?'
    ],
    'A lucky answer': [
      'How long had the station clock been stopped when Leah read it?',
      'Why does Leah’s correct answer still leave room to doubt she knew the time?',
      'What does imagining Leah arriving a minute later reveal about her method?',
      'Give an example of reaching a true conclusion by accident using a normally reliable source.',
      'Does getting a true answer from apparently good evidence always count as knowledge? Defend your view.'
    ],
    'The invisible queue': [
      'What is a social norm?',
      'How can people keep a queue in order without forming a visible line?',
      'Why might a visitor and a local judge the same boarding behaviour differently?',
      'How would you explain an unwritten rule at your workplace to a newcomer?',
      'When might following the usual queue order cause unfairness? Describe a specific exception.'
    ],
    'Rules without a rulebook': [
      'What kind of patterns help us judge whether a made-up word sounds possible?',
      'Why can a sequence of consonants feel natural in one language and difficult in another?',
      'What could two speakers’ agreement about an invented word reveal about their experience?',
      'How would you design two invented words to test which sounds can begin a word in your language?',
      'What else besides a language’s sound patterns might affect someone’s judgement of a made-up word?'
    ],
    'The detour': [
      'What forced one walker to double back on the way to the station?',
      'Why might a crossing improve access more than moving a station a few metres?',
      'What could change the best route for a traveller pushing a stroller?',
      'How would you compare the walk to a station from two homes at the same distance on a map?',
      'Is the shortest walking route always the most accessible? Give an example.'
    ],
    'Before the headline': [
      'Where did the reporter find an older version of the supposed flood video?',
      'How can a real video tell a false story?',
      'What does finding an earlier copy of the clip suggest about the caption’s date?',
      'How would you check a dramatic storm clip before sharing it?',
      'Could matching road markings alone prove when the flood was filmed? What evidence is missing?'
    ],
    'What the frame leaves out': [
      'Who else appears beside the woman in the wider print?',
      'Why does the narrow crop suggest a different story from the wider photograph?',
      'What might a viewer wrongly assume after seeing only the first print?',
      'How could you use two crops of one photograph to suggest opposite moods?',
      'Does a wider frame always tell a truer story? Give a counterexample.'
    ],
    'A landscape in layers': [
      'In an undisturbed rock sequence, which layers generally formed first?',
      'How is putting rock layers in order different from assigning a date to each one?',
      'If a fault cuts through three layers, what can you infer about when they formed relative to the fault?',
      'Two matching rock bands lie at different heights. What would you look for before ordering them by age?',
      'When might the highest rock layer actually be the oldest? What evidence would you need?'
    ],
    'The sleeping brain': [
      'What patterns can reappear in the brain during sleep?',
      'Why can a night of sleep help learning without replacing practice?',
      'Why might sleep affect memory for a piano piece differently from memory for a word list?',
      'How would you arrange study, sleep and practice across two days to learn a poem?',
      'What would you need to hold constant when comparing recall after sleep and after staying awake?'
    ],
    'A crowded bridge': [
      'What is an external cost?',
      'How can one additional driver impose a cost on others on the bridge?',
      'Who might find it hardest to avoid a rush-hour toll, and why?',
      'How could a town use toll revenue to make a different commuting time or route practical?',
      'If a toll shortens the average trip, does that make the policy fair? Whose experience could differ?'
    ],
    'A small reminder': [
      'Which daily routine served as the reminder in the breakfast example?',
      'How does a cue differ from an intention?',
      'Why might a reminder that worked for weeks eventually go unnoticed?',
      'What cue could you place in an existing routine to remember your next reading session?',
      'How would you check whether the reminder itself helped, rather than a change in the morning routine?'
    ],
    'The glasshouse': [
      'What did Ada discover beneath the glasshouse bench?',
      'Why did Ada’s grandfather put newspapers over the glass panes?',
      'What might Ada’s reaching for the paste brush suggest about her relationship with her grandfather?',
      'Write a brief scene in which someone repeats a family habit to express a feeling without saying it.',
      'Is Ada protecting the trees, preserving a memory, or both? Which details support your reading?'
    ],
    'A patch of shade': [
      'How do leaves affect the sunlight reaching the ground?',
      'Why might soil beneath a tree stay cooler than nearby pavement?',
      'Why might several connected patches of shade matter more to walkers than one shaded square?',
      'What would you check before choosing a tree for a narrow city footpath?',
      'Would counting new trees tell you how much shade a street will have in ten years? Why?'
    ],
    'The unobserved alternative': [
      'What is the employment counterfactual in the commuter subsidy example?',
      'How do parallel trends support the use of other municipalities as a comparison group?',
      'Why would a childcare expansion in only the participating towns complicate the employment result?',
      'How would you choose comparison schools to evaluate a new tutoring programme?',
      'Can matching trends before a policy prove that the two groups would keep moving together? Give a reason.'
    ],
    'Signals across scales': [
      'What data are combined when an imaging study averages participants at a common coordinate?',
      'How can a sharp response in every individual look diffuse in a group average?',
      'Why could selecting a region and measuring its response on the same observations inflate the result?',
      'How would you separate the data used to identify a brain region from the data used to test it?',
      'If a group map is diffuse, what evidence could distinguish genuine spread from misaligned individual responses?'
    ]
  },
  tr: {
    'Dikkatin kapısı': [
      'Kafede hangi sözü duymak dikkatini başka bir masaya çekebilir?',
      'Arkadaşını dinlerken fincan seslerinin geri planda kalmasını nasıl açıklarsın?',
      'Kendi adını duyman, dikkatin bir filtre gibi çalışmasının sınırları hakkında ne düşündürüyor?',
      'Ders çalışırken görev değiştirme sayını azaltmak için ortamını nasıl düzenlersin?',
      'İki işi aynı anda iyi yaptığını düşünen birinin gerçekten zaman kazandığını nasıl sınarsın?'
    ],
    'Alışkanlığın izi': [
      'Deniz anahtarlarını bırakmak için hangi yeri seçti?',
      'Kaseyi görmek Deniz’in davranışını nasıl etkiliyor?',
      'Deniz’in başka bir kapıdan girdiğinde anahtarlarını farklı yere bırakması ne düşündürüyor?',
      'Her akşam kitap okumak için evde nasıl bir ipucu oluşturabilirsin?',
      'Deniz’in anahtarlarını düzenli bırakmasında kasenin etkisini nasıl sınardın?'
    ],
    'Pazar tezgâhı': [
      'Pazarcı sabah hangi ürünü yüksek fiyattan satışa çıkardı?',
      'Akşama doğru ürünün bozulma riski fiyat kararını nasıl etkiliyor?',
      'İndirimle aynı anda yağmur başlarsa satışların artmamasını nasıl yorumlarsın?',
      'Günün sonunda elinde ekmek kalan bir fırıncıya fiyat belirlerken neleri dikkate almasını önerirsin?',
      'İndirim satışları artırdı demek için hangi iki günü karşılaştırmak daha adil olur?'
    ],
    'Mavi fincan': [
      'Ece’nin çocukluğundan hatırladığı çatlak neredeydi?',
      'Ece’nin fincanı sarıp kutunun en üstüne koyması neden önemli?',
      'Ece’nin kutuyu iki eliyle tutması annesiyle ilgili hangi duygusuna işaret edebilir?',
      'Birinin özlemini doğrudan söylemeden anlatmak için hangi eşyayı ve hareketi seçerdin?',
      'Fincanı sarmak yalnızca kırılmasını önlemek için yapılmış olabilir mi? İki yorumu karşılaştır.'
    ],
    'Ayın yüzleri': [
      'Ay’ın bir yarısını hangi gök cismi aydınlatır?',
      'Ay’ın aydınlık bölümünün bize farklı biçimlerde görünmesini nasıl açıklarsın?',
      'Bir ay boyunca her gece Ay’a bakan biri hangi düzeni fark edebilir?',
      'Bir lamba ve bir top kullanarak Ay’ın evrelerini nasıl gösterirsin?',
      'Hilal görüldüğünde mutlaka tutulma olduğunu söyleyen birine hangi gözlemi örnek verirsin?'
    ],
    'Göletteki denge': [
      'Ölü algleri ayrıştırırken sudaki oksijeni hangi canlılar kullanır?',
      'Suya fazla besin maddesi karışması balıklara nasıl zarar verebilir?',
      'Alg miktarı benzer iki gölette oksijen düzeyi neden farklı olabilir?',
      'Bir göletin durumunu bir ay izlesen hangi ölçümleri birlikte kaydedersin?',
      'Balık ölümlerinin nedenini yalnızca alg miktarına bakarak belirleyebilir misin? Neden?'
    ],
    'Arama yolu': [
      'İkili aramada her adımda arama alanı yaklaşık ne kadar küçülür?',
      'Aranan adı ortadaki adla karşılaştırmak neden işe yarar?',
      'Bir ad yanlış sıraya yazılırsa ikili arama o adı neden bulamayabilir?',
      'Bir sözlükte aradığın sözcük ortadaki sözcükten önce geliyorsa sonraki iki adımın ne olur?',
      'Karışık bir listedeki tek bir adı bulmak için önce bütün listeyi sıralamak her zaman daha hızlı mıdır?'
    ],
    'Bir mektubun yolculuğu': [
      'Tüccar mektubunda ortaklarından hangi bilgiyi gizlemiş olabilir?',
      'Bir mektubun kime yazıldığını bilmek metni yorumlamayı nasıl etkiler?',
      'Askerin tehlikelerden pek söz etmemesi ailesiyle ilişkisi hakkında ne düşündürebilir?',
      'Bir aile mektubunda anlatılan yolculuğu doğrulamak için hangi iki kaynağa başvurursun?',
      'Gerçek bir tarihî belge yanlış bilgiler içerse bile araştırmacıya ne öğretebilir?'
    ],
    'Ödünç alınan kitap': [
      'Ödünç alınan kitabın ne zaman geri verilmesi gerekiyordu?',
      'Kitap örneğinde sonuçları önemsemek ile verilen sözü önemsemek nasıl farklı kararlara yol açabilir?',
      'Kitap sahibi birkaç gün daha beklemeyi kabul ederse ilk anlaşma nasıl değişir?',
      'Bir arkadaşına verdiğin sözü tutmak zorlaştığında hem görevini hem sonuçları nasıl değerlendirirsin?',
      'Kimse zarar görmeyecekse verilen bir sözü değiştirmek tek başına haklı görülebilir mi?'
    ],
    'Ortak masa': [
      'Gönüllüler hangi işi paylaşmak için çizelge hazırladı?',
      'Yazılı bir çizelge iş bölümünü nasıl kolaylaştırıyor?',
      'Bir gönüllü gecikeceğini haber vermezse diğerlerinin görevleri nasıl etkilenebilir?',
      'Ortak kullanılan bir mutfakta görev değişikliklerinin aksamasını nasıl önlerdin?',
      'Çizelgeye herkesin adını yazmak işlerin adil paylaşıldığını gösterir mi? Hangi bilgi eksik?'
    ],
    'Yeni bir sözcük': [
      'Yeni bir nesneye ad verirken eski bir sözcük nasıl kullanılabilir?',
      'Bir sözcüğün yaygınlaşmasında günlük konuşmaların rolü nedir?',
      'Aynı nesne için iki arkadaş grubunda farklı adlar neden yerleşebilir?',
      'Yeni bir araç için iki Türkçe ad öner ve bunları nasıl türettiğini açıkla.',
      'Bir sözcüğün sözlüğe girmesi herkes tarafından benimsendiğini gösterir mi? Nasıl araştırırsın?'
    ],
    'Gölgedeki durak': [
      'Gölgesiz bir durakta yazın beklemek özellikle kimler için zor olabilir?',
      'Bir durağın konumu ile ona yürüyerek ulaşmak arasında nasıl bir ilişki var?',
      'Yeni duraklar eklenmesine rağmen yolcu sayısı neden artmayabilir?',
      'Mahallendeki bir durağı iyileştirmek için ilk hangi değişikliği yapardın? Neden?',
      'Sadece durak sayısına bakarak iki mahallenin toplu taşımaya erişimini karşılaştırabilir misin?'
    ],
    'Eksik sayı': [
      'Kütüphanenin ziyaretçi sayısı açıklamaya göre kaç katına çıkmıştı?',
      'On kişiden yirmiye çıkmakla on bin kişiden yirmi bine çıkmak arasındaki fark nedir?',
      'Kütüphane ilk dönemde tadilat nedeniyle kapalı kaldıysa ikinci dönemdeki artış ne anlama gelebilir?',
      'Bir okulda başvuruların iki katına çıktığını duyarsan ilk hangi verileri istersin?',
      'Aynı uzunluktaki iki dönemi karşılaştırmak ziyaretçi ilgisinin arttığını kanıtlamaya yeter mi?'
    ],
    'Bir renk deneyi': [
      'Ressam deneyde hangi renk kareleri kullandı?',
      'Aynı boyayla yapılan iki kare neden farklı tonlarda görünebilir?',
      'İki gri karenin arka planları değiştirilirse algılanan tonlar nasıl değişebilir?',
      'Bir afişte gri bir simgeyi boyasını değiştirmeden daha açık nasıl gösterebilirsin?',
      'Renk algısındaki farkın yalnızca arka plandan kaynaklandığını sınamak için neleri sabit tutarsın?'
    ],
    'Kumun izi': [
      'Kum tanelerini kıyıya hangi doğal süreçler taşıyabilir?',
      'Bir liman duvarının iki yanında kıyı çizgisi neden farklı yönlerde değişebilir?',
      'Duvarın bir yanında kum birikmesi diğer taraftaki taşınım hakkında ne düşündürür?',
      'Yeni bir limanın kumsala etkisini araştırmak için nerelerde ölçüm yaparsın?',
      'Kıyıdaki gerilemeyi limana bağlamadan önce hangi doğal değişimleri incelemek gerekir?'
    ],
    'Derlemde görünmeyen çeşitlilik': [
      'Derlem karşılaştırmasında hangi iki metin türü örnek veriliyor?',
      'Bir sözcüğün her metin türündeki oranı aynı kalırken toplam sıklığı nasıl değişebilir?',
      'Metin türlerinin ağırlıkları eşitlendikten sonra yazarların eğitim düzeyi neden önem taşıyabilir?',
      'İki dönemde argo kullanımını karşılaştırmak için örneklemini nasıl oluşturursun?',
      'Bir sözcüğün derlemde daha sık geçmesi dilin değiştiğini göstermeye yeter mi? Başka bir açıklama sun.'
    ],
    'Gözlem ile varlık arasındaki mesafe': [
      'Bir kuşun kayda geçmesi hangi iki koşula bağlıdır?',
      'Sazlıkların yoğunlaşması kuşların hem barınmasını hem gözlenmesini nasıl etkileyebilir?',
      'Kuş sayımlarındaki azalmaya rağmen alandaki gerçek kuş sayısı neden artmış olabilir?',
      'Bir kuş türünün gözden kaçma olasılığını tahmin etmek için ziyaretlerini nasıl planlarsın?',
      'Göç dönemine yayılan sayımlarda türün varlığının değişmediği varsayımı ne kadar güvenilir?'
    ]
  }
};

if (typeof module !== 'undefined') module.exports = ConceptCards;
