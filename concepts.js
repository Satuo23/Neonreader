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
    if (linkedId) {
      card.links = [linkedId];
      if (input.relation && input.relation !== 'related') {
        if (!['supports','contrasts','applies','explains'].includes(input.relation)) return {error:'invalid'};
        card.relations = {[linkedId]:input.relation};
      }
    }
    if (input.origins?.length) {
      if (studyType !== 'insight') return {error:'invalid'};
      card.origins=input.origins;
      // All new edges belong to the insight, preserving the source cards
      // and their schedules even when they already have 12 outgoing links.
      const links=new Set(card.links||[]);
      for(const ref of input.origins) if(ref.kind==='concept') links.add(ref.id);
      if(links.size)card.links=[...links];
    }
    if (source) card.source = source;
    if (context) card.context = excerpt(context,1600);
    if (sourceURL) {
      const api = typeof module === 'undefined' ? NeonAccount : require('./account-api.js');
      const url = api.articleURL(sourceURL);
      if (url) card.sourceURL = url;
    }
    return {card};
  }
  return {stages, canLink, prepare, excerpt};
})();

function conceptStage(depth) {
  return ConceptCards.stages(language)[depth - 1]?.[0] || '';
}

function newConcept({source = '', sourceURL, articleId, context = '', depth = 1, linkedId, builtIn = false, studyType, originRows = [], onSaved} = {}) {
  const lang = language;
  const insight = studyType === 'insight';
  const fromBank = builtIn || (!articleId && banks[lang].some(p => p[1] === source && p[2] === context));
  const stages = ConceptCards.stages(lang, source, fromBank);
  const candidates = deck().filter(card => ConceptCards.canLink(card,lang) &&
    !originRows.some(row=>row.ref.kind==='concept' && row.ref.id===card.id));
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
    ${field('concept-relation',text('This new idea → selected idea','Yeni fikir → seçili fikir'),galaxyTypes(),'related')}
    ${originRows.length ? `<label class="col-attach">
      <input id="concept-origins" type="checkbox" checked>
      <span>${text('Keep source links in Galaxy','Kaynakları Galaksi’de bağla')}
        <small>${originRows.map(row=>esc(CollisionSources.trim(row.displayName || row.name,52))).join(' × ')}</small>
        <small>${text('The question, answer and references follow your card backup and sync settings.',
          'Soru, yanıt ve kaynak bağlantıları kart yedekleme ve eşitleme ayarlarına tabidir.')}</small>
      </span></label>`:''}
    <p id="concept-feedback"  role="alert"></p>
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
  const relation = $('concept-relation');
  link.onchange = () => { relation.parentElement.hidden = !link.value; };
  link.onchange();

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
    const input = {source, sourceURL, articleId, context, studyType, language:lang, linkedId:link.value, relation:relation.value,
      term:question.value, answer:answer.value, depth:Number(level.value)};
    function commit() {
      if (!modal.open || !form.isConnected) return;
      const cards = JSON.parse(localStorage.getItem(Words.deckKey) ?? '[]');
      if (originRows.length && $('concept-origins').checked) {
        if (language!==lang || !CollisionSources.valid(originRows,CollisionSources.current(cards))) {
          feedback.textContent=text('A source changed or was removed. Reopen the pair or uncheck source links to save only this insight.',
            'Bir kaynak değişti veya kaldırıldı. İkiliyi yeniden aç ya da yalnızca çıkarımı kaydetmek için kaynak bağlantılarını kaldır.');
          return;
        }
        input.origins=originRows.map(row=>row.ref);
      }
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
      onSaved?.(card);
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
    ],
    "The other half of the song": [
      "Where was Jo sitting when she first played the flute?",
      "How did the sound through the wall change the way Jo played the song?",
      "What might Jo have thought the first tap meant, and what makes you think so?",
      "How could you invite someone to join a piece of music without saying a word?",
      "Does the ending tell us that Jo and the singer will become friends? Which details leave room for doubt?"
    ],
    "Three stars above the gate": [
      "How much time passed between Sam’s two drawings of the sky?",
      "How did Sam use the garden gate to notice a change in the sky?",
      "Why could Sam still recognise the three stars after they had shifted across the sky?",
      "Where could you stand and what could you draw to repeat Sam’s experiment near your home?",
      "If Sam had moved to a different window for his second drawing, what other explanation would you have to consider?"
    ],
    "The bell in the school photo": [
      "What year did the museum first give for the school photo?",
      "Why did the bell make Eli question the date on the museum card?",
      "Why could the museum give an earliest date for the photo without naming an exact year?",
      "What detail in an old family picture could help you work out when someone took it?",
      "If the newspaper and school book gave different dates for the first bell, what else would you look for?"
    ],
    "The first pair of shoes": [
      "Why did Lina leave her shoes at the door on the first Friday?",
      "How did the row of shoes come to look like a rule to a new guest?",
      "What does the dry evening tell us about the group’s reasons for taking off their shoes?",
      "What unwritten rule might a visitor learn just by watching people in a place you know well?",
      "Does the row of shoes prove that everyone agrees with the habit? How could you find out?"
    ],
    "A hole in the jug": [
      "What colour did Pia’s teacher place behind the blue jug?",
      "How did drawing the shape of the gap help Pia get the handle right?",
      "What might happen to the thickness of Pia’s handle if she drew the yellow patch too small?",
      "Which spaces would you sketch first if you used Pia’s method to draw a chair?",
      "Why might a yellow sheet be less useful behind a yellow jug, and what else could Pia try?"
    ],
    "Two green bicycles": [
      "Where did Leo keep the parts he removed from his bicycle?",
      "What gives each green bicycle a claim to being Leo’s first bike?",
      "Why does the question of which bike is the original become harder once Leo’s cousin arrives?",
      "If a band changed one musician at a time until everyone was new, how would you decide whether it was still the same band?",
      "Why might a family photographer and a museum curator disagree on which bike to call the original?"
    ],
    "The pencil in the margin": [
      "What did a pencil dot in Priya’s detective story mean?",
      "Why did covering the page help Priya judge how well she understood the story?",
      "How could Priya remember where a clue appeared yet miss its significance?",
      "How would you adapt Priya’s confidence check to a chapter of a textbook?",
      "What else could explain a poor summary of a page that Priya understood well?"
    ],
    "A fair order for the stage": [
      "Which value does the festival program use to group performers?",
      "How does a stable sort settle the playing order for two guitarists?",
      "Which guitarist might play first if the list had already been sorted alphabetically?",
      "How would you preserve sign-up order if the festival list arrived in random order?",
      "What test case would expose a program that groups instruments correctly but sometimes reverses tied entries?"
    ],
    "The extra line in the script": [
      "Which word did the second actor stress in the line about bringing chairs?",
      "How can shifting emphasis change what an audience imagines happened earlier?",
      "What might the speaker be correcting if the stress fell on “bringing”?",
      "What line could you give two actors to convey different meanings by shifting the stress?",
      "Why might the same audience remember the tables even after the director lowers the curtain?"
    ],
    "The last connection": [
      "How long does the walk from the theatre to the station take?",
      "Why do the stage crew walk past a bus that travels faster than they can walk?",
      "Which group might lose access to the proposed earlier bus, and why?",
      "How would you measure the usefulness of a route that connects two irregular services?",
      "What could a week of finishing times miss about the people who depend on the last train?"
    ],
    "Three papers, one witness": [
      "Which repeated error caught the junior reporter’s attention?",
      "Why did the producer keep the discovery of a case but leave out the violin?",
      "What would the radio team still need to verify if a violin were found inside the case?",
      "How would you trace a surprising claim that appears in several social media posts?",
      "How might three genuinely independent witnesses make the same mistake about the blue case?"
    ],
    "A shoreline in the orchard": [
      "What did the geologist find among the pebbles in the orchard?",
      "How do the ledges and deposits together support the idea of a former shoreline?",
      "How could the orchard rise above the waves even if global sea level stayed steady?",
      "What measurements would you collect to compare a raised beach with one on another coast?",
      "How would unnoticed movement of the distant coast affect the geologist’s conclusions?"
    ],
    "What the decoder heard": [
      "Which notes initially called for the listener’s right hand?",
      "How could preparation for a movement reveal which piano note a volunteer heard?",
      "Why might a classifier that usually gives the wrong answer after a rule change still be detecting something reliable?",
      "How would you design a listening task that separates a sound from the eye movement used to report it?",
      "What else could change when the instructions reverse, and how could researchers check your explanation?"
    ],
    "The vanishing violins": [
      "What defect in the violins might escape a brief audition?",
      "Why would dependable instruments leave the market as the common offer falls?",
      "Who would benefit most if every violin received the same glowing certificate, and why?",
      "How could a used camera exchange help buyers assess a fault that appears only after hours of use?",
      "Under what conditions could a seller’s own guarantee be more informative than a workshop certificate?"
    ],
    "Who arrived on the bare rock?": [
      "How much earlier did the first colony arrive on each experimental tile?",
      "What would a priority effect look like if both species had an equal chance to arrive first?",
      "Why might a replica that dries very quickly be useful in a second comparison?",
      "How would you investigate the effect of sowing order on two plants sharing a garden bed?",
      "Could a persistent head start in colony size explain the outcome on its own? What measurements would help you decide?"
    ],
    "An equal chance of a quiet room": [
      "What happens to the daily lottery winner’s chances on the following evening?",
      "How can two arrangements offer the same initial odds but produce different patterns of access?",
      "Which applicant has the strongest reason to favour a rotation after several daily draws, and why?",
      "How would you distribute a shared rehearsal space among musicians who have different concert dates?",
      "How would you judge the fairness of a rotation if weekends were especially valuable to some readers?"
    ],
    "A catalogue of departures": [
      "What were Lydia and her brother looking for when they forced the drawer?",
      "How does the catalogue’s grammar shape its account of the hall table?",
      "What might Lydia’s choice of pencil suggest about the importance or permanence of her addition?",
      "How would you describe a familiar object first as an auctioneer and then as someone who grew up with it?",
      "Does the brother’s message establish who bought the table? Which parts of Lydia’s account remain uncertain?"
    ],
    "The last seat on the coach": [
      "How often did the ticket offices initially exchange their changes?",
      "Why can two individually accurate booking records describe an impossible journey?",
      "What can the eastern clerk infer about permission to sell a seat from seeing that it is empty?",
      "How would you allocate a limited number of festival passes to stalls with unreliable internet connections?",
      "What risks would a transfer of unsold seats between offices introduce, and what rule might address them?"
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
    ],
    "İki ölçülük sessizlik": [
      "Duru flüt çalarken neden durdu?",
      "Duru’nun sahnede hissettiği süre ile kayıtta saydığı süreyi nasıl anlatırsın?",
      "Ekin’in parçanın bittiğini sanması dinleyicilerin deneyimleri hakkında ne düşündürüyor?",
      "Bir sunumda sana uzun gelen bir aranın süresini sonradan nasıl kontrol edersin?",
      "Duru’nun babasının sessizliği hatırlamaması bütün salonun aynı şeyi hissettiğini gösterir mi?"
    ],
    "Kümesin arkasındaki yıldızlar": [
      "Avludaki sokak lambasının ışığını hangi yapı kesti?",
      "Kepçenin eksik köşesinin birkaç adım öteden görünmesini nasıl açıklarsın?",
      "Anlatıcı neden ertesi akşam tabureleri doğrudan kümesin yanına götürmüş olabilir?",
      "Mahallende yıldızları izlemek için iki yer seçsen ışık koşullarını nasıl karşılaştırırsın?",
      "Avludaki yıldızın gerçekten sönükleştiğini öne süren biriyle hangi gözlemi tartışırsın?"
    ],
    "İlmek ilmek bir mesaj": [
      "Naz atkının her grubunu anlatmak için hangi iki bilgiyi kullandı?",
      "İlk sıradaki sarı ilmekler neden ayrı gruplar hâlinde yazıldı?",
      "Naz ikinci sıradaki renkleri sayılarla yazınca mesajı neden uzayabilir?",
      "Dört mavi, iki beyaz ve üç mavi kareyi bir arkadaşına en kısa nasıl tarif edersin?",
      "Bir deseni gruplar hâlinde yazmanın yer kazandırıp kazandırmadığını nasıl ölçersin?"
    ],
    "İsimler kapının yanında": [
      "Apartman toplantısında geçen yıl kimler isimlik takmıştı?",
      "Yeni taşınan birinin isimlik takarken neden kendini misafir gibi hissedebileceğini anlatır mısın?",
      "Eski komşuların da isimlik takması gruba katılan birine nasıl bir mesaj verebilir?",
      "Bir okuma grubuna ilk kez gelenlerin sohbete katılmasını nasıl kolaylaştırırsın?",
      "Apartmandaki yeni uygulamanın işe yarayıp yaramadığını anlamak için kimlere ne sorarsın?"
    ],
    "Boyanmayan yelken": [
      "Yelkenliyi çizen öğrencinin kutusunda hangi boya bitmişti?",
      "Yelkenin beyaz bir üçgen olarak belirmesini hangi adımlar sağladı?",
      "Aslı önce denizi boyamasını söylerken arkadaşının neyi fark etmesini istemiş olabilir?",
      "Beyaz bir kâğıtta kar yağışını beyaz boya kullanmadan nasıl resmedersin?",
      "Yelkenli resmi koyu renkli bir kâğıda yapılsaydı aynı yöntem işe yarar mıydı?"
    ],
    "Sinemanın iki açılışı": [
      "Sinemada 5 Haziran için duyurulan etkinlik neydi?",
      "Sinemanın geçmişini anlatırken Arda neden iki ayrı tarihe yer verdi?",
      "Biletin üzerindeki adres Arda’nın ilk tahminini neden zayıflatmış olabilir?",
      "Mahallendeki eski bir dükkânın ilk müşterisini ne zaman ağırladığını hangi kaynaklardan araştırırsın?",
      "Deneme gösteriminin duyurulmuş olması gerçekleştiğini kanıtlar mı? Başka hangi belgeye bakardın?"
    ],
    "Yarın hangi gün?": [
      "Leyla dayısının sesli mesajını hangi akşam dinledi?",
      "Leyla ile dayısı “yarın” sözünü neden farklı günler olarak yorumladı?",
      "Leyla’nın kardeşi kaydın hangi gün yapıldığını sormasaydı hangi sonuca varabilirdi?",
      "Bir hafta sonra da okunabilecek bir buluşma duyurusunda tarih ve yeri nasıl belirtirsin?",
      "Bir kaydın gönderildiği günle yapıldığı gün farklıysa “yarın” sözünü yorumlamak için hangi bilgiyi ararsın?"
    ],
    "Merdivendeki deniz": [
      "Defne merdiven basamağında neye benzeyen bir iz gördü?",
      "Taşın getirildiği yerin bilinmesi fosil araştırmasına nasıl yön verdi?",
      "Bir dağ yamacında deniz canlısı fosili bulunması bölgenin geçmişi hakkında ne düşündürebilir?",
      "Bir binanın duvarında ilginç bir taş görsen kaynağını araştırmaya nereden başlarsın?",
      "Merdivendeki izin bir deniz canlısına ait olduğunu doğrulamak için hangi ek kanıtları ararsın?"
    ],
    "Son iki koltuk": [
      "Tiyatro müdürü bir koltuğun ortalama maliyetini nasıl hesaplıyor?",
      "Ece öğrencileri içeri almanın tiyatroya kazanç sağlayacağını neden düşünüyor?",
      "Kapıda tam ücret ödemeye hazır iki kişi daha bekleseydi Ece’nin hesabı nasıl değişirdi?",
      "Boş yerleri olan bir atölyede son dakika indirimi yaparken hangi giderleri hesaba katarsın?",
      "Tiyatroda indirimli bilet satışının toplam geliri artırdığını sınamak için nasıl bir karşılaştırma yaparsın?"
    ],
    "Gri şapka": [
      "Anlatıcı çocukken babasının selamına hangi eşyayla karşılık verirdi?",
      "İstasyonun önündeki değişiklikler öyküde geçen zamanı nasıl hissettiriyor?",
      "Anlatıcının bardağı yıkamak için seçtiği saat sana ne düşündürüyor?",
      "Kendi çocukluğundan bir anıyı tek bir eşyanın yardımıyla nasıl anlatırdın?",
      "Öykü çocuğun selamından hemen önce bitseydi anlatıcının duygusunu nasıl yorumlardın?"
    ],
    "Piyanonun anahtarı": [
      "Mahalle evinde dört öğrenciye başlangıçta ne kadar piyano süresi ayrılıyor?",
      "Aslı’nın piyano sırasını Baran’a vermek istemesini hangi iki koşul açıklıyor?",
      "Geçen hafta sınava giren öğrenci kural değişikliğine neden itiraz ediyor olabilir?",
      "Ortak bir bilgisayarı farklı ihtiyaçları olan üç kişi arasında nasıl paylaştırırdın?",
      "Sınav tarihini bilmeden seçilen bir kural hangi durumda bir öğrenciyi kayırabilir?"
    ],
    "Haritadaki beş dakika": [
      "Belediyenin ilk haritasındaki daire hangi iddiayı gösteriyordu?",
      "Dairenin merkezine yakın bir evden kütüphaneye yürümek neden uzun sürebilir?",
      "Okul kapıları sadece ders saatlerinde açılsa salı akşamı hangi plan daha kullanışlı olurdu?",
      "Mahallendeki bir parka yürüyüş süresini ölçmek için hangi noktaları seçerdin?",
      "Ekin’in gönüllülerden aldığı yürüyüş süreleri bebek arabası kullanan bir aileyi ne ölçüde temsil eder?"
    ],
    "Üç haber, bir kaynak": [
      "Sinemanın önündeki ustaya hangi iş verilmişti?",
      "Buse radyo kaydı sayesinde haberler arasındaki bağlantıyı nasıl kurdu?",
      "Sabah çekilecek bir sundurma fotoğrafı yıkım iddiasının hangi kısmını açıkta bırakır?",
      "Buse’nin elindeki bilgilerle sabah baskısı için nasıl bir başlık yazardın?",
      "İki ayrı tanığın aynı haberi okuduktan sonra verdikleri ifadelerin bağımsızlığını nasıl değerlendirirsin?"
    ],
    "İmlecin bıraktığı iz": [
      "İmleç deneyinde katılımcı ilk başta hangi araçla hedefe ulaşmaya çalışıyor?",
      "İmlecin sağa kayması katılımcının el hareketini zaman içinde nasıl değiştiriyor?",
      "Sapma kaldırılınca elin önce sola gitmesi, öğrenilen düzeltme hakkında ne söylüyor?",
      "Farklı bir bilgisayar faresine alıştıktan sonra eski fareye dönmenin etkisini nasıl ölçerdin?",
      "Katılımcının bilinçli düzeltmeyi bıraktığını söylemesi, geriye kalan uyumun tümüyle bilinçsiz olduğunu kanıtlar mı?"
    ],
    "Yıldızın önündeki gölge": [
      "Gözlem ekibinin grafiğinde parlaklık düşüşleri hangi aralıkla tekrarlanıyor?",
      "Bir gezegenin yıldızın önünden geçişi parlaklık grafiğini nasıl etkiler?",
      "Komşu yıldızların parlaklığının sabit kalması bulut olasılığını neden zayıflatır?",
      "Işık kaynaklarını ayırt eden yeni teleskopla hangi anlarda karşılaştırmalı görüntü alırdın?",
      "Parlaklık düşüşünün düzenli tekrarlanması bir gezegen keşfini ilan etmek için neden yetersiz kalabilir?"
    ],
    "İki editör, tek taslak": [
      "Röportajda Oya ile Cem hangi iki değişikliği yaptı?",
      "Birbirinden uzak iki paragraf düzenlendiği hâlde Oya’nın yaptığı değişiklik nasıl kayboldu?",
      "Sürüm karşılaştırmasıyla kayıt arasına başka bir kayıt girebilseydi hangi sorun geri dönerdi?",
      "İki kişinin çevrimdışı düzenlediği ortak bir not için nasıl bir karşılaştırma ekranı tasarlardın?",
      "Çakışan iki taslağı her durumda otomatik birleştirmek hangi koşullarda anlam kaybına yol açabilir?"
    ],
    "Alkıştan sonra": [
      "Dernek üyeleri başkanın hangi önerisini alkışlıyor?",
      "Aynı alkış, salon seçimi hakkında nasıl iki ayrı anlam taşıyabilir?",
      "Parkı isteyen bir üye çoğunluğun salonu istediğini sanırsa toplantıda nasıl davranabilir?",
      "Sınıfındaki bir gezi kararında kişisel tercihleri çoğunluk tahminlerinden nasıl ayırırsın?",
      "İsimsiz ankete yalnızca otobüsle gelen üyeler katılsa ortak yanılgı iddiasını nasıl sınardın?"
    ],
    "Emin olmanın ölçüsü": [
      "Deniz’in yüzde elli güven bildirdiği grupta kaç yanlış yanıt var?",
      "Ekin ile Deniz’in ortalama güven puanlarının eşit olması hangi farkı gizliyor?",
      "Deniz güveni en yüksek on yanıtı gözden geçirse kaç yanlış inceleme dışında kalır?",
      "Bir sonraki okuma testinde hangi soruları yeniden inceleyeceğine karar vermek için güvenini nasıl kaydedersin?",
      "Deniz’in belirsizliği ayırt etme becerisinin farklı konulara taşınıp taşınmadığını hangi verilerle sınarsın?"
    ],
    "Kuyrukta ödenen bedel": [
      "Pazarda tezgâh kiralamak için başlangıçta hangi ölçüt kullanılıyor?",
      "Tek başına çalışan üreticinin sırada beklerken katlandığı fırsat maliyetini nasıl açıklarsın?",
      "Belediye yalnızca kira gelirini izlerse gece kuyruğunun hangi etkisini gözden kaçırır?",
      "Sınırlı sayıdaki atölye yerini dağıtırken hem beklemeyi hem de belirsizliği nasıl azaltırsın?",
      "Kuranın üreticiler açısından daha adil olduğunu savunmak için hangi ek bilgileri toplardın?"
    ],
    "Üçüncü tekil şahsın paltosu": [
      "Palto sahnesinde Nermin’in şaşkınlığını sezdiren sözcük hangisidir?",
      "Serbest dolaylı anlatım, Nermin’in sesini doğrudan konuşturmadan nasıl duyuruyor?",
      "İğne kutusunun hâlâ aynı yerde durması Nermin’in eve dönüşü hakkında ne düşündürüyor?",
      "Bir yolcunun geciken trene duyduğu öfkeyi serbest dolaylı anlatımla nasıl aktarırsın?",
      "“Beyefendi” sözcüğünü anlatıcının ironisi olarak okumak için öykünün devamında hangi ipuçlarını ararsın?"
    ],
    "Çitin iki yanındaki çiçekler": [
      "Çiçekli şeritlerde ilk baharda iki katına çıkan ölçüm nedir?",
      "Tek bir arının davranışı ziyaret sayısıyla birey sayısı arasındaki ilişkiyi nasıl etkiler?",
      "Şerit ekilmeyen bahçelerde de ziyaretler artarsa proje hakkında hangi çıkarım zayıflar?",
      "Bir kuş yemliğinde ziyaret sayısıyla farklı kuşların sayısını ayırmak için hangi gözlemi eklersin?",
      "Çitin iki yanında ziyaretlerin zıt yönlerde değişmesi, aynı arıların yer değiştirdiğini kanıtlamaya yeter mi?"
    ],
    "Çeşmenin üç tarihi": [
      "Liman mahallesindeki çeşme için düzenlenen ödeme emrinde hangi işin ücreti yer alıyor?",
      "Çeşmenin tamamlanmasıyla mahalleye düzenli su verilmesi neden farklı tarihlere denk gelebilir?",
      "Dilekçedeki “aylardır” ifadesi çeşmenin ilkbaharda kısa süre çalışmış olmasıyla nasıl bağdaşır?",
      "Eski bir okulun ilk kez öğrenci kabul ettiği günü araştırırken hangi kayıtları karşılaştırırsın?",
      "Sakanın defterini suyun düzenli akmaya başladığına kanıt saymadan önce hangi alternatif açıklamaları elersin?"
    ],
    "Söz hakkının kurası": [
      "Kasaba toplantısında her çekilişte kaç kişi söz alabiliyor?",
      "İlk yöntemde herkesin şansı eşitken bazı kişiler nasıl uzun süre söz alamayabilir?",
      "İkinci yöntemde katılımcı listesi sürekli değişirse onuncu toplantıya ilişkin hangi sonuç belirsizleşir?",
      "Bir öğrenci meclisinde hem önceki konuşma haklarını hem de gündemin önemini hesaba katan nasıl bir kural önerirsin?",
      "Her yurttaşa yılda bir kez söz vermek hangi koşullarda adil bir katılım ölçütü sayılabilir?"
    ]
  }
};

for (const course of (typeof module === 'undefined' ? Courses : require('./courses/catalog')).all) {
  for (const lang of ['en','tr']) {
    for (const lesson of course[lang]) conceptQuestions[lang][lesson.title] = lesson.prompts;
  }
}
if (typeof module !== 'undefined') module.exports = ConceptCards;
