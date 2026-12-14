(function () {
    'use strict';

    const relatedStudyRules = [
        { terms: ['jesus christ', 'savior', 'redeemer', 'atonement', 'resurrection'], label: 'What Do Latter-day Saints Believe About Jesus Christ?', url: 'answers/jesus-christ-latter-day-saint-beliefs.html' },
        { terms: ['christian', 'christians'], label: 'Are Latter-day Saints Christian?', url: 'answers/are-latter-day-saints-christian.html' },
        { terms: ['book of mormon', 'another testament'], label: 'What Is the Book of Mormon?', url: 'answers/what-is-the-book-of-mormon.html' },
        { terms: ['bible', 'scripture together', 'two witnesses'], label: 'How Do the Bible and Book of Mormon Work Together?', url: 'answers/bible-and-book-of-mormon-together.html' },
        { terms: ['temple', 'temples', 'endowment', 'sealing'], label: 'Why Do Latter-day Saints Build Temples?', url: 'answers/why-latter-day-saints-build-temples.html' },
        { terms: ['death', 'after death', 'spirit world', 'life after death'], label: 'What Do Latter-day Saints Believe Happens After Death?', url: 'answers/what-happens-after-death.html' },
        { terms: ['joseph smith', 'first vision', 'restoration'], label: 'Who Was Joseph Smith?', url: 'answers/who-was-joseph-smith.html' },
        { terms: ['prayer', 'revelation', 'holy ghost', 'spirit', 'answer from god', 'answers from god'], label: 'How Do Prayer and Personal Revelation Work?', url: 'answers/prayer-and-personal-revelation.html' },
        { terms: ['family', 'families', 'children', 'eternal family'], label: 'Why Are Families Important in Latter-day Saint Belief?', url: 'answers/why-families-are-important.html' },
        { terms: ['trial', 'trials', 'adversity', 'suffering', 'grief', 'hard time', 'difficult time'], label: 'How Can Faith in Jesus Christ Help During Trials?', url: 'answers/faith-in-jesus-christ-during-trials.html' }
    ];

    let followupInput = null;
    let followupButton = null;
    let followupBusy = false;

    function createWelcome() {
        const welcome = document.createElement('div');
        welcome.className = 'welcome ask-welcome';

        const heading = document.createElement('h3');
        heading.textContent = 'Begin with a sincere question.';
        welcome.appendChild(heading);

        const copy = document.createElement('p');
        copy.textContent = 'You can type your own question above or choose one of the suggested questions. The purpose is to help you study more deeply and keep Jesus Christ at the center.';
        welcome.appendChild(copy);

        const sub = document.createElement('p');
        sub.className = 'welcome-sub';
        sub.textContent = 'Scripture and official Church resources are linked whenever available.';
        welcome.appendChild(sub);
        return welcome;
    }

    function restoreRefinedWelcome() {
        const chatBox = document.getElementById('chatBox');
        if (!chatBox) return;
        chatBox.replaceChildren(createWelcome());
    }

    function ensureFollowupStyles() {
        if (document.getElementById('ask-followup-styles')) return;
        const style = document.createElement('style');
        style.id = 'ask-followup-styles';
        style.textContent = `
            body.fc-site .ask-continue-card,
            body.fc-site .ask-study-card,
            body.fc-site .ask-topic-card {
                background: var(--fc-panel-fill, var(--fc-card-fill));
                border-color: var(--fc-panel-border, var(--fc-line));
                border-radius: var(--fc-radius, 12px);
                box-shadow: var(--fc-panel-shadow);
            }
            body.fc-site .ask-continue-card:is(:hover, :focus-visible) {
                background: var(--fc-panel-hover-fill, var(--fc-card-fill));
                border-color: var(--fc-line-strong);
            }

            .ask-followup-dock {
                position: relative;
                width: 100%;
                margin: 0;
                max-height: 0;
                overflow: hidden;
                opacity: 0;
                pointer-events: none;
                transform: translateY(10px);
                transition: opacity .22s ease, transform .22s ease, max-height .22s ease, margin .22s ease;
            }
            .ask-followup-dock.visible {
                margin-top: 14px;
                max-height: 190px;
                opacity: 1;
                pointer-events: auto;
                transform: translateY(0);
            }
            .ask-followup-shell {
                padding: 12px 14px 11px;
                border: 1px solid rgba(201,169,97,.42);
                border-radius: 16px;
                background: linear-gradient(145deg, rgba(31,24,17,.98), rgba(18,14,10,.99));
                box-shadow: 0 10px 28px rgba(0,0,0,.34);
            }
            .ask-followup-label {
                margin: 0 0 7px 4px;
                color: #c9a961;
                font-size: .72rem;
                font-weight: 700;
                letter-spacing: 1.4px;
                text-transform: uppercase;
            }
            .ask-followup-form {
                display: grid;
                grid-template-columns: minmax(0, 1fr) auto;
                gap: 9px;
                align-items: center;
            }
            .ask-followup-input {
                width: 100%;
                min-width: 0;
                padding: 13px 17px;
                border: 1px solid rgba(201,169,97,.42);
                border-radius: 24px;
                box-sizing: border-box;
                min-height: calc(1.3em + 28px);
                line-height: 1.3;
                resize: vertical;
                overflow-y: hidden;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                background: rgba(255,255,255,.05);
                color: #fff;
                font: inherit;
                font-size: .95rem;
            }
            .ask-followup-input::placeholder { color: #8f8477; }
            .ask-followup-input:focus {
                outline: none;
                border-color: #e0c982;
                box-shadow: 0 0 0 3px rgba(201,169,97,.10);
            }
            .ask-clarification-options {
                display: flex;
                flex-wrap: wrap;
                gap: 10px;
                margin: 12px 0 20px;
            }
            .ask-clarification-options .ask-followup-button {
                min-height: 44px;
                max-width: 100%;
                white-space: normal;
                padding: 10px 16px;
            }
            .ask-followup-button {
                min-height: 44px;
                padding: 0 20px;
                border: 1px solid #c9a961;
                border-radius: 999px;
                background: #c9a961;
                color: #171109;
                font-weight: 700;
                white-space: nowrap;
                cursor: pointer;
            }
            .ask-followup-button:hover,
            .ask-followup-button:focus-visible { background: #e0c982; outline: none; }
            .ask-followup-button:disabled {
                opacity: .62;
                cursor: wait;
            }
            .ask-followup-note {
                margin: 7px 4px 0;
                color: #8f8477;
                font-size: .72rem;
                line-height: 1.35;
            }
            @media (max-width: 640px) {
                .ask-followup-dock.visible { margin-top: 10px; }
                .ask-followup-shell { padding: 10px; border-radius: 13px; }
                .ask-followup-label { font-size: .68rem; }
                .ask-followup-form { grid-template-columns: minmax(0, 1fr) auto; gap: 7px; }
                .ask-followup-input { padding: 12px 14px; font-size: .9rem; }
                .ask-followup-button { min-height: 42px; padding: 0 14px; font-size: .82rem; }
                .ask-followup-note { display: none; }
            }
        `;
        document.head.appendChild(style);
    }

    function setFollowupVisible(visible) {
        const dock = document.getElementById('askFollowupDock');
        if (!dock) return;
        dock.classList.toggle('visible', Boolean(visible));
        dock.setAttribute('aria-hidden', visible ? 'false' : 'true');
    }

    function setFollowupBusy(busy) {
        followupBusy = Boolean(busy);
        if (followupInput) followupInput.disabled = followupBusy;
        if (followupButton) {
            followupButton.disabled = followupBusy;
            followupButton.textContent = followupBusy ? 'Thinking…' : 'Ask';
        }
    }

    function focusFollowupComposer() {
        if (!followupInput || followupBusy || !followupInput.isConnected) return;
        try { followupInput.focus({ preventScroll: true }); } catch (_error) { followupInput.focus(); }
    }

    function submitFollowup() {
        if (!followupInput || followupBusy) return;
        const question = followupInput.value.trim();
        if (!question) {
            followupInput.focus();
            return;
        }

        const primaryInput = document.getElementById('userInput');
        if (!primaryInput || typeof window.sendMessage !== 'function') return;

        primaryInput.value = question;
        followupInput.value = '';
        setFollowupBusy(true);
        focusConversation();
        window.sendMessage();
    }

    function initFollowupComposer() {
        if (document.getElementById('askFollowupDock')) return;
        ensureFollowupStyles();

        const dock = document.createElement('aside');
        dock.id = 'askFollowupDock';
        dock.className = 'ask-followup-dock';
        dock.setAttribute('data-focuschrist-followup-composer', 'true');
        dock.setAttribute('aria-label', 'Ask a follow-up question');
        dock.setAttribute('aria-hidden', 'true');

        const shell = document.createElement('div');
        shell.className = 'ask-followup-shell';

        const label = document.createElement('div');
        label.className = 'ask-followup-label';
        label.textContent = 'Continue the conversation';
        shell.appendChild(label);

        const form = document.createElement('form');
        form.className = 'ask-followup-form';
        form.addEventListener('submit', function (event) {
            event.preventDefault();
            submitFollowup();
        });

        followupInput = document.createElement('textarea');
        followupInput.id = 'followupInput';
        followupInput.className = 'ask-followup-input';
        followupInput.rows = 1;
        followupInput.placeholder = 'Ask a follow-up question…';
        followupInput.autocomplete = 'off';
        followupInput.setAttribute('aria-describedby', 'ask-followup-help');
        followupInput.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
                event.preventDefault();
                submitFollowup();
            }
        });
        enableGrowingComposer(followupInput);
        followupInput.setAttribute('aria-label', 'Ask a follow-up question in the current conversation');
        form.appendChild(followupInput);

        followupButton = document.createElement('button');
        followupButton.className = 'ask-followup-button';
        followupButton.type = 'submit';
        followupButton.textContent = 'Ask';
        form.appendChild(followupButton);

        shell.appendChild(form);

        const note = document.createElement('div');
        note.className = 'ask-followup-note';
        note.id = 'ask-followup-help';
        note.textContent = 'Enter to send. Shift+Enter for a new line. Your previous questions and answers remain part of this conversation. Use Clear Conversation above when you want to start over.';
        shell.appendChild(note);

        dock.appendChild(shell);

        const chatBox = document.getElementById('chatBox');
        if (chatBox) {
            chatBox.insertAdjacentElement('beforebegin', dock);
        } else {
            document.body.appendChild(dock);
        }

        if (chatBox && chatBox.querySelector('.bot-message')) setFollowupVisible(true);
    }

    function preferredScrollBehavior() {
        return 'instant';
    }

    function fixedHeaderOffset() {
        const header = document.querySelector('.nav[data-focuschrist-header="standard"]');
        if (!header) return 20;
        const style = window.getComputedStyle(header);
        if (style.position !== 'fixed' && style.position !== 'sticky') return 20;
        return Math.ceil(header.getBoundingClientRect().bottom) + 24;
    }

    function scrollPageToElement(element) {
        if (!element) return;
        const top = element.getBoundingClientRect().top + window.scrollY - fixedHeaderOffset();
        window.scrollTo({
            top: Math.max(0, top),
            behavior: preferredScrollBehavior()
        });
    }

    function ensureAskEntryStyles() {
        if (document.getElementById('ask-entry-styles')) return;
        const style = document.createElement('style');
        style.id = 'ask-entry-styles';
        style.textContent = `
            html[data-focuschrist-ask-entry-active] .ask-study-card {
                border-color: rgba(240,195,106,.70);
                box-shadow: 0 24px 70px rgba(4,17,23,.36), 0 0 0 3px rgba(240,195,106,.10);
            }
        `;
        document.head.appendChild(style);
    }

    function focusAskComposer(updateHash) {
        const card = document.querySelector('.ask-study-card');
        const input = document.getElementById('userInput');
        if (!card || !input) return;

        card.id = 'ask-question';
        document.documentElement.setAttribute('data-focuschrist-ask-entry-active', 'true');
        scrollPageToElement(card);

        window.setTimeout(function () {
            try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
        }, 260);

        if (updateHash && window.history && typeof window.history.replaceState === 'function') {
            window.history.replaceState(null, '', '#ask-question');
        }
    }

    function initTopAskEntry() {
        const card = document.querySelector('.ask-study-card');
        const intro = document.querySelector('.fc-page-intro .fc-container--standard');
        const input = document.getElementById('userInput');
        if (!card || !intro || !input) return;

        ensureAskEntryStyles();
        card.id = 'ask-question';

        const link = document.querySelector('[data-focuschrist-top-ask-cta] a');
        link?.addEventListener('click', function (event) {
            if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            focusAskComposer(true);
        });
        input.addEventListener('focus', function () {
            document.documentElement.setAttribute('data-focuschrist-ask-entry-active', 'true');
        });

        window.addEventListener('hashchange', function () {
            if (window.location.hash === '#ask-question') focusAskComposer(false);
        });

        if (window.location.hash === '#ask-question') {
            window.setTimeout(function () { focusAskComposer(false); }, 90);
        }
    }

    function focusConversation() {
        const conversation = document.getElementById('conversation-heading');
        if (conversation) scrollPageToElement(conversation);
        const chatBox = document.getElementById('chatBox');
        if (chatBox && typeof chatBox.removeAttribute === 'function') chatBox.removeAttribute('data-focuschrist-latest-first');
    }

    function promoteLatestExchangeToTop(answerCandidate) {
        const chatBox = document.getElementById('chatBox');
        if (!chatBox) return;
        if (chatBox.getAttribute('data-focuschrist-latest-first') === 'true') return;
        const answers = chatBox.querySelectorAll('.bot-message');
        const users = chatBox.querySelectorAll('.user-message');
        const answer = answerCandidate && answerCandidate.classList && answerCandidate.classList.contains('bot-message')
            ? answerCandidate
            : (answers.length ? answers[answers.length - 1] : null);
        const user = answer && answer.previousElementSibling && answer.previousElementSibling.classList.contains('user-message')
            ? answer.previousElementSibling
            : (users.length ? users[users.length - 1] : null);
        if (!answer) return;
        const first = chatBox.firstElementChild;
        if (user && user !== first) chatBox.insertBefore(user, first);
        const answerAnchor = user && user.isConnected ? user.nextSibling : chatBox.firstElementChild;
        if (answer !== answerAnchor) chatBox.insertBefore(answer, answerAnchor);
        chatBox.setAttribute('data-focuschrist-latest-first', 'true');
    }

    function focusLatestAnswer(answerCandidate) {
        const chatBox = document.getElementById('chatBox');
        if (!chatBox) return;
        if (typeof promoteLatestExchangeToTop === 'function') promoteLatestExchangeToTop(answerCandidate);
        const answers = chatBox.querySelectorAll('.bot-message');
        if (!answers.length) return;

        const answer = answerCandidate && answerCandidate.classList && answerCandidate.classList.contains('bot-message')
            ? answerCandidate
            : (typeof promoteLatestExchangeToTop === 'function' ? answers[0] : answers[answers.length - 1]);
        // Anchor the exchange that owns this answer: its own
        // preceding user message when it has one, wherever the
        // latest-first promotion has placed the pair. Taking the
        // first user message in the box here anchored every later
        // exchange to the first question whenever a follow-up
        // arrived by a chip click, the one send path that does not
        // clear the latest-first marker, so no promotion runs for it.
        const exchangeStart = answer.previousElementSibling && answer.previousElementSibling.classList
            && answer.previousElementSibling.classList.contains('user-message')
            ? answer.previousElementSibling
            : answer;
        const exchangeTopInsideChat = exchangeStart.getBoundingClientRect().top
            - chatBox.getBoundingClientRect().top + chatBox.scrollTop;
        chatBox.scrollTo({
            top: Math.max(0, exchangeTopInsideChat - 18),
            behavior: 'instant'
        });

        // Bring the answer into view, including when the transcript has its own scrollbar.
        const transcriptTarget = chatBox.scrollHeight > chatBox.clientHeight + 2 ? chatBox : answer;
        const dock = document.getElementById('askFollowupDock');
        const dockVisible = dock && dock.classList.contains('visible') && dock.getAttribute('aria-hidden') !== 'true';
        // Keep the follow-up field above the transcript visible together with
        // the beginning of the answer whenever the viewport has room for both.
        const composerAndAnswerFit = dockVisible
            && transcriptTarget.getBoundingClientRect().top - dock.getBoundingClientRect().top + 120
                <= window.innerHeight - fixedHeaderOffset();
        scrollPageToElement(composerAndAnswerFit ? dock : transcriptTarget);

        // Source links, scripture verification, and related-study content can
        // extend the newest answer after the first layout pass. Re-run the
        // same exchange anchor once the browser has settled those additions so
        // later questions do not drift above the viewport.
        const anchoredTranscriptTop = chatBox.scrollTop;
        const anchoredPageTop = window.scrollY;
        window.setTimeout(function () {
            // Do not pull the transcript away from a link or follow-up
            // after someone has started scrolling to it.
            if (!answer.isConnected
                || Math.abs(chatBox.scrollTop - anchoredTranscriptTop) > 1
                || Math.abs(window.scrollY - anchoredPageTop) > 1) return;
            focusLatestAnswerSettled(answer);
        }, 180);
    }

    function focusLatestAnswerSettled(answer) {
        const chatBox = document.getElementById('chatBox');
        if (!chatBox || !answer || !answer.isConnected) return;
        if (typeof promoteLatestExchangeToTop === 'function') promoteLatestExchangeToTop(answer);
        const exchangeStart = answer.previousElementSibling && answer.previousElementSibling.classList
            && answer.previousElementSibling.classList.contains('user-message')
            ? answer.previousElementSibling
            : answer;
        const exchangeTopInsideChat = exchangeStart.getBoundingClientRect().top
            - chatBox.getBoundingClientRect().top + chatBox.scrollTop;
        chatBox.scrollTo({ top: Math.max(0, exchangeTopInsideChat - 18), behavior: 'instant' });
        const dock = document.getElementById('askFollowupDock');
        const dockVisible = dock && dock.classList.contains('visible') && dock.getAttribute('aria-hidden') !== 'true';
        const transcriptTarget = chatBox.scrollHeight > chatBox.clientHeight + 2 ? chatBox : answer;
        scrollPageToElement(dockVisible ? dock : transcriptTarget);
    }

    function submitQuestion(question) {
        const input = document.getElementById('userInput');
        if (!input || !question) return;
        input.value = question;
        input.focus();
        if (typeof window.sendMessage === 'function') {
            focusConversation();
            window.sendMessage();
        }
    }

    function initStarterQuestions() {
        document.querySelectorAll('[data-ask-starter]').forEach(function (button) {
            button.addEventListener('click', function () {
                submitQuestion(button.getAttribute('data-question') || button.textContent.trim());
            });
        });
    }
    window.focusChristInitAskStarters = initStarterQuestions;

    function initTopicCards() {
        document.querySelectorAll('.ask-topic-toggle').forEach(function (toggle) {
            toggle.addEventListener('click', function () {
                const card = toggle.closest('.ask-topic-card');
                if (!card) return;
                const open = !card.classList.contains('open');
                document.querySelectorAll('.ask-topic-card.open').forEach(function (other) {
                    if (other !== card) {
                        other.classList.remove('open');
                        const otherToggle = other.querySelector('.ask-topic-toggle');
                        if (otherToggle) otherToggle.setAttribute('aria-expanded', 'false');
                    }
                });
                card.classList.toggle('open', open);
                toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
        });

        document.querySelectorAll('[data-ask-topic]').forEach(function (button) {
            button.addEventListener('click', function () {
                const topic = button.getAttribute('data-ask-topic');
                if (!topic) return;
                // Route topics through the same final controller as typed questions.
                // The legacy inline askTopic path bypasses request ownership and the
                // shared reviewed-local first lane.
                submitQuestion('Tell me about ' + topic);
            });
        });
    }
    window.focusChristInitAskTopicCards = initTopicCards;

    function initAutomaticConversationFollow() {
        const sendButton = document.getElementById('sendBtn');
        const input = document.getElementById('userInput');

        if (sendButton) {
            sendButton.addEventListener('click', function () {
                focusConversation();
            });
        }

        if (input) {
            input.addEventListener('keypress', function (event) {
                if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
                    focusConversation();
                }
            });
        }
    }

    function findRelatedStudy(questionText) {
        const normalized = (questionText || '').toLowerCase();
        return relatedStudyRules.find(function (rule) {
            return rule.terms.some(function (term) { return normalized.includes(term); });
        }) || null;
    }

    function addRelatedStudyToLatestAnswer(answerCandidate) {
        const chatBox = document.getElementById('chatBox');
        if (!chatBox) return;
        const answers = chatBox.querySelectorAll('.bot-message');
        if (!answers.length) return;
        const answer = answerCandidate && answerCandidate.classList && answerCandidate.classList.contains('bot-message')
            ? answerCandidate
            : answers[0];
        if (answer.querySelector('.ask-related-study')) return;

        const pairedUser = answer.previousElementSibling && answer.previousElementSibling.classList
            && answer.previousElementSibling.classList.contains('user-message')
            ? answer.previousElementSibling
            : null;
        const userMessages = chatBox.querySelectorAll('.user-message');
        if (!pairedUser && !userMessages.length) return;
        const question = (pairedUser || userMessages[0]).textContent || '';
        const related = findRelatedStudy(question);
        if (!related) return;

        const wrap = document.createElement('div');
        wrap.className = 'ask-related-study';
        wrap.setAttribute('data-focuschrist-related-study', 'true');
        wrap.appendChild(document.createTextNode('Continue studying: '));
        const link = document.createElement('a');
        link.href = related.url;
        link.textContent = related.label;
        wrap.appendChild(link);
        answer.appendChild(wrap);
    }

    function initRelatedStudyObserver() {
        const chatBox = document.getElementById('chatBox');
        if (!chatBox || typeof MutationObserver === 'undefined') return;
        chatBox.addEventListener('focuschrist:answer-ready', function (event) {
            window.setTimeout(function () {
                if (!event.target || !event.target.classList || !event.target.classList.contains('bot-message')) return;
                const newerQuestion = Array.from(chatBox.querySelectorAll('.user-message')).some(function (question) {
                    return Boolean(event.target.compareDocumentPosition(question) & 4);
                });
                if (newerQuestion) return;
                addRelatedStudyToLatestAnswer(event.target);
                setFollowupVisible(true);
                setFollowupBusy(false);
                focusLatestAnswer(event.target);
                if (typeof focusFollowupComposer === 'function') focusFollowupComposer();
            }, 60);
        });
        const observer = new MutationObserver(function (mutations) {
            let addedAnswer = null;
            mutations.forEach(function (mutation) {
                if (addedAnswer) return;
                Array.from(mutation.addedNodes || []).forEach(function (node) {
                    if (addedAnswer || node.nodeType !== 1) return;
                    if (!node.isConnected || node.hasAttribute('data-scripture-pending')) return;
                    if (node.classList && node.classList.contains('bot-message')) {
                        addedAnswer = node;
                    } else if (typeof node.querySelector === 'function') {
                        addedAnswer = node.querySelector('.bot-message');
                    }
                });
            });
            if (addedAnswer) {
                window.setTimeout(function () {
                    if (addedAnswer.hasAttribute('data-scripture-pending')) return;
                    addRelatedStudyToLatestAnswer(addedAnswer);
                    setFollowupVisible(true);
                    setFollowupBusy(false);
                    focusLatestAnswer(addedAnswer);
                    if (typeof focusFollowupComposer === 'function') focusFollowupComposer();
                }, 60);
            }
        });
        observer.observe(chatBox, { childList: true, subtree: true });
    }

    function initNewQuestionButton() {
        const button = document.getElementById('clearBtn');
        const conversationButton = document.getElementById('conversationClearBtn');
        if (!button) return;
        const originalClear = typeof window.clearChat === 'function' ? window.clearChat : null;
        if (originalClear) {
            window.clearChat = function () {
                if (typeof window.focusChristCancelAskRequests === 'function') window.focusChristCancelAskRequests();
                originalClear();
                const primaryInput = document.getElementById('userInput');
                const primaryButton = document.getElementById('sendBtn');
                if (primaryInput) primaryInput.disabled = false;
                if (primaryButton) {
                    primaryButton.disabled = false;
                    primaryButton.textContent = 'Ask';
                }
                restoreRefinedWelcome();
                setFollowupVisible(false);
                setFollowupBusy(false);
                if (followupInput) followupInput.value = '';
            };
        }
        button.addEventListener('click', function () {
            window.setTimeout(function () {
                focusAskComposer(false);
            }, 0);
        });
        if (conversationButton) {
            conversationButton.addEventListener('click', function () {
                if (typeof window.clearChat === 'function') window.clearChat();
                window.setTimeout(function () {
                    focusAskComposer(false);
                }, 0);
            });
        }
    }

    function enableGrowingComposer(input) {
        if (!input || input.tagName !== 'TEXTAREA' || input.dataset.growingComposer) return;
        input.dataset.growingComposer = 'true';
        function resize() {
            if (!input.isConnected || input.getClientRects().length === 0) return;
            const style = window.getComputedStyle(input);
            const border = (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0);
            input.style.height = 'auto';
            input.style.height = Math.max(parseFloat(style.minHeight) || 0, input.scrollHeight + border) + 'px';
        }
        function schedule() { window.requestAnimationFrame(resize); }
        input.addEventListener('input', schedule);
        // Context bridges and the existing Ask controller assign .value directly.
        // Preserve the native value contract while resizing those prefills too.
        const value = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
        Object.defineProperty(input, 'value', {configurable:true, get:function () { return value.get.call(this); }, set:function (next) { value.set.call(this, next); schedule(); }});
        if (window.ResizeObserver) {
            let width = -1;
            new ResizeObserver(function (entries) {
                const next = entries[0].contentRect.width;
                if (next !== width) { width = next; schedule(); }
            }).observe(input);
        } else { window.addEventListener('resize', schedule); }
        window.addEventListener('load', schedule, {once:true});
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
        schedule();
    }

    function initInputLabeling() {
        const input = document.getElementById('userInput');
        if (!input) return;
        input.setAttribute('aria-label', 'Ask a question about Jesus Christ, scripture, or Latter-day Saint belief');
        input.setAttribute('autocomplete', 'off');
        enableGrowingComposer(input);
    }

    document.addEventListener('DOMContentLoaded', function () {
        initTopAskEntry();
        initFollowupComposer();
        initStarterQuestions();
        initTopicCards();
        initAutomaticConversationFollow();
        initRelatedStudyObserver();
        initNewQuestionButton();
        initInputLabeling();
    });
})();
