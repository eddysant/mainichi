/* Transliterate kana to the romaji style this content set uses: shi/chi/tsu/fu/ji,
   long vowels spelled out (ou, uu, ei), small tsu doubles the next consonant,
   ya/yu/yo digraphs. Then check every word's stated romaji matches. */
const B={
 "あ":"a","い":"i","う":"u","え":"e","お":"o",
 "か":"ka","き":"ki","く":"ku","け":"ke","こ":"ko",
 "が":"ga","ぎ":"gi","ぐ":"gu","げ":"ge","ご":"go",
 "さ":"sa","し":"shi","す":"su","せ":"se","そ":"so",
 "ざ":"za","じ":"ji","ず":"zu","ぜ":"ze","ぞ":"zo",
 "た":"ta","ち":"chi","つ":"tsu","て":"te","と":"to",
 "だ":"da","ぢ":"ji","づ":"zu","で":"de","ど":"do",
 "な":"na","に":"ni","ぬ":"nu","ね":"ne","の":"no",
 "は":"ha","ひ":"hi","ふ":"fu","へ":"he","ほ":"ho",
 "ば":"ba","び":"bi","ぶ":"bu","べ":"be","ぼ":"bo",
 "ぱ":"pa","ぴ":"pi","ぷ":"pu","ぺ":"pe","ぽ":"po",
 "ま":"ma","み":"mi","む":"mu","め":"me","も":"mo",
 "や":"ya","ゆ":"yu","よ":"yo",
 "ら":"ra","り":"ri","る":"ru","れ":"re","ろ":"ro",
 "わ":"wa","を":"wo","ん":"n"};
const DIG={"ゃ":"ya","ゅ":"yu","ょ":"yo"};
function roma(k){
  let out="";
  for(let i=0;i<k.length;i++){
    const c=k[i], nx=k[i+1];
    if(c==="っ"){ const n=B[nx]||""; out+=(n[0]==="c"?"t":n[0]||""); continue; }
    if(DIG[c]){ continue; }
    let r=B[c];
    if(r===undefined) return null;
    if(nx&&DIG[nx]){
      if(r.endsWith("i")&&r.length>1){
        const stem=r.slice(0,-1);
        r=(stem==="sh"||stem==="ch"||stem==="j")?stem+DIG[nx].slice(1):stem+DIG[nx];
      }
    }
    out+=r;
  }
  return out;
}
const src=require("fs").readFileSync(require("path").join(__dirname,"..","content.js"),"utf8");
eval(src+";global.W=WORDS;global.KW=KATA_WORDS;global.KA=KANA;global.KT=KATAKANA;global.GROUPS=GROUPS;global.CATEGORIES=CATEGORIES;global.USAGE=USAGE;global.ROLE_SAY=ROLE_SAY;global.PARTICLES=PARTICLES;global.ENDINGS=ENDINGS;global.SENTENCES=SENTENCES;global.KANA_HOOKS=KANA_HOOKS;global.TELL_APART=TELL_APART;global.KANJI_HOOKS=KANJI_HOOKS");
const bad=[], dupK=new Map(), dupE=new Map();
W.forEach((w,i)=>{
  const r=roma(w[1]);
  if(r===null) bad.push(w[0]+" ("+w[1]+"): unreadable kana");
  else if(r!==w[2]) bad.push(w[0]+" ("+w[1]+"): says \""+w[2]+"\", transliterates to \""+r+"\"");
  if(dupK.has(w[1])) bad.push("duplicate reading "+w[1]+": "+dupK.get(w[1])+" and "+w[0]);
  else dupK.set(w[1],w[0]);
  if(dupE.has(w[3])) bad.push("duplicate meaning \""+w[3]+"\": "+dupE.get(w[3])+" and "+w[0]);
  else dupE.set(w[3],w[0]);
  if(w.length!==4) bad.push(w[0]+": wrong field count");
});
/* An item's id is its face — "w水", not "w0" — so a repeated face inside one stream
   would be two items sharing one review schedule. Identity rests on this, so check it
   rather than assume it. */
[["hiragana",KA],["katakana",KT],["loanwords",KW],["words",W]].forEach(([name,set])=>{
  const seen=new Set();
  set.forEach(x=>{ if(seen.has(x[0])) bad.push("two "+name+" share the face "+x[0]+", which is an id"); else seen.add(x[0]) });
});

