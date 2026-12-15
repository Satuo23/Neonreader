'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = ['passages.js','extra.js','explanations.js','curriculum.js']
  .map(file => readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
const {banks,skills,difficulty,explanationBank,newReadingStart} =
  runInNewContext(source + '\n({banks,skills,difficulty,explanationBank,newReadingStart})', {Courses:require('../courses/catalog')});

// Distinguishing phrases from the reviewed answer key, in passage order.
// The UI shuffles the options but still grades the first source option as correct.
const keyPhrases = {
  en: [
    ['feedback','a pattern'], ['shape later offers','similar sales'],
    ['value of the buns','Baking buns'], ['doubts','letter'],
    ['light took time','eight minutes'], ['slows some water','Stays'],
    ['least recently','shelf'], ['interests','court file and a map'],
    ['chance','false belief'], ['shared idea','several doors'],
    ['sound sequences','consonants'], ['fence','crossing'],
    ['misleading caption','another city'], ['crop','people waiting'],
    ['lower beds','fault'], ['recent experience','build on practice'],
    ['other drivers','toll revenue'], ['cereal bowl','too often'],
    ['newspaper','panes'], ['water vapour','room to grow'],
    ['without aid','Childcare'], ['blur','bias'],
    ["tap", "singer"],
    ["viewing spot", "Earth turns"],
    ["cakes", "Written accounts"],
    ["group habit", "clean"],
    ["gap", "pear"],
    ["continuous", "Swapped"],
    ["feeling certain", "dialogue"],
    ["relative", "equipment"],
    ["Sam", "gestures"],
    ["past", "film"],
    ["single", "source"],
    ["separate", "land at"],
    ["classifier", "select a hand"],
    ["changing mix", "Bring"],
    ["resemblance", "area blocked"],
    ["period", "fortnight"],
    ["certainty", "brother’s"],
    ["Sole", "share"],
    ["red hats", "one colour"],
    ["Notes", "vivid"],
    ["bear", "both"],
    ["empty", "booked"],
    ["Ten", "obvious"],
    ["links", "edge"],
    ["missing", "real props"],
    ["smell", "confuse"],
    ["Choosing", "material"],
    ["emptied", "section"],
    ["independently", "Ordinary"],
    ["attention", "managed"],
    ["neighbour", "taking photos"],
    ["claimed back", "reward"],
    ["design", "green"],
    ["Twelve", "Packing"],
    ["pressures", "sold"],
    ["larger share", "half"],
    ["burden", "studio"],
    ["Eight", "gives up"],
    ["together", "stacks"],
    ["out of turn", "lengthy"],
    ["same decision", "decide later"],
    ["hold each place", "stayed home"],
    ["model", "water"],
    ["air", "hand"],
    ["awareness", "where"],
    ["left", "as the words"],
    ["volunteering", "Silence"],
    ["written", "undamaged"],
    ["group", "Mixing"],
    ["ticket seller", "outlast"],
    ["already", "chance"],
    ["Ten", "guesses"],
    ["several", "Familiarity"],
    ["shaped", "report"],
    ["cold", "sun"],
    ["Many", "rules out"],
    ["different part", "evening"],
    ["Needed", "another"],
    ["meanings", "coat"],
    ["reach", "substitute"],
    ["leaving", "Printing"],
    ["Equal blame", "additional"],
    ["burdens", "homes"],
    ["shape", "image"],
    ["doubts", "votes"],
    ["greeting", "memory"],
    ["Six", "given moment"],
    ["Sixteen", "left than"],
    ["more requests", "sunny spots"],
    ["missing", "more clay"],
    ["Twenty", "Adding names"],
    ["already covered", "Three days"],
    ["zero", "total wait"],
    ["practice time", "strained"],
    ["Drivers", "exceeded"],
    ["influence", "crowd"],
    ["lots", "clean"],
    ["Scarcity", "families"]
  ],
  tr: [
    ['adınızı','az dikkat'], ['kaseyi','Kaseyi'],
    ['bozulmadan','gelenlerin'], ['çatlağı','Annesinin'],
    ['gördüğümüz','dizilişe'], ['Ayrıştırıcıların','birlikte izlemek'],
    ['yarıya','alfabetik'], ['koşullara','belirti'],
    ['geri vermeniz','sorumluluk'], ['sulama','güven'],
    ['yeni bir anlam','çevrim içi'], ['Yaşlılar','Yolcuların'],
    ['kaç kişi','açık gün sayısı ikiye'], ['Koyu zemindeki','Çevredeki'],
    ['kıyı geriler','bağlı süreçler'], ['türlerinin payı','eğitim düzeyi'],
    ['tahmini','gözden kaçması'],
    ["ölçüleri", "farklı"],
    ["ayırt", "görmeyi"],
    ["Tamamı", "Üç"],
    ["yabancı", "Çay"],
    ["Morla", "Kâğıdın"],
    ["Törenden önce", "son sayfasında"],
    ["Salı", "söylendiğini"],
    ["başka bir yerden", "oluştuğu"],
    ["Basılı programı", "indirimi bekleyebilir"],
    ["yalnız kalmak", "görünür"],
    ["adil midir", "Farklı konumları"],
    ["sürelerini", "kilitli"],
    ["ruhsatı", "izini sürmek"],
    ["soluna", "Anlık düzeltmede"],
    ["Az parlak", "komşu çiftin"],
    ["yeni düzenlemeleri", "Yedinci"],
    ["Ulaşım biçimiyle", "çoğunun"],
    ["hataları saptamak", "Tahmin"],
    ["ürün toplayacağını", "Dağıtım kuralı"],
    ["sitemi", "anlatıcının sesinden"],
    ["yapılan ziyaret", "bitişik alanda"],
    ["Alıcılar", "düzenlenme amacıyla"],
    ["hangi zaman", "Kesin"],
    ["şapkalı", "renge"],
    ["notu", "sık"],
    ["Ayıya", "iki"],
    ["boş", "Satışların"],
    ["On", "Sonucu"],
    ["geçişleri", "önünde"],
    ["unuttuğu", "Gerçek"],
    ["hatırlatması", "karıştırabileceği"],
    ["seçmeyi", "tarif"],
    ["üstten", "göz"],
    ["bağımsız", "Ek prova"],
    ["Dikkati", "tamamladı"],
    ["Komşusu", "fotoğraf"],
    ["Geri", "İade"],
    ["tasarım", "Yeşil"],
    ["On iki", "paketlenmesi"],
    ["farklı", "Satılmaları"],
    ["payı", "Yarıya"],
    ["üstlenmek", "stüdyonun"],
    ["Sekiz", "vazgeçiyor"],
    ["birlikte", "üst üste"],
    ["Sırası gelmeden", "uzun"],
    ["aynı karara", "erteleme"],
    ["on dakika", "gelmeyen"],
    ["maketi", "dalgalandırdı"],
    ["Havanın", "Elini"],
    ["temas", "uygulandığı"],
    ["soluna", "aynı anda"],
    ["kendiliğinden", "Susmanın"],
    ["dökülmüş", "hasarsız"],
    ["grubunu", "karıştırmak"],
    ["biletçi", "kaynağını"],
    ["önceden", "şansa"],
    ["On", "artabilir"],
    ["işlev", "tanıdık"],
    ["etkilemiş", "anlattıklarına"],
    ["Soğuk", "güneş"],
    ["Birçok", "elemeyi"],
    ["farklı", "akşam"],
    ["gereklidir", "ek bir"],
    ["anlamını", "Paltosunu"],
    ["kapsamını", "almamak"],
    ["düzeltmeden", "Baskı"],
    ["Kusur", "ek bir ceza"],
    ["yükünün", "evlerin"],
    ["biçiminin", "reklamda"],
    ["birer", "oylayacağı"],
    ["sondaki", "anısını"],
    ["Altı", "Belli"],
    ["On altı", "Kaldırılan"],
    ["yeni saksının", "Güneşli"],
    ["eksik", "sipariş"],
    ["Yirmi", "isim yazma"],
    ["eksiğin", "Üç"],
    ["Yeni süre", "toplam"],
    ["alıştırma", "Büyüme"],
    ["Sürücü", "aşması"],
    ["geniş etki", "Kalabalık"],
    ["Kura", "Temiz"],
    ["kaygısıyla", "ailelere"]
  ]
};

for (const [lang,bank] of Object.entries(banks)) {
  test(lang+' retains the original subjects and offers twenty readings at each difficulty', () => {
    const first = newReadingStart[lang];
    assert.equal(first,40);
    assert.equal(bank.length,100);
    assert.equal(new Set(bank.map(row=>row[1])).size,bank.length,'titles identify past reads');
    assert.equal(new Set(bank.map(row=>row[2])).size,bank.length);
    const subjects = rows => new Set(rows.map(row=>row[0]));
    assert.equal(subjects(bank).size,16);
    const old = bank.slice(0,first);
    assert.equal(subjects(old).size,15);
    assert.deepEqual(subjects(old.slice(lang === 'en' ? 22 : 17)),subjects(old));
    assert.equal(subjects(bank.slice(first)).size,5);
    for (const level of [1,2,3,4,5]) {
      assert.equal(difficulty[lang].filter(n=>n===level).length,20,'level '+level);
    }
    for (const [,title,body] of bank.slice(lang === 'en' ? 22 : 17)) {
      assert.ok(body.trim().split(/\s+/u).length>=70,title);
      assert.equal(body,body.trim());
    }
  });

  test(lang+' quizzes keep two distinct questions, the reviewed keys and an explanation for each', () => {
    const seen = new Set();
    for (const values of [skills,difficulty,explanationBank,keyPhrases]) {
      assert.equal(values[lang].length,bank.length);
    }
    bank.forEach((row,index) => {
      const title = row[1];
      assert.equal(row.length,11,title);
      assert.match(skills[lang][index],/^[DIVM]{2}$/,title);
      assert.ok([1,2,3,4,5].includes(difficulty[lang][index]),title);
      assert.equal(explanationBank[lang][index].length,2,title);
      for (const slot of [0,1]) {
        const [question,...choices] = row.slice(3+slot*4,7+slot*4);
        assert.match(question,/\?$/,title);
        assert.ok(!seen.has(question),question);
        seen.add(question);
        assert.ok(choices.every(s => s.length && s === s.trim()),question);
        assert.equal(new Set(choices.map(s => s.toLocaleLowerCase(lang))).size,3,question);
        const phrase = keyPhrases[lang][index][slot];
        assert.ok(choices[0].includes(phrase),question);
        assert.ok(!choices.slice(1).some(s => s.includes(phrase)),question);
        assert.match(explanationBank[lang][index][slot],/\S.+[.!]$/,question);
      }
    });
  });

  test(lang+' guessing by option length stays close to random choice', () => {
    const byCharacters = s => s.length;
    const byWords = s => s.split(/\s+/).length;
    for (const measure of [byCharacters,byWords]) {
      // Expected score for always choosing the shortest, middle or longest
      // answer after shuffling. For ties, split credit across tied positions.
      const wins = [0,0,0];
      for (const row of bank) {
        for (const start of [4,8]) {
          const sizes = row.slice(start,start+3).map(measure);
          const keySize = sizes[0];
          const tied = sizes.filter(n => n === keySize).length;
          sizes.sort((a,b) => a-b).forEach((size,rank) => {
            if (size === keySize) wins[rank] += 1/tied;
          });
        }
      }
      for (const score of wins) {
        const rate = score / (2*bank.length);
        assert.ok(Math.abs(rate-1/3) <= 0.10,measure.name+' win rate '+rate);
      }
    }
  });
}
