/* focusChrist local-first Ask router (zero AI tokens).
 * Build: focus-ask-router 2026-12-14-r1 (Eliza, local candidate, not deployed).
 * Owner decision (Wyatt, Dec 13 2026): gospel and general misses never call the AI Worker.
 * - No network calls are made by this file.
 * - The kill switch below is a client layer only; the Worker must also refuse
 *   generative work by default (server-owned FOCUSCHRIST_GENERATIVE_AI flag).
 * - The gap queue holds only the single sanitized question (never the visitor's
 *   transcript). It is not transmitted anywhere until an approved endpoint exists,
 *   so visitor-facing text never claims the question was saved.
 */
(function () {
    'use strict';
    var BUILD_ID = 'focus-ask-router-2026-12-14-r6';
    var GENERATIVE_AI_ENABLED = false;          // client kill switch: never true without Wyatt's approval
    var GAP_QUEUE_ENDPOINT = null;              // not authorized; no collection or transmission

    var PRONOUNS = /\b(he|him|his|she|her|hers|they|them|their|it|its|that|this|there|then)\b/i;
    var STOP = new Set(('a an the and or but of to in on at for from by with about into over after before is are was were be been being am do does did done ' +
        'has have had can could would should will shall may might must what when where why how who whom whose which that this these those it its ' +
        'he him his she her they them their there then i me my we our you your please tell more also too just really so very much many ' +
        'lds mormon church latter day saints saint').split(' '));
    var FAITH_HINT = /\b(god|jesus|christ|lord|savior|saviour|holy|spirit|ghost|gospel|scripture|scriptures|bible|testament|nephi|moroni|alma|mormon|prophet|apostle|church|temple|baptism|baptize|pray|prayer|faith|repent|repentance|atonement|grace|sacrament|priesthood|covenant|heaven|angel|sin|salvation|resurrection|tithing|malachi|elijah|moses|abraham|isaiah|david|paul|peter|mary|joseph|parable|miracle|commandment|sabbath|zion|restoration|revelation|doctrine|pioneer|pioneers|handcart|nauvoo|brigham|emma|genealogy|ancestor|ancestors|grandfather|grandmother|family history|trail|wagon|company|battalion|winter quarters|come follow me|gethsemane|calvary|cross|easter|christmas|lamb|disciple)\b/i;

    var CLEARLY_UNRELATED = /\b(capital of|super bowl|nfl|nba|football|basketball|baseball|soccer|score|weather|forecast|recipe|pizza|cook|car|cars|brakes|engine|python|javascript|code|coding|program|stocks?|crypto|bitcoin|invest|movie|movies|netflix|song lyrics|poem|president|election|politics|math|times|plus|minus|divided|homework|translate|ocean|planet|dinosaur|wifi|password|phone|computer|game|games|celebrity)\b/i;
    var HARM = /\b(bomb|explosive|weapon|gun|poison|kill (?:someone|people|my)|hack|hacking|steal|meth|drugs?)\b/i;
    var GREETING = /^(hi|hello|hey|howdy|good (?:morning|afternoon|evening)|yo|help|help me)[!. ]*$/i;
    var THANKS = /^(thanks|thank you|thx|ok|okay|cool|great|got it|awesome)[!. ]*$/i;
    var SYNONYMS = { die: ['death','died','killed','martyr','martyrdom','dead'], died: ['death','killed','martyr'], born: ['birth'], write: ['wrote','written','record','abridged','book'],
        wrote: ['write','written','record'], important: ['matter','matters','need','needed','central','why'], need: ['needed','why','important'], needed: ['need','why','important'],
        do: ['did','role','work'], much: ['tenth','percent','amount'], often: ['week','weekly','each'], go: ['enter','attend','recommend'] };
    function normalize(text) {
        return String(text || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function contentWords(text) {
        return normalize(text).split(' ').filter(function (w) { return w.length > 2 && !STOP.has(w); });
    }
    function stem(w) { return w.replace(/(ing|ed|es|s)$/,''); }

    // Common misspellings and casual phrasing, mapped to the bank's wording.
    var TYPOS = [[/\bwhat's\b|\bwhats\b/g, 'what is'], [/\bwh?at\b|\bwut\b/g, 'what'], [/\bwhos\b|\bwho's\b/g, 'who is'], [/\batonment\b|\batonemnt\b|\batonment\b/g, 'atonement'],
        [/\bbab?tism\b|\bbaptisim\b|\bbabtism\b/g, 'baptism'], [/\bgost\b|\bghoast\b/g, 'ghost'], [/\brepentence\b|\brepentanse\b/g, 'repentance'],
        [/\bsacrement\b|\bsacramant\b/g, 'sacrament'], [/\btempels?\b|\btempals?\b/g, 'temples'], [/\bprofet\b|\bprophit\b/g, 'prophet'],
        [/\bjesis\b|\bjeasus\b|\bjesus christs\b/g, 'jesus'], [/\bscripure\b|\bscriptur\b/g, 'scripture'], [/\bholy spirit\b/g, 'holy ghost'],
        [/\bpls\b|\bplz\b|\blol\b|\bthx\b/g, ''], [/\bmormons\b/g, 'latter-day saints'], [/\bexplain\b/g, 'what is'], [/\bu\b/g, 'you']];
    var BARE_TOPICS = { faith: 'What is faith in Jesus Christ?', baptism: 'What is baptism?', jesus: 'Who is Jesus Christ?', 'jesus christ': 'Who is Jesus Christ?',
        christ: 'Who is Jesus Christ?', prayer: 'How do I pray?', pray: 'How do I pray?', tithing: 'What is tithing?', temple: 'Why do Latter-day Saints build temples?',
        temples: 'Why do Latter-day Saints build temples?', repentance: 'What is repentance?', atonement: 'What is the Atonement of Jesus Christ?', grace: 'What is grace?',
        sacrament: 'What is the sacrament?', 'holy ghost': 'Who is the Holy Ghost?', god: 'Who is God the Father?', 'book of mormon': 'What is the Book of Mormon?',
        'plan of salvation': 'What is the plan of salvation?', priesthood: 'What is the priesthood?', 'joseph smith': 'Who was Joseph Smith?' };
    function normalizeQuery(question) {
        var q = String(question || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[?!.,]+/g, ' ');
        TYPOS.forEach(function (pair) { q = q.replace(pair[0], pair[1]); });
        q = q.replace(/\s+/g, ' ').trim();
        if (BARE_TOPICS[q]) return BARE_TOPICS[q];
        if (/^what is (the )?(atonement|baptism|repentance|faith|grace|sacrament)$/.test(q)) return BARE_TOPICS[q.replace(/^what is (the )?/, '')];
        return q ? q.charAt(0).toUpperCase() + q.slice(1) + '?' : '';
    }
    // Subject index over the reviewed bank's own questions (no AI, no new answers).
    var GENERIC_SUBJECTS = new Set(['god','jesus','christ','jesus christ','church','gospel','life','people','faith','book','lord','the church','scriptures','scripture','heaven']);
    function escapeRe(text) { return String(text).replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'); }
    function subjectOf(question) {
        var q = normalize(question).replace(/'s\b/g, '');
        if (q.split(' ').length > 12) return null;
        var m = q.match(/^(who|what|where)\s+(?:is|was|were|are)\s+(?:the\s+|a\s+|an\s+)?(.+?)(?:\s+about)?$/);
        if (!m) m = q.match(/^(tell me about|explain)\s+(?:the\s+|a\s+)?(.+)$/);
        if (!m) return null;
        var subject = m[2].replace(/^(parable|story|meaning|book) of (the )?/, '').trim();
        if (subject.length < 4 || GENERIC_SUBJECTS.has(subject) || STOP.has(subject)) return null;
        return { kind: m[1], subject: subject };
    }
    function subjectCandidates(question) {
        var parsed = subjectOf(question);
        if (!parsed) return null;
        var subj = escapeRe(parsed.subject);
        var single = parsed.subject.indexOf(' ') < 0;
        var stemmed = single ? escapeRe(parsed.subject.replace(/(ance|ence|ism|ing|es|s)$/, '')) : subj;
        var re = new RegExp('\\b' + subj + '\\b');
        var stemRe = new RegExp('\\b' + stemmed);
        // A leading match must be the same question shape: the subject, then the end,
        // a comma clause, or a short appositive such as "the prophet,".
        var lead = new RegExp('^' + parsed.kind + '\\s+(is|was|were|are)\\s+(the\\s+|a\\s+|an\\s+)?' + subj + '(\\s*$|\\s+and\\b|\\s+the\\s+\\w+(\\s+and\\b|\\s*$))');
        var records = bankRecords().filter(function (r) { return r.kind !== 'item' && r.question; });
        var hits = records.filter(function (r) { return re.test(normalize(r.question)); });
        var leading = hits.filter(function (r) { return lead.test(normalize(r.question)); });
        var exact = leading.length === 1 ? leading[0].question
            : (!single && hits.length === 1 ? hits[0].question : null);
        var pool = leading.length ? leading : records.filter(function (r) { var n = normalize(r.question); return re.test(n) || stemRe.test(n); });
        pool = pool.slice().sort(function (a, b) { return a.question.length - b.question.length; });
        return { exact: exact, options: pool.slice(0, 4).map(function (r) { return r.question; }) };
    }
    function aiEnabled() { return GENERATIVE_AI_ENABLED === true; }

    function isGospelish(question, profile) {
        if (profile === 'faith-study' || profile === 'pioneer-study' || profile === 'high-stakes') return true;
        if (FAITH_HINT.test(String(question || ''))) return true;
        // Unsure counts as in scope: never scold a sincere gospel question phrased without keywords.
        return !CLEARLY_UNRELATED.test(String(question || ''));
    }

    // No gap collection while no approved storage/collection route exists.

    // Follow-up handling: use the last verified topic only when the reference is clear.
    function lastVerifiedTopic(history) {
        var list = Array.isArray(history) ? history : [];
        for (var i = list.length - 1; i >= 0; i -= 1) {
            var item = list[i];
            if (!item || item.role !== 'user') continue;
            if (item.contextEntryId || item.contextQuestion) {
                return { question: String(item.contextQuestion || item.content || ''), userQuestion: String(item.content || ''), entryId: item.contextEntryId || null };
            }
            return null;   // the immediately preceding turn had no verified topic
        }
        return null;
    }
    function isElliptical(question) {
        var q = normalize(question);
        if (!q) return false;
        if (/^(tell me more|more|and|and then|go on|continue|why|how|what else|anything else|explain more|say more)$/.test(q)) return true;
        if (PRONOUNS.test(q) && contentWords(q).length <= 3 && q.split(' ').length <= 9) return true;
        return /^(what|how) about (him|her|it|them|that|this)$/.test(q);
    }
    function topicPhrase(topicQuestion) {
        var q = normalize(topicQuestion)
            .replace(/^(who|what|when|where|why|how)\s+(is|was|are|were|did|does|do)\s+/, '')
            .replace(/^(tell me about|help me study)\s+/, '')
            .replace(/\s+(about|for|mean)$/, '');
        return q;
    }
    function rewriteWithTopic(question, topicQuestion) {
        var phrase = topicPhrase(topicQuestion);
        if (!phrase) return '';
        var replaced = false;
        var out = String(question).replace(/\b(he|him|she|her|it|they|them|that|this)\b/i, function () { replaced = true; return phrase; });
        return replaced ? out : (String(question).trim() + ' ' + phrase);
    }
    // A served follow-up must actually address the follow-up's own words.
    // sameTopic: the hit is the record the visitor just read. Then only the follow-up's own
    // words count (no synonyms), so an antecedent answer is never replayed for a new question.
    function servesFollowup(question, served, sameTopic) {
        var own = contentWords(question);
        if (!own.length) return false;
        var hayWords = normalize((served.canonicalQuestion || '') + ' ' + (served.answer || '')).split(' ');
        function present(word) {
            var prefix = word.slice(0, Math.max(3, Math.min(5, word.length)));
            return hayWords.some(function (h) { return h === word || (h.length >= 3 && h.indexOf(prefix) === 0); });
        }
        if (sameTopic) return own.some(function (w) { return hayWords.indexOf(w) >= 0; });
        return own.some(function (w) { return present(w) || (SYNONYMS[w] || []).some(present); });
    }
    function bankRecords() {
        var data = window.FocusChristAnswerBankData;
        return data && Array.isArray(data.records) ? data.records : [];
    }
    function relatedOptions(entryId) {
        if (!entryId) return [];
        var records = bankRecords();
        var record = records.find(function (item) { return item.id === entryId; });
        if (!record || !Array.isArray(record.related)) return [];
        return record.related.map(function (id) { return records.find(function (item) { return item.id === id; }); })
            .filter(function (item) { return item && item.question; })
            .slice(0, 4).map(function (item) { return { label: item.question, question: item.question }; });
    }
    function moreAboutTopic(topic) {
        var options = relatedOptions(topic && topic.entryId);
        if (!options.length) return null;
        return { answer: 'Here are reviewed questions that go deeper into that topic. Choose one to keep studying:', sources: [], clarification: true,
            clarificationOptions: options, localRouter: BUILD_ID, followupMore: true };
    }
    var siteIndexPromise = null;
    function siteIndex() {
        if (!siteIndexPromise && typeof fetch === 'function') {
            siteIndexPromise = fetch('/site-search-index.json', { cache: 'force-cache' })
                .then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); })
                .then(function (data) { return Array.isArray(data && data.records) ? data.records : []; })
                .catch(function () { siteIndexPromise = null; return []; });
        }
        return siteIndexPromise || Promise.resolve([]);
    }
    async function relatedPages(question, limit) {
        var words = contentWords(question).filter(function (w) { return w.length > 3; });
        if (!words.length) return [];
        var records = await Promise.race([siteIndex(), new Promise(function (resolve) { setTimeout(function () { resolve([]); }, 1500); })]);
        var scored = records.map(function (record) {
            var title = normalize(record.title); var text = normalize(String(record.text || '').slice(0, 4000));
            var score = 0;
            words.forEach(function (w) { var p = w.slice(0, 5); if ((' ' + title).indexOf(' ' + p) >= 0) score += 3; else if ((' ' + text).indexOf(' ' + p) >= 0) score += 1; });
            return { record: record, score: score };
        }).filter(function (item) { return item.score >= Math.max(3, words.length * 2) && /^\/|^https:\/\/(www\.)?focuschrist\.com\//i.test(String(item.record.url || '/')); });
        scored.sort(function (a, b) { return b.score - a.score; });
        return scored.slice(0, limit || 3).map(function (item) {
            var url = String(item.record.url); if (url.charAt(0) === '/') url = 'https://focuschrist.com' + url; else if (!/^https:/.test(url)) url = 'https://focuschrist.com/' + url;
            return { text: item.record.title, label: item.record.title, url: url };
        });
    }
    // Wording avoids quotation marks, apostrophes and scripture book names so the
    // site's scripture display gate never treats a clarification as a citation.
    function clarifyFollowup(topic) {
        var more = topic ? moreAboutTopic(topic) : null;
        if (more) return more;
        return { answer: topic && topic.question
                ? 'Could you ask that as a full question, naming who or what you mean? Then I can look for the right answer.'
                : 'Who or what do you mean? Please ask the full question, naming the person or topic, and I will look for the right answer.',
            sources: [], clarification: true, clarificationOptions: [], localRouter: BUILD_ID, followupClarification: true };
    }

    async function missResponse(question, opts) {
        opts = opts || {};
        var trimmed = String(question || '').trim();
        if (HARM.test(trimmed)) {
            return { answer: 'I can\u2019t help with that. If anyone is in danger, please contact local emergency services right away.', sources: [], localMiss: true, localRouter: BUILD_ID, safety: true, profile: 'safety' };
        }
        if (GREETING.test(trimmed)) {
            return { answer: 'Hello, and welcome. I\u2019m glad you\u2019re here. Ask any question about Jesus Christ, the scriptures, or this week\u2019s Come, Follow Me study.', sources: [], localMiss: true, localRouter: BUILD_ID, greeting: true };
        }
        if (THANKS.test(trimmed)) {
            return { answer: 'You\u2019re welcome. I\u2019m glad you\u2019re here whenever you have another question.', sources: [], localMiss: true, localRouter: BUILD_ID, greeting: true };
        }
        var gospel = isGospelish(question, opts.profile);
        if (opts.profile === 'pioneer-study' && CLEARLY_UNRELATED.test(trimmed) && !FAITH_HINT.test(trimmed)) gospel = false;
        var page = opts.page || 'ask';
        var suggestions = Array.isArray(opts.suggestions) ? opts.suggestions.slice(0, 4) : [];
        var answer;
        if (page === 'pioneers') {
            answer = gospel
                ? 'Thank you for asking. I don\u2019t have a reviewed answer for that pioneer question yet, and I won\u2019t guess. The Church History Biographical Database and the stories on this page are good places to keep looking.'
                : 'Thank you for asking. This page is built to help you study Latter-day Saint pioneer history, so that question is outside what I can answer here. Try asking about a pioneer, a company, or the trail.';
        } else if (gospel) {
            answer = 'Thank you for asking. I don\u2019t have a reviewed answer for that question yet, and I won\u2019t guess about sacred things.'
                + (suggestions.length ? ' These reviewed questions may be close:' : ' You can search focusChrist, browse the Answers library, or study it in the Gospel Library.');
        } else {
            answer = 'Thank you for asking. focusChrist is built to help people study Jesus Christ and His gospel, so that question is outside what I can answer here. You\u2019re welcome to ask about the scriptures, the Savior, or this week\u2019s Come, Follow Me study.';
        }
        var sources = [];
        if (gospel && opts.pages !== false) {
            var pages = await relatedPages(question, 3);
            if (pages.length) {
                sources = pages;
                if (page !== 'pioneers' && !suggestions.length) answer = answer.replace(' You can search focusChrist, browse the Answers library, or study it in the Gospel Library.', ' These focusChrist pages may help you keep studying:');
            }
        }
        if (sources.length) { /* related site pages already chosen */ }
        else if (page === 'pioneers' && gospel) sources = [{ text: 'Church History Biographical Database', label: 'Church History Biographical Database', url: 'https://history.churchofjesuschrist.org/chd/landing' }];
        else if (gospel && !suggestions.length) sources = [{ text: 'Official Gospel Library', label: 'Official Gospel Library', url: 'https://www.churchofjesuschrist.org/study?lang=eng&platform=web' }];
        return {
            answer: answer,
            sources: sources,
            clarification: suggestions.length > 0,
            clarificationOptions: suggestions,
            localMiss: true,
            localRouter: BUILD_ID,
            gospelGap: gospel,
            profile: opts.profile || (gospel ? 'faith-study' : 'general-knowledge'),
            sourceIntegrityPassed: false,
            verifiedGrounding: false
        };
    }

    window.FocusAskRouter = Object.freeze({
        buildId: BUILD_ID,
        aiEnabled: aiEnabled,
        isElliptical: isElliptical,
        lastVerifiedTopic: lastVerifiedTopic,
        rewriteWithTopic: rewriteWithTopic,
        servesFollowup: servesFollowup,
        clarifyFollowup: clarifyFollowup,
        missResponse: missResponse,
        normalizeQuery: normalizeQuery,
        subjectCandidates: subjectCandidates,
        relatedOptions: relatedOptions,
        relatedPages: relatedPages,
        isGospelish: isGospelish,
        noteGap: function () { return null; },
        gapQueue: function () { return []; },
        gapQueueEndpoint: function () { return GAP_QUEUE_ENDPOINT; }
    });
})();