/* katakana set lines up with the hiragana, and the loanwords are really katakana */
if(KA.length!==KT.length) bad.push("kana sets differ in length");
KA.forEach((k,i)=>{ if(KT[i]&&k[1]!==KT[i][1]) bad.push("kana order differs at "+i); });
const kwSeen=new Set();
KW.forEach(w=>{
  if(kwSeen.has(w[0])) bad.push("duplicate loanword "+w[0]); else kwSeen.add(w[0]);
  if(!/^[\u30a0-\u30ff\u30fc]+$/.test(w[0])) bad.push("not katakana: "+w[0]);
});

/* every character card has a hook, and every telling-apart group names only characters
   the curriculum teaches — a group with one member left would never show */
const allChars=new Set(KA.concat(KT).map(k=>k[0]));
allChars.forEach(c=>{ if(!KANA_HOOKS[c]) bad.push("no hook for "+c); });
Object.keys(KANA_HOOKS).forEach(c=>{ if(!allChars.has(c)) bad.push("hook for "+c+", which is not taught"); });
const tellSeen=new Set();
TELL_APART.forEach(([g,note])=>{
  const cs=[...g];
  if(cs.length!==2) bad.push("telling-apart entry "+g+" is not a pair — a note naming a third character could name one not yet taught");
  cs.forEach(c=>{ if(!allChars.has(c)) bad.push("telling-apart group "+g+" names "+c+", which is not taught") });
  cs.forEach(c=>{ if(note.indexOf(c)<0) bad.push("telling-apart note for "+g+" never mentions "+c) });
  if(tellSeen.has(g)) bad.push("duplicate telling-apart group "+g); tellSeen.add(g);
});

/* kanji hints: only for kanji the curriculum uses, and report where they run out */
const isKanji=c=>/[\u4e00-\u9fff]/.test(c);
const usedKanji=new Set(); W.forEach(w=>[...w[0]].forEach(c=>{ if(isKanji(c)) usedKanji.add(c) }));
Object.keys(KANJI_HOOKS).forEach(c=>{ if(!usedKanji.has(c)) bad.push("kanji hint for "+c+", which no word uses") });
const firstGap=W.findIndex(w=>[...w[0]].some(c=>isKanji(c)&&!KANJI_HOOKS[c]));
const KANJI_COVER=firstGap<0?W.length:firstGap;

/* every grouping answer must be offerable, and every katakana clue teachable */
const cats=new Set(CATEGORIES);
const KATA_GROUPS=[], VOWEL_GROUPS=[];
GROUPS.forEach(g=>{
  if(!cats.has(g.answer)) bad.push("group answer not in CATEGORIES: "+g.answer);
  if(g.clues.length!==5) bad.push("not 5 clues: "+g.answer);
  g.clues.forEach(c=>{
    if(/^[\u30a0-\u30ff\u30fc]+$/.test(c[0])&&!kwSeen.has(c[0]))
      bad.push("group word not in KATA_WORDS: "+c[0]+" ("+g.answer+")");
    if(!c[2]||!String(c[2]).trim())
      bad.push("clue with no meaning: "+c[0]+" ("+g.answer+") — the round shows it, and without it the question cannot be answered");
  });
  /* Two of the categories describe the writing rather than the meaning, and those cut
     across the rest: every clue in Clothing is also a katakana loanword. The round
     filters such a category out of the distractors, but a group whose own answer is one
     of them while another also fits would still be unanswerable, so it is named here. */
  const alsoKata=g.answer!=="Katakana loanwords"&&g.clues.every(c=>/^[\u30a0-\u30ff\u30fc\u31f0-\u31ff]+$/.test(c[0]));
  const alsoVowel=g.answer!=="The five vowels"&&g.clues.every(c=>"あいうえお".indexOf(c[0])>=0);
  if(alsoKata)KATA_GROUPS.push(g.answer);
  if(alsoVowel)VOWEL_GROUPS.push(g.answer);
});

/* every reading must be typeable on the round-four keyboard */
const ROWS="あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも やゆよ らりるれろ わを ん".replace(/ /g,"");
const MARKED="がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽぁぃぅぇぉっゃゅょゎ";
const reach=new Set((ROWS+MARKED).split(""));
W.forEach(w=>{ for(const c of w[1]) if(!reach.has(c)) bad.push(w[0]+" ("+w[1]+") needs "+c+", which the keyboard cannot make"); });

/* Example sentences: the key must be a real word, and the sentence must actually
   contain it. A conjugated verb will not contain its dictionary form — たべる appears as
   たべます — so the stem counts too, which is loose enough to pass a real inflection and
   still catch a sentence pasted against the wrong word. Duplicate keys are counted in
   the source, because the object literal would silently swallow them. */
