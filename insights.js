'use strict';

// Everything here is a view of the current device's existing records. Use local
// calendar boundaries for charts, and elapsed time for delayed self-ratings.
const Insights = (() => {
  const metrics = typeof module === 'undefined' ? LearningMetrics : require('./learning-metrics');
  const study = typeof module === 'undefined' ? Study : require('./study');

  function snapshot({history,cards,log,lang,now=Date.now()}) {
    const day = offset => {
      const date = new Date(now);
      return new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset).getTime();
    };
    const local = item => (item.language || 'en') === lang;
    const dated = item => Number.isSafeInteger(item.at) && item.at >= 0 && item.at <= now;
    const reads = history.filter(r=>local(r) && (r.at == null || dated(r)))
      .sort((a,b)=>(a.at || 0)-(b.at || 0));
    // Identify first attempts globally before selecting a time window. A
    // reread remains a reread when its original falls outside the chart.
    const first = ['classic','flow','pulse'].flatMap(m=>metrics.analyse(reads,m).first)
      .sort((a,b)=>(a.at || 0)-(b.at || 0));
    const reviews = log.filter(r=>r.language===lang && dated(r) && ['good','hard','again'].includes(r.rating));
    const readings = reads.filter(r=>dated(r) && (r.practice || metrics.valid(r)));
    const vocabulary = new Map();
    for (const card of cards) {
      if (!local(card) || card.kind==='concept' || typeof card.term!=='string') continue;
      const term = card.term.trim().normalize('NFC').toLocaleLowerCase(lang).replace(/\s+/gu,' ');
      if (!term || card.created > now) continue;
      // An old card with no creation time contributes to the total only.
      const created = Number.isSafeInteger(card.created) && card.created >= 0 ? card.created : null;
      const prior = vocabulary.get(term);
      vocabulary.set(term,prior===undefined ? created :
        prior===null || created===null ? null : Math.min(prior,created));
    }
    function interval(start,end) {
      return period(day(start),day(end));
    }
    function period(from,until){
      const inside = item => item.at >= from && item.at < until;
      const quizzes = first.filter(inside);
      const answers = reviews.filter(inside);
      const bands = study.retention(answers,lang,now);
      const words = [...vocabulary.values()].filter(at=>at!==null && at>=from && at<until).length;
      const sessions = readings.filter(inside);
      const active = new Set([...sessions,...answers].map(r=>new Date(r.at).toDateString())).size;
      const correct = quizzes.reduce((n,q)=>n+q.score,0);
      return {from,until,words,active,correct,quizzes,attempts:quizzes.length*2,reads:sessions.length,
        reviews:answers.length,good:bands.reduce((s,b)=>s+b.good,0),delayed:bands.reduce((s,b)=>s+b.total,0)};
    }
    function series(days) {
      const step = days===7 ? 1 : 7;
      return Array.from({length:days/step},(_,i)=>interval(1-days+i*step,1-days+(i+1)*step));
    }
    function months(){
      const date=new Date(now);
      const start=n=>+new Date(date.getFullYear(),date.getMonth()+n,1);
      return Array.from({length:6},(_,i)=>{
        const row=period(start(i-5),start(i-4));
        const hard=new Map(), recovered=new Set();
        for(const r of reviews.filter(r=>r.id && r.kind==='concept' && r.at<row.until).sort((a,b)=>a.at-b.at)){
          if(r.rating!=='good') hard.set(r.id,r.at);
          else if(r.at-hard.get(r.id)>=86400000 && study.retention([r],lang,now).some(b=>b.good)){
            if(r.at>=row.from) recovered.add(r.id);
            hard.delete(r.id);
          }
        }
        return {...row,recovered:[...recovered]};
      });
    }
    return {first,vocabulary:vocabulary.size,series,months,week:interval(-6,1),prior:interval(-13,-6)};
  }

  function subjects(first,bank) {
    const titles = new Map(bank.map(([domain,title])=>[title,domain]));
    const groups = new Map();
    for (const run of first) {
      const domain = titles.get(run.title);
      if (!domain || run.domain !== domain) continue;
      if (!groups.has(domain)) groups.set(domain,{domain,total:0,correct:0});
      const entry = groups.get(domain);
      entry.total+=2;
      entry.correct+=run.score;
    }
    const list = [...groups.values()].map(item=>({...item,rate:item.correct/item.total}))
      .sort((a,b)=>b.rate-a.rate || b.total-a.total);
    const supported = list.filter(g=>g.total>=6);
    const high = supported[0]?.rate, low = supported.at(-1)?.rate;
    // Ties stay together. A single subject cannot be both best and worst.
    const tagged = rate => supported.filter(g=>high>low && g.rate===rate);
    return {list,strong:tagged(high),practice:tagged(low)};
  }

  function suggest(first,bank,levels,target,skills,fallback) {
    const seen = new Set(first.map(r=>r.title));
    const areas = subjects(first,bank).practice.map(g=>g.domain);
    const gap = metrics.weakest(first);
    const choices = bank.map(([domain,title],index)=>({index,domain,title,
      subject:areas.includes(domain),skill:gap && skills[index]?.includes(gap) ? gap : null}))
      .filter(choice=>levels[choice.index]===target && !seen.has(choice.title));
    const item = choices.find(c=>c.subject && c.skill) || choices.find(c=>c.subject);
    const recommended = choices.find(c=>c.index===fallback);
    return item || recommended || {index:fallback,title:bank[fallback][1],repeat:seen.has(bank[fallback][1])};
  }

  return {snapshot,subjects,suggest};
})();
if (typeof module !== 'undefined') module.exports = Insights;
