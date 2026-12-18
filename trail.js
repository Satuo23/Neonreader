'use strict';

// Rabbit Holes use only local material. A bookmark contains typed pointers
// and positions plus reveal state, never guesses, titles or search terms.
const Trails = (() => {
  const stories = () => TrailData[language];
  const trim = (v,n=86) => CollisionSources.trim(v,n);
  const libraryKeyFor = () => 'neon-rabbit-hole-v1-'+language;
  const brand = () => text('Neon Rabbit Holes','Neon Rabbit Holes');
  const titleFor = row => row.insight ? text('Insight','Çıkarım') : CollisionSources.label(row.kind,language);
  const originName = row => ['note','highlight'].includes(row.kind) ? row.origin || titleFor(row) : row.name;
  const question = index => stories()[index].title;
  const stepOf = (row,offset=0) => ({key:row.key,offset});
  const same = (a,b) => a.key ? a.key===b.key && a.offset===b.offset && a.lens===b.lens : a.id===b.id;
  const glyphs = ['brain','clock','chart','cpu','palette','leaf'];
  const firstStory=24;
  const hasStories=typeof TrueStories!=='undefined' && TrueStories.length>0;
  const series=i=>i<firstStory?Math.floor(i/4):[6,0,2,5][Math.floor((i-firstStory)/5)];
  const topicIcon=i=>glyphs[series(i)]||'telescope';
  const chevron = () => glyph('next',17);
  const arrow = '<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  const rabbit = '<svg width="24" height="24" aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 24H9c-6 0-6-9 1-11C8 10 4 3 6 2s6 5 8 9c1-6 5-10 6-9s0 8-2 11c2 1 5 3 5 6 0 2-1 3-4 3z"/><path d="M11 24c4-4-2-7-4-3m-2 1c-4 2-5-4-1-4"/><circle cx="19" cy="17" r="1" fill="currentColor" stroke="none"/></svg>';
  let route=[], sessionLang, from='train', feature=hasStories?firstStory:0, shuffle=0;
  const maxSteps=40;
  function resolve(list,source) {
    if(!Array.isArray(list))return [];
    const out=[];
    for(const step of list.slice(-maxSteps)){
      if(Number.isInteger(step?.id) && stories()[step.id]){
        const id=step.id;
        out.push(stories()[id].source && step.seen===true?{id,seen:true}:{id});
      }
      else if(typeof step?.key==='string' && source.rows.has(step.key)){
        const row=source.rows.get(step.key);
        const offset=Number.isSafeInteger(step.offset) && step.offset>=0 && step.offset<row.body.length ? step.offset : 0;
        out.push({...stepOf(row,offset),...([1,2].includes(step.lens)?{lens:step.lens}:{})});
      }
    }
    return out;
  }
  function bookmark() {
    try {localStorage.setItem(libraryKeyFor(),JSON.stringify(route));return true} catch {return false}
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
  function pick() {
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
    function refresh(){size=30;results=source.search($('rh-query').value,$('rh-kind').value);draw();box.scrollTop=0}
    $('rh-query').oninput=$('rh-kind').onchange=refresh;
    box.onclick=e=>{
      const hit=e.target.closest('button');if(!hit)return;
      if(hit.id==='rh-more'){size+=30;draw();box.children[size-30]?.focus();return}
      const {row,offset}=results[hit.dataset.item];
      visit([stepOf(row,offset)]);
    };
    $('rh-add').onclick=()=>{modal.close();navigate('library');$('save-article').click()};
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
  function discover(){
    const source=TrailSources.build();
    const last=resolve(Words.load(libraryKeyFor()),source);
    // Use only this language's existing trail to keep the next feature fresh.
    if(hasStories){
      const finished=new Set(last.filter(step=>step.seen).map(step=>step.id));
      const latest=last.slice().reverse().find(step=>step.seen);
      feature=latest?latest.id:firstStory;
      for(let n=0;n<TrueStories.length && finished.has(feature);n++)
        feature=firstStory+(feature-firstStory+7)%TrueStories.length;
    }
    const tail=last.at(-1), recent=source.search().filter(r=>!['note','highlight'].includes(r.row.kind));
    const articleIndex=recent.findIndex(item=>item.row.kind==='article');
    if(articleIndex>0)recent.unshift(...recent.splice(articleIndex,1));
    // Keep a note private until its author intentionally reopens the trail.
    const caption=!tail?'':tail.key?titleFor(source.rows.get(tail.key)):question(tail.id);
    const root=$('overview');
    root.innerHTML=`
      <section id="rh-hero" aria-labelledby="rh-hero-title">
        <div class="rh-hero-content">
          <div class="rh-label">${rabbit} ${brand()}</div>
          <h1 tabindex="-1" id="rh-hero-title" aria-live="polite"></h1>
          ${hasStories?'<p id="rh-teaser"></p>':''}
          <div class="rh-meta"><span id="rh-topic"></span><i></i>${text('1 min read','1 dk okuma')}<i></i>${hasStories?text('True story','Gerçek öykü'):text('3 paths','3 yol')}</div>
          <div class="rh-hero-actions"><button id="rh-start">${text('Follow the rabbit','Tavşanı takip et')} ${arrow}</button>
            <button id="rh-shuffle" aria-label="${text('Show another question','Başka bir soru göster')}" title="${text('Show another question','Başka bir soru göster')}"><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 4-2 5-3.5m4-5C15 8 16 6 19 6h2m-3-3 3 3-3 3"/></svg></button>
          </div>
        </div>
      </section>
      ${last.length?`<div class="rh-resume-bar"><button id="rh-resume">${glyph('bookmark',20)}
        <span>${text('Continue trail','Keşfe devam et')} <strong>${esc(caption)}</strong></span>${chevron()}</button>
        <button id="rh-clear">${text('Clear','Temizle')}</button></div>`:''}
      <section class="rh-mine">
        <div class="rh-line"><h2>${text('From your library','Kitaplığından')}</h2>
          <button class="rh-link" id="rh-library" aria-haspopup="dialog">${text('Explore all','Tümünü keşfet')} ${chevron()}</button></div>
        <div id="rh-items">${recent.length?recent.slice(0,2).map(({row},j)=>`<button data-open="${j}"><i>${glyph(({article:'book',link:'link',concept:'concept',word:'word',bookmark:'bookmark'})[row.kind]||'file',22)}</i>
          <span><small>${esc(titleFor(row))}</small><strong dir="auto">${esc(trim(row.name,72))}</strong></span>${arrow}</button>`).join(''):
          `<button id="rh-empty">${glyph('plus',23)}<span><strong>${text('Start with your own article','Kendi makalenle başla')}</strong><small>${text('Turn a saved link, passage or note into a trail.','Kayıtlı bir bağlantı, metin veya notla keşfe çık.')}</small></span>${chevron()}</button>`}</div>
      </section>
      <section class="rh-horizons">
        <div class="rh-line"><h2>${text('More rabbit holes','Yeni keşifler')}</h2>
          <button class="rh-link" id="rh-all">${text('All questions','Tüm sorular')} ${chevron()}</button></div>
        <div id="rh-options"></div>
      </section>
      <div id="rh-extras"></div>`;
    function show(){
      $('rh-hero-title').textContent=question(feature);
      if(hasStories)$('rh-teaser').textContent=stories()[feature].teaser;
      $('rh-topic').textContent=stories()[feature].topic;
      const picks=hasStories ? [5,12,15].map(delta=>firstStory+(feature-firstStory+delta)%TrueStories.length) :
        [4,20,16,8,12,1].map(i=>(i+shuffle)%stories().length).filter(i=>i!==feature).slice(0,3);
      $('rh-options').innerHTML=picks.map(i=>`<button data-pick="${i}">${scene(i)}
        <span><small>${esc(stories()[i].topic)}</small><strong>${esc(question(i))}</strong></span></button>`).join('');
    }
    show();
    $('rh-start').onclick=()=>visit([{id:feature}]);
    $('rh-shuffle').onclick=()=>{shuffle++;feature=hasStories?firstStory+(feature-firstStory+7)%TrueStories.length:(feature+7)%stories().length;show()};
    $('rh-options').onclick=e=>{
      const node=e.target.closest('[data-pick]');if(node)visit([{id:Number(node.dataset.pick)}]);
    };
    $('rh-all').onclick=()=>{
      const tabs=hasStories?`<div class="rh-shelves">
        <button id="rh-all-true">${text('True stories','Gerçek öyküler')} · ${TrueStories.length}</button>
        <button id="rh-all-classic">${text('Classics','Klasikler')} · ${firstStory}</button></div>`:'';
      Studio.sheet(text('All rabbit holes','Tüm keşifler'),tabs+'<div class="rh-catalog"></div>');
      const catalog=modal.querySelector('.rh-catalog');
      function shelf(real){
        if(hasStories){
          $('rh-all-true').setAttribute('aria-pressed',String(real));
          $('rh-all-classic').setAttribute('aria-pressed',String(!real));
        }
        catalog.innerHTML=stories().map((s,i)=>!!s.source===real?
          `<button data-story="${i}">${glyph(topicIcon(i))}<span><small>${esc(s.topic)}</small>${esc(s.title)}</span>${chevron()}</button>`:'').join('');
        catalog.scrollTop=0;
      }
      if(hasStories){
        $('rh-all-true').onclick=()=>shelf(true);
        $('rh-all-classic').onclick=()=>shelf(false);
      }
      shelf(hasStories);
      modal.querySelector('.rh-catalog').onclick=e=>{
        const el=e.target.closest('[data-story]');if(el)visit([{id:Number(el.dataset.story)}]);
      };
    };
    if(tail){
      $('rh-resume').onclick=()=>visit(last);
      $('rh-clear').onclick=()=>{
        try{localStorage.removeItem(libraryKeyFor())}catch{return}
        if(sessionLang===language)route=[];
        $('rh-resume').parentElement.remove();$('rh-library').focus({preventScroll:true});
      };
    }
    $('rh-library').onclick=pick;
    if($('rh-empty'))$('rh-empty').onclick=()=>{navigate('library');$('save-article').click()};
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

  const angles=()=>text([
    ['What would have to be true?', 'Pick one claim in this passage. Imagine it fails tomorrow. Which missing condition would explain the failure?'],
    ['Who might see it differently?', 'Read it as the person who would lose most if everyone followed this advice. Which detail would they question first?'],
    ['What would change your mind?', 'Choose the detail you find most convincing. What would you expect to see if a different explanation were true?'],
    ['What changes at a larger scale?', 'Picture one person doing this, then a whole city. At what point does the result change?']
  ],[
    ['Bunun için neyin doğru olması gerekir?', 'Bir iddia seç. Yarın geçersiz kaldığını düşün. Hangi koşulun eksikliği bunu açıklayabilir?'],
    ['Kim farklı düşünebilir?', 'Herkes bu fikri benimserse en çok kim kaybeder? Metni onun gözünden oku. Önce hangi ayrıntıyı sorgulardı?'],
    ['Fikrini ne değiştirirdi?', 'En ikna edici ayrıntıyı seç. Başka bir açıklama doğru olsaydı ne görmeyi beklerdin?'],
    ['Ölçek büyüdüğünde ne değişir?', 'Önce tek bir kişinin, sonra bütün bir şehrin bunu yaptığını düşün. Sonuç hangi noktada değişiyor?']
  ]);
  function angle(step,excerpt){
    if(!step.lens)return null;
    if(excerpt.row.kind==='link')return step.lens===1?
      text(['What does the headline promise?', 'Before opening the article, name the evidence you would need to trust its headline.'],
        ['Başlık ne vaat ediyor?','Makaleyi açmadan önce başlığa güvenmek için nasıl bir kanıt görmen gerektiğini düşün.']):
      text(['How else could you write that headline?', 'Try a more cautious version. What would a reader expect to learn from each one?'],
        ['Başlığı başka nasıl yazardın?','Daha temkinli bir başlık düşün. Okur her birinden ne öğrenmeyi bekler?']);
    if(['concept','word'].includes(excerpt.row.kind))return step.lens===1?
      text(['Could you recognise it in the wild?', 'Think of a moment from this week that fits. What detail makes it a good example?'],
        ['Günlük hayatta tanır mıydın?', 'Bu haftadan bir örnek bul. Hangi ayrıntı onu iyi bir örnek yapıyor?']):
      text(['What could be mistaken for it?', 'Think of a similar idea. What small detail would help you tell them apart?'],
        ['Neyle karıştırılabilir?', 'Benzer bir fikir düşün. Hangi küçük ayrıntı onları ayırt etmene yardım eder?']);
    return angles()[step.lens-1+(excerpt.text.length%2)*2];
  }
  const shared=words=>text('Shared words','Ortak sözcükler')+' · '+words.slice(0,2).join(' / ');
  function paths(step,snippet,source) {
    const name=(node)=>stories()[node.id].title;
    const story=id=>({target:{id},title:name({id}),hint:stories()[id].topic});
    if(!step.key)return stories()[step.id].doors.map(story);
    const {row,next}=snippet;
    const extras=[];
    if(next!=null)extras.push({target:stepOf(row,next),title:text('Read the next passage','Sonraki bölümü oku'),hint:originName(row)});
    const used=other=>route.some(s=>same(s,other));
    if(row.kind!=='article' && row.kind!=='link'){
      const parent=source.rows.get(CollisionSources.key({kind:'article',id:row.ref.id}));
      if(parent && !used(stepOf(parent,row.position)))extras.push({target:stepOf(parent,row.position),
        title:text('See it in the article','Makalede gör'),hint:parent.name});
    }
    if(row.kind==='article'){
      const related=[...source.rows.values()].filter(r=>r.ref.id===row.ref.id&&r.key!==row.key&&!used(stepOf(r)));
      related.sort((a,b)=>Math.abs(snippet.start-a.position)-Math.abs(snippet.start-b.position));
      const part=related[0];
      if(part && !extras.length)extras.push({target:stepOf(part),title:text('Revisit your ','Kaydına dön · ')+titleFor(part).toLocaleLowerCase(language),hint:trim(part.name,70)});
    }
    for(const lens of [1,2]){
      const target={...step,lens};
      if(!used(target))extras.push({target,title:angle(target,snippet)[0],hint:text('A question for this passage','Bu metne bir soru')});
    }
    // A shared word can invite comparison, never imply that two authors agree.
    const words=row.name+' '+snippet.text;
    const targets=stories().map((s,id)=>({id,match:TrailSources.overlap(words,s.title+' '+s.body,language)}));
    const start=Array.from(words.slice(0,120)).reduce((n,c)=>n+c.codePointAt(0),0)%targets.length;
    const mixed=targets.slice(start).concat(targets.slice(0,start)).sort((a,b)=>Number(used(a))-Number(used(b))||b.match.length-a.match.length);
    for(const {id,match} of mixed){
      if(extras.length>=3)break;
      const door=story(id);
      if(match.length)door.hint=shared(match);
      extras.push(door);
    }
    return extras.slice(0,3);
  }
  function saveIdea(title,origins) {
    newConcept({source:brand(),depth:2,studyType:'insight',originRows:origins,onSaved:card=>{
      navigate('galaxy',false);galaxy(true,card.id);
    }});
    $('concept-question').value=trim(title,160);
    $('concept-answer').focus({preventScroll:true});
  }
  function storyPanel(story,seen,guess){
    if(!seen)return `<div id="rh-predict" role="group" aria-label="${text('Make a prediction','Tahmin et')}">
      ${story.choices.map((option,i)=>`<button class="rh-guess" data-guess="${i}"><i aria-hidden="true">${i?'B':'A'}</i><span>${esc(option)}</span></button>`).join('')}
      <button id="rh-skip">${text('Just tell me','Cevabı göster')} ${chevron()}</button>
    </div>`;
    const lead=guess==null?text('What happened','Ne oldu?'):guess===story.correct?
      text('You called it','Bildin'):text('A twist','Beklenmedik sonuç');
    const sources=[story.source,story.source.extra].filter(Boolean);
    return `<section id="rh-payoff" tabindex="-1" aria-labelledby="rh-answer">
      <div class="rh-tag">${lead}</div>
      <h2 id="rh-answer">${esc(story.choices[story.correct])}</h2>
      ${story.payoff.split(/\n\n/).map(p=>`<p>${esc(p)}</p>`).join('')}
      <div class="rh-references">
        <small>${text('Read the source online','Kaynağı çevrimiçi oku')}</small>
        ${sources.map((ref,i)=>`<a ${i?'':'id="rh-source"'} class="rh-reference" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(ref.label)} <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M4 3h9v9"/></svg></a>`).join('')}
      </div>
    </section>`;
  }
  function render(focus,guess=null) {
    const source=TrailSources.build();
    route=resolve(sessionLang===language?route:Words.load(libraryKeyFor()),source);
    sessionLang=language;
    if(!route.length){
      screen(brand(),`<p>${text('This trail is no longer available. Your other material is unchanged.','Bu keşif artık kullanılamıyor. Diğer kayıtların değişmedi.')}</p><button id="rh-exit">${text('Discover','Keşfet')}</button>`,focus);
      $('rh-exit').onclick=()=>navigate('train');
      return;
    }
    const saved=bookmark(), step=route.at(-1);
    const row=source.rows.get(step.key), story=stories()[step.id];
    const snippet=row?{...source.passage(row,step.offset),row}:null;
    const lens=angle(step,snippet);
    const title=lens?lens[0]:story?story.title:originName(row);
    const body=story?story.body:snippet.text;
    const pending=story?.source && !step.seen;
    const canHide=typeof Invisible!=='undefined' && Invisible.available() && (story || (row?.kind==='article' && mode==='classic'));
    const stayHidden=canHide && document.body.classList.contains('invisible-reader');
    // Avoid echoing the word or question twice. The excerpt stays unchanged
    // in the underlying record and in the on-device matching index.
    const displayBody=story || lens ? body : row.kind==='link' ? '' :
      (['concept','word'].includes(row.kind) && body.startsWith(title+' ')) ?
        body.slice(title.length).trimStart() : body;
    const topic=story?story.topic:titleFor(row);
    const doors=paths(step,snippet,source);
    const excluded=new Set(route.filter(s=>s.key).map(s=>source.rows.get(s.key).ref.id));
    const match=!pending && source.match(title+' '+body,excluded)[0];
    const labels=story?.bridges||text(['Go deeper','Change perspective','Connect the unexpected'],['Derinleş','Bakış açını değiştir','Beklenmedik bir bağ kur']);
    const refs=[...new Set(route.slice(-2).reverse().map(s=>s.key).filter(Boolean))];
    const raw=refs.length?CollisionSources.current():null;
    const origins=refs.map(k=>raw.get(k)).filter(Boolean).map(r=>({...r,displayName:source.rows.get(r.key).name}));
    const article=row&&['article','highlight','bookmark','note'].includes(row.kind);
    const note=row?.kind==='link'?text('Only the saved title is available. Add the article text in Read to explore the full piece.',
      'Yalnızca kayıtlı başlık var. Tam metni keşfetmek için Oku bölümünden ekleyebilirsin.'):'';
    const label=s=>s.key?titleFor(source.rows.get(s.key)):question(s.id);
    const trailTitle=text('Your trail','Keşif yolun');
    screen(brand(),`<div class="rh-toolbar">
        <button id="rh-back" ${route.length>1?'':'disabled'}>${chevron()} ${text('Back','Geri')}</button>
        <button id="rh-history" aria-haspopup="dialog" aria-label="${trailTitle}">${route.slice(-7).map((_,i,arr)=>`<i class="${i===arr.length-1?'now':''}"></i>`).join('')} <span>${text('Step','Adım')} ${route.length}</span></button>
        <button id="rh-exit">${text('Exit','Çık')} <span aria-hidden="true">×</span></button>
      </div>
      <article class="rh-read">
        <div class="rh-tag">${glyph(row?'book':topicIcon(step.id),17)} ${esc(topic)}${story?.source?' · '+text('True story','Gerçek öykü'):''}${canHide?Invisible.entry(true):''}</div>
        <h1 tabindex="-1" id="rh-title" dir="auto">${esc(title)}</h1>
        <div id="rh-body" dir="auto">${(story?.source?[story.hook]:story?body.split(/\n\n/):displayBody?[displayBody]:[]).map(p=>`<p>${esc(p)}</p>`).join('')}</div>
        ${story?.source?storyPanel(story,step.seen,guess):''}
        ${lens?`<p class="rh-lens">${esc(lens[1])}</p>`:''}
        ${note?`<p class="hint">${note}</p>`:''}
        <div class="rh-utilities" ${pending?'hidden':''}>
          <button id="rh-save">${glyph('galaxy',18)}${text('Save to Galaxy','Galaksi’ye kaydet')}</button>
          ${article?`<button id="rh-read">${glyph('book',17)}${text('Open article','Makaleyi aç')}</button>`:''}
          ${row?`<button id="rh-pair">${glyph('link',17)}${text('Pair sources','Kaynakları eşleştir')}</button>`:''}
        </div>
        ${match?`<button id="rh-match"><i>${glyph('library',22)}</i><span><small>${text('From your library','Kitaplığından')} · ${esc(titleFor(match.row))}</small><strong dir="auto">${esc(trim(originName(match.row),84))}</strong><span>${esc(shared(match.words))}</span></span>${arrow}</button>`:''}
      </article>
      <section class="rh-choices" ${pending?'hidden':''}><h2>${text('Where next?','Sırada ne var?')}</h2>
        <div>${doors.map((d,i)=>`<button data-door="${i}">
          <small>${glyph(['telescope','compass','galaxy'][i],19)} ${esc(labels[i])}</small>
          <strong>${esc(d.title)}</strong>
          <span>${esc(trim(d.hint,70))} ${arrow}</span></button>`).join('')}</div>
      </section>
      <div class="rh-end"><button id="rh-pick-another">${glyph('library',17)}${text('Choose from my library','Kitaplığımdan seç')}</button>
      ${!saved?`<p role="status">${text('Storage unavailable. You can continue in this tab.','Kayıt yapılamadı. Bu sekmede devam edebilirsin.')}</p>`:''}</div>`,false);
    if(pending){
      // Only remember that this stop was opened. A prediction never leaves this render.
      const reveal=value=>{
        step.seen=true;
        render(false,value);
        const payoff=$('rh-payoff');
        payoff.focus({preventScroll:true});
        payoff.scrollIntoView({block:'start'});
      };
      panel.querySelectorAll('.rh-guess').forEach(el=>el.onclick=()=>reveal(Number(el.dataset.guess)));
      $('rh-skip').onclick=()=>reveal(null);
    }
    const previous=()=>{if(route.length>1)move(route.slice(0,-1))};
    $('rh-back').onclick=previous;
    $('rh-exit').onclick=()=>navigate(from);
    $('rh-save').onclick=()=>saveIdea(story||lens?title:text('What did I notice in “','“')+trim(title,90)+text('”?','” okurken ne fark ettim?'),origins);
    $('rh-pick-another').onclick=pick;
    if(match)$('rh-match').onclick=()=>move([...route,stepOf(match.row,match.offset)]);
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
    panel.querySelectorAll('[data-door]').forEach(el=>el.onclick=()=>move([...route,doors[el.dataset.door].target]));
    Studio.swipe($('rh-body'),()=>{if(!document.body.classList.contains('invisible-reader'))previous()});
    if(canHide && story) Invisible.trail({story,id:step.id,stayHidden});
    else if(canHide) $('rh-invisible').onclick=()=>{
      // Open the real text. A trail preview can have masked URLs and collapsed spaces.
      $('rh-read').click();
      $('reader-invisible')?.click();
    };
    if(focus){$('rh-title').focus({preventScroll:true});window.scrollTo(0,0)}
  }
  return {discover,render,subnav,remember,pick,button,openSource};
})();