const byFace=new Map(W.map(w=>[w[0],w[1]]).concat(KW.map(w=>[w[0],w[0]])));
Object.keys(USAGE||{}).forEach(k=>{
  const reading=byFace.get(k);
  if(!reading){ bad.push("usage key is not a word: "+k); return; }
  const [ja,en]=USAGE[k];
  const kana=reading, stem=kana.length>1?kana.slice(0,-1):kana;
  /* the two irregular verbs change their stem outright: くる → きます, する → します */
  const IRREG={"来る":["き","こ"],"する":["し"]};
  const forms=[kana,stem].concat(IRREG[k]||[]);
  if(!forms.some(f=>ja.indexOf(f)>=0))
    bad.push("usage for "+k+" does not contain "+kana+": "+ja);
  if(!/\u3002$/.test(ja)) bad.push("usage for "+k+" does not end in \u3002");
  if(!en||!en.trim()) bad.push("usage for "+k+" has no English");
});
/* Coverage is complete, so hold it there: a word added without a sentence is a word
   that will be taught as a bare gloss. And no two words may share a sentence — that is
   always a copy-paste slip, never a choice. */
W.concat(KW).forEach(w=>{ if(!USAGE[w[0]]) bad.push("no example sentence: "+w[0]); });
const dupJa=new Map();
Object.keys(USAGE||{}).forEach(k=>{
  const ja=USAGE[k][0];
  if(dupJa.has(ja)) bad.push("two words share a sentence: "+dupJa.get(ja)+" and "+k+" — "+ja);
  else dupJa.set(ja,k);
});
const keyRe=/^\s*"([^"]+)":\s*\[/gm;
const usageBlock=src.slice(src.indexOf("const USAGE"),src.indexOf("const PARTICLES"));
const seenKey=new Set(); let m;
while((m=keyRe.exec(usageBlock))) {
  if(seenKey.has(m[1])) bad.push("duplicate usage key: "+m[1]); else seenKey.add(m[1]);
}

/* Round-three tiles. tiles.js is generated, but a generated file that nothing checks
   is a file that can ship wrong: re-test the guarantees here, against the committed
   artefact rather than against the tool that wrote it. The tiles must rejoin to the
   exact sentence they came from, every role must be one the round can describe, and
   the grammar must still hold — no puzzle may open with a particle or put two in a
   row, because that is what a bad parse looks like. */
let BUILD=[];
try{ BUILD=eval(require("fs").readFileSync(require("path").join(__dirname,"..","tiles.js"),"utf8")+";BUILD") }
catch(e){ bad.push("tiles.js missing or unreadable — run tools/make-tiles.js") }
const roles=new Set(Object.keys(ROLE_SAY));
const PARTROLE=new Set(["topic marker","object marker","subject marker","to / at","toward",
  "of","with","by","question","also","from","until"]);
/* every reading the curriculum teaches, for the split-word check below */
const READING=new Map();
W.forEach(w=>READING.set(w[1],w[0]+" ("+w[3]+")"));
KW.forEach(w=>READING.set(w[0],w[0]+" ("+w[2]+")"));
/* つくえのうえにほんがあります is "there is a book on the desk": に + ほん is the right
   split, and にほん spelling 日本 is a coincidence of a language written without spaces.
   Named here rather than inferred, because nothing in the characters can tell them
   apart — only the fact that 日本があります is not a sentence anyone would write. */
