'use strict';

// Keep the reader's selection, highlights and bookmark offsets intact. Only
// the listening dialog needs a word-by-word view of the current section.
const Immersion = (() => {
  const paths = {
    focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
    exit:'M8 4v5H3m18 0h-5V4m0 16v-5h5M3 15h5v5',
    listen:'M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v7H5a2 2 0 0 1-2-2zM21 13h-4v7h2a2 2 0 0 0 2-2z',
    play:'M6 4l13 8-13 8z', pause:'M8 5v14m8 0V5', stop:'M5 5h14v14H5z',
    back:'M15 5l-7 7 7 7', close:'M6 6l12 12M6 18 18 6'
  };
  function icon(name) {
    return `<svg aria-hidden="true" class="glyph" width="18" height="18" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="${paths[name]}"/></svg>`;
  }
  function tools() {
    return `<button id="reader-focus" aria-pressed="false">${icon('focus')}${text('Focus','Odaklan')}</button>
      <button id="reader-listen" aria-haspopup="dialog">${icon('listen')}${text('Listen','Dinle')}</button>`;
  }

  function mount(body,openDialog,onPractice) {
    const focus = $('reader-focus');
    const listen = $('reader-listen');
    const area = $('passage');
    let focused = false;
    function toggle() {
      const before = area.getBoundingClientRect().top;
      focused = !focused;
      document.body.classList.toggle('focus-reader',focused);
      focus.setAttribute('aria-pressed',String(focused));
      focus.innerHTML = focused ? icon('exit')+text('Exit focus','Odaktan çık') :
        icon('focus')+text('Focus','Odaklan');
      // Restore the same visible lines when bringing the tools back.
      if (before < 0) window.scrollBy(0,area.getBoundingClientRect().top-before);
    }
    function escape(event) {
      if (event.key === 'Escape' && !modal.open && focused && !focus.hidden) {
        toggle();
        focus.focus({preventScroll:true});
      }
    }
    focus.onclick = toggle;
    listen.onclick = () => openDialog(()=>openPlayer(body,onPractice));
    document.addEventListener('keydown',escape);
    return {
      pause(paused) {
        focus.hidden = listen.hidden = paused;
        document.body.classList.toggle('focus-reader',focused && !paused);
      },
      dispose() {
        document.removeEventListener('keydown',escape);
        document.body.classList.remove('focus-reader');
      }
    };
  }

  // Small utterances avoid long-text limits and let Resume repeat just the
  // current phrase. Bound the visible page even for a single long paragraph.
  function sections(body) {
    const result = [];
    for (const line of body.split(/[\n\r]+/u)) {
      let page = [], phrase = '', length = 0;
      for (const [word] of line.trim().matchAll(/\S{1,140}\s*/gu)) {
        if (phrase && (phrase.length+word.length > 150 || /[.!?…]["”’)]?\s+$/u.test(phrase))) {
          page.push(phrase);
          phrase = '';
          if (length >= 480) {
            result.push(page);
            page = [];
            length = 0;
          }
        }
        phrase += word;
        length += word.length;
      }
      if (phrase) page.push(phrase);
      if (page.length) result.push(page);
    }
    return result;
  }

  function localVoices(synth,lang) {
    try {
      return synth.getVoices().filter(voice => voice.localService === true &&
        voice.lang?.toLowerCase().split(/[-_]/)[0] === lang);
    } catch {
      return [];
    }
  }

  function openPlayer(body,onPractice) {
    const pages = sections(body);
    const starts = [0];
    for (const page of pages) starts.push(starts.at(-1)+page.length);
    const close = text('Close','Kapat');
    const previous = text('Previous section','Önceki bölüm');
    const next = text('Next section','Sonraki bölüm');
    const stop = text('Stop','Durdur');
    const unavailable = text('No local English voice found. Install one in your device’s speech settings and reopen Listen.',
      'Cihazda Türkçe ses bulunamadı. Cihazının konuşma ayarlarından Türkçe ses yükleyip Dinle’yi tekrar aç.');
    const guidance = text('Tap any word to hear it. Repeat it aloud.','Bir kelimeye dokun, dinle ve sesli tekrarla.');
    const failure = text('Playback failed. Try another device voice or play again.',
      'Ses çalınamadı. Başka bir ses seç veya yeniden dene.');
    let synth;
    try {
      if (typeof window.SpeechSynthesisUtterance === 'function') synth = window.speechSynthesis;
    } catch { /* Speech may be disabled in this browser. */ }
    modal.onclose = null;
    modal.setAttribute('aria-labelledby','listen-title');
    modal.innerHTML = `<div class="listen-heading">
        <h2 id="listen-title" tabindex="-1">${icon('listen')}${text('Listening practice','Dinleme alıştırması')}</h2>
        <button id="listen-close" aria-label="${close}" title="${close}">${icon('close')}</button>
      </div>
      <p class="hint" id="listen-info">${text('Uses a voice on this device. Starting practice ends the timer for this reading. You can still finish without a speed score or XP.',
        'Bu cihazdaki sesleri kullanır. Alıştırmayı başlatınca bu okumanın süresi ölçülmez. Hız puanı veya XP almadan bitirebilirsin.')}</p>
      <div class="listen-options">
        <label class="field">${text('Device voice','Cihazdaki ses')}<select id="listen-voice"></select></label>
        ${field('listen-rate',text('Speed','Hız'),['0.5','0.75','1','1.25','1.5'].map(rate=>[rate,text(rate,rate.replace('.',','))+'×']),'1')}
      </div>
      <div id="listen-page" hidden>
        <div class="listen-position"><small id="listen-number"></small>
          <progress id="listen-progress" aria-label="${text('Listening progress','Dinleme ilerlemesi')}" max="${starts.at(-1)}"></progress></div>
        <div class="passage" id="listen-text"></div>
      </div>
      <p class="hint" id="listen-status" role="status"></p>
      <div class="listen-controls">
        <button id="listen-prev" aria-label="${previous}" title="${previous}" hidden>${icon('back')}</button>
        <button id="listen-play" class="primary"></button>
        <button id="listen-next" aria-label="${next}" title="${next}" hidden>${glyph('next',18)}</button>
        <button id="listen-stop" aria-label="${stop}" title="${stop}" hidden>${icon('stop')}</button>
        <button id="listen-words">${text('Practice words','Kelime çalış')}</button>
      </div>`;
    const voice = $('listen-voice'), rate = $('listen-rate'), status = $('listen-status');
    const progress = $('listen-progress');
    const play = $('listen-play'), words = $('listen-words'), transcript = $('listen-text');
    const prev = $('listen-prev'), forward = $('listen-next'), reset = $('listen-stop');
    const live = () => modal.open && transcript.isConnected;
    let section = 0, part = 0, state = 'idle', active = null;
    transcript.style.setProperty('--reader-size',panel.style.getPropertyValue('--reader-size'));
    transcript.style.setProperty('--reader-spacing',panel.style.getPropertyValue('--reader-spacing'));

    function controls() {
      prev.disabled = section === 0;
      forward.disabled = section === pages.length-1;
      reset.disabled = state === 'idle' && !section && !active;
      play.innerHTML = state === 'playing' ? icon('pause')+text('Pause','Duraklat') :
        icon('play')+(state === 'paused' ? text('Resume','Devam et') :
        state === 'ended' ? text('Replay','Tekrarla') : text('Play','Oynat'));
    }
    function paint() {
      if (!words.hidden) {
        onPractice();
        words.hidden = true;
        prev.hidden = forward.hidden = reset.hidden = $('listen-page').hidden = false;
        $('listen-info').hidden = true;
        play.focus({preventScroll:true});
      }
      $('listen-number').textContent = text('Section ','Bölüm ')+(section+1)+' / '+pages.length;
      progress.value = starts[section];
      transcript.replaceChildren();
      for (const phrase of pages[section]) {
        const span = document.createElement('span');
        const tokens = phrase.split(/([\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[’'-][\p{L}\p{M}\p{N}]+)*)/gu);
        tokens.forEach((token,i)=>{
          if (i%2 === 0) span.append(token);
          else {
            const button = document.createElement('button');
            button.textContent = token;
            button.disabled = voice.disabled;
            span.append(button);
          }
        });
        transcript.append(span);
      }
      transcript.scrollTop = 0;
      if (!voice.disabled) status.textContent = guidance;
      controls();
    }
    function cancel() {
      if (!active) return;
      // Some engines send end/error for a cancelled utterance much later.
      active = null;
      synth.cancel();
    }
    function pause(message) {
      cancel();
      if (state === 'playing') state = 'paused';
      status.textContent = message;
      controls();
    }
    const id = v => JSON.stringify([v.voiceURI,v.lang,v.name]);
    const prefs='nr-player-'+language;
    const savedVoice=Studio.object(prefs);
    if([...rate.options].some(o=>o.value===savedVoice.rate)) rate.value=savedVoice.rate;
    function voicesChanged() {
      const available = localVoices(synth,language);
      const selected = voice.disabled || !voice.value ? savedVoice.voice : voice.value;
      voice.replaceChildren(...available.map(v=>new Option(v.name+' · '+v.lang,id(v))));
      if (available.some(v=>id(v) === selected)) voice.value = selected;
      else if (active) pause(guidance);
      voice.disabled = rate.disabled = play.disabled = words.disabled = !available.length;
      $('listen-info').hidden = words.hidden || !available.length;
      for (const word of transcript.querySelectorAll('button')) word.disabled = voice.disabled;
      if (!available.length) {
        voice.append(new Option(text('Unavailable','Kullanılamıyor')));
        status.textContent = synth ? unavailable :
          text('This browser doesn’t support speech.','Bu tarayıcı sesli okumayı desteklemiyor.');
      } else if (voice.value !== selected) status.textContent = words.hidden ? guidance : '';
    }
    function speak(word) {
      if (!live() || document.hidden) return;
      cancel();
      // Verify locality immediately before every utterance. Never speak
      // with an implicit default or a voice that has since disappeared.
      const current = localVoices(synth,language).find(v=>id(v) === voice.value);
      if (!current) {
        pause(unavailable);
        voicesChanged();
        return;
      }
      if (word) {
        if (state === 'playing') state = 'paused';
      } else {
        if (state === 'ended') {
          section = part = 0;
          paint();
        }
        if (!words.hidden) paint();
        state = 'playing';
      }
      transcript.querySelector('.spoken-word')?.classList.remove('spoken-word');
      const target = word || transcript.children[part];
      transcript.querySelector('.speaking')?.classList.remove('speaking');
      target.classList.add('speaking');
      target.scrollIntoView({block:'nearest'});
      status.textContent = word ? text('Repeat aloud · ','Sesli tekrarla · ')+word.textContent : guidance;
      try {
        const utterance = new SpeechSynthesisUtterance(target.textContent.trim());
        utterance.voice = current;
        utterance.lang = current.lang;
        utterance.rate = Number(rate.value);
        // Word boundaries are optional. Keep the phrase highlight in
        // engines that supply no word events or only sentence boundaries.
        utterance.onboundary = event=>{
          if(word || event.name!=='word' || active!==utterance || !live()) return;
          const index=event.charIndex+target.textContent.length-target.textContent.trimStart().length;
          let offset=0;
          target.querySelector('.spoken-word')?.classList.remove('spoken-word');
          for(const child of target.childNodes){
            offset+=child.textContent.length;
            if(offset<=index) continue;
            if(child.nodeName==='BUTTON'){
              child.classList.add('spoken-word');
              child.scrollIntoView({block:'nearest'});
            }
            break;
          }
        };
        utterance.onerror = ()=>{
          if (active !== utterance || !live()) return;
          active = null;
          pause(failure);
        };
        utterance.onend = ()=>{
          if (active !== utterance || !live()) return;
          active = null;
          if (word) return controls();
          part++;
          progress.value = starts[section]+part;
          if (part >= pages[section].length) {
            if (section === pages.length-1) {
              state = 'ended';
              status.textContent = text('Finished. Tap a word to practice.','Bitti. Alıştırma için bir kelimeye dokun.');
              return controls();
            }
            section++;
            part = 0;
            paint();
          }
          speak();
        };
        active = utterance;
        controls();
        synth.speak(utterance);
      } catch {
        active = null;
        pause(failure);
      }
    }
    function step(to) {
      const playing = state === 'playing';
      cancel();
      section = to;
      part = 0;
      state = 'idle';
      paint();
      if (playing) speak();
    }
    const paused = text('Paused. Resume from this phrase.','Duraklatıldı. Bu ifadeden devam edebilirsin.');
    function visibility() {
      if (document.hidden) interrupt();
    }
    function interrupt() {
      if (active) pause(state === 'playing' ? paused : guidance);
    }
    play.onclick = () => state === 'playing' ? pause(paused) : speak();
    words.onclick = paint;
    transcript.onclick = event => {
      if (event.target.tagName === 'BUTTON') speak(event.target);
    };
    prev.onclick = ()=>step(section-1);
    forward.onclick = ()=>step(section+1);
    reset.onclick = ()=>{ state = 'idle'; step(0); };
    voice.onchange = rate.onchange = ()=>{
      save(prefs,{voice:voice.value,rate:rate.value});
      if (state === 'playing') speak();
      else if (active) pause(guidance);
    };
    $('listen-close').onclick = ()=>modal.close();
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',interrupt);
    synth?.addEventListener?.('voiceschanged',voicesChanged);
    modal.addEventListener('close',()=>{
      cancel();
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',interrupt);
      synth?.removeEventListener?.('voiceschanged',voicesChanged);
      if (transcript.isConnected) {
        modal.removeAttribute('aria-labelledby');
        modal.replaceChildren();
      }
    },{once:true});
    controls();
    voicesChanged();
    modal.showModal();
    $('listen-title').focus();
  }

  return {tools,mount,sections,localVoices,openPlayer};
})();
if (typeof module !== 'undefined') module.exports = Immersion;
