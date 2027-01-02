/* focusChrist Study Intelligence v3
 * Hardened response hygiene + broader LDS intent + verified core grounding.
 * Owns the final Ask/Pioneer AI functions when ready.
 */
(function () {
    'use strict';

    const PROXY_URL = 'https://focuschrist-groq-proxy.caribousun.workers.dev';
    const MAX_TOKENS = 1500;
    const CLIENT_REQUEST_BUDGET_MS = 65000;
    const CLIENT_FIRST_ATTEMPT_MS = 65000;
    const CLIENT_RETRY_DELAY_MS = 400;
    const CLIENT_MIN_RETRY_BUDGET_MS = 3000;
    const POLICY_VERSION = '2026-09-03.16';
    let askRequestSerial = 0;
    let activeAskLoading = null;

    const FAITH_TERMS = new Set([
        'jesus','christ','savior','redeemer','god','heavenly','scripture','scriptures','bible','biblical',
        'mormon','nephi','alma','mosiah','moroni','ether','helaman','doctrine','covenants','temple','temples',
        'prophet','prophets','apostle','apostles','latter-day','lds','atonement','resurrection','revelation','prayer',
        'pray','faith','repentance','baptism','ordinance','ordinances','priesthood','gospel','testimony','commandment','commandments',
        'restoration','cowdery','brigham','monson','hinckley','quorum','missionary','missionaries','sacrament','tithing',
        'celestial','terrestrial','telestial','exaltation','salvation','premortal','premortality','preexistence','spirit-world',
        'patriarch','patriarchal','blessing','anointing','dispensation','zion','modesty','fasting','ministering','genealogy','familysearch',
        'eternal','polygamy','kirtland','nauvoo','pioneer','pioneers'
    ]);

    const FAITH_PHRASES = [
        'church of jesus christ','latter day saints','first vision','plan of salvation','word of wisdom','relief society','book of mormon',
        'doctrine and covenants','pearl of great price','holy ghost','heavenly father','spirit world','joseph smith','emma smith','oliver cowdery',
        'brigham young','president nelson','russell m nelson','general conference','church history','church teaching','church calling','church mission',
        'church ward','church bishop','quorum of the seventy','temple garment','temple endowment','temple sealing'
    ];
    const FAITH_PERSON_PHRASES = [
        'hyrum smith','lucy mack smith','eliza r snow','lorenzo snow','wilford woodruff','john taylor',
        'heber c kimball','parley p pratt','orson pratt','david whitmer','martin harris','emily partridge',
        'helen mar kimball','porter rockwell','willard richards','john d lee','sidney rigdon',
        'joseph f smith','joseph fielding smith','harold b lee','spencer w kimball','ezra taft benson',
        'howard w hunter','gordon b hinckley','thomas s monson','russell m nelson','dallin h oaks',
        'henry b eyring','jeffrey r holland'
    ];
    const FAITH_PERSON_NAME_QUESTION_CASELESS_PATTERN = /(\bwho\s+(?:is|was)\s+)(?:Nephi|Alma|Moroni|Ether|Helaman|Mormon)\s+(?!the\b|and\b|or\b)[\p{L}'’.-]{2,}(?:\s+[\p{L}'’.-]{2,}){0,1}(?=\s*[?.!]*$)/giu;
    const FAITH_PERSON_NAME_ACTION_CASELESS_PATTERN = /(\b(?:what|when|where|why|how)\s+(?:did|does|is|was)\s+)(?:Nephi|Alma|Moroni|Ether|Helaman|Mormon)\s+(?!the\b|and\b|or\b)[\p{L}'’.-]{2,}(?:\s+[\p{L}'’.-]{2,}){0,1}(?=\s+(?:act(?:ed|ing)?|became|become|composed?|did|died?|lived?|made|make|said|say|served?|spoke|talked?|writes?|wrote)\b)/giu;
    const FAITH_PERSON_NAME_ABOUT_CASELESS_PATTERN = /(\btell\s+me\s+about\s+)(?:Nephi|Alma|Moroni|Ether|Helaman|Mormon)\s+(?!the\b|and\b|or\b|faith\b|sermon\b|story\b|account\b|creation\b|teachings?\b|prophecy\b|vision\b|chapter\b|book\b|gospel\b|loyalty\b)[\p{L}'’.-]{2,}(?:\s+[\p{L}'’.-]{2,}){0,1}(?=\s*[?.!]*$)/giu;

    const HIGH_STAKES_TERMS = new Set([
        'suicide','suicidal','kill','dying','abuse','abused','violence','violent','emergency','diagnosis','medication','medicine','legal','lawyer',
        'court','crime','debt','bankruptcy','overdose','self-harm','selfharm'
    ]);

    const VERIFIED_CONTEXTS = [
        {
            terms: ['restoration','first vision','priesthood','joseph smith'],
            text: [
                'VERIFIED CORE RESTORATION FACTS:',
                '- In the spring of 1820, Joseph Smith said he prayed to know which church he should join and for forgiveness of sins; he reported that God the Father and Jesus Christ appeared to him. Do not say he asked why he had not been chosen as a prophet.',
                '- On May 15, 1829, John the Baptist conferred the Aaronic Priesthood on Joseph Smith and Oliver Cowdery.',
                '- Peter, James, and John later conferred the Melchizedek Priesthood on Joseph Smith and Oliver Cowdery.',
                '- Do not identify the Three Witnesses, the Two Witnesses, or Moroni as the messengers who restored the Aaronic or Melchizedek Priesthood.',
                '- The Church was organized on April 6, 1830, in Fayette, New York.',
                'Official anchors: First Vision topic; Restoration of the Priesthood topic; Restoration of the Church topic on ChurchofJesusChrist.org.'
            ].join('\n')
        },
        {
            terms: ['book of mormon','nephi','alma','moroni','mosiah','ether','helaman'],
            text: [
                'VERIFIED CORE BOOK OF MORMON FRAME:',
                '- Latter-day Saints regard the Book of Mormon as scripture and another testament of Jesus Christ, used together with the Bible.',
                '- Joseph Smith said he translated the record by the gift and power of God from plates delivered by the angel Moroni.',
                '- Avoid inventing quotations, archaeology claims, translation mechanics, or official positions not supplied by a reliable source.'
            ].join('\n')
        },
        {
            terms: ['temple','endowment','sealing','garment','garments'],
            text: [
                'VERIFIED CORE TEMPLE FRAME:',
                '- Latter-day Saint temples are houses of the Lord used for sacred ordinances and covenants, including endowment and sealing ordinances.',
                '- Temple garments are connected with temple covenants. Discuss them respectfully and avoid sensationalism or unsupported symbolism.',
                '- Distinguish public Church teaching from details Latter-day Saints consider sacred.'
            ].join('\n')
        },
        {
            terms: ['celestial','terrestrial','telestial','premortal','premortality','spirit world','after death','plan of salvation','exaltation'],
            text: [
                'VERIFIED CORE PLAN OF SALVATION FRAME:',
                '- Latter-day Saint teaching includes premortal life, mortal life, the spirit world after death, resurrection through Jesus Christ, judgment, and degrees of glory.',
                '- Salvation from physical death comes through the Resurrection of Jesus Christ; exaltation is associated with receiving the fulness of God’s blessings through Christ and covenant faithfulness.',
                '- Avoid claiming a private person’s eternal destination.'
            ].join('\n')
        },
        {
            terms: ['ward','stake','bishop','relief society','quorum','calling','callings'],
            text: [
                'VERIFIED CORE CHURCH ORGANIZATION FRAME:',
                '- A ward is a local congregation; a stake is a group of wards or branches in a geographic area.',
                '- Bishops preside over wards. Relief Society is the Church organization for adult women. Priesthood quorums organize priesthood holders for service and ministry.',
                '- Local callings are generally lay service assignments rather than paid clergy positions.'
            ].join('\n')
        },
        {
            terms: ['baptism','sacrament','confirmation','holy ghost'],
            text: [
                'VERIFIED CORE ORDINANCE FRAME:',
                '- Latter-day Saints teach faith in Jesus Christ, repentance, baptism by immersion by proper priesthood authority, and confirmation to receive the gift of the Holy Ghost.',
                '- The sacrament is a weekly ordinance using bread and water to remember Jesus Christ and renew covenant commitment.'
            ].join('\n')
        }
    ];

    function normalize(text) {
        return String(text || '').toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function words(text) {
        return normalize(text).split(' ').filter(Boolean);
    }

    function phraseMatch(query, phrase) {
        return normalize(query).includes(normalize(phrase));
    }

    function currentMode() {
        const path = window.location.pathname.toLowerCase();
        if (path.endsWith('/pioneers.html')) return 'pioneers';
        if (path.endsWith('/church-history.html')) return 'church-history';
        return 'ask';
    }

    function classifyQuestion(query) {
        const tokens = words(query);
        if (window.focusChristQuestionSafety
            && window.focusChristQuestionSafety.evaluate(query).kind === 'non-explicit-support') return 'high-stakes';
        if (tokens.some(function (word) { return HIGH_STAKES_TERMS.has(word); })) return 'high-stakes';
        if (currentMode() === 'pioneers') return 'pioneer-study';
        if (currentMode() === 'church-history') return 'faith-study';
        if (window.focusChristSourceIntegrity
            && typeof window.focusChristSourceIntegrity.isScriptureDependent === 'function'
            && window.focusChristSourceIntegrity.isScriptureDependent(query)) return 'faith-study';
        const faithQuery = String(query || '')
            .replace(FAITH_PERSON_NAME_QUESTION_CASELESS_PATTERN, '$1')
            .replace(FAITH_PERSON_NAME_ACTION_CASELESS_PATTERN, '$1')
            .replace(FAITH_PERSON_NAME_ABOUT_CASELESS_PATTERN, '$1');
        const faithTokens = words(faithQuery);
        if (faithTokens.some(function (word) { return FAITH_TERMS.has(word); })) return 'faith-study';
        if (FAITH_PHRASES.some(function (phrase) { return phraseMatch(faithQuery, phrase); })) return 'faith-study';
        if (FAITH_PERSON_PHRASES.some(function (phrase) { return phraseMatch(faithQuery, phrase); })) return 'faith-study';
        return 'general-knowledge';
    }

    function scoreLocalKey(query, key) {
        const q = normalize(query);
        const k = normalize(key);
        if (!q || !k) return 0;
        if (q === k) return 100;
        if (q.includes(k)) return 78 + Math.min(15, k.length / 4);
        const qSet = new Set(words(q).filter(function (w) { return w.length > 2; }));
        const kWords = words(k).filter(function (w) { return w.length > 2; });
        if (!kWords.length) return 0;
        let overlap = 0;
        kWords.forEach(function (word) { if (qSet.has(word)) overlap += 1; });
        return (overlap / kWords.length) * 52 + (overlap / Math.max(1, qSet.size)) * 22 + Math.min(12, overlap * 3);
    }

    function verifiedIntentMatches(query, item) {
        if (!item || item.verified !== true) return false;
        if (typeof item.intentTest === 'function') return item.intentTest(query) === true;
        if (!Array.isArray(item.intent) || !item.intent.length) return false;
        const q = new Set(words(query));
        return item.intent.every(function (group) {
            const alternatives = Array.isArray(group) ? group : [group];
            return alternatives.some(function (term) { return q.has(normalize(term)); });
        });
    }

    function bestLocalReference(query) {
        if (typeof qaDatabase === 'undefined' || !qaDatabase) return { found: false, answer: '', sources: [] };
        let bestKey = null;
        let bestScore = 0;
        Object.keys(qaDatabase).forEach(function (key) {
            const item = qaDatabase[key] || {};
            const score = verifiedIntentMatches(query, item) ? 120 : scoreLocalKey(query, key);
            if (score > bestScore) { bestScore = score; bestKey = key; }
        });
        if (!bestKey || bestScore < 42) return { found: false, answer: '', sources: [], score: bestScore };
        const item = qaDatabase[bestKey] || {};
        if (item.verified === true && !verifiedIntentMatches(query, item)) {
            return { found: false, answer: '', sources: [], score: bestScore, rejectedVerifiedIntent: true };
        }
        return {
            found: true,
            key: bestKey,
            score: bestScore,
            answer: String(item.answer || ''),
            sources: Array.isArray(item.sources) ? item.sources : [],
            verified: item.verified === true
        };
    }

    function reviewedKnowledgeReference(query, contextResolution) {
        const registry = window.focusChristReviewedKnowledge;
        if (!registry || typeof registry.match !== 'function') return null;
        return registry.match(query, {
            profile: currentMode(),
            contextVariant: contextResolution && contextResolution.contextVariant
        });
    }

    function bankKnowledgeReference(query) {
        // Reviewed answer bank (step 1): consulted only on pages that
        // load the bank lane. The lane runs the production safety
        // evaluator as Step S inside the matcher; a serve is the pinned
        // reviewed record, a suggestion set stays a suggestion, and any
        // other outcome returns null so the existing lanes run unchanged.
        const lane = window.FocusChristAnswerBankLane;
        if (!lane || typeof lane.answer !== 'function') return null;
        const result = lane.answer({
            question_text: query,
            profile: currentMode() === 'pioneers' ? 'pioneers' : 'ask',
            history: recentHistory()
        });
        if (!result) return null;
        if (result.status === 'suggestion') {
            return {
                suggestion: true,
                answer: 'I do not have a reviewed answer for that exact question yet. One of these reviewed topics may be close:',
                options: (result.suggestions || []).map(function (item) {
                    return { label: item.question, question: item.question };
                }),
                bankMode: result.mode,
                bankReason: result.reason
            };
        }
        if (result.status !== 'serve') return null;
        return {
            answer: result.answer,
            sources: result.sources,
            localMatch: result.record_id,
            bankLocal: true,
            bankRecordId: result.record_id,
            bankPin: result.pin,
            bankMode: result.mode,
            bankProvenance: result.provenance,
            bankLayer: result.layer,
            canonicalQuestion: result.canonicalQuestion
        };
    }

    /* Provenance marker for the display gate in site-common.js. The
     * gate re-verifies rendered answers that may contain scripture
     * quotations; that check exists for generated text. A pinned
     * reviewed-bank serve is reviewed text, so sendMessage threads the
     * lane's own provenance (mode, provenance, record id, pin) to the
     * gate with the render call. The marker is built only from an
     * askV3 bank serve result; every other result renders without it
     * and is verified by the gate exactly as before. */
    function reviewedBankServeMarker(result) {
        if (!result || result.bankLocal !== true) return undefined;
        if (result.bankMode !== 'focuschrist-answer-bank' || result.bankProvenance !== 'reviewed-bank') return undefined;
        if (typeof result.bankPin !== 'string' || !result.bankPin) return undefined;
        if (typeof result.bankRecordId !== 'string' || !result.bankRecordId) return undefined;
        return {
            reviewedBankServe: true,
            bankRecordId: result.bankRecordId,
            bankPin: result.bankPin,
            bankMode: result.bankMode,
            bankProvenance: result.bankProvenance
        };
    }

    function resolveQuestionContext(query) {
        const registry = window.focusChristReviewedKnowledge;
        if (!registry || typeof registry.resolveFollowup !== 'function') {
            return { query: query, resolved: false, entryId: null, contextLabel: '' };
        }
        return registry.resolveFollowup(query, { profile: currentMode(), history: recentHistory() });
    }

    function verifiedContextFor(query) {
        const q = normalize(query);
        const matches = VERIFIED_CONTEXTS.filter(function (entry) {
            return entry.terms.some(function (term) { return q.includes(normalize(term)); });
        });
        return matches.map(function (entry) { return entry.text; }).join('\n\n');
    }

    function recentHistory() {
        if (typeof conversationHistory === 'undefined' || !Array.isArray(conversationHistory)) return [];
        return conversationHistory.slice(-10).filter(function (item) {
            return item && (item.role === 'user' || item.role === 'assistant') && item.content;
        });
    }

    function remember(question, answer, contextReceipt) {
        if (typeof conversationHistory === 'undefined' || !Array.isArray(conversationHistory)) return;
        const userTurn = { role: 'user', content: question };
        if (contextReceipt && contextReceipt.contextEntryId) userTurn.contextEntryId = contextReceipt.contextEntryId;
        if (contextReceipt && contextReceipt.contextQuestion) userTurn.contextQuestion = contextReceipt.contextQuestion;
        conversationHistory.push(userTurn);
        conversationHistory.push({ role: 'assistant', content: answer });
        if (conversationHistory.length > 20) conversationHistory.splice(0, conversationHistory.length - 20);
    }

    function modeInstructions(profile) {
        if (profile === 'general-knowledge') {
            return [
                'QUESTION MODE: GENERAL KNOWLEDGE.',
                '- Answer the ordinary factual or practical question completely in normal terms first.',
                '- Do NOT append a blessing, devotional phrase, testimony statement, or generic sentence about the love or peace of Jesus Christ.',
                '- Do NOT force religion into the factual answer.',
                '- After the factual answer, if there is a genuinely natural and accurate connection, you MAY add one short optional study bridge.',
                '- Example: after explaining why the sky is blue, offer to explore how the heavens, light, or color imagery are used in scripture if the visitor wants that connection.',
                '- If no meaningful faith connection is apparent, simply invite a follow-up. Do not manufacture a spiritual analogy.'
            ].join('\n');
        }
        if (profile === 'faith-study') {
            return [
                'QUESTION MODE: FAITH / SCRIPTURE STUDY.',
                '- Answer from a Latter-day Saint perspective and distinguish scripture, official Church teaching, history, interpretation, and application.',
                '- Prefer the verified core context and curated local notes supplied below over model memory when they overlap.',
                '- If a precise historical name, messenger, date, quotation, or sequence is not grounded in supplied context and you are uncertain, say so instead of guessing.',
                '- Never substitute similar Church-history figures for the actual people involved in an event.',
                '- Jesus Christ may be central when the subject calls for it, but do not append canned devotional language.',
                '- The page will provide verified Church/BYU study links after the answer; do not invent URLs.'
            ].join('\n');
        }
        if (profile === 'pioneer-study') {
            return [
                'QUESTION MODE: LATTER-DAY SAINT PIONEER / CHURCH HISTORY STUDY.',
                '- Answer the historical question first and distinguish established fact from tradition, recollection, inference, and disputed claims.',
                '- Do not romanticize suffering or manufacture miracles, dates, quotations, or participants.',
                '- The page will provide verified study links after the answer; do not invent URLs.'
            ].join('\n');
        }
        return [
            'QUESTION MODE: HIGH-STAKES OR SENSITIVE.',
            '- Answer cautiously and directly.',
            '- Do not present spiritual counsel as a substitute for qualified medical, mental-health, legal, financial, emergency, or safety help.',
            '- Do not claim God has revealed a private diagnosis, command, or guaranteed outcome.'
        ].join('\n');
    }

    function systemPrompt(profile, localReference, verifiedContext, additionalReference) {
        let prompt = [
            'You are the conversational study assistant for focusChrist, an independent Latter-day Saint faith-based website.',
            'You may answer a very broad range of lawful user questions. The site is Christ-centered, but that does not require attaching religious language to every answer.',
            '',
            'CORE INTELLIGENCE RULES:',
            '- Identify what the visitor actually asked and answer that first.',
            '- Give a complete, useful answer unless the visitor explicitly asks for brevity. Never answer a sincere question with only one or two words.',
            '- For a simple fact, state the answer directly and add the context needed to understand it. For a nuanced question, normally use two to five short paragraphs.',
            '- Preserve conversational context for follow-up questions.',
            '- Never begin with filler such as "Great question."',
            '- Never end an ordinary answer with generic phrases such as "May the love of Jesus Christ bring you peace," "God bless you," or equivalent boilerplate.',
            '- If a question can lead naturally into Christ-centered study, make that connection optional and specific.',
            '',
            modeInstructions(profile),
            '',
            'TRUTH / SOURCE DISCIPLINE:',
            '- Never invent scripture wording, quotations, Church teachings, historical details, people, messenger identities, dates, URLs, statistics, or certainty.',
            '- If verified context conflicts with model memory, follow verified context.',
            '- If unsure, state the uncertainty briefly instead of bluffing.',
            '- focusChrist is independent and must never be described as an official Church property or endorsed Church answer.',
            '',
            'DISPLAY / FORMAT DISCIPLINE:',
            '- Write clean plain text for a safe DOM renderer.',
            '- Do not use Markdown tables or pipe-table syntax. Use short paragraphs or simple hyphen bullets instead.',
            '- Use normal spaces and ordinary hyphens. Avoid non-breaking spaces, non-breaking hyphens, narrow no-break spaces, decorative Unicode punctuation, and formatting artifacts.',
            '- Prefer short readable paragraphs and brief lists only when useful.',
            '- End with a complete sentence.'
        ].join('\n');

        if (verifiedContext) prompt += '\n\nVERIFIED CORE CONTEXT:\n' + verifiedContext;
        if (localReference && localReference.found && localReference.verified) {
            const sourceText = (localReference.sources || []).map(function (source) {
                return (source.text || 'Source') + (source.url ? ' (' + source.url + ')' : '');
            }).join('; ');
            prompt += '\n\nCURATED LOCAL REFERENCE NOTE:\n' + localReference.answer;
            if (sourceText) prompt += '\nLOCAL LINKED SOURCES:\n' + sourceText;
        }
        if (additionalReference) prompt += '\n\nADDITIONAL PAGE REFERENCE:\n' + additionalReference;
        return prompt;
    }

    function buildMessages(query, profile, localReference, verifiedContext, additionalReference) {
        const messages = [{ role: 'system', content: systemPrompt(profile, localReference, verifiedContext, additionalReference) }];
        recentHistory().forEach(function (item) { messages.push({ role: item.role, content: String(item.content) }); });
        messages.push({ role: 'user', content: query });
        return messages;
    }

    function requestFailure(message, retryable, status) {
        const error = new Error(message);
        error.focusChristRetryable = retryable !== false;
        if (status) error.focusChristStatus = Number(status);
        return error;
    }

    function isRetryableRequestFailure(error) {
        return !error || error.focusChristRetryable !== false;
    }

    async function request(messages, timeoutMs, profile) {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? window.setTimeout(function () { controller.abort(); }, Math.max(1, timeoutMs)) : null;
        try {
            const response = await fetch(PROXY_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: messages,
                    focuschrist_page: currentMode(),
                    focuschrist_profile: profile,
                    temperature: 0.25,
                    max_tokens: MAX_TOKENS
                }),
                signal: controller ? controller.signal : undefined
            });
            if (!response.ok) {
                const status = Number(response.status || 0);
                const retryable = status === 408 || status === 425 || status === 429 || status >= 500;
                throw requestFailure('Study service returned ' + status, retryable, status);
            }
            let data;
            try {
                data = await response.json();
            } catch (error) {
                const malformed = requestFailure('Study service returned invalid JSON', true);
                malformed.cause = error;
                throw malformed;
            }
            const content = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
            if (!content) throw requestFailure('Empty study response', true);
            return {
                content: String(content).trim(),
                sources: Array.isArray(data.focuschrist_sources) ? data.focuschrist_sources : [],
                serverVerified: data.focuschrist_source_integrity_verified === true,
                gatewayMode: String(data.focuschrist_gateway_mode || ''),
                policyVersion: String(data.focuschrist_source_policy || ''),
                resolvedProfile: String(data.focuschrist_resolved_profile || ''),
                classificationMode: String(data.focuschrist_classification_mode || ''),
                providerStatus: Number(data.focuschrist_provider_status || 0),
                providerCode: String(data.focuschrist_provider_code || '')
            };
        } finally {
            if (timer) window.clearTimeout(timer);
        }
    }

    async function requestWithRetry(messages, profile) {
        const started = Date.now();
        const remainingBudget = function () {
            return Math.max(0, CLIENT_REQUEST_BUDGET_MS - (Date.now() - started));
        };
        let firstError = null;
        try {
            const first = await request(messages, Math.min(CLIENT_FIRST_ATTEMPT_MS, remainingBudget()), profile);
            first.clientAttempts = 1;
            return first;
        } catch (error) {
            firstError = error;
            if (!isRetryableRequestFailure(error)) throw error;
        }

        if (remainingBudget() <= CLIENT_RETRY_DELAY_MS + CLIENT_MIN_RETRY_BUDGET_MS) throw firstError;
        await new Promise(function (resolve) { window.setTimeout(resolve, CLIENT_RETRY_DELAY_MS); });
        const retryBudget = remainingBudget();
        if (retryBudget < CLIENT_MIN_RETRY_BUDGET_MS) throw firstError;

        try {
            const second = await request(messages, retryBudget, profile);
            second.clientAttempts = 2;
            return second;
        } catch (error) {
            error.focusChristClientAttempts = 2;
            throw error;
        }
    }

    function removeBoilerplateClosing(answer, profile) {
        if (profile !== 'general-knowledge') return answer;
        let cleaned = String(answer || '').trim();
        const patterns = [
            /\s*May (?:the )?(?:love|peace|grace|light) of Jesus Christ[^.!?]*[.!?]\s*$/i,
            /\s*May (?:God|the Lord) bless you[^.!?]*[.!?]?\s*$/i,
            /\s*God bless you[^.!?]*[.!?]?\s*$/i,
            /\s*Through Jesus Christ[^.!?]*peace[^.!?]*[.!?]\s*$/i
        ];
        patterns.forEach(function (pattern) { cleaned = cleaned.replace(pattern, '').trim(); });
        return cleaned;
    }

    function convertMarkdownTables(text) {
        const lines = String(text || '').split('\n');
        const output = [];
        let i = 0;
        while (i < lines.length) {
            const line = lines[i].trim();
            const next = i + 1 < lines.length ? lines[i + 1].trim() : '';
            if (line.includes('|') && /^\|?\s*:?-{3,}/.test(next.replace(/\s+/g, ''))) {
                const headers = line.split('|').map(function (cell) { return cell.trim(); }).filter(Boolean);
                i += 2;
                while (i < lines.length && lines[i].includes('|')) {
                    const cells = lines[i].split('|').map(function (cell) { return cell.trim(); }).filter(Boolean);
                    if (cells.length) {
                        output.push('- ' + (cells[0] || 'Item'));
                        for (let c = 1; c < cells.length; c += 1) {
                            output.push('  ' + (headers[c] || 'Detail') + ': ' + cells[c]);
                        }
                    }
                    i += 1;
                }
                continue;
            }
            output.push(lines[i]);
            i += 1;
        }
        return output.join('\n');
    }

    function normalizeDisplayText(answer) {
        // Canonical quotations must retain their source punctuation. Typography
        // rewriting here would invalidate an otherwise verified scripture quote.
        let text = convertMarkdownTables(answer);
        text = text
            .replace(/[\u00A0\u2007\u202F]/g, ' ')
            .replace(/^\s*:\s*/, '')
            .replace(/[ \t]+\n/g, '\n')
            .replace(/[ \t]{2,}/g, ' ')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
        return text;
    }

    // Local typo and casual-phrasing retry (zero AI): serve only a genuine pinned bank
    // serve or reviewed registry match for the normalized wording.
    function normalizedLocalServe(query, profile) {
        const router = window.FocusAskRouter;
        if (!router || typeof router.normalizeQuery !== 'function') return null;
        const fixed = router.normalizeQuery(query);
        const plain = function (text) { return String(text || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
        if (!fixed || plain(fixed) === plain(query)) return null;
        const bank = bankKnowledgeReference(fixed);
        if (bank && !bank.suggestion) {
            return Object.assign({}, bank, { profile: profile, normalizedQuery: fixed,
                contextEntryId: bank.bankRecordId, contextQuestion: bank.canonicalQuestion || null });
        }
        const reviewed = reviewedKnowledgeReference(fixed, null);
        if (reviewed) {
            return Object.assign({}, reviewed, { profile: profile, normalizedQuery: fixed, localMatch: reviewed.id, reviewedLocal: true,
                contextEntryId: reviewed.id, contextQuestion: fixed });
        }
        return null;
    }

    function resolveSensitiveBranchChoice(query) {
        const safety = window.focusChristQuestionSafety;
        if (!safety || typeof safety.evaluate !== 'function') return query;
        const turns = recentHistory();
        if (turns.length < 2) return query;
        const user = turns[turns.length - 2], assistant = turns[turns.length - 1];
        if (user.role !== 'user' || assistant.role !== 'assistant') return query;
        const previous = safety.evaluate(user.content);
        if (previous.kind !== 'brief-sensitive-topic' || assistant.content !== previous.response) return query;
        const key = String(query || '').trim().toLowerCase().replace(/[?.!]+$/, '').trim().replace(/\s+/g, ' ');
        const keys = [ ['understand church teachings', 'understanding church teachings', 'church teachings', 'teachings'], ['find support', 'finding support', 'support'], ['support someone else', 'supporting someone else', 'someone else'] ];
        const index = keys.findIndex(function (choices) { return choices.indexOf(key) !== -1; });
        return index !== -1 && previous.options[index] ? previous.options[index].question : query;
    }

    async function askV3(query, additionalReference) {
        if (currentMode() === 'ask') query = resolveSensitiveBranchChoice(query);
        const topicSafety = window.focusChristQuestionSafety && window.focusChristQuestionSafety.evaluate(query);
        if (topicSafety && topicSafety.kind === 'brief-sensitive-topic') {
            return { answer: topicSafety.response, sources: [], clarification: true, sensitiveBranchClarification: true,
                clarificationOptions: topicSafety.options, profile: currentMode() };
        }
        if (currentMode() === 'ask' && topicSafety && topicSafety.allowed && topicSafety.reviewedSensitiveBranch === true) {
            const branch = bankKnowledgeReference(query);
            if (branch && !branch.suggestion && branch.bankLayer === 'exact' && branch.bankLocal === true && branch.bankRecordId === topicSafety.reviewedSensitiveBranchId) {
                return Object.assign({}, branch, {profile: 'high-stakes', contextEntryId: branch.bankRecordId, contextQuestion: branch.canonicalQuestion || null});
            }
            return {answer: 'I do not have a reviewed answer for that exact question yet. You can choose another starting question or talk with a trusted qualified person.', sources: [], profile: 'high-stakes'};
        }

        if (currentMode() === 'ask' && topicSafety && topicSafety.kind === 'non-explicit-support') {
            // Non-explicit support remains a bank stop; a local care response must not invoke the model or serve a guessed record.
            const word = String(query || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            const safetyService = window.focusChristQuestionSafety;
            if (/\b(?:groom(?:ing)?|coerc(?:e|ing)|forc(?:e|ing)|exploit(?:ing)?|manipulat(?:e|ing))\b/.test(word)) {
                return { answer: safetyService.urgentSafetyResponse, sources: [], profile: 'high-stakes' };
            }
            const healthOrIdentity = /\b(?:sexual health|sexual orientation|same sex|consent|pressure|medical|sexual feelings)\b/.test(word);
            const recovery = !healthOrIdentity && /\b(?:porn|pornography|masturbat(?:e|ion|ing)|compulsive habits?|explicit content)\b/.test(word);
            if (recovery) return {
                answer: "You do not have to carry this alone, and help is real. A bishop can counsel with you in confidence and help you find more support, and the Church's Addiction Recovery Program offers free, confidential support groups. If you are young, a parent or another trusted adult belongs in that circle too. If distress ever turns toward hopelessness or thoughts of harming yourself, call or text 988 in the US at any time, and in immediate danger call 911 or your local emergency number.",
                sources: [{text:"Church Addiction Recovery Program",url:"https://addictionrecovery.churchofjesuschrist.org/what-is-an-addiction-recovery-support-group?lang=eng"},{text:"988 and emergency help (SAMHSA)",url:"https://www.samhsa.gov/find-support/in-crisis"}], profile:'high-stakes'
            };
            // Do not imply that a health, identity, feelings, or consent concern is an addiction.
            const subject = /\b(?:sexual orientation|same sex)\b/.test(word) ? 'sexual orientation'
                : /\bsexual health\b/.test(word) ? 'sexual health'
                : /\bsexual feelings\b/.test(word) ? 'sexual feelings' : 'sex';
            const starting = safetyService.evaluate(subject);
            return { answer: 'This is a sensitive subject, and this site answers it in a reviewed, non-explicit form. Choose one of the starting questions for this subject, or rephrase your question without explicit details. You do not need to share private details.',
                sources: [], clarification:true, sensitiveBranchClarification:true, clarificationOptions:starting.options, profile:'high-stakes' };
        }

        // Resolve an incomplete identity from the visitor's words only. A local
        // answer bank or an assistant's previous guess cannot establish identity.
        const userTurns = recentHistory().filter(function (item) { return item.role === 'user'; });
        const priorUserQuestion = userTurns.length ? String(userTurns[userTurns.length - 1].content) : '';
        if (/\b(?:my|our)\s+(?:great[- ]?)?(?:grandmother|grandfather|ancestor|family)\b/i.test(query)
            && /\b(?:how old|age|when|which|identify)\b/i.test(query)) {
            return { answer: 'Please provide your ancestor\'s name and any birth date, travel date, or company information you know so I can help identify the right records.',
                sources: [], clarification: true, profile: currentMode() };
        }
        const bareJosephDeath = /\bjoseph(?=\s*(?:[?.!]|$)|\s+(?:die|died|death|killed|martyred|martyrdom|murdered|was|is|did|get|got)\b)/i.test(query)
            && /\b(?:die|died|death|killed|martyred|martyrdom|murdered)\b/i.test(query)
            && !/\bjoseph\s+(?:smith|the\s+prophet|of\s+|in\s+|son\s+|jr\b)/i.test(query);
        if (bareJosephDeath) {
            if (/\bjoseph\s+smith\b/i.test(priorUserQuestion)
                && !/\bjoseph\s+(?:of|in|son)\b/i.test(priorUserQuestion)) {
                query = String(query).replace(/\bjoseph\b/i, 'Joseph Smith');
            } else {
                return { answer: 'Which Joseph do you mean: Joseph Smith, Joseph in the Bible, or someone else?',
                    sources: [], clarification: true, profile: currentMode() };
            }
        }
        if (!priorUserQuestion && /^(?:and\s+)?which\s+(?:one|interpretation)\b/i.test(String(query).trim())
            && /\b(?:interpretation|right|correct)\b/i.test(query)) {
            return { answer: 'Which passage or interpretations would you like to compare? Please share the reference or the two views.',
                sources: [], clarification: true, profile: currentMode() };
        }
        const contextual = currentMode() === 'ask' && typeof window.reviewedAskContextAnswer === 'function'
            ? window.reviewedAskContextAnswer(query, recentHistory()) : null;
        if (contextual) return contextual;
        const contextResolution = resolveQuestionContext(query);
        const effectiveQuery = contextResolution.query || query;
        const profile = classifyQuestion(effectiveQuery);
        // A generic context query intentionally embeds the antecedent for remote
        // research. Matching that augmented text locally can replay the antecedent's
        // answer (for example, returning Joseph Smith's death date to "How old was
        // he?"). The original wording already received direct reviewed matching in
        // resolveFollowup, so generic contextual research must bypass both local banks.
        const deathAsBackground = /\bjoseph\b/i.test(query)
            && /\b(?:after|before|following|since)\s+(?:the\s+)?(?:death|martyrdom|murder|joseph)\b/i.test(query);
        const supportRequest = window.focusChristQuestionSafety
            && window.focusChristQuestionSafety.evaluate(effectiveQuery).kind === 'non-explicit-support';
        // Recovery support needs an answer to this person's concern, not a loose
        // keyword match to a general doctrinal or chastity entry.
        const allowContextualLocalMatch = contextResolution.genericContext !== true && !deathAsBackground && !supportRequest;
        // A complete, self-contained question that the reviewed bank
        // itself serves on the visitor's original wording is not an
        // elliptical follow-up, even when it contains a referential
        // token ("What does it mean to endure to the end?"). The
        // generic-context guard exists so the augmented query cannot
        // replay the antecedent's answer through the local lanes; it
        // must not suppress the bank for the visitor's own wording.
        // Match the bank on the original wording first, and serve
        // only an actual serve (never a suggestion set): a question
        // the bank does not itself serve keeps the contextual flow
        // below unchanged, so genuinely elliptical follow-ups still
        // resolve from their antecedent.
        if (contextResolution.genericContext === true && !deathAsBackground && !supportRequest) {
            const originalBankReference = bankKnowledgeReference(query);
            if (originalBankReference && !originalBankReference.suggestion) {
                return Object.assign({}, originalBankReference, {
                    profile: profile,
                    contextResolved: contextResolution.resolved === true,
                    contextEntryId: originalBankReference.bankRecordId,
                    contextQuestion: originalBankReference.canonicalQuestion || null
                });
            }
        }
        // Local-first follow-up router (zero AI). Use the last verified topic only
        // when the reference is clear; otherwise ask a short clarifying question.
        const localRouter = window.FocusAskRouter;
        if ((!localRouter || !localRouter.aiEnabled()) && contextResolution.genericContext === true
            && !deathAsBackground && !supportRequest) {
            const topic = localRouter ? localRouter.lastVerifiedTopic(recentHistory()) : null;
            if (topic && localRouter) {
                const rewritten = localRouter.rewriteWithTopic(query, topic.question);
                const followBank = rewritten ? bankKnowledgeReference(rewritten) : null;
                if (followBank && !followBank.suggestion && localRouter.servesFollowup(query, followBank, followBank.bankRecordId === topic.entryId)) {
                    return Object.assign({}, followBank, { profile: profile, contextResolved: true, localFollowup: true,
                        contextEntryId: followBank.bankRecordId, contextQuestion: followBank.canonicalQuestion || null });
                }
                const followReviewed = rewritten ? reviewedKnowledgeReference(rewritten, null) : null;
                if (followReviewed && localRouter.servesFollowup(query, followReviewed, followReviewed.id === topic.entryId)) {
                    return Object.assign({}, followReviewed, { profile: profile, localMatch: followReviewed.id, reviewedLocal: true,
                        contextResolved: true, localFollowup: true, contextEntryId: followReviewed.id, contextQuestion: topic.question });
                }
            }
            if (topic && localRouter) {
                const rewrittenForSuggest = localRouter.rewriteWithTopic(query, topic.question);
                const suggestBank = rewrittenForSuggest ? bankKnowledgeReference(rewrittenForSuggest) : null;
                if (suggestBank && suggestBank.suggestion && Array.isArray(suggestBank.options) && suggestBank.options.length
                    && !localRouter.isElliptical(rewrittenForSuggest)) {
                    if (typeof localRouter.noteGap === 'function') localRouter.noteGap(rewrittenForSuggest, { page: currentMode(), profile: profile });
                    return { answer: suggestBank.answer, sources: [], clarification: true, clarificationOptions: suggestBank.options,
                        profile: profile, bankSuggestion: true, localFollowup: true };
                }
            }
            return localRouter ? Object.assign(localRouter.clarifyFollowup(topic), { profile: profile })
                : { answer: 'Who or what do you mean? Please ask the full question.', sources: [], clarification: true, profile: profile };
        }
        const reviewedReference = allowContextualLocalMatch
            ? reviewedKnowledgeReference(effectiveQuery, contextResolution)
            : null;
        const localReference = allowContextualLocalMatch
            ? bestLocalReference(effectiveQuery)
            : { found: false, answer: '', sources: [], verified: false };
        const groundedLocalReference = localReference.found && localReference.verified
            ? localReference
            : { found: false, answer: '', sources: [], verified: false };
        // The reviewed answer bank is the first of the local answer
        // lanes (spec 5.1 dual-lane order): it serves only pinned
        // reviewed records, renders similarity outcomes as suggestions,
        // and otherwise leaves the lanes below exactly as they were.
        const bankReference = allowContextualLocalMatch
            ? bankKnowledgeReference(effectiveQuery)
            : null;
        if (bankReference && !bankReference.suggestion) {
            return Object.assign({}, bankReference, {
                profile: profile,
                contextResolved: contextResolution.resolved === true,
                contextEntryId: bankReference.bankRecordId,
                contextQuestion: bankReference.canonicalQuestion || null
            });
        }
        // The live scripture lookup runs only when the reviewed bank
        // did not serve: a genuine bank serve precedes it and renders
        // without any dependency on the library or the Church fetch
        // behind it. The wait is bounded so a hung (never-settling)
        // library promise cannot stall the remaining lanes; a timeout
        // takes the same fall-through path as a rejected promise.
        if (window.focusChristScriptureReady) {
            try {
                const directAttempt = (async () => {
                    const library = await window.focusChristScriptureReady;
                    return library.lookupRequest(query);
                })();
                directAttempt.catch(() => {});
                const direct = await Promise.race([
                    directAttempt,
                    new Promise((_, reject) => setTimeout(() => reject(new Error('Scripture library lookup wait exceeded')), 3000))
                ]);
                if (direct) return direct;
            } catch (_) { /* The normal guarded answer lane retains a useful fallback. */ }
        }
        if (bankReference && bankReference.suggestion) {
            const normalizedServe = normalizedLocalServe(query, profile);
            if (normalizedServe) return normalizedServe;
            if (window.FocusAskRouter && typeof window.FocusAskRouter.noteGap === 'function') {
                window.FocusAskRouter.noteGap(query, { page: currentMode(), profile: profile });
            }
            return {
                answer: bankReference.answer,
                sources: [],
                clarification: true,
                clarificationOptions: bankReference.options,
                profile: profile,
                bankSuggestion: true,
                contextResolved: contextResolution.resolved === true,
                contextEntryId: contextResolution.entryId || null,
                contextQuestion: contextResolution.contextQuestion || null
            };
        }
        const verifiedContext = profile === 'faith-study' || profile === 'pioneer-study' ? verifiedContextFor(effectiveQuery) : '';

        // The shared reviewed registry is the first answer lane for the free-form
        // modes handled by v3. It remains available during provider, retrieval,
        // verifier, and network failure.
        if (reviewedReference) {
            return Object.assign({}, reviewedReference, {
                profile: profile,
                localMatch: reviewedReference.id,
                reviewedLocal: true,
                contextResolved: contextResolution.resolved === true,
                contextEntryId: contextResolution.entryId || null,
                contextQuestion: contextResolution.contextQuestion || null
            });
        }

        // Curated entries marked verified have been checked against their linked
        // official sources. Serve them unchanged; model rewriting can reintroduce
        // citations or claims that the source text does not contain.
        if (localReference.found && localReference.verified) {
            return {
                answer: localReference.answer,
                sources: localReference.sources,
                profile: profile,
                localMatch: localReference.key,
                verifiedGrounding: true,
                contextResolved: contextResolution.resolved === true,
                contextEntryId: contextResolution.entryId || null,
                contextQuestion: contextResolution.contextQuestion || null
            };
        }

        // Zero-token policy (Wyatt, Dec 13 2026): gospel and general misses never call
        // the AI Worker. Fail closed when the router is missing: no AI, kind local reply.
        if (!window.FocusAskRouter || !window.FocusAskRouter.aiEnabled()) {
            const normalizedMissServe = normalizedLocalServe(query, profile);
            if (normalizedMissServe) return normalizedMissServe;
            const routerForMiss = window.FocusAskRouter;
            if (routerForMiss && typeof routerForMiss.subjectCandidates === 'function') {
                const subjectHits = routerForMiss.subjectCandidates(routerForMiss.normalizeQuery(query) || query);
                if (subjectHits && subjectHits.exact) {
                    const subjectServe = bankKnowledgeReference(subjectHits.exact);
                    if (subjectServe && !subjectServe.suggestion) {
                        return Object.assign({}, subjectServe, { profile: profile, subjectMatch: subjectHits.exact,
                            contextEntryId: subjectServe.bankRecordId, contextQuestion: subjectServe.canonicalQuestion || null });
                    }
                }
                if (subjectHits && subjectHits.options && subjectHits.options.length) {
                    if (typeof routerForMiss.noteGap === 'function') routerForMiss.noteGap(query, { page: currentMode(), profile: profile });
                    return { answer: 'I do not have a reviewed answer for that exact question yet. One of these reviewed questions may be close:',
                        sources: [], clarification: true, profile: profile, bankSuggestion: true, subjectSuggestion: true,
                        clarificationOptions: subjectHits.options.map(function (question) { return { label: question, question: question }; }) };
                }
            }
            if (routerForMiss && routerForMiss.isElliptical(query)) {
                return Object.assign(routerForMiss.clarifyFollowup(null), { profile: profile });
            }
            return routerForMiss
                ? await routerForMiss.missResponse(query, { profile: profile, page: currentMode() === 'pioneers' ? 'pioneers' : 'ask' })
                : { answer: 'Thank you for asking. I don’t have a reviewed answer for that question yet, and I won’t guess.', sources: [], profile: profile, localMiss: true };
        }
        const explicitScriptureDependency = window.focusChristSourceIntegrity
            && typeof window.focusChristSourceIntegrity.isScriptureDependent === 'function'
            ? window.focusChristSourceIntegrity.isScriptureDependent(effectiveQuery)
            : /(?:D&C|Doctrine\s+and\s+Covenants|Bible|Book\s+of\s+Mormon|scripture|(?:[1-4]\s+)?[A-Za-z]+\s+\d+(?::\d+)?)/i.test(effectiveQuery);
        const sourceDependent = explicitScriptureDependency
            || profile === 'faith-study'
            || profile === 'pioneer-study'
            || /CHURCH HISTORY PAGE SOURCE CONTRACT|PIONEER PAGE HARD CONTEXT/i.test(String(additionalReference || ''));
        // Unreviewed legacy Q&A entries are quarantined: they are not evidence,
        // are not supplied to the model, and their links are not displayed as if
        // they supported a generated answer. The server researches authoritative
        // sources and independently verifies the draft before returning it.
        const resolvedReference = contextResolution.resolved
            ? 'Resolved follow-up subject: ' + contextResolution.contextLabel + '. Answer the visitor\'s original wording in that established context.'
            : '';
        const combinedReference = [resolvedReference, additionalReference || ''].filter(Boolean).join('\n\n');
        const messages = buildMessages(effectiveQuery, profile, groundedLocalReference, verifiedContext, combinedReference);
        let lastError = null;

        try {
                const researched = await requestWithRetry(messages, profile);
                const unavailable = /(?:unavailable|rate-limited|timeout|transport-failure)/i.test(researched.gatewayMode)
                    || researched.providerStatus === 429 || researched.providerStatus >= 500;
                if (unavailable && !researched.serverVerified) {
                    // An operational failure is not a source claim or a scope refusal.
                    return { answer: 'I’m unable to check our approved study sources right now. Please try again in a moment.', sources: [], profile: profile,
                        verifiedGrounding: false, sourceIntegrityPassed: false,
                        sourceIntegrityStatus: researched.gatewayMode, unavailable: true,
                        providerStatus: researched.providerStatus, providerCode: researched.providerCode,
                        sourcePolicyVersion: researched.policyVersion, clientAttempts: researched.clientAttempts || 1 };
                }
                let answer = researched.content;
                answer = removeBoilerplateClosing(answer, profile);
                answer = normalizeDisplayText(answer);
                const integrity = window.focusChristSourceIntegrity && typeof window.focusChristSourceIntegrity.guardGeneratedAnswer === 'function'
                    ? window.focusChristSourceIntegrity.guardGeneratedAnswer(answer, {
                        trustedReferenceText: researched.sources.map(function (source) { return (source.text || '') + ' ' + (source.url || ''); }).join('\n'),
                        requireTrustedScripture: true,
                        sourceDependent: sourceDependent,
                        serverVerified: researched.serverVerified
                    })
                    : { ok: false, answer: 'I cannot verify the source claim well enough to present it as authoritative.' };
                if (!integrity.ok) {
                    answer = integrity.answer;
                }
                if (!answer) throw new Error('Response removed as empty');
                return {
                    answer: answer,
                    sources: integrity.ok ? researched.sources : [],
                    profile: profile,
                    localMatch: groundedLocalReference.found ? groundedLocalReference.key : null,
                    verifiedGrounding: researched.serverVerified,
                    sourceIntegrityPassed: integrity.ok && researched.serverVerified,
                    sourceIntegrityStatus: researched.serverVerified ? (researched.gatewayMode || 'retrieval-researched-and-verified') : (researched.gatewayMode || 'verification-unavailable'),
                    sourcePolicyVersion: researched.policyVersion,
                    resolvedProfile: researched.resolvedProfile || profile,
                    classificationMode: researched.classificationMode || 'browser-classifier',
                    providerStatus: researched.providerStatus,
                    providerCode: researched.providerCode,
                    clientAttempts: researched.clientAttempts || 1,
                    contextResolved: contextResolution.resolved === true,
                    contextEntryId: contextResolution.entryId || null,
                    contextQuestion: contextResolution.contextQuestion || null
                };
        } catch (error) {
            lastError = error;
            console.warn('focusChrist Study Intelligence v3 request failed:', error && error.message ? error.message : error);
        }

        console.error('focusChrist Study Intelligence v3 failed:', lastError);
        return {
            answer: 'Your question is valid, but the answer service is temporarily unavailable. Please try again in a moment.',
            sources: [],
            profile: profile,
            localMatch: null,
            verifiedGrounding: false,
            contextResolved: contextResolution.resolved === true,
            contextEntryId: contextResolution.entryId || null,
            contextQuestion: contextResolution.contextQuestion || null
        };
    }

    function appendClarificationOptions(result, box, input) {
        if (!result.clarification || !Array.isArray(result.clarificationOptions)) return;
        const choices = document.createElement('div');
        choices.className = 'ask-clarification-options';
        choices.setAttribute('role', 'group');
        choices.setAttribute('aria-label', 'Choose a starting question');
        result.clarificationOptions.forEach(function (option) {
            const choice = document.createElement('button');
            choice.type = 'button';
            choice.className = 'ask-followup-button';
            choice.textContent = option.label;
            choice.addEventListener('click', function () {
                if (result.friendlyFallback || result.sensitiveBranchClarification) {
                    if (input.disabled) return;
                    input.value = option.question;
                    if (typeof window.sendMessage === 'function') window.sendMessage();
                    return;
                }
                input.value = option.question;
                const followup = document.getElementById('followupInput');
                const dock = document.getElementById('askFollowupDock');
                const target = followup && dock && dock.getAttribute('aria-hidden') === 'false' ? followup : input;
                target.value = option.question;
                target.focus();
            });
            choices.appendChild(choice);
        });
        // The clarification options group gets its own visible
        // section label, in the page's sources-title treatment,
        // directly above the group and only when a pill renders.
        // The text matches the group's existing aria-label.
        if (choices.children.length) {
            const heading = document.createElement('div');
            heading.className = 'sources-title ask-clarification-options-title';
            heading.textContent = result.friendlyFallback ? 'Questions you might like' : 'Choose a starting question';
            box.appendChild(heading);
        }
        box.appendChild(choices);
    }

    function appendFollowUpChips(result, box, input, messageNode) {
        // Reviewed follow-up chips (spec 3.5; addendum pattern P1,
        // primary plus related): after a reviewed-bank serve, offer
        // the served record's curated related questions as chips in
        // the answer's message area. The chips come only from the
        // bank lane's followUpChips() for the served record, so
        // suggestions and other lanes render none, and no chip is
        // invented here. A chip tap
        // submits the canonical question through the normal send path
        // (the same route the follow-up dock uses), so the follow-up
        // passes the send-path safety evaluation, askV3, Step S
        // inside the matcher, and the display gate exactly like
        // typed text. Chip labels are the records' reviewed canonical
        // questions. Directly above the group, a small section
        // heading reads "Additional questions" (Wyatt, 2026-10-24):
        // a group of question pills never renders without its
        // section label. The heading reuses the page's established
        // sources-title section-label treatment.
        if (!result || result.bankLocal !== true) return;
        if (result.bankMode !== 'focuschrist-answer-bank' || result.bankProvenance !== 'reviewed-bank') return;
        if (typeof result.bankRecordId !== 'string' || !result.bankRecordId) return;
        const lane = window.FocusChristAnswerBankLane;
        if (!lane || typeof lane.followUpChips !== 'function') return;
        const chips = lane.followUpChips(result.bankRecordId);
        if (!Array.isArray(chips) || !chips.length) return;
        const group = document.createElement('div');
        group.className = 'ask-clarification-options ask-followup-chips';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Follow-up questions');
        group.setAttribute('data-followup-for', result.bankRecordId);
        chips.forEach(function (chip) {
            if (!chip || typeof chip.question !== 'string' || !chip.question) return;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'ask-followup-button';
            button.textContent = chip.question;
            if (chip.record_id) button.setAttribute('data-followup-target', chip.record_id);
            button.addEventListener('click', function () {
                if (input.disabled) return;
                input.value = chip.question;
                if (typeof window.sendMessage === 'function') window.sendMessage();
            });
            group.appendChild(button);
        });
        if (!group.children.length) return;
        const host = messageNode && messageNode.nodeType === 1
            && typeof box.contains === 'function' && box.contains(messageNode)
            ? messageNode : box;
        const heading = document.createElement('div');
        heading.className = 'sources-title ask-followup-chips-title';
        heading.textContent = 'Additional questions';
        host.appendChild(heading);
        host.appendChild(group);
        box.scrollTop = box.scrollHeight;
    }

    function loadingNode() {
        const node = document.createElement('div');
        node.className = 'loading';
        node.setAttribute('role', 'status');
        node.textContent = 'Thinking through your question...';
        return node;
    }

    function clearAskPendingPresentation(input, button) {
        if (activeAskLoading && activeAskLoading.isConnected) activeAskLoading.remove();
        activeAskLoading = null;
        if (input) input.disabled = false;
        if (button) {
            button.disabled = false;
            button.textContent = 'Ask';
        }
    }

    function installAskSendMessage() {
        window.sendMessage = async function () {
            const input = document.getElementById('userInput');
            const button = document.getElementById('sendBtn');
            const box = document.getElementById('chatBox');
            if (!input || !button || !box || typeof window.addMessage !== 'function') return;
            const question = input.value.trim();
            if (!question) return;
            const safety = window.focusChristQuestionSafety && typeof window.focusChristQuestionSafety.evaluate === 'function'
                ? window.focusChristQuestionSafety.evaluate(question)
                : { allowed: !(typeof window.containsInappropriate === 'function' && window.containsInappropriate(question)), response: '' };
            if (!safety.allowed) {
                input.value = '';
                window.addMessage(safety.response || 'Please rephrase the question respectfully.', false, []);
                if (safety.kind === 'respect-boundary' && Array.isArray(safety.options) && safety.options.length)
                    appendClarificationOptions({clarification:true,sensitiveBranchClarification:true,clarificationOptions:safety.options},box,input);
                try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
                return;
            }
            const requestId = ++askRequestSerial;

            box.querySelectorAll('.welcome, .ask-welcome').forEach(function (node) { node.remove(); });
            window.addMessage(question, true, []);
            input.value = '';
            input.disabled = true;
            button.disabled = true;
            button.textContent = 'Thinking...';
            const loading = loadingNode();
            activeAskLoading = loading;
            box.appendChild(loading);
            box.scrollTop = box.scrollHeight;

            try {
                const result = await askV3(question, '');
                if (requestId !== askRequestSerial) return;
                if (loading.isConnected) loading.remove();
                remember(question, result.answer, result);
                const answerNode = window.addMessage(result.answer, false, result.sources, reviewedBankServeMarker(result) || (result.reviewedContextQuery ? { reviewedContext: result } : undefined));
                appendClarificationOptions(result, box, input);
                appendFollowUpChips(result, box, input, answerNode);
            } catch (error) {
                if (requestId !== askRequestSerial) return;
                console.error('focusChrist Ask v3 error:', error);
                if (loading.isConnected) loading.remove();
                window.addMessage('I could not complete that answer just now. Please try again.', false, []);
            } finally {
                if (requestId !== askRequestSerial) return;
                clearAskPendingPresentation(input, button);
                try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
            }
        };
    }

    function installWhenReady() {
        window.focusChristStudyAskV3 = askV3;
        window.askAI = function (query, contextEntries) { return askV3(query, contextEntries || ''); };
        window.focusChristCancelAskRequests = function () {
            askRequestSerial += 1;
            if (currentMode() === 'ask') clearAskPendingPresentation(
                document.getElementById('userInput'), document.getElementById('sendBtn'));
            if (typeof conversationHistory !== 'undefined' && Array.isArray(conversationHistory)) conversationHistory.length = 0;
            try { sessionStorage.removeItem('focuschrist_history'); } catch (_error) {}
        };
        if (currentMode() === 'ask') installAskSendMessage();
        document.documentElement.setAttribute('data-focuschrist-study-intelligence-version', '3');
        console.info('focusChrist Study Intelligence policy ' + POLICY_VERSION + ' active.');
    }

    installWhenReady();
})();
