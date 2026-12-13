(() => {
  const root=document.querySelector('#weekly-reader');
  function paint(focus=false) {
    const hash=location.hash || '#wr-reading';
    const target=document.getElementById(hash.slice(1));
    if(!target || !root.contains(target)) return;
    if(hash==='#temple-story') { const story=target.querySelector('.wk-retelling'); if(story) story.open=true; }
    let section=hash;
    if(['#family-draw','#family-act','#family-story-source'].includes(hash)) section='#wr-children';
    for(const a of root.querySelectorAll('.wr-contents a[href^="#"]')){
      if(a.getAttribute('href')===section) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    if(focus && target.hasAttribute('tabindex')) target.focus({preventScroll:true});
  }
  paint(Boolean(location.hash));
  window.addEventListener('hashchange',()=>paint(true));
  root.addEventListener('click', e=>{
    const a=e.target.closest('a[href^="#"]');
    if(a && a.hash===location.hash) paint(true);
  });
})();

(() => {
  const ids=['wr-reading','wr-priorities','wr-holiness','wr-messiah','wr-children','finish-week'];
  const links=[...document.querySelectorAll('.wr-contents a[href^="#"]')];
  const tick=()=>{let sel=ids[0];for(const id of ids){const sec=document.getElementById(id);if(!sec)continue;if(sec.getBoundingClientRect().top<=Math.min(innerHeight*.38,210))sel=id;}
    const menuTop=document.getElementById('lesson-menu-start').getBoundingClientRect().top;
    if(location.hash==='#lesson-menu-start' && Math.abs(menuTop)<85)sel='';
    for(const a of links)if(a.hash==='#'+sel)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  };
  let running=false;
  const again=()=>{if(running)return;running=true;requestAnimationFrame(()=>{running=false;tick()});};
  window.addEventListener('scroll',again,{passive:true});window.addEventListener('resize',again);window.addEventListener('hashchange',again);
  if(!location.hash) tick();
  const button=document.querySelector('.vx-play');
  const player=document.getElementById('deseret-player');
  if(button&&player)button.addEventListener('click',async()=>{if(!player.paused){player.pause();return;}try{await player.play();}catch{}});
  if(button&&player){player.addEventListener('play',()=>{button.textContent='Pause film';});
  for(const event of ['pause','ended'])player.addEventListener(event,()=>{button.textContent='Play with music · 11 sec';});}
})();

(() => {
  const disclosure=document.getElementById('lesson-contents');
  const expand=()=>{if(location.hash==='#lesson-menu-start'&&disclosure)disclosure.open=true;};
  expand();window.addEventListener('hashchange',expand);
})();

(() => {
 const root=document.getElementById('weekly-reader');
 const details=document.getElementById('lesson-contents');
 root.addEventListener('click',e=>{
  const a=e.target.closest('a[href="#lesson-menu-start"]');
  if(a && details && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey)details.open=true;
 });
})();

(() => { const module={exports:{}};
/* One reference and quotation contract for the reader, Ask and Pioneer. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory;
    else {
        root.cfmLoadScriptureLibrary = function () {
            root.cfmScriptureReady = fetch('/scripture-data/catalog.json', { cache: 'no-cache' })
            .then(function (r) { if (!r.ok) throw new Error('catalog-unavailable'); return r.json(); })
            .then(function (catalog) { return root.cfmScriptureLibrary = factory(catalog, root.fetch.bind(root)); });
            root.cfmScriptureReady.catch(function () {});
            return root.cfmScriptureReady;
        };
        root.cfmLoadScriptureLibrary();

    }
})(typeof window !== 'undefined' ? window : globalThis, function (catalog, fetcher) {
    'use strict';
    const base = 'https://www.churchofjesuschrist.org/study/scriptures/';
    const normalize = value => String(value).normalize('NFC').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
    const aliasKey = value => normalize(value).toLowerCase().replace(/[.]/g, '').replace(/[–—]/g, '-').replace(/\s+/g, ' ');
    const aliases = new Map();
    for (const book of catalog.books) for (const alias of [book.name, ...book.aliases]) aliases.set(aliasKey(alias), book.key);
    const names = Array.from(aliases.keys()).sort((a,b) => b.length-a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'));
    const pattern = new RegExp('\\b(' + names.join('|') + ')\\.?\\s+(?:chapter\\s+|section\\s+)?(\\d+)(?:\\s*:\\s*(\\d+(?:\\s*[-–]\\s*\\d+)?(?:\\s*,\\s*\\d+(?:\\s*[-–]\\s*\\d+)?)*))?(?:\\s*[-–]\\s*(\\d+)(?:\\s*:\\s*(\\d+))?)?', 'gi');
    function selection(value, maximum) {
        if (!value) return null;
        const result = new Set();
        for (const part of value.replace(/p/g, '').split(',')) {
            if (!/^\s*\d+(?:\s*[-–]\s*\d+)?\s*$/.test(part)) throw new Error('invalid-verse-selection');
            const ends = part.split(/[-–]/).map(Number), end = ends[1] === undefined ? ends[0] : ends[1];
            if (ends[0] < 1 || end < ends[0] || end > maximum) throw new Error('invalid-verse-selection');
            for (let n=ends[0]; n<=end; n++) result.add(n);
        }
        return [...result].sort((a,b)=>a-b);
    }
    function references(text) {
        const found = [];
        for (const match of String(text).replace(/[\u2010-\u2015\u2212]/g, '-').matchAll(pattern)) {
            const book = aliases.get(aliasKey(match[1])), bookInfo = catalog.books.find(b=>b.key===book);
            const shorthand = bookInfo.chapters === 1 && !match[3] && !/\b(?:chapter|section)\b/i.test(match[0]) && (Number(match[2]) > 1 || !!match[4]);
            const chapter = shorthand ? 1 : Number(match[2]), key = book + '/' + chapter;
            const entry = catalog.chapters[key];
            if (!entry) throw new Error('invalid-scripture-reference');
            if (/^\s*:\s*\d/.test(String(text).slice(match.index+match[0].length))) throw new Error('cross-chapter-reference-requires-separate-citations');
            if (match[5]) throw new Error('cross-chapter-reference-requires-separate-citations');
            const end = match[4] && !shorthand ? Number(match[4]) : chapter;
            if (end < chapter || end-chapter > 150) throw new Error('invalid-chapter-range');
            if (match[3] && end !== chapter) throw new Error('ambiguous-scripture-range');
            for (let c=chapter; c<=end; c++) {
                const current = book + '/' + c, meta = catalog.chapters[current];
                if (!meta) throw new Error('invalid-scripture-reference');
                const verses = selection(shorthand ? match[2]+(match[4] ? '-'+match[4] : '') : match[3], meta.verse_count);
                found.push({ key: current, verses, text: match[0], index: match.index, end: match.index+match[0].length, url: base+current+'?lang=eng'+(verses ? '&id='+verses.map(n=>'p'+n).join(',')+'#p'+verses[0] : '') });
            }
        }
        // Generated answers must spell out each reference. Unknown books and
        // shorthand continuations cannot disappear from validation silently.
        for (const suspect of String(text).matchAll(/\b(?:[1-9]\s+)?[A-Za-z]+\s+\d+:\d+/g)) {
            // Clock ranges such as "from 8:00 to 10:00" and "between 6:00
            // and 7:00" are historical prose, not unknown scripture books.
            // Keep this exception lexical and require a valid clock value.
            if (/^(?:at|after|before|about|around|by|from|until|to|between|and|or|an|a|through|approximately|roughly)\s+(?:[0-1]?\d|2[0-3]):[0-5]\d$/i.test(suspect[0])) continue;
            if (!found.some(ref=>suspect.index>=ref.index && suspect.index<ref.end)) throw new Error('unrecognized-scripture-reference');
        }
        for (const suspect of String(text).matchAll(/\b[1-9]\s+(?:Nephi|John|Samuel|Kings|Chronicles|Corinthians|Thessalonians|Timothy|Peter)\s+\d+/gi)) {
            if (!found.some(ref=>suspect.index===ref.index)) throw new Error('invalid-numbered-scripture-book');
        }
        if (found.length && /(?:;\s*\d+:\d+|\bverses?\s+\d+(?:[-–]\d+)?)/i.test(text)) throw new Error('spell-out-scripture-references');
        return found;
    }
    function fromURL(value) {
        const url = new URL(value);
        if (url.protocol !== 'https:' || !['www.churchofjesuschrist.org','churchofjesuschrist.org'].includes(url.hostname) || url.port) throw new Error('invalid-scripture-source');
        const match = url.pathname.match(/^\/study\/scriptures\/(.+?\/\d+)(?:\.([\d-]+))?\/?$/);
        if (!match || !catalog.chapters[match[1]]) throw new Error('invalid-scripture-source');
        if (url.searchParams.has('lang') && url.searchParams.get('lang') !== 'eng') throw new Error('scripture-edition-mismatch');
        if (url.searchParams.getAll('id').length > 1 || (url.searchParams.has('id') && !url.searchParams.get('id'))) throw new Error('invalid-verse-selection');
        const selected = url.searchParams.get('id') || (/^#p\d/.test(url.hash) ? url.hash.slice(1) : match[2]);
        if (catalog.chapters[match[1]].kind === 'document') {
            if (selected && !catalog.chapters[match[1]].paragraph_ids.includes(selected)) throw new Error('invalid-document-paragraph');
            return {key:match[1],verses:null,paragraph:selected || null};
        }
        return { key: match[1], verses: selection(selected, catalog.chapters[match[1]].verse_count) };
    }
    const chapterCache = new Map();
    function chapter(key) {
        if (!chapterCache.has(key)) {
            const request = loadChapter(key);
            if (chapterCache.size >= 32) chapterCache.delete(chapterCache.keys().next().value);
            chapterCache.set(key,request);
            request.catch(()=>{ if(chapterCache.get(key)===request) chapterCache.delete(key); });
        }
        return chapterCache.get(key);
    }
    async function loadChapter(key) {
        const meta = catalog.chapters[key];
        if (!meta) throw new Error('invalid-scripture-reference');
        const response = await fetcher('/scripture-data/'+key+'.json');
        if (!response.ok) throw new Error('scripture-library-unavailable');
        const reader = response.body.getReader(), chunks = []; let size = 0;
        while (true) {
            const part = await reader.read(); if (part.done) break;
            size += part.value.length;
            if (size > 250000) { await reader.cancel(); throw new Error('scripture-data-too-large'); }
            chunks.push(part.value);
        }
        const bytes = new Uint8Array(size); let offset = 0;
        for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.length; }
        const raw = new TextDecoder().decode(bytes);
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
        if ([...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('') !== meta.sha256) throw new Error('scripture-integrity-mismatch');
        const data = JSON.parse(raw);
        if (data.source_url !== base+key+'?lang=eng' || data.verses.length !== meta.verse_count) throw new Error('scripture-source-mismatch');
        return data;
    }
    async function checkAnswer(answer, sources) {
        let text = String(answer || '');
        try {
            // Exact library reading is source text, including historical quotations
            // inside declarations. Prove complete byte-normalized wording here;
            // a caller flag can never authorize this exception.
            for (const source of sources || []) {
                const value = source.url || '';
                if (!/\/study\/scriptures\/(?:ot|nt|bofm|dc-testament|pgp)\/[^/]+\/\d/.test(value)) continue;
                const ref = fromURL(value);
                if (catalog.chapters[ref.key].kind !== 'document') continue;
                const data = await chapter(ref.key), title = text.split('\n')[0];
                const heading = references(title);
                if (heading.length === 1 && heading[0].key === ref.key && heading[0].text === title && text === title+'\n\n'+data.paragraphs.map(p=>p.text).join('\n\n')) return {ok:true,answer:text,references:heading,version:catalog.version};
            }
            // The model selects an ID; only library text supplies its quotation.
            for (const token of [...text.matchAll(/\[\[SCRIPTURE:([^\]\n]+)\]\]/g)]) {
                const selected = references(token[1]);
                if (selected.length !== 1 || !selected[0].verses || selected[0].text.length !== token[1].trim().length) throw new Error('invalid-scripture-token');
                const ref = selected[0], data = await chapter(ref.key);
                const words = data.verses.filter(v=>ref.verses.includes(v.number)).map(v=>v.text).join(' ');
                text = text.replace(token[0], '“'+words+'” ('+token[1]+')');
            }
            const refs = references(text);
            const unique = [...new Set(refs.map(r=>r.key))];
            if (unique.length > 12) throw new Error('too-many-scripture-chapters');
            for (const source of sources || []) {
                const url = source.url || source.href || '';
                if (!/\/study\/scriptures\/.+\/\d/.test(url)) continue;
                const linked = fromURL(url), labeled = references(source.text || source.title || '');
                if (labeled.some(ref=>ref.key !== linked.key || (ref.verses && linked.verses && ref.verses.join() !== linked.verses.join()))) throw new Error('scripture-label-link-mismatch');
            }
            const data = new Map(await Promise.all(unique.map(async key=>[key, await chapter(key)])));
            const paragraphs = [text];
            let offset = 0;
            for (const paragraph of paragraphs) {
                const local = references(paragraph);
                const quotes = [...paragraph.matchAll(/[“"]([^“”"]+)[”"]|(?:^|[\s:(])[‘']([^‘’']+)[’'](?=[\s.,;:!?) ]|$)/g)].map(q => Object.assign(q, {1:q[1] || q[2]}));
                for (const quote of quotes) {
                    if (!local.length) {
                        if (/\b(?:scripture|bible|Book of Mormon|Doctrine and Covenants|Pearl of Great Price)\b|\b(?:Jesus(?: Christ)?|Christ|(?:the )?Lord)\s+(?:says?|said|declares?|promises?|taught|teaches)\b/i.test(paragraph)) throw new Error('unattributed-scripture-quotation');
                        continue;
                    }
                    const quoteEnd = quote.index + quote[0].length;
                    // A following parenthetical citation belongs to this whole
                    // quotation, even when the quotation is several verses long.
                    const explicitTrailing = local.find(candidate => candidate.index >= quoteEnd
                        && /^\s*\(\s*$/.test(paragraph.slice(quoteEnd, candidate.index))
                        && /^\s*\)/.test(paragraph.slice(candidate.end)));
                    const distance = candidate => candidate.end <= quote.index ? quote.index - candidate.end
                        : candidate.index >= quoteEnd ? candidate.index - quoteEnd : 0;
                    const ref = explicitTrailing || local.reduce((a,b) => distance(b) < distance(a) ? b : a);
                    const verses = data.get(ref.key).verses.filter(v=>!ref.verses || ref.verses.includes(v.number));
                    const original = normalize((data.get(ref.key).kind === 'document' ? data.get(ref.key).paragraphs : verses).map(v=>v.text).join(' '));
                    const quoted = normalize(quote[1]);
                    let position = original.indexOf(quoted), matched = false;
                    while (position !== -1) {
                        const before = original[position-1] || '', after = original[position+quoted.length] || '';
                        if (!(/[\p{L}\p{N}]/u.test(before) && /^[\p{L}\p{N}]/u.test(quoted)) && !(/[\p{L}\p{N}]/u.test(after) && /[\p{L}\p{N}]$/u.test(quoted))) { matched = true; break; }
                        position = original.indexOf(quoted,position+1);
                    }
                    if (!matched) throw new Error('scripture-quotation-mismatch');
                }
                offset += paragraph.length + 2;
            }
            return { ok: true, answer: text, references: refs, version: catalog.version };
        } catch (error) {
            return { ok: false, answer: 'I could not confirm the scripture reference or wording. Please open the official Gospel Library to check the passage, or ask about one specific chapter or verse.', reason: error.message, references: [], version: catalog.version };
        }
    }
    async function lookupRequest(question) {
        try {
            const request = String(question).trim(), refs = references(request);
            if (refs.length !== 1) return null;
            const ref = refs[0];
            const before = request.slice(0,ref.index).trim(), after = request.slice(ref.end).trim();
            const courtesy = '(?:please\\s+)?(?:(?:can|could|would)\\s+you\\s+)?(?:please\\s+)?';
            const command = new RegExp('^'+courtesy+'(?:read|quote|show(?:\\s+me)?|give\\s+me|provide(?:\\s+me)?)(?:\\s+(?:the\\s+)?(?:text|words)(?:\\s+of)?)?$','i');
            const modifiers = /^(?:(?:[,\s]*(?:exactly|verbatim|word for word|for me|please)))*[?.!]*$/i;
            const asksWords = /^what\s+does$/i.test(before) && /^say(?:\s+(?:exactly|for me))?[?.!]*$/i.test(after);
            if (!asksWords && !((!before || command.test(before)) && modifiers.test(after))) return null;
            const candidate = ref.text, data = await chapter(ref.key);
            const rows = data.kind === 'document' ? data.paragraphs : data.verses.filter(v=>!ref.verses || ref.verses.includes(v.number));
            return { answer: candidate+'\n\n'+rows.map(v=>v.text).join('\n\n'), sources:[{text:candidate,url:ref.url}], verifiedGrounding:true, scriptureLibraryVersion:catalog.version, sourceIntegrityPassed:true, sourceIntegrityStatus:'local-scripture-library' };
        } catch (_) { return null; }
    }
    async function evidenceRequest(question) {
        const refs = references(question);
        if (!refs.length) return [];
        if (refs.length > 3) throw new Error('scripture-evidence-range-too-large');
        let characters = 0;
        const evidence = await Promise.all(refs.map(async ref => {
            const data = await chapter(ref.key);
            const surrounding = ref.verses ? new Set(ref.verses.flatMap(number=>[number-2,number-1,number,number+1,number+2]).filter(number=>number>=1 && number<=data.verses.length)) : null;
            const rows = data.kind === 'document' ? data.paragraphs : data.verses.filter(v=>!surrounding || surrounding.has(v.number));
            const book = catalog.books.find(book=>ref.key.startsWith(book.key+'/'));
            const title = surrounding ? book.name+' '+ref.key.split('/').pop()+':'+rows.map(v=>v.number).join(',') : ref.text;
            const url = surrounding ? base+ref.key+'?lang=eng&id='+rows.map(v=>'p'+v.number).join(',')+'#p'+rows[0].number : ref.url;
            const content = rows.map(v=>v.text).join('\n');
            // Keep complete verses and documents; never truncate a proposition.
            characters += content.length;
            if (characters > 18000) throw new Error('scripture-evidence-range-too-large');
            return { title, text:title, url, requestedReference:ref.text, host:'www.churchofjesuschrist.org', content,
                sourceClass:'canonical-scripture', localCanonical:true, scriptureLibraryVersion:catalog.version };
        }));
        return evidence;
    }
    function linkify(element) {
        if (!element || !element.ownerDocument) return;
        const doc = element.ownerDocument, walker = doc.createTreeWalker(element, 4), nodes = [];
        while (walker.nextNode()) if (!walker.currentNode.parentElement.closest('a,button,script,style')) nodes.push(walker.currentNode);
        for (const node of nodes) {
            const refs = references(node.textContent); if (!refs.length) continue;
            const fragment = doc.createDocumentFragment(); let start = 0;
            for (let i=0;i<refs.length;i++) {
                const ref=refs[i]; if (ref.index < start) continue;
                fragment.appendChild(doc.createTextNode(node.textContent.slice(start,ref.index)));
                const group=refs.filter(r=>r.index===ref.index);
                group.forEach((item,index)=>{ if(index) fragment.appendChild(doc.createTextNode(', ')); const a=doc.createElement('a');a.href=item.url;a.textContent=group.length===1 ? ref.text : catalog.books.find(b=>item.key.startsWith(b.key+'/')).name+' '+item.key.split('/').pop();fragment.appendChild(a); });
                start=ref.end;
            }
            fragment.appendChild(doc.createTextNode(node.textContent.slice(start)));node.replaceWith(fragment);
        }
    }
    return Object.freeze({ references, fromURL, chapter, checkAnswer, selection, lookupRequest, evidenceRequest, linkify, version: catalog.version });
});

const chapters={"pgp/js-h/1":"{\n  \"title\": \"Joseph Smith\u2014History 1\",\n  \"source_url\": \"https://www.churchofjesuschrist.org/study/scriptures/pgp/js-h/1?lang=eng\",\n  \"verses\": [\n    {\n      \"number\": 1,\n      \"text\": \"Owing to the many reports which have been put in circulation by evil-disposed and designing persons, in relation to the rise and progress of The Church of Jesus Christ of Latter-day Saints, all of which have been designed by the authors thereof to militate against its character as a Church and its progress in the world\u2014I have been induced to write this history, to disabuse the public mind, and put all inquirers after truth in possession of the facts, as they have transpired, in relation both to myself and the Church, so far as I have such facts in my possession.\"\n    },\n    {\n      \"number\": 2,\n      \"text\": \"In this history I shall present the various events in relation to this Church, in truth and righteousness, as they have transpired, or as they at present exist, being now [1838] the eighth year since the organization of the said Church.\"\n    },\n    {\n      \"number\": 3,\n      \"text\": \"I was born in the year of our Lord one thousand eight hundred and five, on the twenty-third day of December, in the town of Sharon, Windsor county, State of Vermont. \u2026 My father, Joseph Smith, Sen., left the State of Vermont, and moved to Palmyra, Ontario (now Wayne) county, in the State of New York, when I was in my tenth year, or thereabouts. In about four years after my father\u2019s arrival in Palmyra, he moved with his family into Manchester in the same county of Ontario\u2014\"\n    },\n    {\n      \"number\": 4,\n      \"text\": \"His family consisting of eleven souls, namely, my father, Joseph Smith; my mother, Lucy Smith (whose name, previous to her marriage, was Mack, daughter of Solomon Mack); my brothers, Alvin (who died November 19th, 1823, in the 26th year of his age), Hyrum, myself, Samuel Harrison, William, Don Carlos; and my sisters, Sophronia, Catherine, and Lucy.\"\n    },\n    {\n      \"number\": 5,\n      \"text\": \"Some time in the second year after our removal to Manchester, there was in the place where we lived an unusual excitement on the subject of religion. It commenced with the Methodists, but soon became general among all the sects in that region of country. Indeed, the whole district of country seemed affected by it, and great multitudes united themselves to the different religious parties, which created no small stir and division amongst the people, some crying, \u201cLo, here!\u201d and others, \u201cLo, there!\u201d Some were contending for the Methodist faith, some for the Presbyterian, and some for the Baptist.\"\n    },\n    {\n      \"number\": 6,\n      \"text\": \"For, notwithstanding the great love which the converts to these different faiths expressed at the time of their conversion, and the great zeal manifested by the respective clergy, who were active in getting up and promoting this extraordinary scene of religious feeling, in order to have everybody converted, as they were pleased to call it, let them join what sect they pleased; yet when the converts began to file off, some to one party and some to another, it was seen that the seemingly good feelings of both the priests and the converts were more pretended than real; for a scene of great confusion and bad feeling ensued\u2014priest contending against priest, and convert against convert; so that all their good feelings one for another, if they ever had any, were entirely lost in a strife of words and a contest about opinions.\"\n    },\n    {\n      \"number\": 7,\n      \"text\": \"I was at this time in my fifteenth year. My father\u2019s family was proselyted to the Presbyterian faith, and four of them joined that church, namely, my mother, Lucy; my brothers Hyrum and Samuel Harrison; and my sister Sophronia.\"\n    },\n    {\n      \"number\": 8,\n      \"text\": \"During this time of great excitement my mind was called up to serious reflection and great uneasiness; but though my feelings were deep and often poignant, still I kept myself aloof from all these parties, though I attended their several meetings as often as occasion would permit. In process of time my mind became somewhat partial to the Methodist sect, and I felt some desire to be united with them; but so great were the confusion and strife among the different denominations, that it was impossible for a person young as I was, and so unacquainted with men and things, to come to any certain conclusion who was right and who was wrong.\"\n    },\n    {\n      \"number\": 9,\n      \"text\": \"My mind at times was greatly excited, the cry and tumult were so great and incessant. The Presbyterians were most decided against the Baptists and Methodists, and used all the powers of both reason and sophistry to prove their errors, or, at least, to make the people think they were in error. On the other hand, the Baptists and Methodists in their turn were equally zealous in endeavoring to establish their own tenets and disprove all others.\"\n    },\n    {\n      \"number\": 10,\n      \"text\": \"In the midst of this war of words and tumult of opinions, I often said to myself: What is to be done? Who of all these parties are right; or, are they all wrong together? If any one of them be right, which is it, and how shall I know it?\"\n    },\n    {\n      \"number\": 11,\n      \"text\": \"While I was laboring under the extreme difficulties caused by the contests of these parties of religionists, I was one day reading the Epistle of James, first chapter and fifth verse, which reads: If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.\"\n    },\n    {\n      \"number\": 12,\n      \"text\": \"Never did any passage of scripture come with more power to the heart of man than this did at this time to mine. It seemed to enter with great force into every feeling of my heart. I reflected on it again and again, knowing that if any person needed wisdom from God, I did; for how to act I did not know, and unless I could get more wisdom than I then had, I would never know; for the teachers of religion of the different sects understood the same passages of scripture so differently as to destroy all confidence in settling the question by an appeal to the Bible.\"\n    },\n    {\n      \"number\": 13,\n      \"text\": \"At length I came to the conclusion that I must either remain in darkness and confusion, or else I must do as James directs, that is, ask of God. I at length came to the determination to \u201cask of God,\u201d concluding that if he gave wisdom to them that lacked wisdom, and would give liberally, and not upbraid, I might venture.\"\n    },\n    {\n      \"number\": 14,\n      \"text\": \"So, in accordance with this, my determination to ask of God, I retired to the woods to make the attempt. It was on the morning of a beautiful, clear day, early in the spring of eighteen hundred and twenty. It was the first time in my life that I had made such an attempt, for amidst all my anxieties I had never as yet made the attempt to pray vocally.\"\n    },\n    {\n      \"number\": 15,\n      \"text\": \"After I had retired to the place where I had previously designed to go, having looked around me, and finding myself alone, I kneeled down and began to offer up the desires of my heart to God. I had scarcely done so, when immediately I was seized upon by some power which entirely overcame me, and had such an astonishing influence over me as to bind my tongue so that I could not speak. Thick darkness gathered around me, and it seemed to me for a time as if I were doomed to sudden destruction.\"\n    },\n    {\n      \"number\": 16,\n      \"text\": \"But, exerting all my powers to call upon God to deliver me out of the power of this enemy which had seized upon me, and at the very moment when I was ready to sink into despair and abandon myself to destruction\u2014not to an imaginary ruin, but to the power of some actual being from the unseen world, who had such marvelous power as I had never before felt in any being\u2014just at this moment of great alarm, I saw a pillar of light exactly over my head, above the brightness of the sun, which descended gradually until it fell upon me.\"\n    },\n    {\n      \"number\": 17,\n      \"text\": \"It no sooner appeared than I found myself delivered from the enemy which held me bound. When the light rested upon me I saw two Personages, whose brightness and glory defy all description, standing above me in the air. One of them spake unto me, calling me by name and said, pointing to the other\u2014This is My Beloved Son. Hear Him!\"\n    },\n    {\n      \"number\": 18,\n      \"text\": \"My object in going to inquire of the Lord was to know which of all the sects was right, that I might know which to join. No sooner, therefore, did I get possession of myself, so as to be able to speak, than I asked the Personages who stood above me in the light, which of all the sects was right (for at this time it had never entered into my heart that all were wrong)\u2014and which I should join.\"\n    },\n    {\n      \"number\": 19,\n      \"text\": \"I was answered that I must join none of them, for they were all wrong; and the Personage who addressed me said that all their creeds were an abomination in his sight; that those professors were all corrupt; that: \u201cthey draw near to me with their lips, but their hearts are far from me, they teach for doctrines the commandments of men, having a form of godliness, but they deny the power thereof.\u201d\"\n    },\n    {\n      \"number\": 20,\n      \"text\": \"He again forbade me to join with any of them; and many other things did he say unto me, which I cannot write at this time. When I came to myself again, I found myself lying on my back, looking up into heaven. When the light had departed, I had no strength; but soon recovering in some degree, I went home. And as I leaned up to the fireplace, mother inquired what the matter was. I replied, \u201cNever mind, all is well\u2014I am well enough off.\u201d I then said to my mother, \u201cI have learned for myself that Presbyterianism is not true.\u201d It seems as though the adversary was aware, at a very early period of my life, that I was destined to prove a disturber and an annoyer of his kingdom; else why should the powers of darkness combine against me? Why the opposition and persecution that arose against me, almost in my infancy?\"\n    },\n    {\n      \"number\": 21,\n      \"text\": \"Some few days after I had this vision, I happened to be in company with one of the Methodist preachers, who was very active in the before mentioned religious excitement; and, conversing with him on the subject of religion, I took occasion to give him an account of the vision which I had had. I was greatly surprised at his behavior; he treated my communication not only lightly, but with great contempt, saying it was all of the devil, that there were no such things as visions or revelations in these days; that all such things had ceased with the apostles, and that there would never be any more of them.\"\n    },\n    {\n      \"number\": 22,\n      \"text\": \"I soon found, however, that my telling the story had excited a great deal of prejudice against me among professors of religion, and was the cause of great persecution, which continued to increase; and though I was an obscure boy, only between fourteen and fifteen years of age, and my circumstances in life such as to make a boy of no consequence in the world, yet men of high standing would take notice sufficient to excite the public mind against me, and create a bitter persecution; and this was common among all the sects\u2014all united to persecute me.\"\n    },\n    {\n      \"number\": 23,\n      \"text\": \"It caused me serious reflection then, and often has since, how very strange it was that an obscure boy, of a little over fourteen years of age, and one, too, who was doomed to the necessity of obtaining a scanty maintenance by his daily labor, should be thought a character of sufficient importance to attract the attention of the great ones of the most popular sects of the day, and in a manner to create in them a spirit of the most bitter persecution and reviling. But strange or not, so it was, and it was often the cause of great sorrow to myself.\"\n    },\n    {\n      \"number\": 24,\n      \"text\": \"However, it was nevertheless a fact that I had beheld a vision. I have thought since, that I felt much like Paul, when he made his defense before King Agrippa, and related the account of the vision he had when he saw a light, and heard a voice; but still there were but few who believed him; some said he was dishonest, others said he was mad; and he was ridiculed and reviled. But all this did not destroy the reality of his vision. He had seen a vision, he knew he had, and all the persecution under heaven could not make it otherwise; and though they should persecute him unto death, yet he knew, and would know to his latest breath, that he had both seen a light and heard a voice speaking unto him, and all the world could not make him think or believe otherwise.\"\n    },\n    {\n      \"number\": 25,\n      \"text\": \"So it was with me. I had actually seen a light, and in the midst of that light I saw two Personages, and they did in reality speak to me; and though I was hated and persecuted for saying that I had seen a vision, yet it was true; and while they were persecuting me, reviling me, and speaking all manner of evil against me falsely for so saying, I was led to say in my heart: Why persecute me for telling the truth? I have actually seen a vision; and who am I that I can withstand God, or why does the world think to make me deny what I have actually seen? For I had seen a vision; I knew it, and I knew that God knew it, and I could not deny it, neither dared I do it; at least I knew that by so doing I would offend God, and come under condemnation.\"\n    },\n    {\n      \"number\": 26,\n      \"text\": \"I had now got my mind satisfied so far as the sectarian world was concerned\u2014that it was not my duty to join with any of them, but to continue as I was until further directed. I had found the testimony of James to be true\u2014that a man who lacked wisdom might ask of God, and obtain, and not be upbraided.\"\n    },\n    {\n      \"number\": 27,\n      \"text\": \"I continued to pursue my common vocations in life until the twenty-first of September, one thousand eight hundred and twenty-three, all the time suffering severe persecution at the hands of all classes of men, both religious and irreligious, because I continued to affirm that I had seen a vision.\"\n    },\n    {\n      \"number\": 28,\n      \"text\": \"During the space of time which intervened between the time I had the vision and the year eighteen hundred and twenty-three\u2014having been forbidden to join any of the religious sects of the day, and being of very tender years, and persecuted by those who ought to have been my friends and to have treated me kindly, and if they supposed me to be deluded to have endeavored in a proper and affectionate manner to have reclaimed me\u2014I was left to all kinds of temptations; and, mingling with all kinds of society, I frequently fell into many foolish errors, and displayed the weakness of youth, and the foibles of human nature; which, I am sorry to say, led me into divers temptations, offensive in the sight of God. In making this confession, no one need suppose me guilty of any great or malignant sins. A disposition to commit such was never in my nature. But I was guilty of levity, and sometimes associated with jovial company, etc., not consistent with that character which ought to be maintained by one who was called of God as I had been. But this will not seem very strange to any one who recollects my youth, and is acquainted with my native cheery temperament.\"\n    },\n    {\n      \"number\": 29,\n      \"text\": \"In consequence of these things, I often felt condemned for my weakness and imperfections; when, on the evening of the above-mentioned twenty-first of September, after I had retired to my bed for the night, I betook myself to prayer and supplication to Almighty God for forgiveness of all my sins and follies, and also for a manifestation to me, that I might know of my state and standing before him; for I had full confidence in obtaining a divine manifestation, as I previously had one.\"\n    },\n    {\n      \"number\": 30,\n      \"text\": \"While I was thus in the act of calling upon God, I discovered a light appearing in my room, which continued to increase until the room was lighter than at noonday, when immediately a personage appeared at my bedside, standing in the air, for his feet did not touch the floor.\"\n    },\n    {\n      \"number\": 31,\n      \"text\": \"He had on a loose robe of most exquisite whiteness. It was a whiteness beyond anything earthly I had ever seen; nor do I believe that any earthly thing could be made to appear so exceedingly white and brilliant. His hands were naked, and his arms also, a little above the wrist; so, also, were his feet naked, as were his legs, a little above the ankles. His head and neck were also bare. I could discover that he had no other clothing on but this robe, as it was open, so that I could see into his bosom.\"\n    },\n    {\n      \"number\": 32,\n      \"text\": \"Not only was his robe exceedingly white, but his whole person was glorious beyond description, and his countenance truly like lightning. The room was exceedingly light, but not so very bright as immediately around his person. When I first looked upon him, I was afraid; but the fear soon left me.\"\n    },\n    {\n      \"number\": 33,\n      \"text\": \"He called me by name, and said unto me that he was a messenger sent from the presence of God to me, and that his name was Moroni; that God had a work for me to do; and that my name should be had for good and evil among all nations, kindreds, and tongues, or that it should be both good and evil spoken of among all people.\"\n    },\n    {\n      \"number\": 34,\n      \"text\": \"He said there was a book deposited, written upon gold plates, giving an account of the former inhabitants of this continent, and the source from whence they sprang. He also said that the fulness of the everlasting Gospel was contained in it, as delivered by the Savior to the ancient inhabitants;\"\n    },\n    {\n      \"number\": 35,\n      \"text\": \"Also, that there were two stones in silver bows\u2014and these stones, fastened to a breastplate, constituted what is called the Urim and Thummim\u2014deposited with the plates; and the possession and use of these stones were what constituted \u201cseers\u201d in ancient or former times; and that God had prepared them for the purpose of translating the book.\"\n    },\n    {\n      \"number\": 36,\n      \"text\": \"After telling me these things, he commenced quoting the prophecies of the Old Testament. He first quoted part of the third chapter of Malachi; and he quoted also the fourth or last chapter of the same prophecy, though with a little variation from the way it reads in our Bibles. Instead of quoting the first verse as it reads in our books, he quoted it thus:\"\n    },\n    {\n      \"number\": 37,\n      \"text\": \"For behold, the day cometh that shall burn as an oven, and all the proud, yea, and all that do wickedly shall burn as stubble; for they that come shall burn them, saith the Lord of Hosts, that it shall leave them neither root nor branch.\"\n    },\n    {\n      \"number\": 38,\n      \"text\": \"And again, he quoted the fifth verse thus: Behold, I will reveal unto you the Priesthood, by the hand of Elijah the prophet, before the coming of the great and dreadful day of the Lord.\"\n    },\n    {\n      \"number\": 39,\n      \"text\": \"He also quoted the next verse differently: And he shall plant in the hearts of the children the promises made to the fathers, and the hearts of the children shall turn to their fathers. If it were not so, the whole earth would be utterly wasted at his coming.\"\n    },\n    {\n      \"number\": 40,\n      \"text\": \"In addition to these, he quoted the eleventh chapter of Isaiah, saying that it was about to be fulfilled. He quoted also the third chapter of Acts, twenty-second and twenty-third verses, precisely as they stand in our New Testament. He said that that prophet was Christ; but the day had not yet come when \u201cthey who would not hear his voice should be cut off from among the people,\u201d but soon would come.\"\n    },\n    {\n      \"number\": 41,\n      \"text\": \"He also quoted the second chapter of Joel, from the twenty-eighth verse to the last. He also said that this was not yet fulfilled, but was soon to be. And he further stated that the fulness of the Gentiles was soon to come in. He quoted many other passages of scripture, and offered many explanations which cannot be mentioned here.\"\n    },\n    {\n      \"number\": 42,\n      \"text\": \"Again, he told me, that when I got those plates of which he had spoken\u2014for the time that they should be obtained was not yet fulfilled\u2014I should not show them to any person; neither the breastplate with the Urim and Thummim; only to those to whom I should be commanded to show them; if I did I should be destroyed. While he was conversing with me about the plates, the vision was opened to my mind that I could see the place where the plates were deposited, and that so clearly and distinctly that I knew the place again when I visited it.\"\n    },\n    {\n      \"number\": 43,\n      \"text\": \"After this communication, I saw the light in the room begin to gather immediately around the person of him who had been speaking to me, and it continued to do so until the room was again left dark, except just around him; when, instantly I saw, as it were, a conduit open right up into heaven, and he ascended till he entirely disappeared, and the room was left as it had been before this heavenly light had made its appearance.\"\n    },\n    {\n      \"number\": 44,\n      \"text\": \"I lay musing on the singularity of the scene, and marveling greatly at what had been told to me by this extraordinary messenger; when, in the midst of my meditation, I suddenly discovered that my room was again beginning to get lighted, and in an instant, as it were, the same heavenly messenger was again by my bedside.\"\n    },\n    {\n      \"number\": 45,\n      \"text\": \"He commenced, and again related the very same things which he had done at his first visit, without the least variation; which having done, he informed me of great judgments which were coming upon the earth, with great desolations by famine, sword, and pestilence; and that these grievous judgments would come on the earth in this generation. Having related these things, he again ascended as he had done before.\"\n    },\n    {\n      \"number\": 46,\n      \"text\": \"By this time, so deep were the impressions made on my mind, that sleep had fled from my eyes, and I lay overwhelmed in astonishment at what I had both seen and heard. But what was my surprise when again I beheld the same messenger at my bedside, and heard him rehearse or repeat over again to me the same things as before; and added a caution to me, telling me that Satan would try to tempt me (in consequence of the indigent circumstances of my father\u2019s family), to get the plates for the purpose of getting rich. This he forbade me, saying that I must have no other object in view in getting the plates but to glorify God, and must not be influenced by any other motive than that of building his kingdom; otherwise I could not get them.\"\n    },\n    {\n      \"number\": 47,\n      \"text\": \"After this third visit, he again ascended into heaven as before, and I was again left to ponder on the strangeness of what I had just experienced; when almost immediately after the heavenly messenger had ascended from me for the third time, the cock crowed, and I found that day was approaching, so that our interviews must have occupied the whole of that night.\"\n    },\n    {\n      \"number\": 48,\n      \"text\": \"I shortly after arose from my bed, and, as usual, went to the necessary labors of the day; but, in attempting to work as at other times, I found my strength so exhausted as to render me entirely unable. My father, who was laboring along with me, discovered something to be wrong with me, and told me to go home. I started with the intention of going to the house; but, in attempting to cross the fence out of the field where we were, my strength entirely failed me, and I fell helpless on the ground, and for a time was quite unconscious of anything.\"\n    },\n    {\n      \"number\": 49,\n      \"text\": \"The first thing that I can recollect was a voice speaking unto me, calling me by name. I looked up, and beheld the same messenger standing over my head, surrounded by light as before. He then again related unto me all that he had related to me the previous night, and commanded me to go to my father and tell him of the vision and commandments which I had received.\"\n    },\n    {\n      \"number\": 50,\n      \"text\": \"I obeyed; I returned to my father in the field, and rehearsed the whole matter to him. He replied to me that it was of God, and told me to go and do as commanded by the messenger. I left the field, and went to the place where the messenger had told me the plates were deposited; and owing to the distinctness of the vision which I had had concerning it, I knew the place the instant that I arrived there.\"\n    },\n    {\n      \"number\": 51,\n      \"text\": \"Convenient to the village of Manchester, Ontario county, New York, stands a hill of considerable size, and the most elevated of any in the neighborhood. On the west side of this hill, not far from the top, under a stone of considerable size, lay the plates, deposited in a stone box. This stone was thick and rounding in the middle on the upper side, and thinner towards the edges, so that the middle part of it was visible above the ground, but the edge all around was covered with earth.\"\n    },\n    {\n      \"number\": 52,\n      \"text\": \"Having removed the earth, I obtained a lever, which I got fixed under the edge of the stone, and with a little exertion raised it up. I looked in, and there indeed did I behold the plates, the Urim and Thummim, and the breastplate, as stated by the messenger. The box in which they lay was formed by laying stones together in some kind of cement. In the bottom of the box were laid two stones crossways of the box, and on these stones lay the plates and the other things with them.\"\n    },\n    {\n      \"number\": 53,\n      \"text\": \"I made an attempt to take them out, but was forbidden by the messenger, and was again informed that the time for bringing them forth had not yet arrived, neither would it, until four years from that time; but he told me that I should come to that place precisely in one year from that time, and that he would there meet with me, and that I should continue to do so until the time should come for obtaining the plates.\"\n    },\n    {\n      \"number\": 54,\n      \"text\": \"Accordingly, as I had been commanded, I went at the end of each year, and at each time I found the same messenger there, and received instruction and intelligence from him at each of our interviews, respecting what the Lord was going to do, and how and in what manner his kingdom was to be conducted in the last days.\"\n    },\n    {\n      \"number\": 55,\n      \"text\": \"As my father\u2019s worldly circumstances were very limited, we were under the necessity of laboring with our hands, hiring out by day\u2019s work and otherwise, as we could get opportunity. Sometimes we were at home, and sometimes abroad, and by continuous labor were enabled to get a comfortable maintenance.\"\n    },\n    {\n      \"number\": 56,\n      \"text\": \"In the year 1823 my father\u2019s family met with a great affliction by the death of my eldest brother, Alvin. In the month of October, 1825, I hired with an old gentleman by the name of Josiah Stoal, who lived in Chenango county, State of New York. He had heard something of a silver mine having been opened by the Spaniards in Harmony, Susquehanna county, State of Pennsylvania; and had, previous to my hiring to him, been digging, in order, if possible, to discover the mine. After I went to live with him, he took me, with the rest of his hands, to dig for the silver mine, at which I continued to work for nearly a month, without success in our undertaking, and finally I prevailed with the old gentleman to cease digging after it. Hence arose the very prevalent story of my having been a money-digger.\"\n    },\n    {\n      \"number\": 57,\n      \"text\": \"During the time that I was thus employed, I was put to board with a Mr. Isaac Hale, of that place; it was there I first saw my wife (his daughter), Emma Hale. On the 18th of January, 1827, we were married, while I was yet employed in the service of Mr. Stoal.\"\n    },\n    {\n      \"number\": 58,\n      \"text\": \"Owing to my continuing to assert that I had seen a vision, persecution still followed me, and my wife\u2019s father\u2019s family were very much opposed to our being married. I was, therefore, under the necessity of taking her elsewhere; so we went and were married at the house of Squire Tarbill, in South Bainbridge, Chenango county, New York. Immediately after my marriage, I left Mr. Stoal\u2019s, and went to my father\u2019s, and farmed with him that season.\"\n    },\n    {\n      \"number\": 59,\n      \"text\": \"At length the time arrived for obtaining the plates, the Urim and Thummim, and the breastplate. On the twenty-second day of September, one thousand eight hundred and twenty-seven, having gone as usual at the end of another year to the place where they were deposited, the same heavenly messenger delivered them up to me with this charge: that I should be responsible for them; that if I should let them go carelessly, or through any neglect of mine, I should be cut off; but that if I would use all my endeavors to preserve them, until he, the messenger, should call for them, they should be protected.\"\n    },\n    {\n      \"number\": 60,\n      \"text\": \"I soon found out the reason why I had received such strict charges to keep them safe, and why it was that the messenger had said that when I had done what was required at my hand, he would call for them. For no sooner was it known that I had them, than the most strenuous exertions were used to get them from me. Every stratagem that could be invented was resorted to for that purpose. The persecution became more bitter and severe than before, and multitudes were on the alert continually to get them from me if possible. But by the wisdom of God, they remained safe in my hands, until I had accomplished by them what was required at my hand. When, according to arrangements, the messenger called for them, I delivered them up to him; and he has them in his charge until this day, being the second day of May, one thousand eight hundred and thirty-eight.\"\n    },\n    {\n      \"number\": 61,\n      \"text\": \"The excitement, however, still continued, and rumor with her thousand tongues was all the time employed in circulating falsehoods about my father\u2019s family, and about myself. If I were to relate a thousandth part of them, it would fill up volumes. The persecution, however, became so intolerable that I was under the necessity of leaving Manchester, and going with my wife to Susquehanna county, in the State of Pennsylvania. While preparing to start\u2014being very poor, and the persecution so heavy upon us that there was no probability that we would ever be otherwise\u2014in the midst of our afflictions we found a friend in a gentleman by the name of Martin Harris, who came to us and gave me fifty dollars to assist us on our journey. Mr. Harris was a resident of Palmyra township, Wayne county, in the State of New York, and a farmer of respectability.\"\n    },\n    {\n      \"number\": 62,\n      \"text\": \"By this timely aid was I enabled to reach the place of my destination in Pennsylvania; and immediately after my arrival there I commenced copying the characters off the plates. I copied a considerable number of them, and by means of the Urim and Thummim I translated some of them, which I did between the time I arrived at the house of my wife\u2019s father, in the month of December, and the February following.\"\n    },\n    {\n      \"number\": 63,\n      \"text\": \"Sometime in this month of February, the aforementioned Mr. Martin Harris came to our place, got the characters which I had drawn off the plates, and started with them to the city of New York. For what took place relative to him and the characters, I refer to his own account of the circumstances, as he related them to me after his return, which was as follows:\"\n    },\n    {\n      \"number\": 64,\n      \"text\": \"\u201cI went to the city of New York, and presented the characters which had been translated, with the translation thereof, to Professor Charles Anthon, a gentleman celebrated for his literary attainments. Professor Anthon stated that the translation was correct, more so than any he had before seen translated from the Egyptian. I then showed him those which were not yet translated, and he said that they were Egyptian, Chaldaic, Assyriac, and Arabic; and he said they were true characters. He gave me a certificate, certifying to the people of Palmyra that they were true characters, and that the translation of such of them as had been translated was also correct. I took the certificate and put it into my pocket, and was just leaving the house, when Mr. Anthon called me back, and asked me how the young man found out that there were gold plates in the place where he found them. I answered that an angel of God had revealed it unto him.\"\n    },\n    {\n      \"number\": 65,\n      \"text\": \"\u201cHe then said to me, \u2018Let me see that certificate.\u2019 I accordingly took it out of my pocket and gave it to him, when he took it and tore it to pieces, saying that there was no such thing now as ministering of angels, and that if I would bring the plates to him he would translate them. I informed him that part of the plates were sealed, and that I was forbidden to bring them. He replied, \u2018I cannot read a sealed book.\u2019 I left him and went to Dr. Mitchell, who sanctioned what Professor Anthon had said respecting both the characters and the translation.\u201d\"\n    },\n    {\n      \"number\": 66,\n      \"text\": \"On the 5th day of April, 1829, Oliver Cowdery came to my house, until which time I had never seen him. He stated to me that having been teaching school in the neighborhood where my father resided, and my father being one of those who sent to the school, he went to board for a season at his house, and while there the family related to him the circumstances of my having received the plates, and accordingly he had come to make inquiries of me.\"\n    },\n    {\n      \"number\": 67,\n      \"text\": \"Two days after the arrival of Mr. Cowdery (being the 7th of April) I commenced to translate the Book of Mormon, and he began to write for me.\"\n    },\n    {\n      \"number\": 68,\n      \"text\": \"We still continued the work of translation, when, in the ensuing month (May, 1829), we on a certain day went into the woods to pray and inquire of the Lord respecting baptism for the remission of sins, that we found mentioned in the translation of the plates. While we were thus employed, praying and calling upon the Lord, a messenger from heaven descended in a cloud of light, and having laid his hands upon us, he ordained us, saying:\"\n    },\n    {\n      \"number\": 69,\n      \"text\": \"Upon you my fellow servants, in the name of Messiah, I confer the Priesthood of Aaron, which holds the keys of the ministering of angels, and of the gospel of repentance, and of baptism by immersion for the remission of sins; and this shall never be taken again from the earth until the sons of Levi do offer again an offering unto the Lord in righteousness.\"\n    },\n    {\n      \"number\": 70,\n      \"text\": \"He said this Aaronic Priesthood had not the power of laying on hands for the gift of the Holy Ghost, but that this should be conferred on us hereafter; and he commanded us to go and be baptized, and gave us directions that I should baptize Oliver Cowdery, and that afterwards he should baptize me.\"\n    },\n    {\n      \"number\": 71,\n      \"text\": \"Accordingly we went and were baptized. I baptized him first, and afterwards he baptized me\u2014after which I laid my hands upon his head and ordained him to the Aaronic Priesthood, and afterwards he laid his hands on me and ordained me to the same Priesthood\u2014for so we were commanded.*\"\n    },\n    {\n      \"number\": 72,\n      \"text\": \"The messenger who visited us on this occasion and conferred this Priesthood upon us, said that his name was John, the same that is called John the Baptist in the New Testament, and that he acted under the direction of Peter, James and John, who held the keys of the Priesthood of Melchizedek, which Priesthood, he said, would in due time be conferred on us, and that I should be called the first Elder of the Church, and he (Oliver Cowdery) the second. It was on the fifteenth day of May, 1829, that we were ordained under the hand of this messenger, and baptized.\"\n    },\n    {\n      \"number\": 73,\n      \"text\": \"Immediately on our coming up out of the water after we had been baptized, we experienced great and glorious blessings from our Heavenly Father. No sooner had I baptized Oliver Cowdery, than the Holy Ghost fell upon him, and he stood up and prophesied many things which should shortly come to pass. And again, so soon as I had been baptized by him, I also had the spirit of prophecy, when, standing up, I prophesied concerning the rise of this Church, and many other things connected with the Church, and this generation of the children of men. We were filled with the Holy Ghost, and rejoiced in the God of our salvation.\"\n    },\n    {\n      \"number\": 74,\n      \"text\": \"Our minds being now enlightened, we began to have the scriptures laid open to our understandings, and the true meaning and intention of their more mysterious passages revealed unto us in a manner which we never could attain to previously, nor ever before had thought of. In the meantime we were forced to keep secret the circumstances of having received the Priesthood and our having been baptized, owing to a spirit of persecution which had already manifested itself in the neighborhood.\"\n    },\n    {\n      \"number\": 75,\n      \"text\": \"We had been threatened with being mobbed, from time to time, and this, too, by professors of religion. And their intentions of mobbing us were only counteracted by the influence of my wife\u2019s father\u2019s family (under Divine providence), who had become very friendly to me, and who were opposed to mobs, and were willing that I should be allowed to continue the work of translation without interruption; and therefore offered and promised us protection from all unlawful proceedings, as far as in them lay.\"\n    }\n  ],\n  \"verified_on\": \"2026-09-06\"\n}\n","ot/mal/3":"{\n  \"title\": \"Malachi 3\",\n  \"source_url\": \"https://www.churchofjesuschrist.org/study/scriptures/ot/mal/3?lang=eng\",\n  \"verses\": [\n    {\n      \"number\": 1,\n      \"text\": \"Behold, I will send my messenger, and he shall prepare the way before me: and the Lord, whom ye seek, shall suddenly come to his temple, even the messenger of the covenant, whom ye delight in: behold, he shall come, saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 2,\n      \"text\": \"But who may abide the day of his coming? and who shall stand when he appeareth? for he is like a refiner\u2019s fire, and like fullers\u2019 soap:\"\n    },\n    {\n      \"number\": 3,\n      \"text\": \"And he shall sit as a refiner and purifier of silver: and he shall purify the sons of Levi, and purge them as gold and silver, that they may offer unto the Lord an offering in righteousness.\"\n    },\n    {\n      \"number\": 4,\n      \"text\": \"Then shall the offering of Judah and Jerusalem be pleasant unto the Lord, as in the days of old, and as in former years.\"\n    },\n    {\n      \"number\": 5,\n      \"text\": \"And I will come near to you to judgment; and I will be a swift witness against the sorcerers, and against the adulterers, and against false swearers, and against those that oppress the hireling in his wages, the widow, and the fatherless, and that turn aside the stranger from his right, and fear not me, saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 6,\n      \"text\": \"For I am the Lord, I change not; therefore ye sons of Jacob are not consumed.\"\n    },\n    {\n      \"number\": 7,\n      \"text\": \"\u00b6 Even from the days of your fathers ye are gone away from mine ordinances, and have not kept them. Return unto me, and I will return unto you, saith the Lord of hosts. But ye said, Wherein shall we return?\"\n    },\n    {\n      \"number\": 8,\n      \"text\": \"\u00b6 Will a man rob God? Yet ye have robbed me. But ye say, Wherein have we robbed thee? In tithes and offerings.\"\n    },\n    {\n      \"number\": 9,\n      \"text\": \"Ye are cursed with a curse: for ye have robbed me, even this whole nation.\"\n    },\n    {\n      \"number\": 10,\n      \"text\": \"Bring ye all the tithes into the storehouse, that there may be meat in mine house, and prove me now herewith, saith the Lord of hosts, if I will not open you the windows of heaven, and pour you out a blessing, that there shall not be room enough to receive it.\"\n    },\n    {\n      \"number\": 11,\n      \"text\": \"And I will rebuke the devourer for your sakes, and he shall not destroy the fruits of your ground; neither shall your vine cast her fruit before the time in the field, saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 12,\n      \"text\": \"And all nations shall call you blessed: for ye shall be a delightsome land, saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 13,\n      \"text\": \"\u00b6 Your words have been stout against me, saith the Lord. Yet ye say, What have we spoken so much against thee?\"\n    },\n    {\n      \"number\": 14,\n      \"text\": \"Ye have said, It is vain to serve God: and what profit is it that we have kept his ordinance, and that we have walked mournfully before the Lord of hosts?\"\n    },\n    {\n      \"number\": 15,\n      \"text\": \"And now we call the proud happy; yea, they that work wickedness are set up; yea, they that tempt God are even delivered.\"\n    },\n    {\n      \"number\": 16,\n      \"text\": \"\u00b6 Then they that feared the Lord spake often one to another: and the Lord hearkened, and heard it, and a book of remembrance was written before him for them that feared the Lord, and that thought upon his name.\"\n    },\n    {\n      \"number\": 17,\n      \"text\": \"And they shall be mine, saith the Lord of hosts, in that day when I make up my jewels; and I will spare them, as a man spareth his own son that serveth him.\"\n    },\n    {\n      \"number\": 18,\n      \"text\": \"Then shall ye return, and discern between the righteous and the wicked, between him that serveth God and him that serveth him not.\"\n    }\n  ],\n  \"verified_on\": \"2026-09-06\"\n}\n","ot/mal/1":"{\n  \"title\": \"Malachi 1\",\n  \"source_url\": \"https://www.churchofjesuschrist.org/study/scriptures/ot/mal/1?lang=eng\",\n  \"verses\": [\n    {\n      \"number\": 1,\n      \"text\": \"The burden of the word of the Lord to Israel by Malachi.\"\n    },\n    {\n      \"number\": 2,\n      \"text\": \"I have loved you, saith the Lord. Yet ye say, Wherein hast thou loved us? Was not Esau Jacob\u2019s brother? saith the Lord: yet I loved Jacob,\"\n    },\n    {\n      \"number\": 3,\n      \"text\": \"And I hated Esau, and laid his mountains and his heritage waste for the dragons of the wilderness.\"\n    },\n    {\n      \"number\": 4,\n      \"text\": \"Whereas Edom saith, We are impoverished, but we will return and build the desolate places; thus saith the Lord of hosts, They shall build, but I will throw down; and they shall call them, The border of wickedness, and, The people against whom the Lord hath indignation for ever.\"\n    },\n    {\n      \"number\": 5,\n      \"text\": \"And your eyes shall see, and ye shall say, The Lord will be magnified from the border of Israel.\"\n    },\n    {\n      \"number\": 6,\n      \"text\": \"\u00b6 A son honoureth his father, and a servant his master: if then I be a father, where is mine honour? and if I be a master, where is my fear? saith the Lord of hosts unto you, O priests, that despise my name. And ye say, Wherein have we despised thy name?\"\n    },\n    {\n      \"number\": 7,\n      \"text\": \"Ye offer polluted bread upon mine altar; and ye say, Wherein have we polluted thee? In that ye say, The table of the Lord is contemptible.\"\n    },\n    {\n      \"number\": 8,\n      \"text\": \"And if ye offer the blind for sacrifice, is it not evil? and if ye offer the lame and sick, is it not evil? offer it now unto thy governor; will he be pleased with thee, or accept thy person? saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 9,\n      \"text\": \"And now, I pray you, beseech God that he will be gracious unto us: this hath been by your means: will he regard your persons? saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 10,\n      \"text\": \"Who is there even among you that would shut the doors for nought? neither do ye kindle fire on mine altar for nought. I have no pleasure in you, saith the Lord of hosts, neither will I accept an offering at your hand.\"\n    },\n    {\n      \"number\": 11,\n      \"text\": \"For from the rising of the sun even unto the going down of the same my name shall be great among the Gentiles; and in every place incense shall be offered unto my name, and a pure offering: for my name shall be great among the heathen, saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 12,\n      \"text\": \"\u00b6 But ye have profaned it, in that ye say, The table of the Lord is polluted; and the fruit thereof, even his meat, is contemptible.\"\n    },\n    {\n      \"number\": 13,\n      \"text\": \"Ye said also, Behold, what a weariness is it! and ye have snuffed at it, saith the Lord of hosts; and ye brought that which was torn, and the lame, and the sick; thus ye brought an offering: should I accept this of your hand? saith the Lord.\"\n    },\n    {\n      \"number\": 14,\n      \"text\": \"But cursed be the deceiver, which hath in his flock a male, and voweth, and sacrificeth unto the Lord a corrupt thing: for I am a great King, saith the Lord of hosts, and my name is dreadful among the heathen.\"\n    }\n  ],\n  \"verified_on\": \"2026-09-09\"\n}\n","ot/mal/2":"{\n  \"title\": \"Malachi 2\",\n  \"source_url\": \"https://www.churchofjesuschrist.org/study/scriptures/ot/mal/2?lang=eng\",\n  \"verses\": [\n    {\n      \"number\": 1,\n      \"text\": \"And now, O ye priests, this commandment is for you.\"\n    },\n    {\n      \"number\": 2,\n      \"text\": \"If ye will not hear, and if ye will not lay it to heart, to give glory unto my name, saith the Lord of hosts, I will even send a curse upon you, and I will curse your blessings: yea, I have cursed them already, because ye do not lay it to heart.\"\n    },\n    {\n      \"number\": 3,\n      \"text\": \"Behold, I will corrupt your seed, and spread dung upon your faces, even the dung of your solemn feasts; and one shall take you away with it.\"\n    },\n    {\n      \"number\": 4,\n      \"text\": \"And ye shall know that I have sent this commandment unto you, that my covenant might be with Levi, saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 5,\n      \"text\": \"My covenant was with him of life and peace; and I gave them to him for the fear wherewith he feared me, and was afraid before my name.\"\n    },\n    {\n      \"number\": 6,\n      \"text\": \"The law of truth was in his mouth, and iniquity was not found in his lips: he walked with me in peace and equity, and did turn many away from iniquity.\"\n    },\n    {\n      \"number\": 7,\n      \"text\": \"For the priest\u2019s lips should keep knowledge, and they should seek the law at his mouth: for he is the messenger of the Lord of hosts.\"\n    },\n    {\n      \"number\": 8,\n      \"text\": \"But ye are departed out of the way; ye have caused many to stumble at the law; ye have corrupted the covenant of Levi, saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 9,\n      \"text\": \"Therefore have I also made you contemptible and base before all the people, according as ye have not kept my ways, but have been partial in the law.\"\n    },\n    {\n      \"number\": 10,\n      \"text\": \"Have we not all one father? hath not one God created us? why do we deal treacherously every man against his brother, by profaning the covenant of our fathers?\"\n    },\n    {\n      \"number\": 11,\n      \"text\": \"\u00b6 Judah hath dealt treacherously, and an abomination is committed in Israel and in Jerusalem; for Judah hath profaned the holiness of the Lord which he loved, and hath married the daughter of a strange god.\"\n    },\n    {\n      \"number\": 12,\n      \"text\": \"The Lord will cut off the man that doeth this, the master and the scholar, out of the tabernacles of Jacob, and him that offereth an offering unto the Lord of hosts.\"\n    },\n    {\n      \"number\": 13,\n      \"text\": \"And this have ye done again, covering the altar of the Lord with tears, with weeping, and with crying out, insomuch that he regardeth not the offering any more, or receiveth it with good will at your hand.\"\n    },\n    {\n      \"number\": 14,\n      \"text\": \"\u00b6 Yet ye say, Wherefore? Because the Lord hath been witness between thee and the wife of thy youth, against whom thou hast dealt treacherously: yet is she thy companion, and the wife of thy covenant.\"\n    },\n    {\n      \"number\": 15,\n      \"text\": \"And did not he make one? Yet had he the residue of the spirit. And wherefore one? That he might seek a godly seed. Therefore take heed to your spirit, and let none deal treacherously against the wife of his youth.\"\n    },\n    {\n      \"number\": 16,\n      \"text\": \"For the Lord, the God of Israel, saith that he hateth putting away: for one covereth violence with his garment, saith the Lord of hosts: therefore take heed to your spirit, that ye deal not treacherously.\"\n    },\n    {\n      \"number\": 17,\n      \"text\": \"\u00b6 Ye have wearied the Lord with your words. Yet ye say, Wherein have we wearied him? When ye say, Every one that doeth evil is good in the sight of the Lord, and he delighteth in them; or, Where is the God of judgment?\"\n    }\n  ],\n  \"verified_on\": \"2026-09-09\"\n}\n","ot/mal/4":"{\n  \"title\": \"Malachi 4\",\n  \"source_url\": \"https://www.churchofjesuschrist.org/study/scriptures/ot/mal/4?lang=eng\",\n  \"verses\": [\n    {\n      \"number\": 1,\n      \"text\": \"For, behold, the day cometh, that shall burn as an oven; and all the proud, yea, and all that do wickedly, shall be stubble: and the day that cometh shall burn them up, saith the Lord of hosts, that it shall leave them neither root nor branch.\"\n    },\n    {\n      \"number\": 2,\n      \"text\": \"\u00b6 But unto you that fear my name shall the Sun of righteousness arise with healing in his wings; and ye shall go forth, and grow up as calves of the stall.\"\n    },\n    {\n      \"number\": 3,\n      \"text\": \"And ye shall tread down the wicked; for they shall be ashes under the soles of your feet in the day that I shall do this, saith the Lord of hosts.\"\n    },\n    {\n      \"number\": 4,\n      \"text\": \"\u00b6 Remember ye the law of Moses my servant, which I commanded unto him in Horeb for all Israel, with the statutes and judgments.\"\n    },\n    {\n      \"number\": 5,\n      \"text\": \"\u00b6 Behold, I will send you Elijah the prophet before the coming of the great and dreadful day of the Lord:\"\n    },\n    {\n      \"number\": 6,\n      \"text\": \"And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers, lest I come and smite the earth with a curse.\"\n    }\n  ],\n  \"verified_on\": \"2026-09-06\"\n}\n","dc-testament/dc/128":"{\n  \"title\": \"Doctrine and Covenants 128\",\n  \"source_url\": \"https://www.churchofjesuschrist.org/study/scriptures/dc-testament/dc/128?lang=eng\",\n  \"verses\": [\n    {\n      \"number\": 1,\n      \"text\": \"As I stated to you in my letter before I left my place, that I would write to you from time to time and give you information in relation to many subjects, I now resume the subject of the baptism for the dead, as that subject seems to occupy my mind, and press itself upon my feelings the strongest, since I have been pursued by my enemies.\"\n    },\n    {\n      \"number\": 2,\n      \"text\": \"I wrote a few words of revelation to you concerning a recorder. I have had a few additional views in relation to this matter, which I now certify. That is, it was declared in my former letter that there should be a recorder, who should be eye-witness, and also to hear with his ears, that he might make a record of a truth before the Lord.\"\n    },\n    {\n      \"number\": 3,\n      \"text\": \"Now, in relation to this matter, it would be very difficult for one recorder to be present at all times, and to do all the business. To obviate this difficulty, there can be a recorder appointed in each ward of the city, who is well qualified for taking accurate minutes; and let him be very particular and precise in taking the whole proceedings, certifying in his record that he saw with his eyes, and heard with his ears, giving the date, and names, and so forth, and the history of the whole transaction; naming also some three individuals that are present, if there be any present, who can at any time when called upon certify to the same, that in the mouth of two or three witnesses every word may be established.\"\n    },\n    {\n      \"number\": 4,\n      \"text\": \"Then, let there be a general recorder, to whom these other records can be handed, being attended with certificates over their own signatures, certifying that the record they have made is true. Then the general church recorder can enter the record on the general church book, with the certificates and all the attending witnesses, with his own statement that he verily believes the above statement and records to be true, from his knowledge of the general character and appointment of those men by the church. And when this is done on the general church book, the record shall be just as holy, and shall answer the ordinance just the same as if he had seen with his eyes and heard with his ears, and made a record of the same on the general church book.\"\n    },\n    {\n      \"number\": 5,\n      \"text\": \"You may think this order of things to be very particular; but let me tell you that it is only to answer the will of God, by conforming to the ordinance and preparation that the Lord ordained and prepared before the foundation of the world, for the salvation of the dead who should die without a knowledge of the gospel.\"\n    },\n    {\n      \"number\": 6,\n      \"text\": \"And further, I want you to remember that John the Revelator was contemplating this very subject in relation to the dead, when he declared, as you will find recorded in Revelation 20:12\u2014And I saw the dead, small and great, stand before God; and the books were opened; and another book was opened, which is the book of life; and the dead were judged out of those things which were written in the books, according to their works.\"\n    },\n    {\n      \"number\": 7,\n      \"text\": \"You will discover in this quotation that the books were opened; and another book was opened, which was the book of life; but the dead were judged out of those things which were written in the books, according to their works; consequently, the books spoken of must be the books which contained the record of their works, and refer to the records which are kept on the earth. And the book which was the book of life is the record which is kept in heaven; the principle agreeing precisely with the doctrine which is commanded you in the revelation contained in the letter which I wrote to you previous to my leaving my place\u2014that in all your recordings it may be recorded in heaven.\"\n    },\n    {\n      \"number\": 8,\n      \"text\": \"Now, the nature of this ordinance consists in the power of the priesthood, by the revelation of Jesus Christ, wherein it is granted that whatsoever you bind on earth shall be bound in heaven, and whatsoever you loose on earth shall be loosed in heaven. Or, in other words, taking a different view of the translation, whatsoever you record on earth shall be recorded in heaven, and whatsoever you do not record on earth shall not be recorded in heaven; for out of the books shall your dead be judged, according to their own works, whether they themselves have attended to the ordinances in their own propria persona, or by the means of their own agents, according to the ordinance which God has prepared for their salvation from before the foundation of the world, according to the records which they have kept concerning their dead.\"\n    },\n    {\n      \"number\": 9,\n      \"text\": \"It may seem to some to be a very bold doctrine that we talk of\u2014a power which records or binds on earth and binds in heaven. Nevertheless, in all ages of the world, whenever the Lord has given a dispensation of the priesthood to any man by actual revelation, or any set of men, this power has always been given. Hence, whatsoever those men did in authority, in the name of the Lord, and did it truly and faithfully, and kept a proper and faithful record of the same, it became a law on earth and in heaven, and could not be annulled, according to the decrees of the great Jehovah. This is a faithful saying. Who can hear it?\"\n    },\n    {\n      \"number\": 10,\n      \"text\": \"And again, for the precedent, Matthew 16:18, 19: And I say also unto thee, That thou art Peter, and upon this rock I will build my church; and the gates of hell shall not prevail against it. And I will give unto thee the keys of the kingdom of heaven: and whatsoever thou shalt bind on earth shall be bound in heaven; and whatsoever thou shalt loose on earth shall be loosed in heaven.\"\n    },\n    {\n      \"number\": 11,\n      \"text\": \"Now the great and grand secret of the whole matter, and the summum bonum of the whole subject that is lying before us, consists in obtaining the powers of the Holy Priesthood. For him to whom these keys are given there is no difficulty in obtaining a knowledge of facts in relation to the salvation of the children of men, both as well for the dead as for the living.\"\n    },\n    {\n      \"number\": 12,\n      \"text\": \"Herein is glory and honor, and immortality and eternal life\u2014The ordinance of baptism by water, to be immersed therein in order to answer to the likeness of the dead, that one principle might accord with the other; to be immersed in the water and come forth out of the water is in the likeness of the resurrection of the dead in coming forth out of their graves; hence, this ordinance was instituted to form a relationship with the ordinance of baptism for the dead, being in likeness of the dead.\"\n    },\n    {\n      \"number\": 13,\n      \"text\": \"Consequently, the baptismal font was instituted as a similitude of the grave, and was commanded to be in a place underneath where the living are wont to assemble, to show forth the living and the dead, and that all things may have their likeness, and that they may accord one with another\u2014that which is earthly conforming to that which is heavenly, as Paul hath declared, 1 Corinthians 15:46, 47, and 48:\"\n    },\n    {\n      \"number\": 14,\n      \"text\": \"Howbeit that was not first which is spiritual, but that which is natural; and afterward that which is spiritual. The first man is of the earth, earthy; the second man is the Lord from heaven. As is the earthy, such are they also that are earthy; and as is the heavenly, such are they also that are heavenly. And as are the records on the earth in relation to your dead, which are truly made out, so also are the records in heaven. This, therefore, is the sealing and binding power, and, in one sense of the word, the keys of the kingdom, which consist in the key of knowledge.\"\n    },\n    {\n      \"number\": 15,\n      \"text\": \"And now, my dearly beloved brethren and sisters, let me assure you that these are principles in relation to the dead and the living that cannot be lightly passed over, as pertaining to our salvation. For their salvation is necessary and essential to our salvation, as Paul says concerning the fathers\u2014that they without us cannot be made perfect\u2014neither can we without our dead be made perfect.\"\n    },\n    {\n      \"number\": 16,\n      \"text\": \"And now, in relation to the baptism for the dead, I will give you another quotation of Paul, 1 Corinthians 15:29: Else what shall they do which are baptized for the dead, if the dead rise not at all? Why are they then baptized for the dead?\"\n    },\n    {\n      \"number\": 17,\n      \"text\": \"And again, in connection with this quotation I will give you a quotation from one of the prophets, who had his eye fixed on the restoration of the priesthood, the glories to be revealed in the last days, and in an especial manner this most glorious of all subjects belonging to the everlasting gospel, namely, the baptism for the dead; for Malachi says, last chapter, verses 5th and 6th: Behold, I will send you Elijah the prophet before the coming of the great and dreadful day of the Lord: And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers, lest I come and smite the earth with a curse.\"\n    },\n    {\n      \"number\": 18,\n      \"text\": \"I might have rendered a plainer translation to this, but it is sufficiently plain to suit my purpose as it stands. It is sufficient to know, in this case, that the earth will be smitten with a curse unless there is a welding link of some kind or other between the fathers and the children, upon some subject or other\u2014and behold what is that subject? It is the baptism for the dead. For we without them cannot be made perfect; neither can they without us be made perfect. Neither can they nor we be made perfect without those who have died in the gospel also; for it is necessary in the ushering in of the dispensation of the fulness of times, which dispensation is now beginning to usher in, that a whole and complete and perfect union, and welding together of dispensations, and keys, and powers, and glories should take place, and be revealed from the days of Adam even to the present time. And not only this, but those things which never have been revealed from the foundation of the world, but have been kept hid from the wise and prudent, shall be revealed unto babes and sucklings in this, the dispensation of the fulness of times.\"\n    },\n    {\n      \"number\": 19,\n      \"text\": \"Now, what do we hear in the gospel which we have received? A voice of gladness! A voice of mercy from heaven; and a voice of truth out of the earth; glad tidings for the dead; a voice of gladness for the living and the dead; glad tidings of great joy. How beautiful upon the mountains are the feet of those that bring glad tidings of good things, and that say unto Zion: Behold, thy God reigneth! As the dews of Carmel, so shall the knowledge of God descend upon them!\"\n    },\n    {\n      \"number\": 20,\n      \"text\": \"And again, what do we hear? Glad tidings from Cumorah! Moroni, an angel from heaven, declaring the fulfilment of the prophets\u2014the book to be revealed. A voice of the Lord in the wilderness of Fayette, Seneca county, declaring the three witnesses to bear record of the book! The voice of Michael on the banks of the Susquehanna, detecting the devil when he appeared as an angel of light! The voice of Peter, James, and John in the wilderness between Harmony, Susquehanna county, and Colesville, Broome county, on the Susquehanna river, declaring themselves as possessing the keys of the kingdom, and of the dispensation of the fulness of times!\"\n    },\n    {\n      \"number\": 21,\n      \"text\": \"And again, the voice of God in the chamber of old Father Whitmer, in Fayette, Seneca county, and at sundry times, and in divers places through all the travels and tribulations of this Church of Jesus Christ of Latter-day Saints! And the voice of Michael, the archangel; the voice of Gabriel, and of Raphael, and of divers angels, from Michael or Adam down to the present time, all declaring their dispensation, their rights, their keys, their honors, their majesty and glory, and the power of their priesthood; giving line upon line, precept upon precept; here a little, and there a little; giving us consolation by holding forth that which is to come, confirming our hope!\"\n    },\n    {\n      \"number\": 22,\n      \"text\": \"Brethren, shall we not go on in so great a cause? Go forward and not backward. Courage, brethren; and on, on to the victory! Let your hearts rejoice, and be exceedingly glad. Let the earth break forth into singing. Let the dead speak forth anthems of eternal praise to the King Immanuel, who hath ordained, before the world was, that which would enable us to redeem them out of their prison; for the prisoners shall go free.\"\n    },\n    {\n      \"number\": 23,\n      \"text\": \"Let the mountains shout for joy, and all ye valleys cry aloud; and all ye seas and dry lands tell the wonders of your Eternal King! And ye rivers, and brooks, and rills, flow down with gladness. Let the woods and all the trees of the field praise the Lord; and ye solid rocks weep for joy! And let the sun, moon, and the morning stars sing together, and let all the sons of God shout for joy! And let the eternal creations declare his name forever and ever! And again I say, how glorious is the voice we hear from heaven, proclaiming in our ears, glory, and salvation, and honor, and immortality, and eternal life; kingdoms, principalities, and powers!\"\n    },\n    {\n      \"number\": 24,\n      \"text\": \"Behold, the great day of the Lord is at hand; and who can abide the day of his coming, and who can stand when he appeareth? For he is like a refiner\u2019s fire, and like fuller\u2019s soap; and he shall sit as a refiner and purifier of silver, and he shall purify the sons of Levi, and purge them as gold and silver, that they may offer unto the Lord an offering in righteousness. Let us, therefore, as a church and a people, and as Latter-day Saints, offer unto the Lord an offering in righteousness; and let us present in his holy temple, when it is finished, a book containing the records of our dead, which shall be worthy of all acceptation.\"\n    },\n    {\n      \"number\": 25,\n      \"text\": \"Brethren, I have many things to say to you on the subject; but shall now close for the present, and continue the subject another time. I am, as ever, your humble servant and never deviating friend,\"\n    }\n  ],\n  \"verified_on\": \"2026-09-06\"\n}\n","dc-testament/dc/2":"{\n  \"title\": \"Doctrine and Covenants 2\",\n  \"source_url\": \"https://www.churchofjesuschrist.org/study/scriptures/dc-testament/dc/2?lang=eng\",\n  \"verses\": [\n    {\n      \"number\": 1,\n      \"text\": \"Behold, I will reveal unto you the Priesthood, by the hand of Elijah the prophet, before the coming of the great and dreadful day of the Lord.\"\n    },\n    {\n      \"number\": 2,\n      \"text\": \"And he shall plant in the hearts of the children the promises made to the fathers, and the hearts of the children shall turn to their fathers.\"\n    },\n    {\n      \"number\": 3,\n      \"text\": \"If it were not so, the whole earth would be utterly wasted at his coming.\"\n    }\n  ],\n  \"verified_on\": \"2026-09-09\"\n}\n","dc-testament/dc/110":"{\n  \"title\": \"Doctrine and Covenants 110\",\n  \"source_url\": \"https://www.churchofjesuschrist.org/study/scriptures/dc-testament/dc/110?lang=eng\",\n  \"verses\": [\n    {\n      \"number\": 1,\n      \"text\": \"The veil was taken from our minds, and the eyes of our understanding were opened.\"\n    },\n    {\n      \"number\": 2,\n      \"text\": \"We saw the Lord standing upon the breastwork of the pulpit, before us; and under his feet was a paved work of pure gold, in color like amber.\"\n    },\n    {\n      \"number\": 3,\n      \"text\": \"His eyes were as a flame of fire; the hair of his head was white like the pure snow; his countenance shone above the brightness of the sun; and his voice was as the sound of the rushing of great waters, even the voice of Jehovah, saying:\"\n    },\n    {\n      \"number\": 4,\n      \"text\": \"I am the first and the last; I am he who liveth, I am he who was slain; I am your advocate with the Father.\"\n    },\n    {\n      \"number\": 5,\n      \"text\": \"Behold, your sins are forgiven you; you are clean before me; therefore, lift up your heads and rejoice.\"\n    },\n    {\n      \"number\": 6,\n      \"text\": \"Let the hearts of your brethren rejoice, and let the hearts of all my people rejoice, who have, with their might, built this house to my name.\"\n    },\n    {\n      \"number\": 7,\n      \"text\": \"For behold, I have accepted this house, and my name shall be here; and I will manifest myself to my people in mercy in this house.\"\n    },\n    {\n      \"number\": 8,\n      \"text\": \"Yea, I will appear unto my servants, and speak unto them with mine own voice, if my people will keep my commandments, and do not pollute this holy house.\"\n    },\n    {\n      \"number\": 9,\n      \"text\": \"Yea the hearts of thousands and tens of thousands shall greatly rejoice in consequence of the blessings which shall be poured out, and the endowment with which my servants have been endowed in this house.\"\n    },\n    {\n      \"number\": 10,\n      \"text\": \"And the fame of this house shall spread to foreign lands; and this is the beginning of the blessing which shall be poured out upon the heads of my people. Even so. Amen.\"\n    },\n    {\n      \"number\": 11,\n      \"text\": \"After this vision closed, the heavens were again opened unto us; and Moses appeared before us, and committed unto us the keys of the gathering of Israel from the four parts of the earth, and the leading of the ten tribes from the land of the north.\"\n    },\n    {\n      \"number\": 12,\n      \"text\": \"After this, Elias appeared, and committed the dispensation of the gospel of Abraham, saying that in us and our seed all generations after us should be blessed.\"\n    },\n    {\n      \"number\": 13,\n      \"text\": \"After this vision had closed, another great and glorious vision burst upon us; for Elijah the prophet, who was taken to heaven without tasting death, stood before us, and said:\"\n    },\n    {\n      \"number\": 14,\n      \"text\": \"Behold, the time has fully come, which was spoken of by the mouth of Malachi\u2014testifying that he [Elijah] should be sent, before the great and dreadful day of the Lord come\u2014\"\n    },\n    {\n      \"number\": 15,\n      \"text\": \"To turn the hearts of the fathers to the children, and the children to the fathers, lest the whole earth be smitten with a curse\u2014\"\n    },\n    {\n      \"number\": 16,\n      \"text\": \"Therefore, the keys of this dispensation are committed into your hands; and by this ye may know that the great and dreadful day of the Lord is near, even at the doors.\"\n    }\n  ],\n  \"verified_on\": \"2026-09-06\"\n}\n"};
const catalog={"schema":1,"edition":"Official Church English standard works; KJV Bible","books":[{"key":"ot/gen","chapters":50,"name":"Genesis","aliases":["gen"]},{"key":"ot/ex","chapters":40,"name":"Exodus","aliases":["ex"]},{"key":"ot/lev","chapters":27,"name":"Leviticus","aliases":["lev"]},{"key":"ot/num","chapters":36,"name":"Numbers","aliases":["num"]},{"key":"ot/deut","chapters":34,"name":"Deuteronomy","aliases":["deut"]},{"key":"ot/josh","chapters":24,"name":"Joshua","aliases":["josh"]},{"key":"ot/judg","chapters":21,"name":"Judges","aliases":["judg"]},{"key":"ot/ruth","chapters":4,"name":"Ruth","aliases":["ruth"]},{"key":"ot/1-sam","chapters":31,"name":"1\u00a0Samuel","aliases":["1 sam"]},{"key":"ot/2-sam","chapters":24,"name":"2\u00a0Samuel","aliases":["2 sam"]},{"key":"ot/1-kgs","chapters":22,"name":"1\u00a0Kings","aliases":["1 kgs"]},{"key":"ot/2-kgs","chapters":25,"name":"2\u00a0Kings","aliases":["2 kgs"]},{"key":"ot/1-chr","chapters":29,"name":"1\u00a0Chronicles","aliases":["1 chr"]},{"key":"ot/2-chr","chapters":36,"name":"2\u00a0Chronicles","aliases":["2 chr"]},{"key":"ot/ezra","chapters":10,"name":"Ezra","aliases":["ezra"]},{"key":"ot/neh","chapters":13,"name":"Nehemiah","aliases":["neh"]},{"key":"ot/esth","chapters":10,"name":"Esther","aliases":["esth"]},{"key":"ot/job","chapters":42,"name":"Job","aliases":["job"]},{"key":"ot/ps","chapters":150,"name":"Psalm","aliases":["ps","Psalm"]},{"key":"ot/prov","chapters":31,"name":"Proverbs","aliases":["prov"]},{"key":"ot/eccl","chapters":12,"name":"Ecclesiastes","aliases":["eccl"]},{"key":"ot/song","chapters":8,"name":"Song of Solomon","aliases":["song","Song of Solomon","Song of Songs"]},{"key":"ot/isa","chapters":66,"name":"Isaiah","aliases":["isa"]},{"key":"ot/jer","chapters":52,"name":"Jeremiah","aliases":["jer"]},{"key":"ot/lam","chapters":5,"name":"Lamentations","aliases":["lam"]},{"key":"ot/ezek","chapters":48,"name":"Ezekiel","aliases":["ezek"]},{"key":"ot/dan","chapters":12,"name":"Daniel","aliases":["dan"]},{"key":"ot/hosea","chapters":14,"name":"Hosea","aliases":["hosea"]},{"key":"ot/joel","chapters":3,"name":"Joel","aliases":["joel"]},{"key":"ot/amos","chapters":9,"name":"Amos","aliases":["amos"]},{"key":"ot/obad","chapters":1,"name":"Obadiah","aliases":["obad"]},{"key":"ot/jonah","chapters":4,"name":"Jonah","aliases":["jonah"]},{"key":"ot/micah","chapters":7,"name":"Micah","aliases":["micah"]},{"key":"ot/nahum","chapters":3,"name":"Nahum","aliases":["nahum"]},{"key":"ot/hab","chapters":3,"name":"Habakkuk","aliases":["hab"]},{"key":"ot/zeph","chapters":3,"name":"Zephaniah","aliases":["zeph"]},{"key":"ot/hag","chapters":2,"name":"Haggai","aliases":["hag"]},{"key":"ot/zech","chapters":14,"name":"Zechariah","aliases":["zech"]},{"key":"ot/mal","chapters":4,"name":"Malachi","aliases":["mal"]},{"key":"nt/matt","chapters":28,"name":"Matthew","aliases":["matt"]},{"key":"nt/mark","chapters":16,"name":"Mark","aliases":["mark"]},{"key":"nt/luke","chapters":24,"name":"Luke","aliases":["luke"]},{"key":"nt/john","chapters":21,"name":"John","aliases":["john"]},{"key":"nt/acts","chapters":28,"name":"Acts","aliases":["acts"]},{"key":"nt/rom","chapters":16,"name":"Romans","aliases":["rom"]},{"key":"nt/1-cor","chapters":16,"name":"1\u00a0Corinthians","aliases":["1 cor"]},{"key":"nt/2-cor","chapters":13,"name":"2\u00a0Corinthians","aliases":["2 cor"]},{"key":"nt/gal","chapters":6,"name":"Galatians","aliases":["gal"]},{"key":"nt/eph","chapters":6,"name":"Ephesians","aliases":["eph"]},{"key":"nt/philip","chapters":4,"name":"Philippians","aliases":["philip"]},{"key":"nt/col","chapters":4,"name":"Colossians","aliases":["col"]},{"key":"nt/1-thes","chapters":5,"name":"1\u00a0Thessalonians","aliases":["1 thes"]},{"key":"nt/2-thes","chapters":3,"name":"2\u00a0Thessalonians","aliases":["2 thes"]},{"key":"nt/1-tim","chapters":6,"name":"1\u00a0Timothy","aliases":["1 tim"]},{"key":"nt/2-tim","chapters":4,"name":"2\u00a0Timothy","aliases":["2 tim"]},{"key":"nt/titus","chapters":3,"name":"Titus","aliases":["titus"]},{"key":"nt/philem","chapters":1,"name":"Philemon","aliases":["philem"]},{"key":"nt/heb","chapters":13,"name":"Hebrews","aliases":["heb"]},{"key":"nt/james","chapters":5,"name":"James","aliases":["james"]},{"key":"nt/1-pet","chapters":5,"name":"1\u00a0Peter","aliases":["1 pet"]},{"key":"nt/2-pet","chapters":3,"name":"2\u00a0Peter","aliases":["2 pet"]},{"key":"nt/1-jn","chapters":5,"name":"1\u00a0John","aliases":["1 jn"]},{"key":"nt/2-jn","chapters":1,"name":"2\u00a0John","aliases":["2 jn"]},{"key":"nt/3-jn","chapters":1,"name":"3\u00a0John","aliases":["3 jn"]},{"key":"nt/jude","chapters":1,"name":"Jude","aliases":["jude"]},{"key":"nt/rev","chapters":22,"name":"Revelation","aliases":["rev"]},{"key":"bofm/1-ne","chapters":22,"name":"1\u00a0Nephi","aliases":["1 ne"]},{"key":"bofm/2-ne","chapters":33,"name":"2\u00a0Nephi","aliases":["2 ne"]},{"key":"bofm/3-ne","chapters":30,"name":"3\u00a0Nephi","aliases":["3 ne"]},{"key":"bofm/4-ne","chapters":1,"name":"4\u00a0Nephi","aliases":["4 ne"]},{"key":"bofm/jacob","chapters":7,"name":"Jacob","aliases":["jacob"]},{"key":"bofm/enos","chapters":1,"name":"Enos","aliases":["enos"]},{"key":"bofm/jarom","chapters":1,"name":"Jarom","aliases":["jarom"]},{"key":"bofm/omni","chapters":1,"name":"Omni","aliases":["omni"]},{"key":"bofm/w-of-m","chapters":1,"name":"Words of Mormon","aliases":["w of m"]},{"key":"bofm/mosiah","chapters":29,"name":"Mosiah","aliases":["mosiah"]},{"key":"bofm/alma","chapters":63,"name":"Alma","aliases":["alma"]},{"key":"bofm/hel","chapters":16,"name":"Helaman","aliases":["hel"]},{"key":"bofm/morm","chapters":9,"name":"Mormon","aliases":["morm"]},{"key":"bofm/ether","chapters":15,"name":"Ether","aliases":["ether"]},{"key":"bofm/moro","chapters":10,"name":"Moroni","aliases":["moro"]},{"key":"dc-testament/dc","chapters":138,"name":"Doctrine and Covenants","aliases":["dc","D&C","Doctrine & Covenants","DC"]},{"key":"pgp/moses","chapters":8,"name":"Moses","aliases":["moses"]},{"key":"pgp/abr","chapters":5,"name":"Abraham","aliases":["abr"]},{"key":"pgp/js-m","chapters":1,"name":"Joseph Smith\u2014Matthew","aliases":["js m","JS-M","Joseph Smith-Matthew","Joseph Smith Matthew"]},{"key":"pgp/js-h","chapters":1,"name":"Joseph Smith\u2014History","aliases":["js h","JS-H","Joseph Smith-History","Joseph Smith History"]},{"key":"pgp/a-of-f","chapters":1,"name":"Articles of Faith","aliases":["a of f","A of F"]},{"key":"dc-testament/od","chapters":2,"name":"Official Declaration","aliases":["Official Declarations","OD"]}],"chapters":{"pgp/js-h/1":{"verse_count":75,"sha256":"00c4a42b0600697cd6d22af08dbd40f02ba6dd6e6f2ff3f5ab9a93be92235748"},"ot/mal/3":{"verse_count":18,"sha256":"79c63156e8e4e248cb31798c9e6c6275d0ec6aaabf07f5d7339fb426e07c4d76"},"ot/mal/1":{"verse_count":14,"sha256":"72a9a3b2fca88a63cee142e2e1ec40ee7c449da5e93fed178e85751fb1416a07"},"ot/mal/2":{"verse_count":17,"sha256":"13bf1c4a97e978b20100be4ff5bd94955af807c0449b25ca360687c8a183b830"},"ot/mal/4":{"verse_count":6,"sha256":"7e840e8bac11bcfc25e91feda9da466cba898c3ca2838b0e1866bd92d1ab3c54"},"dc-testament/dc/128":{"verse_count":25,"sha256":"cc486edd901a0f1a423ebe83d11405419062ab715aeac8fd063933c8b957d169"},"dc-testament/dc/2":{"verse_count":3,"sha256":"1e6b7af25695da9b35983d594824c5e99e40c7a087f4c9f6679e89c92027b8b3"},"dc-testament/dc/110":{"verse_count":16,"sha256":"194385acae4fabc402414019f34f580b4e833ea7b7dee71d4f94dc539ab1a8d7"}},"version":"e0dae6d44420dc5a9837"};
const fetcher=async url=>{const m=/^\/scripture-data\/(.+)\.json$/.exec(url);
const raw=m&&chapters[m[1]];
return raw ? new Response(raw,{status:200,headers:{'Content-Type':'application/json'}}) : new Response('',{status:404});};
const load=()=>{const instance=module.exports(catalog,fetcher);window.cfmScriptureLibrary=instance;return window.cfmScriptureReady=Promise.resolve(instance);};
window.cfmLoadScriptureLibrary=load;load();
})();
/* Verified, same-page scripture reading. Scripture text comes only from local source-checked JSON. */
(function (root) {
    'use strict';
    const hosts = new Set(['www.churchofjesuschrist.org', 'churchofjesuschrist.org']);
    function identify(value) {
        let url;
        try { url = new URL(value); } catch (_) { return null; }
        if (url.protocol !== 'https:' || !hosts.has(url.hostname) || url.port) return null;
        const match = url.pathname.match(/^\/study\/scriptures\/(ot|nt|bofm|dc-testament|pgp)\/([a-z0-9-]+)\/(\d+)(?:\.(\d+(?:-\d+)?))?\/?$/);
        if (!match || Number(match[3]) < 1) return null;
        return { url, key: match.slice(1, 4).join('/'), chapter: Number(match[3]), suffix: match[4] || null };
    }
    function parseSelection(value) {
        if (!value || !/^(?:p?\d+(?:-p?\d+)?)(?:\s*,\s*p?\d+(?:-p?\d+)?)*$/.test(value)) return null;
        const result = new Set();
        for (const part of value.split(',')) {
            const ends = part.trim().replace(/p/g, '').split('-').map(Number);
            const first = ends[0], last = ends.length === 2 ? ends[1] : first;
            if (first < 1 || last < first || last > 1000) return null;
            for (let n = first; n <= last; n++) result.add(n);
        }
        return Array.from(result).sort((a, b) => a - b);
    }
    function normalizeDisplayLabel(value) {
        // Artwork detail buttons use reader-friendly wording such as
        // "John 10:11 to 16"; normalize that wording before comparing it
        // with the exact verse range encoded in the trusted source URL.
        return String(value || '').replace(/\b(?:to|through)\b/gi, '-');
    }
    function reference(href, label) {
        const found = identify(href);
        if (!found) return null;
        const id = found.url.searchParams.get('id');
        const hash = found.url.hash.slice(1);
        let selection = null, invalid = false;
        if (id !== null) { selection = parseSelection(id); invalid = !selection; }
        else if (/^p\d/.test(hash)) { selection = parseSelection(hash); invalid = !selection; }
        else {
            // Infer only a single complete verse citation for this chapter, never prose containing several references.
            const match = (label || '').trim().match(/^[1-4]?\s*[A-Za-z][A-Za-z .&’'-]*\s+(\d+):([\d,\s\-–]+)$/);
            if (match && Number(match[1]) === found.chapter) {
                selection = parseSelection(match[2].trim().replace(/–/g, '-'));
                invalid = !selection;
            }
        }
        if (!selection && !invalid && found.suffix) { selection = parseSelection(found.suffix); invalid = !selection; }
        return { ...found, selection, invalid };
    }
    function selectionLabel(numbers) {
        const parts = [];
        for (let i = 0; i < numbers.length; i++) {
            const first = numbers[i];
            while (i + 1 < numbers.length && numbers[i + 1] === numbers[i] + 1) i++;
            parts.push(first === numbers[i] ? String(first) : first + '–' + numbers[i]);
        }
        return parts.join(', ');
    }
    function validate(data, expected) {
        if (data && data.kind === 'document') {
            const documentSource = identify(data.source_url);
            if (!documentSource || documentSource.key !== expected.key || !Array.isArray(data.paragraphs) || !data.paragraphs.length) throw new Error('Invalid scripture document');
            return data;
        }
        if (!data || typeof data.title !== 'string' || !data.title.trim() || data.title.length > 120 ||
            typeof data.verified_on !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.verified_on) ||
            !Array.isArray(data.verses) || !data.verses.length || data.verses.length > 1000) throw new Error('Invalid scripture data');
        const source = identify(data.source_url);
        if (!source || source.key !== expected.key || source.url.searchParams.get('lang') !== 'eng') throw new Error('Scripture source mismatch');
        let previous = 0;
        for (const verse of data.verses) {
            if (!verse || !Number.isInteger(verse.number) || verse.number <= previous || verse.number > 1000 ||
                typeof verse.text !== 'string' || !verse.text.trim() || verse.text.length > 20000) throw new Error('Invalid verse data');
            previous = verse.number;
        }
        return data;
    }
    function selectVerses(data, selection) {
        if (!selection) return data.verses;
        const verses = selection.map(number => data.verses.find(verse => verse.number === number));
        if (verses.some(verse => !verse)) throw new Error('Requested verse unavailable');
        return verses;
    }
    const api = { identify, parseSelection, reference, validate, selectVerses };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (!root.document || !root.HTMLDialogElement || root.document.getElementById('cfm-scripture-reader')) return;
    const document = root.document;
    const dialog = document.createElement('dialog');
    dialog.id = 'cfm-scripture-reader';
    dialog.className = 'fc-scripture-reader';
    dialog.setAttribute('aria-labelledby', 'cfm-scripture-title');
    dialog.innerHTML = '<div class="fc-scripture-shell"><header class="fc-scripture-header"><div><p class="fc-scripture-eyebrow">Scripture study</p><h2 id="cfm-scripture-title">Scripture</h2><p class="fc-scripture-context"></p></div><button type="button" class="fc-scripture-x" aria-label="Close scripture" autofocus>×</button></header><div class="fc-scripture-body" tabindex="0" aria-label="Scripture passage"><p class="fc-scripture-status" role="status" aria-live="polite"></p><div class="fc-scripture-verses"></div></div><footer class="fc-scripture-footer"><a class="fc-scripture-source" data-scripture-source hidden href="https://www.churchofjesuschrist.org/study/scriptures?lang=eng" target="_blank" rel="noopener noreferrer">Open in Gospel Library <span aria-hidden="true">↗</span><span class="fc-scripture-sr"> (opens in a new tab)</span></a><button type="button" class="fc-scripture-close" data-fc-pill-role="close">Close</button></footer></div>';
    document.body.appendChild(dialog);
    const title = dialog.querySelector('#cfm-scripture-title');
    const context = dialog.querySelector('.fc-scripture-context');
    const body = dialog.querySelector('.fc-scripture-body');
    const status = dialog.querySelector('.fc-scripture-status');
    const passage = dialog.querySelector('.fc-scripture-verses');
    const source = dialog.querySelector('.fc-scripture-source');
    const close = dialog.querySelector('.fc-scripture-x');
    const footerClose = dialog.querySelector('.fc-scripture-close');
    const retry = document.createElement('button');
    retry.type = 'button'; retry.className = 'fc-scripture-close'; retry.dataset.fcPillRole = 'ask'; retry.textContent = 'Try again'; retry.hidden = true;
    dialog.querySelector('.fc-scripture-footer').insertBefore(retry, footerClose);
    const cache = new Map();
    let generation = 0, returnFocus = null, previouslyLocked = false, activeRef = null;
    retry.addEventListener('click', () => {
        if (!root.cfmScriptureLibrary && root.cfmLoadScriptureLibrary) root.cfmLoadScriptureLibrary();
        if (activeRef && returnFocus) open(activeRef, returnFocus);
    });
    function getChapter(ref) {
        if (!cache.has(ref.key)) {
            const request = root.cfmScriptureReady.then(library => {
                library.fromURL(ref.url.href);
                return library.chapter(ref.key);
            })
                .then(data => validate(data, ref));
            cache.set(ref.key, request);
            request.catch(() => { if (cache.get(ref.key) === request) cache.delete(ref.key); });
        }
        return cache.get(ref.key);
    }
    async function open(ref, trigger) {
        activeRef = ref; retry.hidden = true; source.hidden = true;
        const current = ++generation;
        returnFocus = trigger;
        title.textContent = (trigger.textContent || '').trim().slice(0, 120) || 'Scripture';
        context.textContent = 'Reading from the scriptures';
        source.href = ref.url.href;
        passage.replaceChildren();
        status.textContent = 'Loading scripture…';
        body.setAttribute('aria-busy', 'true');
        if (!dialog.open) {
            previouslyLocked = document.body.classList.contains('fc-scripture-open');
            dialog.showModal();
            document.body.classList.add('fc-scripture-open');
        }
        body.scrollTop = 0;
        close.focus({ preventScroll: true });
        try {
            if (ref.invalid) throw new Error('Unrecognized verse selection');
            const library = await root.cfmScriptureReady;
            const labels = library.references(normalizeDisplayLabel((trigger.textContent || '').trim()));
            if (labels.length && labels.some(label => label.key !== ref.key || (label.verses && ref.selection && label.verses.join() !== ref.selection.join()))) throw new Error('Scripture label mismatch');
            const data = await getChapter(ref);
            const documentAnchor = data.kind === 'document' ? library.fromURL(ref.url.href).paragraph : null;
            const selected = data.kind === 'document' ? data.paragraphs : selectVerses(data, ref.selection);
            if (generation !== current || !dialog.open) return;
            title.textContent = data.title + (ref.selection && data.kind !== 'document' ? ':' + selectionLabel(ref.selection) : '');
            context.textContent = data.kind === 'document' ? 'Complete document, including source introduction and accompanying text' : ref.selection ? (selected.length === 1 ? 'Selected verse' : selected.length + ' selected verses') : 'Complete chapter';
            const fragment = document.createDocumentFragment();
            for (const verse of selected) {
                const paragraph = document.createElement('p');
                paragraph.className = 'fc-scripture-verse';
                if (data.kind === 'document') paragraph.dataset.sourceParagraph = verse.id;
                const number = document.createElement('span');
                number.className = 'fc-scripture-number';
                number.textContent = String(verse.number);
                if (data.kind !== 'document') paragraph.appendChild(number);
                paragraph.appendChild(document.createTextNode(' ' + verse.text));
                fragment.appendChild(paragraph);
            }
            passage.replaceChildren(fragment);
            if (documentAnchor) passage.querySelector('[data-source-paragraph="'+documentAnchor+'"]')?.scrollIntoView({block:'center'});
            status.textContent = '';
            body.removeAttribute('aria-busy');
        } catch (error) {
            if (generation !== current || !dialog.open) return;
            context.textContent = 'Read at the original source';
            source.hidden = false;
            const invalid = /invalid|selection|numbered verses|mismatch/i.test(error.message);
            status.textContent = invalid ? 'This reference could not be verified. Please check the chapter and verse at the original source.' : 'The scripture could not load right now. Try again, or use “Open in Gospel Library” to read it on the Church website.';
            retry.hidden = invalid;
            body.removeAttribute('aria-busy');
        }
    }
    close.addEventListener('click', () => dialog.close());
    footerClose.addEventListener('click', () => dialog.close());
    let outsidePointer = false;
    dialog.addEventListener('pointerdown', event => { outsidePointer = event.target === dialog; });
    dialog.addEventListener('click', event => { if (event.target === dialog && outsidePointer) dialog.close(); outsidePointer = false; });
    dialog.addEventListener('cancel', event => { event.stopPropagation(); });
    dialog.addEventListener('close', () => {
        generation++;
        if (!previouslyLocked) document.body.classList.remove('fc-scripture-open');
        if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
        returnFocus = null;
    });
    document.getElementById('weekly-reader').addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const trigger = event.target && event.target.closest ? event.target.closest('a[href]') : null;
        if (!trigger || trigger.hasAttribute('download') || trigger.hasAttribute('data-scripture-source')) return;
        const ref = reference(trigger.href, trigger.textContent);
        if (!ref) return;
        event.preventDefault();
        open(ref, trigger);
    });
})(typeof window !== 'undefined' ? window : globalThis);

(() => {
 const details=document.getElementById('lesson-contents');
 const summary=details?.querySelector('summary');
 if(!summary) return;
 const focusMenu=()=>{
  if(location.hash!=='#lesson-menu-start')return;
  details.open=true;
  summary.focus({preventScroll:true});
 };
 // On a same-fragment activation there is no hashchange event.
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest('a[href="#lesson-menu-start"]');
  if(!link) return;
  if(location.hash==='#lesson-menu-start'){
   event.preventDefault();
   document.getElementById('lesson-menu-start')?.scrollIntoView();
   focusMenu();
  }
 });
 window.addEventListener('hashchange',focusMenu);
 if(location.hash==='#lesson-menu-start')requestAnimationFrame(focusMenu);
})();


