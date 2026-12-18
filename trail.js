'use strict';

// A trail stores only local references, offsets and fictional scene choices.
// It never contains the text of a highlight, search, article, URL or note.
const Trails = (() => {
  const stories = () => TrailData[language]||[];
  const ready = () => !!stories()[0]?.series && typeof InquirySources!=='undefined';
  const trim = (v,n=86) => CollisionSources.trim(v,n);
  const libraryKeyFor = () => 'neon-investigation-v1-'+language;
  const previousKey = () => 'neon-rabbit-hole-v1-'+language;
  const brand = () => 'Neon Rabbit Holes';
  const titleFor = row => row.insight ? text('Insight','Çıkarım') : CollisionSources.label(row.kind,language);
  const originName = row => ['note','highlight'].includes(row.kind) ? row.origin || titleFor(row) : row.name;
  const stepOf = (row,offset=0) => ({key:row.key,offset});
  const series = i => ['identity','attention','systems'].indexOf(stories()[i].series);
  const topicIcon = i => ['brain','telescope','chart'][series(i)]||'book';
  const chapterNumber = s => text('Chapter ','Bölüm ')+s.part+' / '+s.total;
  const starters = () => stories().flatMap((s,i)=>s.part===1?[i]:[]);
  const paragraphs = s => s.split(/\n\n/).map(p=>`<p>${esc(p)}</p>`).join('');
  function waitForUpdate(){
    screen(brand(),`<p>${text('New investigations are installing. Reopen Discover in a moment.','Yeni araştırmalar yükleniyor. Birazdan Keşfet’i tekrar aç.')}</p>`,false);
  }

  const chevron = () => glyph('next',17);
  const arrow = '<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  const rabbit = '<svg width="24" height="24" aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 24H9c-6 0-6-9 1-11C8 10 4 3 6 2s6 5 8 9c1-6 5-10 6-9s0 8-2 11c2 1 5 3 5 6 0 2-1 3-4 3z"/><path d="M11 24c4-4-2-7-4-3m-2 1c-4 2-5-4-1-4"/><circle cx="19" cy="17" r="1" fill="currentColor" stroke="none"/></svg>';
  let route=[], sessionLang, from='train', feature=0;
  const maxSteps=40;
  const chosen=step=>step && (step.choice===0||step.choice===1);
  function resolve(list,source,old=false) {
    if(!Array.isArray(list))return [];
    const out=[];
    for(const step of list.slice(-maxSteps)){
      if(!old&&Number.isInteger(step?.id)&&stories()[step.id]?.series){
        out.push({id:step.id,...(chosen(step)?{choice:step.choice}:{})});
      }else if(typeof step?.key==='string' && source.rows.has(step.key)){
        const row=source.rows.get(step.key);
        const offset=Number.isSafeInteger(step.offset) && step.offset>=0 && step.offset<row.body.length ? step.offset : 0;
        if(out.at(-1)?.key!==row.key||out.at(-1)?.offset!==offset)out.push(stepOf(row,offset));
      }
    }
    return out;
  }
  function latest(source){
    // Missing means this is an upgrade. An explicitly cleared trail is [].
    const saved=Words.load(libraryKeyFor());
    let exists=false;
    try{exists=localStorage.getItem(libraryKeyFor())!==null}catch{}
    if(exists)return {steps:resolve(saved,source)};
    const old=Words.load(previousKey());
    return {steps:resolve(old,source,true),legacy:Array.isArray(old)&&old.some(s=>Number.isInteger(s?.id))};
  }
  function bookmark() {
    try {localStorage.setItem(libraryKeyFor(),JSON.stringify(route))} catch {return false}
    // Backward-compatible metadata. A failed timestamp must never invalidate a saved path.
    try {localStorage.setItem(libraryKeyFor()+'-at', String(Date.now()))} catch {}
    return true;
  }
  function visit(steps) {
    from=view==='trail'?from:view;
    route=steps.slice(-maxSteps);
    sessionLang=language;
    if(modal.open) modal.close();
    navigate('trail');
  }
  function move(steps) {
    route=steps.slice(-maxSteps);
    render(true);
  }
  const follow = target => move([...route,target]);
  function openSource(ref) {
    visit([{key:CollisionSources.key(ref),offset:0}]);
  }
  function button(ref,detail) {
    const label=text('Rabbit hole','Keşfe çık');
    const el=articleButton(detail?'':label,()=>openSource(ref));
    el.className='rh-source';
    el.dataset.trail=ref.kind;
    if(detail){
      el.title=label;
      el.setAttribute('aria-label',label+' · '+detail);
    }
    el.insertAdjacentHTML('afterbegin',rabbit);
    return el;
  }
  function subnav(page) {
    const tabs=['practice','library'].includes(page) ?
      [['library',text('My library','Kitaplığım')],['practice',text('Reading practice','Okuma alıştırması')]] :
      [['remember',text('Cards','Kartlar')],['map',text('Skill tree','Beceri ağı')],['progress',text('Progress','İlerleme')]];
    const node=document.createElement('div');
    node.className='rh-switch';
    node.innerHTML=tabs.map(([key,label])=>`<button data-switch="${key}" ${key===page?'aria-current="page"':''}>${label}</button>`).join('');
    node.onclick=e=>{
      const tab=e.target.closest('button');
      if(tab && tab.dataset.switch!==page){navigate(tab.dataset.switch,false);window.scrollTo(0,0)}
    };
    $('overview').prepend(node);
  }
  function remember(focus) {
    const stats=Study.data();
    const n=stats.ideas+stats.words;
    const total=deck().filter(c=>c.language===language).length;
    const url='./cards/index.html?lang='+language;
    const heading=n ? text(`${n} ${n===1?'card is':'cards are'} ready to review`,`${n} kart tekrara hazır`) :
      total ? text('You’re caught up','Tekrarlarını tamamladın') : text('Keep an idea close','Bir fikri yanında taşı');
    screen(text('Remember','Hatırla'),`
      <section class="rh-recall">
        <div class="rh-medallion">${glyph('cards',35)}</div>
        <p class="rh-tag">${text('Daily review','Günlük tekrar')} · ${language.toUpperCase()}</p>
        <h3>${heading}</h3>
        <p>${n ? text('Try recalling the answer before you reveal it.','Yanıtı açmadan önce hatırlamayı dene.') :
          total ? text('Explore a new question while your next review waits.','Bir sonraki tekrara kadar yeni bir soru keşfet.') :
          text('Save an insight along a rabbit hole to revisit it here tomorrow.','Keşif sırasında bir çıkarım kaydet. Yarın burada tekrarlayabilirsin.')}</p>
        ${n?`<a class="rh-action" href="${url}">${text('Start review','Tekrara başla')} ${arrow}</a>`:
        `<button class="rh-action" id="rh-new-trail">${text('Explore a rabbit hole','Keşfe çık')} ${arrow}</button>`}
      </section>
      <div class="rh-decks">${[['concept',text('Ideas','Fikirler'),stats.ideas],['word',text('Words','Kelimeler'),stats.words]].map(([k,label,d])=>`
        <a href="${url}&amp;kind=${k}">${glyph(k,22)}<span>${label}<small>${d} ${text('due','tekrar')}</small></span>${chevron()}</a>`).join('')}
        <a href="./cards/index.html">${glyph('cards',22)}<span>${text('All cards','Tüm kartlar')}<small>${text('Both languages','İki dil')}</small></span>${chevron()}</a>
      </div>
      <div class="rh-foot"><button id="rh-create">${glyph('plus',17)}${text('New idea','Yeni fikir')}</button>
        <a href="./cards/index.html#transfer">${text('Manage backups','Yedekleri yönet')}</a></div>`,focus);
    $('rh-create').onclick=()=>newConcept({onSaved:()=>navigate('remember',false)});
    if($('rh-new-trail'))$('rh-new-trail').onclick=()=>visit([{id:feature}]);
    renderBackupReminder();
  }
  function pick(append=false,seed="",replace=false) {
    const source=TrailSources.build();
    const kinds=['article','link','highlight','note','bookmark','concept','insight','word'];
    Studio.sheet(text('Explore your library','Kitaplığını keşfet'),`<div class="rh-picker">
      <p>${text('Choose a starting point from this device. Saved links use their titles only.',
        'Bu cihazdaki bir kayıttan başla. Kayıtlı bağlantıların yalnızca başlıkları kullanılır.')}</p>
      <div class="rh-search"><input type="search" id="rh-query" maxlength="120" autocomplete="off" placeholder="${text('Find a passage or note','Metin veya not ara')}" aria-label="${text('Search saved material','Kayıtlarında ara')}">
      <select id="rh-kind" aria-label="${text('Source type','Kaynak türü')}">${options([['all',text('All sources','Tüm kaynaklar')],...kinds.map(k=>[k,k==='insight'?text('Insight','Çıkarım'):CollisionSources.label(k,language)])],'all')}</select></div>
      <div class="rh-count" id="rh-count" role="status"></div><div id="rh-results"></div>
      <button class="rh-add" id="rh-add">${glyph('plus',18)}${text('Save an article','Makale kaydet')}</button></div>`);
    let results=[],size=30;
    const box=$('rh-results');
    modal.addEventListener('close',()=>{
      if(!modal.open && modal.contains(box))modal.replaceChildren();
    },{once:true});
    function draw() {
      $('rh-count').textContent=results.length+' '+text('available','kayıt')+' · '+language.toUpperCase();
      box.innerHTML=results.slice(0,size).map(({row,offset},i)=>`<button data-kind="${row.insight?'insight':row.kind}" data-item="${i}">
        <span><small>${esc(titleFor(row))}${row.origin?' · '+esc(trim(row.origin,49)):''}</small><strong dir="auto">${esc(trim(row.name,110))}</strong>
        ${row.kind==='article' ? `<span dir="auto">${esc(trim(source.passage(row,offset).text,114))}</span>`:''}</span>${chevron()}</button>`).join('')||
          `<p>${source.rows.size?text('No matches. Try another phrase.','Sonuç yok. Başka bir ifade dene.'):
          text('Save something in English to start here, or change the app language to explore your Turkish library.',
          'Başlamak için Türkçe bir kayıt ekle veya İngilizce kitaplığın için uygulamanın dilini değiştir.')}</p>`;
      if(results.length>size)box.insertAdjacentHTML('beforeend',`<button id="rh-more">${text('Show more','Daha fazla göster')}</button>`);
    }
    function refresh(){size=30;results=source.search($('rh-query').value,$('rh-kind').value);
      if(append===true)results=results.filter(r=>r.row.key!==route.at(-1)?.key||r.offset!==route.at(-1)?.offset);
      draw();box.scrollTop=0}
    $('rh-query').oninput=$('rh-kind').onchange=refresh;
    box.onclick=e=>{
      const hit=e.target.closest('button');if(!hit)return;
      if(hit.id==='rh-more'){size+=30;draw();box.children[size-30]?.focus();return}
      const {row,offset}=results[hit.dataset.item];
      if(append===true) {modal.close();if(replace)move([...route.slice(0,-1),stepOf(row,offset)]);else follow(stepOf(row,offset))}
      else visit([stepOf(row,offset)]);
    };
    $('rh-add').onclick=()=>{modal.close();navigate('library');$('save-article').click()};
    $('rh-query').value=seed;
    refresh();
  }

  // Miniature landscapes share the portal's circular horizon. All artwork
  // is local. The article titles beside it remain real, selectable text.
  function scene(i) {
    const color=['#a89af7','#ffb580','#ff9696','#93bef5','#df9de9','#65dfce','#91bcff'][series(i)];
    const k=`land-${i}`;
    return `<svg class="rh-scene" aria-hidden="true" viewBox="0 0 120 120">
      <defs><linearGradient id="${k}" x2="0" y2="1"><stop stop-color="#162348"/><stop offset=".72" stop-color="${color}"/></linearGradient>
        <clipPath id="${k}c"><circle cx="60" cy="60" r="47"/></clipPath></defs>
      <g clip-path="url(#${k}c)"><rect width="120" height="120" fill="url(#${k})"/>
        <circle cx="${i%2?69:52}" cy="56" r="20" fill="#fff5cc"/>
        <path d="M0 83 25 57 41 69 57 55 77 64 99 44 120 50V115H0" fill="#253052" opacity=".64"/>
        <path d="M0 50Q26 52 47 78L77 75 113 55V115H0" fill="#21294a"/>
        <path d="M72 74Q19 82 69 83T25 109H57Q106 87 70 84T72 74" fill="${color}" opacity=".89"/>
        <path d="M0 68Q32 81 44 96L17 115H0M77 103Q101 81 120 81V120H60" fill="#0a142d"/>
        <g fill="#fff9d9"><circle cx="57" cy="25" r="1"/><circle cx="44" cy="32" r=".8"/><circle cx="94" cy="46" r="1"/><circle cx="28" cy="46" r="1.3"/><path d="m76 23 1 6 5 1-5 1-1 6-1-6-5-1 5-1Z"/></g>
      </g><g stroke="${color}" fill="none" stroke-width=".85"><circle cx="60" cy="60" r="47"/><path opacity=".6" d="M27 102A54 54 0 0 1 60 6m17 3a54 54 0 0 1-17 105"/></g>
      <circle cx="77" cy="9" r="2" fill="${color}"/></svg>`;
  }

  // The authored pairs are independent of the story route. Looking at an
  // alternative, revealing an analogy or moving to another pair leaves the
  // current chapter and choice untouched.
  const circles='<i class="rh-circles" aria-hidden="true"><i></i></i>';
  const pairsAvailable=()=>typeof PatternPairs!=='undefined'&&typeof InquirySources.patterns==='function';
  const pairsKey=()=> 'neon-pattern-position-v1-'+language;
  function lastPair(){
    const id=Words.load(pairsKey());
    return typeof id==='string'&&Object.hasOwn(PatternPairs,id)?id:'proxy';
  }
  function escapeSheet(){
    modal.close();
    modal.removeAttribute('aria-labelledby');
  }
  function hiddenPatterns(start=lastPair()){
    const ids=Object.keys(PatternPairs);
    const lenses=InquirySources.patterns(language);
    const index=Math.max(0,ids.indexOf(start));
    const id=ids[index], d=lenses.find(l=>l.id===id);
    if(!d)return;
    const [a,b,answer]=PatternPairs[id][language];
    const moveBy=n=>hiddenPatterns(ids[(index+n+ids.length)%ids.length]);
    try{localStorage.setItem(pairsKey(),JSON.stringify(id))}catch{}
    Studio.sheet(text('Hidden patterns','Gizli örüntüler'),`
      <section id="rh-pattern">
        <div class="rh-pager"><button id="rh-prev-pair" aria-label="${text('Previous pair','Önceki ikili')}">${chevron()}</button>
          <span>${text('Fictional scenes','Kurgusal sahneler')} · ${index+1} / ${ids.length}</span>
          <button id="rh-next-pair" aria-label="${text('Next pair','Sonraki ikili')}">${chevron()}</button></div>
        <div class="rh-couplet"><div>${esc(a)}</div><div>${esc(b)}</div></div>
        <button class="rh-reveal" id="rh-reveal">${circles}${text('Reveal the connection','Bağlantıyı gör')}</button>
        <div id="rh-insight" hidden>
          <h3 tabindex="-1" id="rh-pattern-name">${esc(d.title)}</h3>
          <p>${esc(answer)}</p>
          <details><summary>${text('Where the comparison can fail','Benzetmenin sınırı')}</summary><p>${esc(d.caution)}</p></details>
          <div class="rh-row"><button id="rh-search-pattern">${glyph('library',17)}${text('Find in my articles','Makalelerimde bul')}</button>
          <button id="rh-save-pattern">${glyph('galaxy',17)}${text('Save to Galaxy','Galaksi’ye kaydet')}</button></div>
          <div id="rh-pattern-hits" aria-live="polite"></div>
          <button class="rh-reveal" id="rh-more-pairs">${text('Next pair','Sonraki ikili')} ${arrow}</button>
        </div>
      </section>`);
    const prev=()=>moveBy(-1), next=()=>moveBy(1);
    $('rh-prev-pair').onclick=prev;
    $('rh-next-pair').onclick=$('rh-more-pairs').onclick=next;
    Studio.swipe($('rh-pattern'),prev,next);
    $('rh-reveal').onclick=()=>{
      $('rh-reveal').hidden=true;
      $('rh-insight').hidden=false;
      $('rh-pattern-name').focus({preventScroll:true});
      $('rh-insight').scrollIntoView({block:'nearest'});
    };
    $('rh-save-pattern').onclick=()=>{
      escapeSheet();
      saveIdea(d.title,[],[answer,d.caution,text('Fictional scenes','Kurgusal sahneler'),a,b].join('\n\n'));
    };
    $('rh-search-pattern').onclick=()=>{
      const source=TrailSources.build();
      const results=InquirySources.examples({source,lang:language,id});
      const group=$('rh-pattern-hits');
      group.innerHTML=results.length?results.map((p,i)=>`<button data-match-pair="${i}"><small>${esc(p.words.join(' · '))}</small>
        <strong dir="auto">${esc(p.row.name)}</strong><span dir="auto">${esc(trim(p.quote,300))}</span>${chevron()}</button>`).join(''):
        `<p>${text('No saved article mentions these terms. You can still choose a passage to compare.','Kayıtlı makalelerde bu ifadelere rastlanmadı. Yine de karşılaştırmak için bir bölüm seçebilirsin.')}</p>
        <button id="rh-manual-pair">${text('Explore my library','Kitaplığımı keşfet')} ${chevron()}</button>`;
      if($('rh-manual-pair'))$('rh-manual-pair').onclick=()=>pick(view==='trail');
      for(const btn of group.querySelectorAll('[data-match-pair]'))btn.onclick=()=>{
        const p=results[Number(btn.dataset.matchPair)];
        if(TrailSources.build().rows.get(p.row.key)?.body!==p.row.body){$('rh-search-pattern').click();return}
        escapeSheet();
        const dest=stepOf(p.row,p.offset);
        if(view==='trail')follow(dest);else visit([dest]);
      };
      group.scrollIntoView({block:'nearest'});
    };
  }

  function comparePaths(s,step,choose){
    const alternate=1-step.choice;
    Studio.sheet(text('Compare both paths','İki yolu karşılaştır'),`
      <div id="rh-outcomes">
        <h3>${esc(s.title)}</h3>
        <div class="rh-couplet">${[step.choice,alternate].map((i,pos)=>{
          const c=s.choices[i];
          return `<div><small>${pos?text('Other path','Diğer yol'):text('Your path','Seçtiğin yol')}</small>
            <strong>${esc(c.label)}</strong>${paragraphs(c.result)}</div>`;
        }).join('')}</div>
        <div class="rh-row"><button id="rh-keep-choice">${text('Keep my choice','Seçimimi koru')}</button>
        <button id="rh-switch-choice">${text('Switch paths','Yolu değiştir')} ${chevron()}</button></div>
      </div>`);
    $('rh-keep-choice').onclick=()=>modal.close();
    $('rh-switch-choice').onclick=()=>{escapeSheet();choose(alternate)};
  }

  function crossover(step){
    if(!chosen(step)||typeof ChapterBridges==='undefined')return '';
    const entry=ChapterBridges[step.id], next=stories()[entry?.to];
    if(!next)return '';
    const d=entry[language];
    return `<details id="rh-cross">
      <summary><span><small>${text('Across investigations','Araştırmalar arasında')} · ${esc(next.topic)}</small>
        <strong>${esc(d.title)}</strong></span>${chevron()}</summary>
      <p>${esc(d.bridge)}</p><p class="rh-limit">${esc(d.limit)}</p>
      <div class="rh-row"><button id="rh-leap">${text('Read','Oku')} · ${esc(next.title)} ${chevron()}</button>
      <button id="rh-keep-bridge">${glyph('galaxy',17)}${text('Save connection','Bağlantıyı kaydet')}</button></div>
    </details>`;
  }

  function contrasts(pairs){
    if(!pairs.length)return '';
    return `<section id="rh-contrasts"><h2>${text('Read side by side','Yan yana oku')}</h2>
      ${pairs.map(({left,right,title,insight,limit},i)=>`
        <details class="rh-tension" ${i?'':'open'}><summary>${esc(title)} · ${esc(trim(right.row.name,54))}</summary>
          <div class="rh-couplet">${[left,right].map((side,k)=>`
            <div dir="auto"><small>${left.row.key===right.row.key?(k?text('Elsewhere in this article','Aynı makalede'):text('Here','Burada')):esc(trim(side.row.name,72))}</small>${esc(side.quote)}</div>`).join('')}</div>
          <p>${esc(insight)}</p><div class="rh-limit">${esc(limit)}</div>
          <div class="rh-row"><button data-compare-jump="${i}">${text('Follow the second passage','İkinci bölüme git')} ${chevron()}</button>
          <button data-compare-save="${i}">${glyph('galaxy',17)}${text('Save comparison','Karşılaştırmayı kaydet')}</button></div>
        </details>`).join('')}</section>`;
  }

  // Read live references on each visit. No paragraph, title or note is copied into home storage.
  function homeState(source,last) {
    const tail=last.at(-1);
    const recent = typeof ReaderResume==='undefined'?[]:ReaderResume.recent(source);
    const reading = recent.find(item=>!item.finished);
    const story = stories()[tail?.id];
    let trailAt=0;
    try{trailAt=Number(localStorage.getItem(libraryKeyFor()+'-at'))||0}catch{}
    const row = source.rows.get(tail?.key);
    const inProgress = row || (story && !(story.part===story.total && chosen(tail)));
    const article=reading && (!inProgress || reading.openedAt>trailAt) ? reading : null;
    const hour=new Date().getHours();
    const light=hour<6||hour>=20?'night':hour<10?'dawn':hour<17?'day':'dusk';
    // Only show an article title for a personal trail. A note, card or
    // highlight may be sensitive even when it is the most recent destination.
    const trail=!article && row ? {kind:titleFor(row),steps:last.length,
      title:row.kind==='article'?row.name:text('Your library trail','Kitaplığındaki keşif'),
      excerpt:row.kind==='article' && !row.redacted?trim(source.passage(row,tail.offset).text,132):''} : null;
    return {article,trail,story:!article && inProgress ? story : null,light,
      recent:recent.filter(item=>item!==article),highlight:Annotations.daily?.(source)};
  }
  function homeReading(home){
    const rows=home.recent;
    const daily=home.highlight;
    return `<div class="home-actions">
      <button id="home-add">${glyph('plus',21)}${text('Add article','Makale ekle')}</button>
      <button id="home-library">${glyph('library',21)}${text('My library','Kitaplığım')}</button>
      <button id="home-holes" aria-haspopup="dialog">${rabbit}${text('Rabbit Holes','Keşifler')}</button>
    </div>
    ${rows.length?`<section class="home-recent"><div class="rh-line">
      <h2>${text('Recently opened','Son açılanlar')}</h2>
      <button class="rh-link" id="home-all">${text('View all','Tümünü gör')} ${chevron()}</button></div>
      <div>${rows.map((r,i)=>`<button data-recent="${i}">
        <i>${glyph('book',19)}</i><span><strong dir="auto">${esc(trim(r.title,90))}</strong>
        <progress max="100" value="${r.finished?100:r.percent}" aria-hidden="true"></progress></span>
        <small>${r.finished?text('Finished','Bitti'):progressLabel(r.percent)}</small>${chevron()}</button>`).join('')}</div>
    </section>`:''}
    ${daily?`<button id="home-daily" aria-haspopup="dialog">
      <span>${glyph('bookmark',16)} ${text('From your highlights','İşaretlediğin satırlardan')}</span>
      <q dir="auto">${esc(daily.excerpt)}</q>
      <span><b dir="auto">${esc(trim(daily.title,72))}</b>
      <span>${text('Revisit passage','Bölümü yeniden oku')} ${arrow}</span></span>
    </button>`:''}`;
  }
  const progressLabel=n=>text(n+'%','%'+n);
  function bindReading(home) {
    $('home-add').onclick=()=>{navigate('library');$('save-article').click()};
    $('home-library').onclick=()=>navigate('library');
    if($('home-all'))$('home-all').onclick=$('home-library').onclick;
    for(const b of document.querySelectorAll('[data-recent]')){
      b.onclick=()=>ReaderResume.open(home.recent[b.dataset.recent].id);
    }
    if(home.highlight)$('home-daily').onclick=home.highlight.open;
  }

  function discover(){
    if(!ready())return waitForUpdate();
    const source=TrailSources.build();
    const {steps:last,legacy}=latest(source);
    feature=0;
    const tail=last.at(-1), recent=source.search().filter(r=>!['note','highlight'].includes(r.row.kind));
    const articleIndex=recent.findIndex(item=>item.row.kind==='article');
    if(articleIndex>0)recent.unshift(...recent.splice(articleIndex,1));
    const home=homeState(source,last);
    const personal=home.article || home.story || home.trail;
    // Keep a note private until its author intentionally reopens the trail.
    const caption=!tail?'':tail.key?titleFor(source.rows.get(tail.key)):stories()[tail.id].title;
    const root=$('overview');
    root.innerHTML=`
      <section id="rh-hero" data-light="${home.light}" aria-labelledby="rh-hero-title">
        <span class="home-stars" aria-hidden="true"></span>
        <div class="rh-hero-content">
          <div class="rh-label" id="home-label">${rabbit} ${brand()}</div>
          <h1 dir="auto" tabindex="-1" id="rh-hero-title" aria-live="polite"></h1>
          <p dir="auto" id="rh-teaser"></p>
          <progress id="home-progress" hidden aria-hidden="true"></progress>
          <div class="rh-meta"><span id="rh-topic"></span><i></i><span id="rh-count-parts"></span><i id="home-sep"></i><span id="home-fiction">${text('Interactive fiction','Etkileşimli kurgu')}</span></div>
          <div class="rh-hero-actions"><button id="rh-start" class="home-main">${text('Start reading','Okumaya başla')} ${arrow}</button>
            <button id="rh-shuffle" aria-label="${text('Another investigation','Başka bir araştırma')}" title="${text('Another investigation','Başka bir araştırma')}"><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 4-2 5-3.5m4-5C15 8 16 6 19 6h2m-3-3 3 3-3 3"/></svg></button>
          </div>
        </div>
      </section>
      ${homeReading(home)}
      ${legacy?`<p id="rh-legacy">${text('The old questions have retired. Your library, notes and saved ideas are still here.','Eski sorular kaldırıldı. Kitaplığın, notların ve kayıtlı fikirlerin burada.')}</p>`:''}
      ${last.length && !home.story && !home.trail?`<div class="rh-resume-bar"><button id="rh-resume">${glyph('bookmark',20)}
        <span>${text('Continue trail','Keşfe devam et')} <strong>${esc(caption)}</strong></span>${chevron()}</button>
        </div>`:''}
      ${pairsAvailable()?`<button id="rh-patterns" aria-haspopup="dialog">${circles}
        <span><strong>${text('Hidden patterns','Gizli örüntüler')}</strong><small>${text('Two scenes. One connection to uncover.','İki sahne arasında gizlenen bağı keşfet.')}</small></span>
        ${arrow}</button>`:''}
      <section class="rh-mine">
        <div class="rh-line"><h2>${text('From your library','Kitaplığından')}</h2>
          <button class="rh-link" id="rh-library" aria-haspopup="dialog">${text('Explore all','Tümünü keşfet')} ${chevron()}</button></div>
        <div id="rh-items">${recent.length?recent.slice(0,2).map(({row},j)=>`<button data-open="${j}"><i>${glyph(({article:'book',link:'link',concept:'concept',word:'word',bookmark:'bookmark'})[row.kind]||'file',22)}</i>
          <span><small>${esc(titleFor(row))}</small><strong dir="auto">${esc(trim(row.name,72))}</strong></span>${arrow}</button>`).join(''):
          `<button id="rh-empty">${glyph('plus',23)}<span><strong>${text('Start with your own article','Kendi makalenle başla')}</strong><small>${text('Turn a saved link, passage or note into a trail.','Kayıtlı bir bağlantı, metin veya notla keşfe çık.')}</small></span>${chevron()}</button>`}</div>
      </section>
      <section class="rh-horizons">
        <div class="rh-line"><h2>${personal?text('Rabbit Holes','Keşifler'):text('More investigations','Diğer araştırmalar')}</h2>
          <button class="rh-link" id="rh-all">${text('All chapters','Tüm bölümler')} ${chevron()}</button></div>
        <div id="rh-options"></div>
        ${last.length?`<button id="rh-clear">${text('Clear trail bookmark','Keşif yer imini kaldır')}</button>`:''}
      </section>
      <div id="rh-extras"></div>`;
    bindReading(home);
    const main=$('rh-start');
    function show(){
      const s=stories()[feature];
      if(!personal){
        $('rh-hero').dataset.book=s.series;
        $('rh-hero-title').textContent=s.seriesTitle;
        $('rh-teaser').textContent=s.teaser;
        $('rh-topic').textContent=s.topic;
        $('rh-count-parts').textContent=s.total+text(' chapters',' bölüm');
      }
      const picks=starters().filter(i=>personal || i!==feature);
      $('rh-options').classList.toggle('home-three',!!personal);
      $('rh-options').innerHTML=picks.map(i=>{
        const item=stories()[i];
        return `<button data-pick="${i}"${personal && i===0?' id="rh-start"':''}>${scene(i)}
          <span><small>${esc(item.topic)} · ${item.total} ${text('chapters','bölüm')}</small><strong>${esc(item.seriesTitle)}</strong></span></button>`;
      }).join('');
    }
    function resumeHome(){
      const a=home.article, chapter=home.story, trail=home.trail;
      main.id=a?'home-continue':'rh-resume';
      $('rh-hero').dataset.book=chapter?.series || (a?'article':'library');
      $('rh-hero').dataset.resume=a?'article':trail?'library':'story';
      $('home-label').innerHTML=a?glyph('bookmark',19)+text('Your article','Makalen'):rabbit+text('Your Rabbit Hole','Keşfin');
      $('rh-hero-title').textContent=trim((a || trail || chapter).title,120);
      $('rh-teaser').textContent=chapter?trim(chapter.body.split('\n')[0],142):(a || trail).excerpt;
      if(trail){
        $('rh-topic').textContent=trail.kind;
        $('rh-count-parts').textContent=text(trail.steps+(trail.steps===1?' stop':' stops'),trail.steps+' durak');
      }else{
        const progress=$('home-progress');
        progress.hidden=false;
        progress.max=a?100:chapter.total;
        progress.value=a?a.percent:chapter.part;
        $('rh-topic').textContent=a?progressLabel(a.percent)+text(' read',' okundu'):chapterNumber(chapter);
        $('rh-count-parts').textContent=a?text('About '+a.minutes+' min left','Yaklaşık '+a.minutes+' dk kaldı'):chapter.topic;
      }
      $('home-sep').hidden=$('home-fiction').hidden=true;
      $('rh-shuffle').hidden=true;
      main.innerHTML=(a?text('Continue reading','Okumaya devam et'):text('Continue trail','Keşfe devam et'))+' '+arrow;
      if(a)main.onclick=()=>ReaderResume.open(a.id);
    }
    if(personal)resumeHome();
    else main.onclick=()=>visit([{id:feature}]);
    show();
    $('rh-shuffle').onclick=()=>{const a=starters();feature=a[(a.indexOf(feature)+1)%a.length];show()};
    $('rh-options').onclick=e=>{
      const node=e.target.closest('[data-pick]');if(node)visit([{id:Number(node.dataset.pick)}]);
    };
    $('home-holes').onclick=$('rh-all').onclick=()=>{
      Studio.sheet(text('Chapter index','Bölüm dizini'),`<div class="rh-catalog">${stories().map((s,i)=>
        `${s.part===1?`<h3>${esc(s.seriesTitle)}</h3>`:''}<button data-story="${i}">
        <b>${String(s.part).padStart(2,'0')}</b><span>${esc(s.title)}</span>${chevron()}</button>`).join('')}</div>`);
      modal.querySelector('.rh-catalog').onclick=e=>{
        const el=e.target.closest('[data-story]');if(el)visit([{id:Number(el.dataset.story)}]);
      };
    };
    if(tail){
      $('rh-resume').onclick=()=>visit(last);
      $('rh-clear').onclick=()=>{
        try{localStorage.setItem(libraryKeyFor(),'[]')}catch{return}
        if(sessionLang===language)route=[];
        try{localStorage.removeItem(libraryKeyFor()+'-at')}catch{}
        discover();
        $('rh-all').focus({preventScroll:true});
      };
    }
    if($('rh-patterns'))$('rh-patterns').onclick=()=>hiddenPatterns();
    $('rh-library').onclick=pick;
    if($('rh-empty'))$('rh-empty').onclick=$('home-add').onclick;
    else $('rh-items').onclick=e=>{
      const entry=e.target.closest('[data-open]');if(entry)visit([stepOf(recent[entry.dataset.open].row)]);
    };
    Collision.today();
    screen(text('Neon Originals','Neon Originals'),`<div id="rh-originals"></div>
      <div class="rh-shortcuts">
        <button id="rh-practice">${glyph('timer')}${text('Reading practice','Okuma alıştırması')}</button>
        <button id="rh-lessons">${glyph('compass')}${text('Short lessons','Kısa dersler')}</button>
        <button id="rh-courses">${glyph('map')}${text('Courses','Kurslar')}</button>
      </div>`,false);
    featureOriginals();
    $('rh-practice').onclick=()=>navigate('practice');
    $('rh-lessons').onclick=()=>explore();
    $('rh-courses').onclick=()=>openCourses();
  }

  function saveIdea(title,origins,draft="") {
    newConcept({source:brand(),depth:2,studyType:'insight',originRows:origins,onSaved:card=>{
      navigate('galaxy',false);galaxy(true,card.id);
    }});
    $('concept-question').value=trim(title,160);
    if(draft)$('concept-answer').value=draft.slice(0,1500);
    $('concept-answer').focus({preventScroll:true});
  }

  function evidence(s){
    return `<div class="rh-references">
      <small>${text('Behind the fiction · Read the sources online','Kurgunun arka planı · Kaynakları çevrimiçi oku')}</small>
      ${s.sources.map((r,i)=>`<a ${i?'':'id="rh-source"'} class="rh-reference" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(r.title)} ↗</a>`).join('')}
      </div>`;
  }
  function carry(s,id){
    const prev=route.slice(0,-1).reverse().find(r=>r.id===id-1);
    const echo=s.part>1 && chosen(prev) && stories()[prev.id].choices[prev.choice].echo;
    return echo?`<aside class="rh-echo"><small>${text('From your last decision','Önceki kararının ardından')}</small>${esc(echo)}</aside>`:
      s.part>1?`<button class="rh-link" id="rh-begin">${text('Read from the beginning','Baştan oku')} ${chevron()}</button>`:'';
  }
  function decision(s,step){
    if(!chosen(step))return `<section id="rh-decide" aria-labelledby="rh-decision">
      <h2 id="rh-decision">${text('Choose a path','Bir yol seç')}</h2>
      ${s.choices.map((c,i)=>`<button data-choice="${i}"><span>${esc(c.label)}</span>${arrow}</button>`).join('')}
      </section>`;
    const selected=s.choices[step.choice],other=s.choices[1-step.choice];
    const end=s.part===s.total;
    return `<section id="rh-payoff" data-branch="${step.choice}" tabindex="-1" aria-labelledby="rh-answer">
      <div class="rh-tag">${end?text('Your ending','Senin sonun'):text('Your decision','Kararın')}</div>
      <h2 id="rh-answer">${esc(selected.label)}</h2>
      ${paragraphs(selected.result)}
      </section>
      <button class="rh-link" id="rh-other">${text('Try the other path','Diğer yolu dene')} · ${esc(other.label)}</button>
      <button class="rh-link" id="rh-compare-paths" aria-haspopup="dialog">${glyph('link',18)}${text('Compare both paths','İki yolu karşılaştır')}</button>
      ${evidence(s)}`;
  }
  function onward(s,step){
    if(!chosen(step))return '';
    if(s.part===s.total){
      const stops=route.filter(r=>chosen(r)&&stories()[r.id]?.series===s.series);
      return `<div id="rh-ending">
        <strong>${esc(s.next)}</strong>
        <details><summary>${text('Revisit your decisions','Kararlarına dön')} · ${stops.length}</summary>
        ${stops.map(r=>{
          const chapter=stories()[r.id],way=chapter.choices[r.choice];
          return `<button data-return="${route.indexOf(r)}"><small>${chapter.part} · ${esc(chapter.title)}</small>${esc(way.label)}</button>`;
        }).join('')}</details>
        <button id="rh-finish">${text('Back to Discover','Keşfet’e dön')} ${arrow}</button>
      </div>`;
    }
    const next=stories()[step.id+1];
    return `<button id="rh-next"><span><small>${chapterNumber(next)}</small>
      <strong>${esc(next.title)}</strong>${esc(s.next)}</span>${arrow}</button>`;
  }

  // Open a specific connection at the contributing passage. Always quote the
  // underlying library text directly, without inventing a link or a conclusion.
  function connections(related,chapters,targets){
    const words=list=>esc(list.slice(0,3).map(w=>'“'+w+'”').join(' · '));
    return !related.length&&!chapters.length?'':`<section class="rh-connect">
      <h2>${text('Follow a thread','İzin peşinden git')}</h2>
      ${related.map(({row,offset,quote,words:why})=>`<button data-related="${targets.push(stepOf(row,offset))-1}">
       <small>${esc(titleFor(row))} · ${words(why)}</small>
       <strong dir="auto">${esc(trim(originName(row),118))}</strong>
       ${!['link','note','highlight'].includes(row.kind)?`<span dir="auto">${esc(trim(quote||'',230))}</span>`:''}${chevron()}</button>`).join('')}
      ${chapters.map(({id,words:why})=>`<button data-chapter="${id}">
       <small>${esc(stories()[id].topic)} · ${chapterNumber(stories()[id])}</small>
       <strong>${esc(stories()[id].title)}</strong><span>${text('In your text','Metninde')} · ${words(why)}</span>${chevron()}</button>`).join('')}
    </section>`;
  }
  // Show the actual observations beside the conceptual lens. A suggested
  // analogy is never presented as an established fact about either article.
  function conceptual(discoveries,targets,later,row){
    if(!discoveries.length&&!later.length)return '';
    return `<section class="rh-deep"><h2>${text('Conceptual discoveries','Kavramsal keşifler')}</h2>
      ${discoveries.map((d,i)=>`<article class="rh-lens">
        <small>${text('Possible mechanism','Olası mekanizma')}</small>
        <h3>${esc(d.title)}</h3>
        <p>${esc(d.detail)}</p>
        <div class="rh-evidence">${text('Clues in this passage','Bu bölümdeki ipuçları')} · ${esc(d.words.join(' · '))}</div>
        ${d.peers.length?`<div class="rh-bridges"><h4>${text('Across your library','Kitaplığındaki bağlantılar')}</h4>
          ${d.peers.map(p=>`<button data-trace="${targets.push(stepOf(p.row,p.offset))-1}">
            <small>${p.novel?text('Different wording, similar lens','Farklı ifade, benzer bakış'):text('Related wording','Benzer ifade')} · ${esc(p.words.join(' · '))}</small>
            <strong dir="auto">${esc(trim(originName(p.row),118))}</strong>
            <span dir="auto">${esc(trim(p.quote,480))}</span>
            <span class="rh-lens-open">${text('Explore passage','Bölümü keşfet')} ${chevron()}</span>
          </button>`).join('')}</div>`:''}
        <p class="rh-caution">${esc(d.caution)}</p>
        ${d.peers.length>1?`<label class="rh-peer">${text('Source to keep with this idea','Bu fikirle kaydedilecek kaynak')}
          <select id="rh-peer-${i}">${d.peers.map((p,j)=>`<option value="${j}">${esc(trim(originName(p.row),80))}</option>`).join('')}</select></label>`:''}
        <div class="rh-row">${pairsAvailable()&&PatternPairs[d.id]?`<button data-scene-pair="${esc(d.id)}" aria-haspopup="dialog">${circles}${text('See two examples','İki örneğe bak')}</button>`:''}
          <button data-save-lens="${i}">${glyph('galaxy',17)}${text('Save hypothesis','Varsayımı kaydet')}</button></div>
      </article>`).join('')}
      ${later.length?`<div class="rh-bridges rh-lens"><h4>${text('Deeper in this article','Bu makalenin derinliklerinde')}</h4>
        ${later.map(p=>`<button data-trace="${targets.push(stepOf(row,p.offset))-1}"><small>${esc(p.words.join(' · '))}</small><strong>${esc(p.title)}</strong><span dir="auto">${esc(trim(p.quote,300))}</span><span class="rh-lens-open">${text('Jump to this passage','Bu bölüme geç')} ${chevron()}</span></button>`).join('')}</div>`:''}
      </section>`;
  }

  function personal(row,snippet,x,targets){
    const item=({label,quote,detail,target,offset,action,query})=>{
      if(action==='search')return `<div class="rh-trace"><button data-search-phrase="${esc(query)}">${glyph('library',17)} ${esc(label)}</button></div>`;
      const jump=target?stepOf(target.row,target.offset):Number.isInteger(offset)&&offset!==snippet.start?stepOf(row,offset):null;
      return `<details class="rh-finding">
        <summary>${esc(label)}</summary>
        ${quote?`<blockquote dir="auto">${esc(quote)}</blockquote>`:''}
        <div>${esc(detail)}</div>
        ${jump?`<button data-trace="${targets.push(jump)-1}">${text('Open in context','Bağlamıyla aç')} ${chevron()}</button>`:''}
      </details>`;
    };
    const findings=x.findings.filter(f=>f.action!=='add'&&(f.action!=='search'||!x.hasDeeperMatch));
    const link=row.kind==='link';
    return `${link?`<aside class="rh-echo">${text('Only the saved title is available. Add the text to follow the argument.','Yalnızca kayıtlı başlık var. İçeriği incelemek için metni ekle.')}
        <button class="rh-link" id="rh-add-text">${text('Add article text','Makale metnini ekle')} ${chevron()}</button></aside>`:''}
      ${findings.length?`<div class="rh-inquiry">${findings.map(item).join('')}</div>`:''}`;
  }
  function excerpt(body,phrase){
    const at=phrase&&phrase.length>4 && phrase.length<body.length*.86?body.indexOf(phrase):-1;
    if(at<0)return esc(body);
    return esc(body.slice(0,at))+'<span class="rh-focus">'+esc(phrase)+'</span>'+esc(body.slice(at+phrase.length));
  }
  // Readers can explicitly pair an unrelated item, even with no keyword overlap.
  function compare(source,step){
    const prev=route.at(-2);
    if(!prev?.key||!step.key||prev.key===step.key)return '';
    const row=source.rows.get(prev.key);
    return `<details class="rh-compare" open><summary>${text('Previous passage','Önceki bölüm')} · ${esc(trim(originName(row),64))}</summary>
      <blockquote dir="auto">${esc(source.passage(row,prev.offset).text)}</blockquote></details>`;
  }

  // Exercises are written for individual chapters. A reader may choose the
  // passage to try one on, even when automatic matching finds nothing.
  function applyChapter(source,step) {
    const prev=route.at(-2);
    const chapter=stories()[step.key?prev?.id:step.id];
    if(!chapter)return '';
    const ref=step.key?step:prev;
    const row=source.rows.get(ref?.key);
    if(row?.kind==='link'||(!row&&!chosen(step)))return '';
    const context=!step.key&&row?source.passage(row,ref.offset).text:'';
    const title=row?text('Try it on this passage','Bu metinde dene'):text('Try it in your library','Kitaplığında dene');
    return `<details id="rh-apply" ${row?'open':''}>
        <summary>${title}</summary>
        <small>${esc(chapter.title)}</small>
        ${context?`<blockquote dir="auto">${esc(context)}</blockquote>`:''}
        <div>${esc(chapter.exercise)}</div>
        <button id="rh-use" class="rh-link">${glyph('library',17)}${row?text('Choose a different passage','Başka bir metin seç'):text('Choose a passage','Bir metin seç')} ${chevron()}</button>
      </details>`;
  }
  function render(focus){
    if(!ready())return waitForUpdate();
    const source=TrailSources.build();
    route=resolve(sessionLang===language?route:latest(source).steps,source);
    sessionLang=language;
    if(!route.length){
      screen(brand(),`<p>${text('This trail is no longer available. Your other material is unchanged.','Bu keşif artık kullanılamıyor. Diğer kayıtların değişmedi.')}</p><button id="rh-exit">${text('Discover','Keşfet')}</button>`,focus);
      $('rh-exit').onclick=()=>navigate('train');
      return;
    }
    const saved=bookmark(), step=route.at(-1);
    const row=source.rows.get(step.key), story=stories()[step.id];
    const snippet=row?{...source.passage(row,step.offset),row}:null;
    const title=story?story.title:originName(row);
    const body=story?story.body:snippet.text;
    const displayBody=story?body:row.kind==='link'?'':(['concept','word'].includes(row.kind) && body.startsWith(title+' '))?
        body.slice(title.length).trimStart():body;
    const topic=story?story.topic:titleFor(row);
    const focusItem=row?InquirySources.inspect({row,snippet,source,stories:stories(),lang:language}):null;
    const targets=[];
    const pairs=row&&typeof PassageEvidence!=='undefined'?PassageEvidence.scan({row,snippet,source,lang:language}):[];
    const discoveries=row?InquirySources.discoveries({row,snippet,source,lang:language}):[];
    const later=row?InquirySources.deeper({row,snippet,source,lang:language}).filter(p=>!route.some(st=>st.key===row.key&&st.offset===p.offset)):[];
    if(focusItem)focusItem.hasDeeperMatch=!!(pairs.length||discoveries.length||later.length);
    const neighbors=story?InquirySources.connections({story,source,lang:language}):focusItem.related;
    const visible=new Set([...pairs.map(pair=>pair.right.row.key),...discoveries.flatMap(d=>d.peers.map(p=>p.row.key))]);
    const related=neighbors.filter(m=>!visible.has(m.row.key)&&!route.some(st=>st.key===m.row.key)).slice(0,2);
    const chapters=story?[]:focusItem.chapters.filter(m=>!route.some(st=>st.id===m.id)).slice(0,2);
    const refs=[...new Set(route.slice(-2).reverse().map(s=>s.key).filter(Boolean))];
    const raw=refs.length?CollisionSources.current():null;
    // Keep the specific pair shown at render time. The concept editor
    // checks these snapshots again before writing under the deck lock.
    const attachedTo=keys=>[...new Set(keys)].slice(0,2).map(k=>raw.get(k)).filter(Boolean)
      .map(r=>({...r,displayName:source.rows.get(r.key).name}));
    const origins=attachedTo(refs);
    const article=row&&['article','highlight','bookmark','note'].includes(row.kind);
    const label=s=>{
      if(!s.key)return stories()[s.id].title;
      const record=source.rows.get(s.key);
      if(['note','highlight'].includes(record.kind))return titleFor(record);
      return trim(originName(record),76)+(record.kind==='article'&&s.offset?' · '+Math.floor(100*s.offset/record.body.length)+'%':'');
    };
    const trailTitle=text('Your trail','Keşif yolun');
    const continueText=snippet?.next!=null?source.passage(row,snippet.next).text:'';
    const deeper=story?onward(story,step):continueText?
      `<button id="rh-next"><span><small>${text('Next passage','Sonraki bölüm')}</small><strong dir="auto">${esc(trim(continueText,125))}</strong></span>${arrow}</button>`:'';
    screen(brand(),`<div class="rh-toolbar">
        <button id="rh-back" ${route.length>1?'':'disabled'}>${chevron()} ${text('Back','Geri')}</button>
        <button id="rh-history" aria-haspopup="dialog" aria-label="${trailTitle}">${route.slice(-7).map((_,i,arr)=>`<i class="${i===arr.length-1?'now':''}"></i>`).join('')} <span>${text('Step','Adım')} ${route.length}</span></button>
        <button id="rh-exit">${text('Exit','Çık')} <span aria-hidden="true">×</span></button>
      </div>
      <article class="rh-read" data-book="${story?.series||'library'}">
        <div class="rh-tag">${glyph(row?'book':topicIcon(step.id),17)} <span>${esc(topic)}${story?' · '+chapterNumber(story):''}</span></div>
        ${story?`<div class="rh-meter" aria-hidden="true">${Array.from({length:story.total},(_,i)=>`<i class="${i+1===story.part?'here':route.some(r=>r.id===step.id-story.part+1+i&&chosen(r))?'read':''}"></i>`).join('')}</div>`:''}
        <h1 tabindex="-1" id="rh-title" dir="auto">${esc(title)}</h1>
        ${story?carry(story,step.id):compare(source,step)}
        <div id="rh-body" dir="auto">${story?paragraphs(body):displayBody?`<p>${excerpt(displayBody,focusItem.focus)}</p>`:''}</div>
        ${story?decision(story,step):contrasts(pairs)+conceptual(discoveries,targets,later,row)+personal(row,snippet,focusItem,targets)}
        ${applyChapter(source,step)}
        ${deeper}
        ${story?crossover(step):''}
        <div class="rh-utilities">
          <button id="rh-save">${glyph('galaxy',18)}${text('Save to Galaxy','Galaksi’ye kaydet')}</button>
          ${article?`<button id="rh-read">${glyph('book',17)}${text('Open article','Makaleyi aç')}</button>`:''}
          ${row?`<button id="rh-pair">${glyph('link',17)}${text('Pair sources','Kaynakları eşleştir')}</button>`:''}
        </div>
        ${connections(related,chapters,targets)}
      </article>
      <div class="rh-end"><button id="rh-pick-another">${glyph('library',17)}${row?text('Compare with another item','Başka bir kayıtla karşılaştır'):text('Choose from my library','Kitaplığımdan seç')}</button>
      ${!saved?`<p role="status">${text('Storage unavailable. You can continue in this tab.','Kayıt yapılamadı. Bu sekmede devam edebilirsin.')}</p>`:''}</div>`,false);
    function choose(index){
      step.choice=index;
      render(false);
      $('rh-payoff')?.focus({preventScroll:true});
      $('rh-payoff')?.scrollIntoView({block:'start'});
    }
    panel.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>choose(Number(b.dataset.choice)));
    if($('rh-use'))$('rh-use').onclick=()=>pick(true,"",!!step.key);
    if($('rh-other'))$('rh-other').onclick=()=>choose(1-step.choice);
    if($('rh-compare-paths'))$('rh-compare-paths').onclick=()=>comparePaths(story,step,choose);
    if($('rh-leap')){
      const entry=ChapterBridges[step.id],d=entry[language];
      $('rh-leap').onclick=()=>follow({id:entry.to});
      $('rh-keep-bridge').onclick=()=>saveIdea(d.title,[],d.bridge+'\n\n'+d.limit);
    }
    if($('rh-begin'))$('rh-begin').onclick=()=>follow({id:step.id-story.part+1});
    if($('rh-next'))$('rh-next').onclick=()=>follow(story?{id:step.id+1}:stepOf(row,snippet.next));
    if($('rh-finish'))$('rh-finish').onclick=()=>navigate('train');
    if($('rh-add-text'))$('rh-add-text').onclick=()=>{
      navigate('library');
      $('shelf')?.dispatchEvent(new CustomEvent('add-saved-text',{detail:row.ref.id}));
    };
    for(const el of panel.querySelectorAll('[data-search-phrase]'))el.onclick=()=>pick(true,el.dataset.searchPhrase);
    for(const el of panel.querySelectorAll('[data-trace],[data-related]'))el.onclick=()=>follow(targets[el.dataset.trace??el.dataset.related]);
    for(const el of panel.querySelectorAll('[data-chapter]'))el.onclick=()=>follow({id:Number(el.dataset.chapter)});
    for(const el of panel.querySelectorAll('[data-return]'))el.onclick=()=>move(route.slice(0,Number(el.dataset.return)+1));
    const previous=()=>{if(route.length>1)move(route.slice(0,-1))};
    $('rh-back').onclick=previous;
    $('rh-exit').onclick=()=>navigate(from);
    $('rh-save').onclick=()=>saveIdea(story&&chosen(step)?title+' · '+story.choices[step.choice].label:title,origins);
    for(const el of panel.querySelectorAll('[data-compare-jump]'))el.onclick=()=>{
      const {right}=pairs[Number(el.dataset.compareJump)];
      if(TrailSources.build().rows.get(right.row.key)?.body!==right.row.body)return render(true);
      follow(stepOf(right.row,right.offset));
    };
    for(const el of panel.querySelectorAll('[data-compare-save]'))el.onclick=()=>{
      const d=pairs[Number(el.dataset.compareSave)];
      const cue=d.title+' · '+d.words.join(' · ');
      saveIdea(cue,attachedTo([row.key,d.right.row.key]),d.insight+'\n\n'+d.limit);
    };
    for(const el of panel.querySelectorAll('[data-scene-pair]'))el.onclick=()=>hiddenPatterns(el.dataset.scenePair);
    for(const el of panel.querySelectorAll('[data-save-lens]'))el.onclick=()=>{
      const d=discoveries[Number(el.dataset.saveLens)];
      if(!d)return;
      // Existing backup and sync schema permits at most two source refs.
      const primary=d.peers[Number($('rh-peer-'+el.dataset.saveLens)?.value||0)];
      const keys=[row.key,...(primary?[primary.row.key]:[])];
      const attached=attachedTo(keys);
      const cue=d.title+' · '+trim(originName(row),64);
      const evidence=text('Clues: ','İpuçları: ')+d.words.join(' · ')+(primary?' / '+primary.words.join(' · '):'');
      saveIdea(cue,attached,d.detail+'\n\n'+evidence+'\n\n'+text('Possible connection, not a confirmed conclusion: ','Olası bağlantı, doğrulanmış bir sonuç değil: ')+d.caution);
    };
    $('rh-pick-another').onclick=()=>pick(true);
    if(article)$('rh-read').onclick=()=>{
      const a=savedTexts().find(item=>item.id===row.ref.id && item.language===language);
      if(!a)return render(true);
      const where=row.kind==='article'?snippet.start:(row.position||0)+(row.kind==='bookmark'?snippet.start:0);
      openArticle(a,where);
    };
    if(row)$('rh-pair').onclick=()=>Collision.pick(row.ref);
    $('rh-history').onclick=()=>{
      Studio.sheet(trailTitle,`<div class="rh-catalog">${route.map((s,i)=>`<button data-stop="${i}"><span>${i+1}</span><span>${esc(label(s))}</span>${i===route.length-1?glyph('check'):chevron()}</button>`).join('')}</div>`);
      modal.querySelector('.rh-catalog').onclick=e=>{
        const stop=e.target.closest('[data-stop]');if(!stop)return;
        modal.close();move(route.slice(0,Number(stop.dataset.stop)+1));
      };
    };
    Studio.swipe($('rh-body'),previous);
    if(story && typeof Invisible!=='undefined' && Invisible.supportsTools?.()){
      Invisible.trail({story,id:step.id,choice:step.choice});
    }
    if(focus){$('rh-title').focus({preventScroll:true});window.scrollTo(0,0)}
  }
  return {discover,render,subnav,remember,pick,button,openSource};
})();
