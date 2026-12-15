'use strict';

function coursePaths() {
  return Courses.paths(language,qualifiedRuns());
}
function lessonIndex(lesson) {
  return bank().findIndex(row=>row[1] === lesson.title);
}

function courseMeter(path) {
  return `<span class="course-meter" aria-hidden="true">${path.lessons.map(lesson =>
    `<i class="${lesson.complete?'finished':lesson===path.next?'up-next':''}"></i>`).join('')}</span>`;
}

function courseLabel(path) {
  return path.finished+' / '+path.lessons.length+' '+text('complete','tamamlandı');
}

function courseResume() {
  const path = Courses.current(coursePaths());
  if (!path) return;
  $('overview').insertAdjacentHTML('beforeend',`<button id="resume-course" class="course-row" data-track="${path.id}">
    <i>${glyph(path.icon,22)}</i>
    <span><small>${text('Continue','Devam et')} · ${path.name} · ${courseLabel(path)}</small>
      <strong>${esc(path.next.title)}</strong></span>
    ${courseMeter(path)} ${glyph('next',18)}
  </button>`);
  $('resume-course').onclick = () => choose(lessonIndex(path.next));
}

function courseFollowUp(passage) {
  const path = coursePaths().find(p=>p.lessons.some(l=>l.title===passage[1]));
  if (!path) return;
  const next = $('next');
  next.closest('.actions').insertAdjacentHTML('beforebegin',`<div class="course-report" data-track="${path.id}">
    <button class="link" id="course-outline" aria-haspopup="dialog">${glyph(path.icon,19)}${path.name} · ${courseLabel(path)}</button>
    ${courseMeter(path)}</div>`);
  $('course-outline').onclick = () => openCourses(path.id);
  if (path.next) {
    next.textContent = text('Next lesson','Sıradaki ders')+' · '+path.next.title+' →';
    next.onclick = () => choose(lessonIndex(path.next));
  } else {
    next.textContent = text('Course complete · Explore courses','Kurs tamamlandı · Kursları keşfet')+' →';
    next.onclick = () => openCourses();
  }
}

function openCourses(courseId) {
  const paths = coursePaths();
  const active = Courses.current(paths);
  const wpm = Math.max(1,speedEstimate());
  const time = words => Math.max(1,Math.ceil(words/wpm))+text(' min',' dk');
  const descriptions = text({
    psychology:'How attention and memory shape a decision.',
    economics:'Who gets a place when a harbour runs out of room?',
    neuroscience:'How the brain uses signals to guide action.',
    philosophy:'Test an argument by changing one assumption.',
    systems:'Trace a feedback loop from a small change to its wider effects.'
  },{
    psychology:'Dikkat ve bellek kararlarımızı nasıl şekillendirir?',
    economics:'Limanda yer kalmayınca öncelik kimin olur?',
    neuroscience:'Beyin, davranışları yönlendirmek için sinyalleri nasıl kullanır?',
    philosophy:'Bir varsayımı değiştirerek bir görüşü sına.',
    systems:'Küçük bir değişimin izini sürerek geri besleme döngülerini keşfet.'
  });
  const title = text('Courses','Kurslar');
  modal.onclose = null;
  modal.innerHTML = `<div class="reading-heading">
    <h2 id="course-title" tabindex="-1"></h2>
    <button id="course-close">${text('Close','Kapat')}</button>
  </div><div id="course-body"></div>`;
  const body = $('course-body');
  function draw(id) {
    const path = paths.find(p=>p.id===id);
    $('course-title').textContent = path?.name || title;
    if (!path) {
      body.innerHTML = `<p class="hint">${text(
        'Each course builds from short lessons to a longer final reading. Start anywhere.',
        'Her kurs kısa derslerle başlar ve uzun bir metinle tamamlanır. İstediğin yerden başla.')}</p>
      <div class="course-list">${paths.map(p=>`<button class="course-row" data-track="${p.id}" data-course="${p.id}">
        <i>${glyph(p.icon,23)}</i><span>
          <strong>${p.name}</strong>
          <span>${descriptions[p.id]}</span>
          <small>${p===active?text('Continue · ','Devam et · '):''}${p.finished?courseLabel(p):p.lessons.length+text(' lessons',' ders')} · ~${time(p.lessons.reduce((s,l)=>s+count(l.body),0))}</small>
          ${courseMeter(p)}
        </span>${glyph('next',18)}
      </button>`).join('')}</div>
      <button id="course-long" class="link">${glyph('book',18)}${text('Browse long reads','Uzun metinlere göz at')} →</button>`;
      for (const row of body.querySelectorAll('[data-course]')) row.onclick = () => draw(row.dataset.course);
      $('course-long').onclick = () => browseReadings('long');
    } else {
      const next = path.next;
      body.innerHTML = `<div class="course-summary" data-track="${path.id}">
        <div class="between"><button class="link" id="all-courses">← ${title}</button><small>${courseLabel(path)}</small></div>
        ${courseMeter(path)}
        <p class="hint">${text('Finish a timed reading and answer both questions to complete a lesson.','Dersi tamamlamak için süreli okumanın testini bitir.')}</p>
        ${next ? `<button class="primary" id="course-next" data-lesson="${lessonIndex(next)}">
          ${path.finished?text('Continue','Devam et'):text('Start','Başla')} · ${esc(next.title)} →</button>` :
          `<strong class="good">${text('Course complete','Kurs tamamlandı')}</strong>`}
      </div>
      <ol class="syllabus">${path.lessons.map(l=>{
        const words = count(l.body);
        return `<li><button class="course-row" data-lesson="${lessonIndex(l)}" ${l===next?'aria-current="step"':''}>
          <i>${l.complete?glyph('success',20):String(l.number).padStart(2,'0')}</i>
          <span><strong>${esc(l.title)}</strong>
          <span>${esc(l.objective)}</span>
          <small>${l.complete?text('Complete · ','Tamamlandı · '):''}${words>=500?text('Long read · ','Uzun metin · '):''}${levels()[l.level]} · ${words} ${text('words','kelime')} · ~${time(words)}</small></span>
          ${glyph('next',16)}</button></li>`;
      }).join('')}</ol>`;
      $('all-courses').onclick = () => draw();
      for (const row of body.querySelectorAll('[data-lesson]')) row.onclick = () => {
        modal.close();
        choose(Number(row.dataset.lesson));
      };
    }
    body.scrollTop = 0;
    $('course-title').focus({preventScroll:true});
  }
  $('course-close').onclick = () => modal.close();
  modal.setAttribute('aria-labelledby','course-title');
  modal.addEventListener('close',()=>modal.removeAttribute('aria-labelledby'),{once:true});
  modal.showModal();
  draw(courseId);
}
