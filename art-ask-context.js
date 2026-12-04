/* focusChrist contextual artwork study bridge for Ask.
 * Activated when Ask receives artwork or Watch study context.
 * Keeps the selected artwork/topic visible and provides an exact return path.
 */
(function () {
    'use strict';

    function safeReturnUrl(raw, art) {
        const fallback = 'art.html?art=' + encodeURIComponent(art || 'This artwork');
        if (!raw) return fallback;
        try {
            const url = new URL(raw, window.location.href);
            if (url.origin !== window.location.origin) return fallback;
            const heroPaths = ["/answers/plan-of-salvation.html", "/answers/holy-ghost.html", "/answers/aaronic-priesthood-restoration.html", "/answers/melchizedek-priesthood-restoration.html", "/birth-of-christ.html", "/book-of-mormon-evidences.html", "/church-history.html", "/answers.html", "/art.html", "/pioneers.html", "/about.html", "/watch.html", "/404.html", "/missionary.html", "/ask.html", "/index.html", "/art-study/suffer-the-little-children.html", "/art-study/be-still.html", "/art-study/the-living-christ.html", "/art-study/the-good-shepherd.html", "/answers/what-is-the-book-of-mormon.html", "/answers/are-latter-day-saints-christian.html", "/answers/what-happens-after-death.html", "/answers/who-was-joseph-smith.html", "/answers/why-latter-day-saints-build-temples.html", "/answers/divorce-and-faith.html", "/answers/jesus-christ-latter-day-saint-beliefs.html", "/answers/why-families-are-important.html", "/answers/bible-and-book-of-mormon-together.html", "/answers/faith-in-jesus-christ-during-trials.html", "/answers/prayer-and-personal-revelation.html", "/answers/death-of-a-child.html", "/answers/god-our-heavenly-father.html", "/answers/grief-and-faith.html", "/answers/look-unto-me-doctrine-and-covenants-6-36.html", "/answers/restored-church-of-jesus-christ.html", "/answers/stand-forever.html", "/answers/what-is-eternal-marriage.html", "/atonement.html", "/joseph-smith-likeness.html", "/joseph-smith-portrait-research.html", "/answers/settle-this-in-your-hearts.html", "/timeline.html"];
            if (url.searchParams.get('hero') === '1' && heroPaths.includes(url.pathname)) {
                return url.pathname + '?hero=1';
            }
            // Supporting artwork returns to its lesson, not the gallery. Keep
            // only a known local page and a plain fragment; discard query data.
            const studyPaths = heroPaths.concat(['/come-follow-me.html', '/general-conference.html', '/answers/abrahamic-covenant.html']);
            if (!['/art.html', '/index.html', '/ask.html'].includes(url.pathname) && studyPaths.includes(url.pathname) && /^#[A-Za-z][A-Za-z0-9_.:-]*$/.test(url.hash)) {
                return url.pathname + url.hash;
            }
            const artStudyPages = ['/art-study/be-still.html', '/art-study/suffer-the-little-children.html', '/art-study/the-good-shepherd.html', '/art-study/the-living-christ.html'];
            if (!url.search && !url.hash && artStudyPages.includes(url.pathname)) return url.pathname;
            if (url.pathname === '/index.html') {
                const key = url.searchParams.get('artwork');
                const homeArtwork = ['home-come-and-see', 'home-seek-study', 'home-light-through-study'];
                if (!homeArtwork.includes(key)) return fallback;
                return url.pathname + '?artwork=' + encodeURIComponent(key);
            }
            if (!url.pathname.toLowerCase().endsWith('/art.html')) return fallback;
            return url.pathname.split('/').pop() + url.search + url.hash;
        } catch (_error) {
            return fallback;
        }
    }

    function safeWatchReturn(raw) {
        const fallback = '/watch.html#watch-topics';
        try {
            const url = new URL(raw || fallback, window.location.href);
            const sections = ['watch-topics', 'featured-study', 'life-of-christ', 'book-of-mormon', 'prayer-and-revelation', 'hope-in-trials', 'restoration-and-history', 'temples-and-family', 'love-and-service'];
            if (url.origin !== window.location.origin || url.pathname !== '/watch.html') return fallback;
            return sections.includes(url.hash.slice(1)) ? '/watch.html' + url.hash : fallback;
        } catch (_error) { return fallback; }
    }

    function safeStudyReturn(raw, study) {
        const covenant = study === 'Abrahamic Covenant';
        const fallback = covenant ? '/answers/abrahamic-covenant.html' : '/book-of-mormon-evidences.html';
        try {
            const url = new URL(raw || fallback, window.location.href);
            const sections = covenant ? ['a-promise-to-live-by', 'abraham-and-sarah', 'every-family', 'god-remembers', 'jacob-at-bethel', 'jacob-becomes-israel', 'christ-at-the-heart', 'risen-lord', 'our-day', 'nearer-to-him'] : ['explore-evidences', 'reading-paths', 'translation', 'manuscripts', 'english-language', 'witnesses', 'literary-patterns', 'alma-36', 'voices', 'ancient-context', 'open-questions', 'come-to-christ', 'study-method', 'source-library'];
            if (url.origin !== window.location.origin || url.pathname !== fallback) return fallback;
            return fallback + (sections.includes(url.hash.slice(1)) ? url.hash : '');
        } catch (_error) { return fallback; }
    }

    function safeTopicReturn(raw) {
        const fallback = '/answers.html';
        const pages = ['/history/emma-hale-smith.html', '/answers/plan-of-salvation.html', '/answers/holy-ghost.html', '/come-follow-me.html', '/atonement.html', '/church-history.html', '/joseph-smith-likeness.html', '/joseph-smith-portrait-research.html', '/missionary.html', '/pioneers.html', '/answers/bible-and-book-of-mormon-together.html', '/answers/god-our-heavenly-father.html', '/answers/grief-and-faith.html', '/answers/look-unto-me-doctrine-and-covenants-6-36.html', '/answers/restored-church-of-jesus-christ.html', '/answers/settle-this-in-your-hearts.html', '/answers/stand-forever.html', '/answers/what-is-eternal-marriage.html'];
        try {
            const url = new URL(raw || fallback, window.location.href);
            if (url.origin !== window.location.origin || !pages.includes(url.pathname)) return fallback;
            return url.pathname + (/^#[A-Za-z][A-Za-z0-9_.:-]*$/.test(url.hash) ? url.hash : '');
        } catch (_error) { return fallback; }
    }

    function ensureStyles() {
        if (document.getElementById('focuschrist-art-ask-context-styles')) return;
        const style = document.createElement('style');
        style.id = 'focuschrist-art-ask-context-styles';
        style.textContent = `
            .ask-art-context{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;margin:0 0 20px;padding:14px 16px;border:1px solid rgba(201,169,97,.38);border-radius:16px;background:linear-gradient(145deg,rgba(35,56,62,.96),rgba(20,38,46,.98));box-shadow:0 12px 34px rgba(4,17,23,.18)}
            .ask-art-context-kicker{display:block;margin-bottom:3px;color:#e0c982;font-size:.7rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
            .ask-art-context-title{display:block;color:#f5efe2;font-family:Georgia,'Times New Roman',serif;font-size:1.1rem;line-height:1.2}
            .ask-art-context-topic{display:block;margin-top:4px;color:#b8c7ca;font-size:.78rem;line-height:1.4}
            .ask-art-context-return,.ask-art-return-float{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:8px 13px;border:1px solid rgba(224,201,130,.68);border-radius:999px;background:rgba(224,201,130,.10);color:#f1d990!important;text-decoration:none!important;font-size:.78rem;font-weight:800}
            .ask-art-context-return:hover,.ask-art-context-return:focus-visible,.ask-art-return-float:hover,.ask-art-return-float:focus-visible{background:#e0c982;color:#17262d!important;outline:none}
            .ask-art-return-float{position:fixed;right:18px;bottom:18px;z-index:1100;max-width:min(310px,calc(100vw - 36px));background:rgba(20,38,46,.96);box-shadow:0 10px 32px rgba(0,0,0,.30);backdrop-filter:blur(10px)}
            @media(max-width:640px){.ask-art-context{grid-template-columns:1fr}.ask-art-context-return{width:100%}.ask-art-return-float{right:12px;bottom:12px;max-width:calc(100vw - 24px);font-size:.74rem}}
        `;
        document.head.appendChild(style);
    }

    function createContext(art, topic, returnUrl, watch, study, generic) {
        const card = document.querySelector('.ask-study-card');
        if (!card || card.querySelector('[data-focuschrist-art-context]')) return;

        const context = document.createElement('aside');
        context.className = 'ask-art-context';
        context.setAttribute('data-focuschrist-art-context', 'true');
        context.setAttribute('aria-label', generic ? 'Study context' : study ? study + ' study context' : watch ? 'Watch study context' : 'Artwork study context');

        const copy = document.createElement('div');
        const kicker = document.createElement('span');
        kicker.className = 'ask-art-context-kicker';
        kicker.textContent = generic || study ? 'Continuing your study' : watch ? 'Continuing from Watch' : 'Studying artwork';
        copy.appendChild(kicker);

        const title = document.createElement('strong');
        title.className = 'ask-art-context-title';
        title.textContent = art;
        copy.appendChild(title);

        if (topic && topic.toLowerCase() !== art.toLowerCase()) {
            const topicLine = document.createElement('span');
            topicLine.className = 'ask-art-context-topic';
            topicLine.textContent = 'Study focus: ' + topic;
            copy.appendChild(topicLine);
        }
        context.appendChild(copy);

        const back = document.createElement('a');
        back.className = 'ask-art-context-return';
        back.href = returnUrl;
        back.textContent = generic ? (returnUrl === '/answers.html' ? 'Browse study topics' : 'Return to your study') : study === 'Abrahamic Covenant' ? 'Return to Covenant study' : study ? 'Return to Evidences study' : watch ? 'Return to Watch study' : 'Return to this artwork';
        back.setAttribute('data-focuschrist-art-return', 'true');
        context.appendChild(back);
        card.insertBefore(context, card.firstChild);
    }

    function createPersistentReturn(art, returnUrl) {
        if (document.querySelector('[data-focuschrist-art-return-float]')) return;
        const back = document.createElement('a');
        back.className = 'ask-art-return-float';
        back.href = returnUrl;
        back.textContent = '← Return to artwork: ' + art;
        back.setAttribute('data-focuschrist-art-return-float', 'true');
        document.body.appendChild(back);
    }

    function prefillQuestion(art, topic, watch, study, generic) {
        const input = document.getElementById('userInput');
        if (!input || input.value.trim()) return;
        const subject = topic || art;
        if (generic) {
            const query = new URLSearchParams(window.location.search);
            const explicitQuestion = query.get('q') || query.get('search-question') || query.get('question');
            input.value = explicitQuestion && explicitQuestion.trim() ? explicitQuestion : 'Help me study ' + subject + '. What do the scriptures and official Church resources teach?';
            input.setAttribute('data-focuschrist-art-prefill', 'true');
            return;
        }
        input.value = study === 'Abrahamic Covenant' ? 'Help me understand ' + subject + '. What can I learn from scripture?' : study ? 'Help me study ' + subject + '. Please distinguish the original sources, scholarly interpretations, and questions that remain open.' : watch ? 'What do the scriptures and official Church resources teach about ' + subject + '?' : 'Help me study the artwork "' + art + '". What do the scriptures and official Church resources teach about ' + subject + '?';
        input.setAttribute('data-focuschrist-art-prefill', 'true');
        window.setTimeout(function () {
            try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
        }, 240);
    }

    function init() {
        const params = new URLSearchParams(window.location.search);
        const watch = (params.get('watch') || '').trim().slice(0, 180);
        const study = !watch && !params.get('art') && ['Book of Mormon Evidences', 'Abrahamic Covenant'].includes(params.get('study')) ? params.get('study') : '';
        const generic = !params.get('art') && !watch && !study && (params.get('topic') || '').trim().slice(0, 180);
        const art = (params.get('art') || watch || study || generic).trim().slice(0, 180);
        if (!art) {
            // A standalone ?question= link (for example a study page's
            // "Ask about this study" action) carries no artwork, Watch,
            // study, or topic context. Honor it the way the generic branch
            // honors q and search-question: prefill only, never submit.
            const question = (params.get('question') || '').trim();
            if (question) {
                const input = document.getElementById('userInput');
                if (input && !input.value.trim()) {
                    input.value = question;
                    input.setAttribute('data-focuschrist-art-prefill', 'true');
                }
            }
            return;
        }
        const topic = (params.get('topic') || art).trim().slice(0, 180);
        const returnUrl = generic ? safeTopicReturn(params.get('return')) : study ? safeStudyReturn(params.get('return'), study) : watch ? safeWatchReturn(params.get('return')) : safeReturnUrl(params.get('return'), art);
        ensureStyles();
        createContext(art, topic, returnUrl, watch, study, generic);
        if (!watch && !study && !generic) createPersistentReturn(art, returnUrl);
        prefillQuestion(art, topic, watch, study, generic);
        document.documentElement.setAttribute('data-focuschrist-art-ask-context', 'ready');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