const SPLIT_OK=new Set(["\u3064\u304f\u3048\u306e\u3046\u3048\u306b\u307b\u3093\u304c\u3042\u308a\u307e\u3059\u3002"]);
const seenId=new Set();
BUILD.forEach((b,i)=>{
  const where="tiles.js #"+i+" ("+b.id+")";
  /* The id is the item itself, so it must name something real in the right stream. */
  const face=b.id.slice(1), set=b.id[0]==="w"?W:b.id[0]==="v"?KW:null;
  if(!set||!set.some(x=>x[0]===face)){ bad.push(where+": id names no word in its stream"); return; }
  if(seenId.has(b.id)) bad.push(where+": two puzzles for the same word"); else seenId.add(b.id);
  const sent=(USAGE[face]||[])[0];
  if(!sent){ bad.push(where+": "+face+" has no example sentence"); return; }
  const joined=b.tiles.map(t=>t[0]).join("")+"\u3002";
  if(joined!==sent) bad.push(where+": tiles rejoin to "+joined+", not "+sent);
  if(!b.en||!b.en.trim()) bad.push(where+": no English");
  if(!b.note||!b.note.trim()) bad.push(where+": no note");
  if(!b.pattern||!b.pattern.trim()) bad.push(where+": no pattern");
  if(b.tiles.length<2) bad.push(where+": fewer than two tiles");
  b.tiles.forEach((t,j)=>{
    if(t.length!==3) bad.push(where+" tile "+j+": wrong field count");
    if(!roles.has(t[2])) bad.push(where+" tile "+j+": role \""+t[2]+"\" is not in ROLE_SAY");
  });
  /* A tile with no meaning of its own used to print its role, which is exactly what
     the slot above it says, so 39% of tiles could be placed by matching two identical
     labels. It now prints nothing, and the round's legend explains it instead — so
     every such tile needs a legend line, and no tile may repeat its own slot. */
  b.tiles.forEach((tile,j)=>{
    if(tile[1]&&tile[1]===tile[2]) bad.push(where+" tile "+j+": its gloss repeats its slot label \""+tile[2]+"\"");
    if(!tile[1]&&tile[0]!=="。"&&!PARTICLES[tile[0]]&&!ENDINGS[tile[0]])
      bad.push(where+" tile "+j+": "+tile[0]+" has no meaning of its own and no line in PARTICLES or ENDINGS for the legend");
  });
  const isP=t=>PARTROLE.has(t[2]);
  if(isP(b.tiles[0])) bad.push(where+": opens with a particle");
  b.tiles.forEach((t,j)=>{ if(j&&isP(t)&&isP(b.tiles[j-1])) bad.push(where+": two particles in a row at "+j) });
  /* A mis-parse does not always announce itself as a rejection: with はじめて unlicensed,
     the only parse left standing for はじめてにほんへいきます cut 日本 in half and glossed
     ほん as "book". So no run of tiles may spell a word the curriculum teaches —
     unless it is one of the coincidences named below, where the split really is right
     and the characters happen to spell something else as well. */
  const t=b.tiles.map(x=>x[0]);
  for(let a=0;a<t.length-1;a++) for(let z=a+2;z<=Math.min(t.length,a+3);z++){
    const join=t.slice(a,z).join("");
    if(READING.has(join)&&!SPLIT_OK.has(sent))
      bad.push(where+": the tiles "+t.slice(a,z).join("|")+" spell "+READING.get(join)+", so the split may be wrong");
  }
});

/* the hand-written sentences play the first 25 days and render the same way */
SENTENCES.forEach((s,i)=>s.tiles.forEach((tile,j)=>{
  if(tile[1]&&tile[1]===tile[2]) bad.push("SENTENCES["+i+"] tile "+j+": its gloss repeats its slot label");
  if(!tile[1]&&tile[0]!=="。"&&!PARTICLES[tile[0]]&&!ENDINGS[tile[0]])
    bad.push("SENTENCES["+i+"] tile "+j+": "+tile[0]+" needs a line in PARTICLES or ENDINGS for the legend");
  if(!ROLE_SAY[tile[2]]) bad.push("SENTENCES["+i+"] tile "+j+": role \""+tile[2]+"\" is not in ROLE_SAY");
}));

if(bad.length){ console.log("PROBLEMS ("+bad.length+"):"); [...new Set(bad)].forEach(b=>console.log("  - "+b)); process.exit(1); }
console.log("content OK");
console.log("  "+W.length+" words \u2014 romaji re-derived from kana and matching, readings, meanings and faces unique, all typeable");
console.log("  "+KA.length+" hiragana / "+KT.length+" katakana, aligned; "+KW.length+" loanwords, all katakana");
console.log("  "+(KA.length+KT.length)+" characters with a hook; "+TELL_APART.length+" look-alike pairs taught");
console.log("  "+Object.keys(KANJI_HOOKS).length+" of "+usedKanji.size+" kanji have a hint — every kanji in the first "
  +KANJI_COVER+" words"+(KANJI_COVER<W.length?"; word "+(KANJI_COVER+1)+" ("+W[KANJI_COVER][0]+") is the first without — write the next batch before learners reach it":""));
console.log("  "+GROUPS.length+" grouping puzzles, every answer a real category, every clue carrying its meaning");
console.log("  "+(KATA_GROUPS.length+VOWEL_GROUPS.length)+" of them are also true of a writing-based category "
  +"(\"Katakana loanwords\": "+KATA_GROUPS.join(", ")+") — r1() must keep filtering those out of the distractors");
console.log("  "+Object.keys(USAGE||{}).length+" example sentences \u2014 one per word, none shared, each containing its word");
console.log("  "+BUILD.length+" round-three tile puzzles \u2014 every one rejoining to its sentence, "
  +new Set(BUILD.map(b=>b.pattern)).size+" distinct patterns");
