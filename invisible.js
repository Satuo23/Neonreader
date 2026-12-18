'use strict';

// Read-only detours. Keep the same native dialog open so the reading timer,
// text selection and scroll anchor belong to one uninterrupted reader session.
const ReadingAside = (() => {
  const clean = value => String(value || '').replace(
    /(?:https?:\/\/|www\.|\/\/|(?:^|\s)[^\s/?#]+\.[^\s./?#]+[/?#])\S*/gi,' … ').replace(/\s+/g,' ').trim();
  const clip = (value,limit=360) => CollisionSources.trim(clean(value),limit);
  const label = value => `<small>${esc(value)}</small>`;
  const shared = words => words.slice(0,3).map(word=>`“${word}”`).join(' · ');
  const paragraph = value => `<p dir="auto">${esc(value)}</p>`;
  function sheet(ctx, title, body) {
    Studio.sheet(title,`<div class="iv-aside"><button id="iv-back">${glyph('next',16)}
      ${text('Back to wheel','Menüye dön')}</button>${body}</div>`);
    $('iv-back').onclick=()=>ctx.back();
  }
  function explore(ctx) {
    const query=clip(ctx.quote,800);
    const library=TrailSources.build();
    const local=library.match(query,new Set([ctx.articleId])).slice(0,2).map(({row,offset,words})=>{
      const type=row.insight?text('Insight','Çıkarım'):CollisionSources.label(row.kind,language);
      const name=['note','highlight'].includes(row.kind)?row.origin:row.name;
      return {type,title:clip(name,130)||type,words,body:library.passage(row,offset).text};
    });
    const stories=TrailData[language];
    function storyItem(story,words=[],reason=''){
      return {type:text('Rabbit hole','Keşif')+' · '+story.topic,title:story.title,words,reason,
        body:story.hook||story.body,story};
    }
    // A hidden payoff must never influence either a match or its displayed words.
    const related=stories.filter((s,i)=>i!==ctx.storyId && s.title!==ctx.title)
      .map(s=>storyItem(s,TrailSources.overlap(query,s.title+' '+(s.hook||s.body),language)))
      .filter(x=>x.words.length).sort((a,b)=>b.words.length-a.words.length);
    const items=[...local,...related].slice(0,3);
    const parent=stories[ctx.storyId];
    if(!related.length&&parent){
      parent.doors.slice(0,3-items.length).forEach((id,i)=>items.push(
        storyItem(stories[id],[],parent.bridges?.[i]||text('Next on this trail','Bu keşfin devamı'))));
    }
    // If there is no evidence of overlap, offer an explicitly different route.
    const fallback=!items.length;
    if(fallback){
      const other=stories.filter(s=>s.source && s.title!==ctx.title);
      if(other.length)items.push(storyItem(other[query.length%other.length],[],text('A different subject','Başka bir konu')));
    }
    const reason=item=>item.reason || text('Shared words · ','Ortak sözcükler · ')+shared(item.words);
    function list(){
      sheet(ctx,text('Explore','Keşfet'),`<blockquote dir="auto">${esc(clip(query,185))}</blockquote>
        ${fallback?paragraph(text('No shared terms here. Try a nearby sentence, or take a detour.',
          'Ortak sözcük bulunamadı. Yakın bir cümleyi dene ya da farklı bir yol seç.')):''}
        <div id="iv-results">${items.map((item,i)=>`<button data-iv-result="${i}">
          <span>${label(item.type)}<strong dir="auto">${esc(item.title)}</strong><span>${esc(reason(item))}</span></span>
          ${glyph('next',17)}</button>`).join('')}</div>`);
      $('iv-results').onclick=e=>{
        const button=e.target.closest('[data-iv-result]');
        if(button)detail(items[button.dataset.ivResult]);
      };
    }
    function detail(item){
      const s=item.story;
      sheet(ctx,text('Explore','Keşfet'),`<div class="iv-piece">${label(item.type)}
        <h3 dir="auto">${esc(item.title)}</h3>
        ${item.words.length?label(reason(item)):''}
        ${item.body!==item.title?item.body.split('\n\n').map(paragraph).join(''):''}
        ${s?.source?`<button id="iv-reveal" aria-expanded="false" aria-controls="iv-answer">${text('Reveal the finding','Sonucu göster')}</button>
          <div id="iv-answer" hidden></div>`:''}</div>
        <button id="iv-results-back">${text('See other paths','Diğer yolları gör')}</button>`);
      if(s?.source)$('iv-reveal').onclick=()=>{
        const answer=$('iv-answer');
        const open=answer.hidden;
        answer.innerHTML=open?s.payoff.split('\n\n').map(paragraph).join('')+label(s.source.label):'';
        answer.hidden=!open;
        $('iv-reveal').setAttribute('aria-expanded',String(open));
        $('iv-reveal').textContent=open?text('Hide the finding','Sonucu gizle'):text('Reveal the finding','Sonucu göster');
      };
      $('iv-results-back').onclick=list;
    }
    list();
  }
  // Concrete clues in the sentence, without guessing its truth or a writer's intent.
  function explain(ctx) {
    const line=clean(ctx.quote);
    const [prev,next]=[ctx.previous,ctx.next].map(s=>clip(s));
    const clues=text([
      ['because|due to','Reason','The words after this cue usually explain why something happened.','What does that reason help explain?'],
      ['as a result|therefore|consequently|so that','Outcome or purpose','Look after the cue for a result or a goal. The reason often comes earlier.','Has the result happened, or is it still a goal?'],
      ['but|however|although|yet|instead|in contrast','Contrast','The writer may be turning away from an expectation. Read the two ideas separately.','What did you expect before this turn?'],
      ['if|unless|provided that','Condition','One part describes a possibility. Another depends on whether it comes true.','Which part would change if the condition failed?'],
      ['for example|for instance|such as','Example','The writer moves from a broader idea to a particular case.','What other case would fit the same idea?'],
      ['might|perhaps|possibly|could','Uncertainty','This word can leave the claim open to other outcomes.','What would change if the writer said “definitely”?']
    ],[
      ['çünkü|nedeniyle|yüzünden','Gerekçe','“Çünkü”den sonra, “nedeniyle” veya “yüzünden”den önce bir neden ara.','Bu neden hangi durumu açıklıyor?'],
      ['bu yüzden|bu nedenle|dolayısıyla|sonuç olarak','Sonuç','Bu ifadenin ardından gelen düşünce genellikle önceki durumun sonucudur.','Bu sonuca yol açan neydi?'],
      ['ama|fakat|ancak|yine de|oysa|buna rağmen','Karşıtlık','Burada beklentinin yönü değişebilir. İki düşünceyi ayrı ayrı oku.','Bu ifadeye gelmeden önce ne bekliyordun?'],
      ['eğer|şayet|koşuluyla','Koşul','Bir durumun gerçekleşmesi başka bir duruma bağlı olabilir.','Koşul gerçekleşmese hangi bölüm değişirdi?'],
      ['örneğin|mesela|söz gelimi','Örnek','Yazar genel bir düşünceden belirli bir örneğe geçiyor.','Aynı düşünceye başka hangi örnek uyar?'],
      ['belki|olabilir|muhtemelen','Olasılık','Bu sözcük farklı sonuçlara da kapı bırakıyor olabilir.','Yazar “kesinlikle” deseydi anlam nasıl değişirdi?']
    ]);
    let cue,kind,hint,prompt;
    // Preserve UTF-16 offsets while matching capital Turkish İ and dotless I.
    const normalized=language==='tr'?line.replaceAll('İ','i').replaceAll('I','ı'):line;
    for(const [terms,...guide] of clues){
      const match=normalized.match(new RegExp('(?:^|[^\\p{L}\\p{M}])('+terms+')(?=$|[^\\p{L}\\p{M}])','iu'));
      if(!match)continue;
      const end=match.index+match[0].length;
      cue={start:end-match[1].length,end};
      [kind,hint,prompt]=guide;
      break;
    }
    if(!cue){
      const number=line.match(/\d+(?:[.,]\d+)*%?/u);
      const overlap=TrailSources.overlap(line,prev+' '+next,language);
      if(line.includes('?')){
        kind=text('Question','Soru');
        hint=text('A question can hide an assumption. Read it as if you disagreed with its starting point.',
          'Bir soru örtülü bir varsayım taşıyabilir. Sorunun çıkış noktasına katılmadığını düşünerek oku.');
        prompt=text('What would you have to know to answer it?','Yanıtlamak için neyi bilmen gerekir?');
      }else if(number){
        cue={start:number.index,end:number.index+number[0].length};
        kind=text('A number in context','Sayı ve bağlam');
        hint=text('Find the unit, date or group this number refers to. Check whether it describes one case or a wider pattern.',
          'Sayının hangi birim, tarih veya gruba ait olduğunu bul. Tek bir olayı mı, genel bir eğilimi mi anlatıyor?');
        prompt=text('What comparison would make this number meaningful?','Hangi karşılaştırma bu sayıyı anlamlı kılar?');
      }else if(overlap.length){
        kind=text('A thread across sentences','Cümleler arasındaki bağ');
        hint=text('Look for the same words nearby. ','Yakındaki cümlelerde aynı sözcükleri ara. ')+shared(overlap);
        prompt=text('What does this sentence add to what you already know?','Bu cümle önceki bilgine ne katıyor?');
      }else{
        kind=text('In your own words','Kendi sözlerinle');
        hint=text('Find the person or idea at the centre. Then find the few words that tell you what happens or what is true about it.',
          'Cümlenin merkezindeki kişiyi veya fikri bul. Sonra o kişi ya da fikir hakkında ne söylendiğini belirten sözcükleri seç.');
        prompt=text('How would you say that in one breath?','Bunu tek nefeste nasıl anlatırsın?');
      }
    }
    const marked=cue?esc(line.slice(0,cue.start))+'<mark>'+esc(line.slice(cue.start,cue.end))+'</mark>'+esc(line.slice(cue.end)):esc(line);
    sheet(ctx,text('Explain','Açıkla'),`${label(kind)}<blockquote dir="auto">${marked}</blockquote>
      ${paragraph(hint)}<p class="iv-prompt">${esc(prompt)}</p>
      ${prev||next?`<details id="iv-context"><summary>${text('Read in context','Bağlamıyla oku')}</summary>
        ${prev?label(text('Before','Önce'))+paragraph(prev):''}${next?label(text('After','Sonra'))+paragraph(next):''}</details>`:''}`);
  }
  return {explore,explain};
})();

'use strict';

// The wheel lives in the existing reading dialog. No routing away from a
// timed passage, and no document-wide gesture or native selection overrides.
const Invisible = (() => {
  let activeTrail;
  const available = () => typeof Annotations.sentences==='function' &&
    typeof Annotations.rangeAt==='function' && typeof Immersion.openPlayer==='function';
  const paths={
    eye:'M2 12q10-16 20 0-10 16-20 0ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    hide:'M3 3l18 18M10 5Q17 3 22 12l-2 3M6 6Q3 9 2 12q6 11 15 6m-7-8a3 3 0 0 0 4 4',
    highlight:'M6 14 17 3l4 4-11 11-4-4Zm1 1-4 4h5l1-2M12 21h9',
    remove:'M3 12 13 2l8 8-10 10H9l-6-6zM7 8l8 8M10 20h11',
    explain:'M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9H9Zm1 4h4M12 12v5',
    listen:'M3 14V11a9 9 0 1 1 18 0v3M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2Zm18 0a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2Z',
    close:'M6 6l12 12M6 18 18 6',
    up:'M15 5l-7 7 7 7', down:'m9 5 7 7-7 7'
  };
  const icon=(name,size=20)=>paths[name]?`<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`:glyph(name,size);
  const name=()=>text('Invisible','Görünmez');
  const entry=(trail=false)=>`<button id="${trail?'rh':'reader'}-invisible" type="button" class="iv-entry"
    title="${text('Hide controls and tap a sentence','Araçları gizle ve bir cümleye dokun')}">${icon('hide',17)}${name()}</button>`;
  const slice=(s,r)=>r?s.slice(r.start,r.end):'';

  // Only the published texts have stable numeric IDs. Draft practice has
  // session-only marks. Library text uses trackArticle and its conflict checks.
  function fixedMarks(key,body,blocks) {
    let signature=2166136261;
    if(key) for(let i=0;i<body.length;i++)signature=Math.imul(signature^body.charCodeAt(i),16777619);
    let marks=[];
    function load(){
      if(!key)return marks;
      const record=JSON.parse(localStorage.getItem(key)||'null');
      if(!record || record.signature!==signature)return [];
      if(!Array.isArray(record.marks)||!record.marks.every(r=>Number.isInteger(r?.start)&&Number.isInteger(r.end)&&
          r.start>=0&&r.end<=body.length&&r.start<r.end))throw Error('Invalid annotations');
      return record.marks;
    }
    function paint(){
      for(const {node,start,value} of blocks){
        const end=start+value.length;
        const out=document.createDocumentFragment();
        let from=start;
        for(const mark of marks){
          if(mark.start<from || mark.end>end)continue;
          out.append(body.slice(from,mark.start));
          const span=document.createElement('mark');
          span.textContent=slice(body,mark);
          out.append(span);
          from=mark.end;
        }
        out.append(body.slice(from,end));
        node.replaceChildren(out);
      }
    }
    try {marks=load();if(marks.length)paint()} catch { /* report write failure on interaction */ }
    const match=(r,t)=>t.start===r.start&&t.end===r.end;
    return {
      sentenceState:r=>marks.some(t=>match(r,t))?'marked':'none',
      toggleSentence(r){
        const removing=marks.some(t=>match(r,t));
        try {
          const fresh=load();
          if(fresh.some(t=>match(r,t))!==removing){
            marks=fresh;paint();
            return {ok:false,message:text('Highlights changed in another tab. Reopen the menu.','Vurgular başka bir sekmede değişti. Menüyü yeniden aç.')};
          }
          const next=removing?fresh.filter(t=>!match(r,t)):[...fresh,r].sort((a,b)=>a.start-b.start);
          if(key){
            if(next.length)localStorage.setItem(key,JSON.stringify({signature,marks:next}));
            else localStorage.removeItem(key);
          }
          marks=next;
          paint();
          return {ok:true,message:removing?text('Highlight removed','Vurgu kaldırıldı'):
            key?text('Highlighted on this device','Bu cihazda vurgulandı'):text('Highlighted for this reading','Bu okuma için vurgulandı')};
        }catch{
          return {ok:false,message:text('Could not change highlights. Check device storage.','Vurgular değiştirilemedi. Cihaz depolamasını kontrol et.')};
        }
      }
    };
  }

  function mount({blocks,title,articleId,storyId,original,tracking,key,openDialog,listeningPractice,entryButton}){
    const story=Number.isInteger(storyId);
    const ctrl=new AbortController();
    const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:ctrl.signal});
    const marks=tracking||fixedMarks(key,original,blocks);
    const area=blocks[0].node;
    const host=story?panel:$('reading-content');
    const controls=document.createElement('div');
    controls.id='iv-tools';
    controls.hidden=true;
    const openLabel=text('Sentence tools','Cümle araçları');
    controls.innerHTML=`<div id="iv-feedback" role="status" aria-live="polite"></div>
      <button id="iv-orb" aria-label="${openLabel}" aria-haspopup="dialog" title="${openLabel}">${icon('sparkles',22)}</button>`;
    host.append(controls);
    const orb=$('iv-orb'),feedback=$('iv-feedback');
    let ranges,cursor=0,enabled=false,paused=false,timer,anchorY,after;
    let initial,awaitingClose=false,queuedOffset;
    function toast(message,duration=3200){
      clearTimeout(timer);
      feedback.textContent=message;
      timer=setTimeout(()=>feedback.replaceChildren(),duration);
    }
    function switchMode(on,announce=true){
      if(enabled===on)return;
      const top=area.getBoundingClientRect().top;
      if(on){
        if(!story && document.body.classList.contains('focus-reader'))$('reader-focus').click();
        tracking?.clearSelection?.();
      }
      enabled=on;
      document.body.classList.toggle('invisible-reader',enabled&&!paused);
      controls.hidden=!enabled||paused;
      if(top<0)window.scrollBy(0,area.getBoundingClientRect().top-top);
      if(!enabled){
        clearTimeout(timer);
        feedback.replaceChildren();
        entryButton.focus({preventScroll:true});
        return;
      }
      orb.focus({preventScroll:true});
      if(announce)toast(text('Tap a sentence to highlight or explore.','Vurgulamak veya keşfetmek için bir cümleye dokun.'),4400);
    }
    function getRanges(){
      // A mystery's answer is never present in the wheel until it is revealed.
      if(!ranges){
        const end=blocks.at(-1).start+blocks.at(-1).value.length;
        ranges=(tracking?.sentenceRanges?.()??Annotations.sentences(original.slice(0,end),language)).filter(r=>r.end>blocks[0].start);
      }
      return ranges;
    }
    function visibleOffset(){
      const b=blocks.find(o=>o.node.getBoundingClientRect().bottom>0)||blocks[0];
      const rect=b.node.getBoundingClientRect();
      if(rect.top>=0)return b.start;
      if(tracking)return tracking.currentPosition();
      const left=rect.left+parseFloat(getComputedStyle(b.node).paddingLeft)+3;
      return b.start+(b.geometry.locate(left,Math.max(0,Math.min(rect.bottom-1,16)))??0);
    }
    function showRange(){
      const range=ranges[cursor];
      const block=blocks.find(o=>range.end>o.start && range.start<o.start+o.value.length);
      if(!block)return;
      const start=Math.max(range.start-block.start,0);
      const rect=block.geometry.box(start,start+1);
      if(rect&&(rect.top<14||rect.bottom>innerHeight-80))window.scrollBy(0,rect.top-innerHeight*.28);
    }
    function open(offset){
      if(!enabled || paused || modal.open || !area.isConnected)return;
      // Native close events are posted asynchronously. Never attach a new
      // modal session to an earlier close when two taps arrive back to back.
      if(awaitingClose){queuedOffset=offset;return}
      const found=Annotations.rangeAt(getRanges(),offset);
      if(!found)return;
      cursor=ranges.indexOf(found);
      initial=cursor;
      after=null;
      clearTimeout(timer);
      feedback.replaceChildren();
      awaitingClose=true;
      openDialog(wheel);
      modal.addEventListener('close',()=>{
        awaitingClose=false;
        const queued=queuedOffset;
        queuedOffset=undefined;
        if(!area.isConnected || ctrl.signal.aborted)return;
        if(!modal.open){
          modal.removeAttribute('aria-labelledby');
          if(modal.querySelector('#iv-wheel,.iv-aside'))modal.replaceChildren();
        }
        if(paused||document.hidden)return;
        if(cursor!==initial)showRange();
        anchorY=scrollY;
        if(enabled)orb.focus({preventScroll:true});
        if(after)after();
        if(queued!==undefined)queueMicrotask(()=>open(queued));
      },{once:true,signal:ctrl.signal});
    }
    function closeThen(fn){
      after=fn;
      modal.close();
    }
    function wheel(){
      const count=ranges.length;
      const action=(id,svg,label)=>`<button type="button" id="iv-${id}" class="iv-action">${icon(svg,23)}<span>${label}</span></button>`;
      const show=text('Show controls','Araçları göster');
      modal.onclose=null;
      modal.setAttribute('aria-labelledby','iv-title');
      modal.innerHTML=`<div id="iv-wheel">
        <div class="iv-sentence">
          <button id="iv-prev" aria-label="${text('Previous sentence','Önceki cümle')}">${icon('up')}</button>
          <h2 tabindex="-1" id="iv-title"></h2>
          <button id="iv-next" aria-label="${text('Next sentence','Sonraki cümle')}">${icon('down')}</button>
        </div>
        <blockquote id="iv-quote" aria-live="polite" dir="auto" tabindex="0"></blockquote>
        <div class="iv-ring">
          <svg aria-hidden="true" viewBox="0 0 300 300" fill="none"><circle cx="150" cy="150" r="111" stroke="currentColor"/>
           <circle cx="150" cy="150" r="120" stroke="currentColor" stroke-dasharray="1 6"/>
           <circle cx="150" cy="150" r="59" stroke="currentColor" stroke-dasharray="10 30 112 32"/></svg>
          ${action('highlight','highlight',text('Highlight','Vurgula'))}
          ${action('save','bookmark',text('Save','Kaydet'))}
          ${action('explore','compass',text('Explore','Keşfet'))}
          ${action('explain','explain',text('Explain','Açıkla'))}
          ${action('listen','listen',text('Listen','Dinle'))}
          ${action('galaxy','galaxy',text('Galaxy','Galaksi'))}
          <button id="iv-close" aria-label="${text('Close','Kapat')}">${icon('close',25)}</button>
        </div>
        <div id="iv-status" role="status"></div>
        <div class="iv-foot">
        ${!story?`<button id="iv-settings" aria-label="${text('Reading settings','Okuma ayarları')}">${icon('sliders')}</button>`:''}
        <button id="iv-exit">${icon('eye',18)}${show}</button>
        ${tracking?`<button id="iv-saved" aria-label="${text('Saved places','Kayıtlar')}">${icon('library',19)}</button>`:''}
        </div></div>`;
      function update(){
        const r=ranges[cursor],state=marks.sentenceState(r);
        const marked=state!=='none';
        $('iv-title').textContent=text('Sentence','Cümle')+' '+(cursor+1)+' / '+count;
        $('iv-prev').disabled=!cursor;
        $('iv-next').disabled=cursor===count-1;
        $('iv-quote').textContent=slice(original,r);
        $('iv-quote').scrollTop=0;
        $('iv-quote').classList.toggle('ink',marked);
        const high=$('iv-highlight');
        high.setAttribute('aria-pressed',String(marked));
        high.innerHTML=icon(marked?'remove':'highlight',23)+'<span>'+
          (state==='noted'?text('Noted','Notlu'):marked?text('Remove','Kaldır'):text('Highlight','Vurgula'))+'</span>';
        $('iv-status').textContent=state==='noted'?text('This highlight has a note. Manage it in Saved.','Bu vurguda not var. Kayıtlar’dan düzenle.'):
          tracking?text('Save adds a bookmark · Galaxy opens an insight','Kaydet yer işareti ekler · Galaksi bir çıkarım açar'):
          key?text('Highlights stay on this device · Save keeps a quote','Vurgular bu cihazda kalır · Kaydet alıntıyı saklar'):
          text('Highlights last for this reading · Save keeps a quote','Vurgular bu okuma içindir · Kaydet alıntıyı saklar');
      }
      const info=()=>({title,articleId,storyId,quote:slice(original,ranges[cursor]),
        previous:slice(original,ranges[cursor-1]),next:slice(original,ranges[cursor+1]),back:wheel});
      function change(by){
        cursor=Math.max(0,Math.min(count-1,cursor+by));
        update();
        if(!cursor||cursor===count-1)$('iv-title').focus({preventScroll:true});
      }
      function apply(result){
        if(result.ok)closeThen(()=>toast(result.message));
        else $('iv-status').textContent=result.message;
      }
      $('iv-prev').onclick=()=>change(-1);
      $('iv-next').onclick=()=>change(1);
      $('iv-wheel').onkeydown=e=>{
        if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();change(e.key==='ArrowRight'?1:-1)}
      };
      $('iv-close').onclick=()=>modal.close();
      $('iv-exit').onclick=()=>closeThen(()=>switchMode(false));
      if(!story)$('iv-settings').onclick=()=>closeThen(()=>$('reader-settings').click());
      if(tracking)$('iv-saved').onclick=()=>{
        if($('reader-places').hidden)$('iv-status').textContent=text('No saved places yet.','Henüz kayıt yok.');
        else closeThen(()=>$('reader-places').click());
      };
      $('iv-highlight').onclick=()=>apply(marks.toggleSentence(ranges[cursor]));
      $('iv-save').onclick=()=>{
        if(tracking)return apply(tracking.bookmarkAt(ranges[cursor].start));
        const {quote}=info();
        const answer=ConceptCards.excerpt(quote,1500);
        const term=text('What stayed with me from “','Bu satırdan aklımda ne kaldı? “')+ConceptCards.excerpt(answer,100)+text('”?','”');
        closeThen(()=>Studio.capture({term,answer,source:title,shortened:quote!==answer},feedback));
      };
      $('iv-explain').onclick=()=>ReadingAside.explain(info());
      $('iv-explore').onclick=()=>ReadingAside.explore(info());
      $('iv-listen').onclick=()=>Immersion.openPlayer(info().quote,listeningPractice);
      $('iv-galaxy').onclick=()=>{
        const quote=info().quote;
        modal.removeAttribute('aria-labelledby');
        newConcept({source:title,articleId,context:quote,studyType:'insight',depth:2,builtIn:!!key});
        $('concept-title').textContent=text('Save an insight to Galaxy','Galaksi’ye bir çıkarım kaydet');
        $('concept-context').open=true;
        $('concept-question').value=text('What did I notice in “','Bu satırda ne fark ettim? “')+ConceptCards.excerpt(quote,104)+text('”?','”');
        $('concept-answer').focus({preventScroll:true});
      };
      update();
      if(!modal.open)modal.showModal();
      modal.scrollTop=0;
      $('iv-title').focus({preventScroll:true});
    }
    on(entryButton,'click',()=>switchMode(true));
    on(orb,'click',()=>{
      const samePlace=anchorY!==undefined&&Math.abs(scrollY-anchorY)<12;
      open(samePlace?ranges[cursor].start:visibleOffset());
    });
    for(const block of blocks){
      on(block.node,'click',event=>{
        if(!enabled||paused||modal.open||event.defaultPrevented||!window.getSelection()?.isCollapsed)return;
        const at=block.geometry.locate(event.clientX,event.clientY);
        if(at!==null)open(block.start+at);
      });
    }
    on(document,'keydown',event=>{
      if(event.key==='Escape' && enabled && !paused && !modal.open){
        event.preventDefault();switchMode(false);
      }
    });
    return {
      enter:()=>switchMode(true,false),
      pause(value){
        paused=value;
        controls.hidden=!enabled||value;
        document.body.classList.toggle('invisible-reader',enabled&&!value);
        if(!story)entryButton.hidden=value;
      },
      dispose(){
        clearTimeout(timer);
        ctrl.abort();controls.remove();
        document.body.classList.remove('invisible-reader');
      }
    };
  }
  function block(node,start){
    const value=node.textContent;
    return {node,start,value,geometry:passageGeometry(node,value)};
  }
  function reader(opts){
    const {area,offset,index}=opts;
    return mount({...opts,blocks:[block(area,offset)],entryButton:$('reader-invisible'),
      key:Number.isInteger(index)?'neon-ink-v1-'+language+'-reading-'+index:null});
  }
  function leaveTrail(){
    activeTrail?.dispose();
    activeTrail=null;
  }
  function trail({story,id,stayHidden}){
    const blocks=[];
    let start=0;
    for(const node of panel.querySelectorAll('#rh-body p,#rh-payoff p')){
      const part=block(node,start);
      if(story.body.slice(start,start+part.value.length)!==part.value){
        $('rh-invisible').hidden=true;
        return;
      }
      blocks.push(part);
      start+=part.value.length+2;
    }
    activeTrail=mount({blocks,title:story.title,original:story.body,storyId:id,key:'neon-ink-v1-'+language+'-story-'+id,
      openDialog:show=>show(),listeningPractice:()=>{},entryButton:$('rh-invisible')});
    if(stayHidden)activeTrail.enter();
  }
  return {available,entry,reader,trail,leaveTrail};
})();