(() => {
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const smooth=x=>x*x*x*(x*(x*6-15)+10);
 for(const story of document.querySelectorAll('#weekly-reader details.fc-tangible')){
 const summary=story.querySelector('summary'), track=story.querySelector('.fc-tangible-track');
 const paper=track.querySelector('.fc-tangible-leaf'), close=track.querySelector('.cfm-roll-close');
 const axle=summary.querySelector('.fc-rod-moving');
 let p=0,target=0,wantsOpen=false,tick=0,size=1,content=0,own=false;
 const set=(name,val)=>story.style.setProperty('--'+name,val.toFixed(3)+'px');
 const updateSize=()=>{
  size=Math.min(1,Math.max(.44,summary.getBoundingClientRect().width/580));
  if(story.open) content=paper.getBoundingClientRect().height;
 };
 function paint(){
  const r=Math.sqrt(13*13+(1-p)*(39*39-13*13))*size;
  const short=19*size, shown=short+(Math.max(content,short)-short)*p;
  set('rotor-head',27*size);set('r-top',14*size);set('r-bottom',r);
  set('rotor-top',27*size);set('paper-start',23*size);set('closed-dock',121*size);
  set('rotor-bottom',23*size+shown+r-.85*size);
  set('reveal',shown);set('tail',Math.max(r*2, r+27*size)+4*size);
 }
 function setNative(value){own=true;story.open=value;queueMicrotask(()=>own=false)}
 function setInert(value){track.inert=value;}
 let follow=null, returnFocus=false;
 function stopFollow(){
  follow=null;document.documentElement.classList.remove('fc-rewind-following');
  window.removeEventListener('wheel',stopFollow);
  window.removeEventListener('touchstart',stopFollow);
 }
 function nudge(f){
  if(!follow)return;
  const targetY=follow.start+(follow.end-follow.start)*smooth(f);
  const shift=axle.getBoundingClientRect().top-targetY;
  if(Math.abs(shift)>.6)window.scrollTo({top:window.scrollY+shift,behavior:'instant'});
 }
 function finish(){
  p=target;
  if(!target){setNative(false);content=0;setInert(true);}
  else setInert(false);
  paint();
  stopFollow();
  if(!target&&returnFocus)summary.focus({preventScroll:true});
  returnFocus=false;
 }
 function animate(goal){
  if(goal){stopFollow();returnFocus=false;}
  wantsOpen=!!goal;target=goal;
  cancelAnimationFrame(tick);
  if(goal&&!story.open)setNative(true);
  updateSize();setInert(true);
  if(reduce.matches||Math.abs(p-goal)<.001){finish();return;}
  const from=p,start=performance.now(),duration=(goal?1300:1400)*Math.max(.36,Math.abs(goal-from));
  const frame=now=>{
   const f=Math.min(1,Math.max(0,(now-start)/duration));
   p=from+(goal-from)*smooth(f);paint();
   nudge(f);
   if(f<1)tick=requestAnimationFrame(frame);else finish();
  };
  paint();tick=requestAnimationFrame(frame);
 }
 summary.addEventListener('click',event=>{event.preventDefault();animate(wantsOpen?0:1);});
 if(close)close.addEventListener('click',()=>{
  returnFocus=true;
  const nav=document.querySelector('.nav')?.getBoundingClientRect().bottom||0;
  const head=summary.getBoundingClientRect();
  const start=axle.getBoundingClientRect().top;
  if(!reduce.matches && (head.top<nav+8 || head.top>window.innerHeight-85)){
   // No preliminary jump to the summary. Start following the actual moving
   // rod from its current screen position, and travel with it as it rewinds.
   follow={start,end:Math.max(nav+120,Math.min(start-115,window.innerHeight*.52))};
   document.documentElement.classList.add('fc-rewind-following');
   window.addEventListener('wheel',stopFollow,{passive:true,once:true});
   window.addEventListener('touchstart',stopFollow,{passive:true,once:true});
  }
  animate(0);
 });
 // Existing story jumps use details.open. Respond without changing their
 // destination, page scrolling, or focus behavior.
 const obs=new MutationObserver(()=>{
  if(own)return;
  if(story.open&&!wantsOpen)animate(1);
  if(!story.open&&wantsOpen){cancelAnimationFrame(tick);wantsOpen=false;target=0;finish();}
 });
 obs.observe(story,{attributeFilter:['open']});
 const resize=new ResizeObserver(()=>{updateSize();paint();});
 resize.observe(summary);resize.observe(paper);
 story.classList.add('fc-scroll-ready');updateSize();paint();
 if(story.open){wantsOpen=true;target=1;finish();}else setInert(true);
 if(story.id==='temple-story-scroll'||story.id==='tithing-story-scroll'){
  function arrive(){
   if(location.hash!=='#'+story.id)return;
   if(!wantsOpen)animate(1);
   summary.focus({preventScroll:true});
  }
  addEventListener('hashchange',arrive);
  document.addEventListener('click',event=>{
   if(!event.defaultPrevented&&event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&
      event.target.closest('a[href="#'+story.id+'"]')&&location.hash==='#'+story.id){
    requestAnimationFrame(arrive);
   }
  });
  if(location.hash==='#'+story.id)requestAnimationFrame(arrive);
 }
 }
})();



