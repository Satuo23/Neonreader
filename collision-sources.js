'use strict';

// Build a view over the local library and deck, never a second collection.
// References are portable. Text, search terms and previews stay in memory.
const CollisionSources=(()=>{
  const uuid=id=>typeof id==='string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
  const clean=v=>typeof v==='string'?v.trim():'';
  const key=ref=>[ref.kind,ref.id,ref.part].join(':');
  const trim=(s,n)=>s.length>n?s.slice(0,n-1).replace(/[\uD800-\uDBFF]$/,'')+'…':s;
  const fold=s=>s.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replaceAll('ı','i');
  const titles={
    article:['Article','Makale'],link:['Saved link · title only','Kayıtlı bağlantı · yalnızca başlık'],
    highlight:['Highlight','Vurgu'],note:['Note','Not'],bookmark:['Bookmark','Yer imi'],
    concept:['Idea card','Fikir kartı'],word:['Vocabulary','Kelime'],
    passage:['Reader passage','Okuma metni'],custom:['Your text','Kendi metnin']
  };
  const label=(kind,lang)=>titles[kind]?.[lang==='tr'?1:0]||'';
  function catalogue(articles,cards,lang){
    const rows=new Map();
    function add(ref,kind,name,body,origin,at,position){
      if(!uuid(ref.id)||('part' in ref&&!uuid(ref.part))||!clean(body))return;
      rows.set(key(ref),{ref,key:key(ref),kind,name,body,origin,at:at||0,position});
    }
    for(const a of articles){
      if(a?.language!==lang||!clean(a.title)||typeof a.body!=='string')continue;
      const body=a.body, name=a.title.trim(), id=a.id;
      const titleOnly=!body.trim();
      // An auto-generated link title can itself be a URL with private query
      // parameters. Never treat an address as a text excerpt.
      const plain=name.replace(/(?:https?:\/\/|www\.)[^\s]+/gi,'').trim();
      add({kind:'article',id},titleOnly?'link':'article',titleOnly?plain||label('link',lang):name,
        titleOnly?plain||label('link',lang):body,'',a.detailsAt||a.updated);
      if(titleOnly)continue;
      for(const h of Array.isArray(a.highlights)?a.highlights:[]){
        if(!Number.isInteger(h?.start)||!Number.isInteger(h.end)||h.start<0||h.end<=h.start||h.end>body.length)continue;
        const quote=body.slice(h.start,h.end);
        add({kind:'highlight',id,part:h.id},'highlight',trim(quote,72),quote,name,a.updated,h.start);
        // A private note and the highlighted quotation are separate choices.
        if(clean(h.note))add({kind:'note',id,part:h.id},'note',trim(h.note,72),h.note,name,a.updated,h.start);
      }
      for(const b of Array.isArray(a.bookmarks)?a.bookmarks:[]){
        if(!Number.isInteger(b?.position)||b.position<0||b.position>=body.length)continue;
        add({kind:'bookmark',id,part:b.id},'bookmark',clean(b.label)||name,
          trim(body.slice(b.position,b.position+801),800),name,b.updated,b.position);
      }
    }
    for(const c of cards){
      if(!c||(c.language!==lang && (c.language||c.kind==='concept'))||!clean(c.term)||!clean(c.answer))continue;
      const kind=c.kind==='concept'?'concept':'word';
      add({kind,id:c.id},kind,c.term,c.term+'\n'+c.answer,clean(c.source),c.updated);
    }
    return rows;
  }
  function current(cards=deck()){return catalogue(savedTexts(),cards,language)}
  function valid(items,rows){
    return items.every(item=>{
      if(!item.ref)return true;
      const latest=rows.get(key(item.ref));
      return latest && latest.kind===item.kind && latest.body===item.body && latest.name===item.name;
    });
  }
  // Trace original offsets for decomposed letters instead of sending
  // unselected beginning-of-article text when the hit is deep in an article.
  function windowAt(body,query='',limit=800){
    if(body.length<=limit)return body.trim();
    let start=0;
    if(query){
      const f={raw:body,key:fold(body)};
      const at=f.key.indexOf(query);
      if(at>0)start=Math.max(0,Math.min(body.length-limit,LibraryFind.offset(f,at)-Math.floor(limit*.28)));
    }
    if(/[\uDC00-\uDFFF]/.test(body[start]))start--;
    return trim(body.slice(start,start+limit+1),limit).trim();
  }
  // Cache only for the lifetime of an open picker. The WeakMap cannot
  // retain a record after its ephemeral catalogue becomes unreachable.
  const searchable=new WeakMap();
  function search(rows,phrase,kind,anchor,lang){
    const query=fold(phrase).trim(), terms=query.split(/\s+/).filter(Boolean);
    const found=[];
    const words=anchor?Universe.terms({term:anchor.name,answer:anchor.excerpt},lang):null;
    for(const row of rows){
      if((kind!=='all' && row.kind!==kind)||row.key===anchor?.key)continue;
      let score=0,match='';
      if(terms.length){
        if(!searchable.has(row))searchable.set(row,{name:fold(row.name+' '+row.origin),body:fold(row.body)});
        const {name,body}=searchable.get(row);
        if(terms.some(term=>!name.includes(term)&&!body.includes(term)))continue;
        score=name.startsWith(query)?5:name.includes(query)?4:body.includes(query)?3:1;
        match=body.includes(query)?query:terms.find(t=>body.includes(t))||'';
      }
      const common=[];
      if(words){
        // Bound suggestion work even for very long imported articles.
        for(const w of Universe.terms({term:row.name,answer:row.body.slice(0,1200)},lang)){
          if(words.has(w))common.push(w);
          if(common.length===3)break;
        }
        score+=common.length*.18+(row.ref?.id!==anchor.ref?.id?0.25:0);
      }
      found.push({row,score,common,match});
    }
    return found.sort((a,b)=>b.score-a.score||b.row.at-a.row.at);
  }
  function question(items,lang,angle){
    // A label can become part of the saved prompt. Keep note bodies, raw
    // highlights, and pasted passages out of those labels.
    const [a,b]=items.map((i,j)=>{
      const type=label(i.kind,lang);
      const name=['note','highlight','custom'].includes(i.kind)?type+(i.origin?' · '+i.origin:''):i.name;
      return trim(name.replace(/\s+/g,' '),32);
    });
    const shared=items.map(i=>Universe.terms({term:'',answer:i.excerpt},lang));
    const word=[...shared[0]].find(w=>shared[1].has(w)&&w.length<=22);
    const tr=lang==='tr';
    const prompts=tr?[
      word?`“${word}” iki metinde aynı anlama mı geliyor? Her birinden bir ipucuyla açıkla.`:
        `“${a}” ile “${b}” arasında nasıl bir bağ var? İkisinden de bir ayrıntı seç.`,
      `“${a}” ve “${b}” hangi durumda farklı kararlar aldırır? Bir örnek ver.`,
      `“${a}” ve “${b}” birlikte hangi günlük kararını değiştirebilir? Nasıl?`
    ]:[
      word?`Does “${word}” mean the same thing in both? Use one clue from each.`:
        `What connects “${a}” and “${b}”? Pick a detail from each.`,
      `When might “${a}” and “${b}” lead to opposite conclusions? Give one example.`,
      `How could “${a}” and “${b}” together change one everyday decision?`
    ];
    const hints=tr?[
      'İlk fikir bir neden, ikincisi bir sonuç olabilir mi? Sırayı değiştirince düşüncen hâlâ geçerli mi?',
      'İki tarafın da haklı olabileceği koşulları ayrı ayrı yaz. Sonucu değiştiren varsayımı bul.',
      'Yarın deneyebileceğin küçük bir adım seç. Her fikrin bu adıma ne kattığını açıkla.'
    ]:[
      'Try reading one idea as a cause and the other as an effect. Reverse them and check whether the link still holds.',
      'Name a condition under which each idea makes sense. Look for the assumption that changes between them.',
      'Choose one small step for tomorrow. Explain what each idea contributes to it.'
    ];
    return {question:prompts[angle],bridge:hints[angle],
      follow:tr?'Hangi karşı örnek seni fikrini değiştirmeye ikna eder?':'What counterexample would change your mind?'};
  }
  return {key,trim,fold,label,catalogue,current,valid,windowAt,search,question};
})();
if(typeof module!=='undefined')module.exports=CollisionSources;