(() => {
 const detail=document.querySelector('#weekly-reader details.fc-child-story');if(!detail)return;
 const summary=detail.querySelector('summary'), pane=detail.querySelector('.fc-child-leaf-window'),
   paper=pane.querySelector('.fc-child-leaf'), close=paper.querySelector('.fc-child-close');
 const family=detail.closest('#wr-children'), chapter=detail.closest('.fx-family-lead');
 if(typeof detail.animate!=='function'||!family||!chapter)return;
 // Only content below this story moves. Keep the artwork and title in place.
 const tail=[...family.children].slice([...family.children].indexOf(chapter)+1);
 const closing=family.nextElementSibling;
 if(closing?.matches('.fx-week-close'))tail.push(closing);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let target=detail.open, active=null, serial=0, followFrame=0, follow=false;
 const disableFollow=()=>{
  follow=false;cancelAnimationFrame(followFrame);
  window.removeEventListener('wheel',disableFollow);
  window.removeEventListener('touchstart',disableFollow);
 };
 const clearAnimations=()=>{
  if(!active)return;
  active.all.forEach(a=>a.cancel());
  active=null;
 };
 function finish(show,focus){
  disableFollow();
  detail.open=show;
  pane.inert=!show;
  clearAnimations();
  document.documentElement.classList.remove('fc-child-rewinding');
  if(!show&&focus)summary.focus({preventScroll:true});
 }
 function toggle(show){
  target=show;const id=++serial;
  const hidden=active?active.from+(active.to-active.from)*(active.clip.effect.getComputedTiming().progress||0):detail.open?0:Infinity;
  disableFollow();clearAnimations();
  const y=scrollY, nav=document.querySelector('.nav')?.getBoundingClientRect().bottom||0;
  const endY=Math.max(0,Math.min(y,y+summary.getBoundingClientRect().top-nav-23));
  const travel=!show&&y-endY>2;
  document.documentElement.classList.add('fc-child-rewinding');
  detail.open=true;pane.inert=true;
  // The wrapper is the only extra block in the open state. Read its
  // size once rather than repeatedly toggling/reflowing the disclosure.
  const delta=pane.getBoundingClientRect().height;
  const from=Math.min(delta,hidden),to=show?0:delta;
  if(reduced.matches||delta<1||Math.abs(to-from)<2){
   if(travel)window.scrollTo({top:endY,behavior:'instant'});
   finish(show,!show);return;
  }
  const duration=(show?620:960)*Math.max(.34,Math.abs(to-from)/Math.max(1,delta));
  const opts={duration,easing:show?'cubic-bezier(.27,.33,.22,1)':'cubic-bezier(.33,.02,.28,.98)',fill:'both'};
  const clip=detail.animate([{clipPath:'inset(0px -6px '+from+'px -6px)'},{clipPath:'inset(0px -6px '+to+'px -6px)'}],opts);
  const moves=tail.map(el=>el.animate([{transform:'translate3d(0,'+(-from)+'px,0)'},{transform:'translate3d(0,'+(-to)+'px,0)'}],opts));
  active={from,to,clip,all:[clip,...moves]};
  if(travel){
   follow=true;
   window.addEventListener('wheel',disableFollow,{once:true,passive:true});
   window.addEventListener('touchstart',disableFollow,{once:true,passive:true});
   const align=()=>{
    if(id!==serial||!follow)return;
    const t=clip.effect.getComputedTiming().progress||0;
    window.scrollTo({top:y+(endY-y)*t,behavior:'instant'});
    if(t<1)followFrame=requestAnimationFrame(align);
   };followFrame=requestAnimationFrame(align);
  }
  clip.finished.then(()=>{
   if(id!==serial)return;
   if(follow)window.scrollTo({top:endY,behavior:'instant'});
   finish(show,!show);
  }).catch(()=>{});
 }
 detail.classList.add('fc-child-ready');finish(target,false);
 summary.addEventListener('click',e=>{e.preventDefault();toggle(!target);});
 close.addEventListener('click',()=>toggle(false));
})();

