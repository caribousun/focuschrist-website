(function () {
    'use strict';
    const grid = document.getElementById('artGalleryGrid');
    const search = document.getElementById('artGallerySearch');
    const book = document.getElementById('artGalleryBook');
    const theme = document.getElementById('artGalleryTheme');
    const category = document.getElementById('artGalleryCategory');
    const count = document.getElementById('artGalleryCount');
    const dialog = document.getElementById('artGalleryDialog');
    const frame = document.getElementById('artGalleryFrame');
    const loading = document.getElementById('artGalleryLoading');
    const fallback = document.getElementById('artGalleryFallback');
    const standalone = document.getElementById('artGalleryStandalone');
    const standaloneImage = document.getElementById('artGalleryStandaloneImage');
    const standaloneTitle = document.getElementById('artGalleryStandaloneTitle');
    const standaloneStudy = document.getElementById('artGalleryStandaloneStudy');
    const standaloneFull = document.getElementById('artGalleryStandaloneFull');
    let artworks = [], returnFocus = null, timer, active = null;
    const pageSize = 12;
    const heading = document.getElementById('artGalleryPageHeading');
    const pagers = [...document.querySelectorAll('[data-gallery-pager]')];
    const number = document.getElementById('artGalleryPageInput');
    const pagerButtons = [...document.querySelectorAll('[data-gallery-direction]')];
    const positions = [...document.querySelectorAll('[data-gallery-position]')];
    const searchIndex = new Map();
    const bookIndex = new Map();
    const entry = new URLSearchParams(location.search);
    const initialPage = Number(entry.get('gallery-page'));
    const storiesLabel = 'Sacred Stories';
    let page = Number.isSafeInteger(initialPage) && initialPage > 0 ? initialPage : 1;
    let lastKey = null;
    // Keep previously shared picture links after reviewed image replacements.
    const pictureAliases = new Map([
        ['art-c2a7f9036414', 'art-fb9041593ebb'],
        ['art-e8aa2c14211e', 'art-bf3eafcc71cc'],
        ['art-82ed9c00b587', 'art-cfc810b044b3'],
        ['art-89e864cd34e4', 'art-c4242967b8a6'],
        ['art-6c98467750b1', 'art-37ba51e6c512'],
        ['art-30da387593ee', 'art-629e01aebd7c'],
        ['art-d117f116ef39', 'art-fe5e1ed41d9b'],
        ['art-71d0e77d29ca', 'art-b02a6bb5283f'],
        ['art-b0d390116e40', 'art-668c171076f3'],
        ['art-e3bea40c689d', 'art-7fce6f8c3aab'],
        ['art-8626a0013555', 'art-8b3bee192219'],
        ['art-88364b952e48', 'art-f9e2fdf16d37'],
        ['art-01f5918c3164', 'art-cfc810b044b3'],
        ['art-a034c9d00751', 'art-f9e2fdf16d37'],
        ['art-d2d41e92a628', 'art-37ba51e6c512']
    ]);
    const clean = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    function originalURL(source) {
        const url = new URL(source.page, location.origin);
        if (source.sensitiveGate) { url.hash = source.sensitiveGate; return url; }
        url.searchParams.set('gallery-art', source.id);
        return url;
    }
    function reset() {
        clearTimeout(timer);
        frame.src = 'about:blank';
        frame.hidden = true;
        standalone.hidden = true;
        standaloneImage.removeAttribute('src');
        active = null;
        document.body.classList.remove('fc-dialog-open');
        grid.removeAttribute('aria-busy');
        const url = new URL(location.href); url.searchParams.delete('picture'); history.replaceState(null, '', url);
        render();
        if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    }
    function close() { if (dialog.open) dialog.close(); else reset(); }
    function show() {
        if (!dialog.open) dialog.showModal();
        document.body.classList.add('fc-dialog-open');
    }
    function open(art, trigger, source) {
        source = source || art.occurrences[0];
        if (art.collection === 'sacred-stories') {
            const from = new URL(location.href);
            from.searchParams.delete('picture');
            history.replaceState(null, '', from);
            location.assign(originalURL(source).href);
            return;
        }
        if (source.sensitiveGate) { location.assign(originalURL(source).href); return; }
        active = { art, source };
        returnFocus = trigger;
        if (source.kind === 'gallery-only') {
            clearTimeout(timer);
            frame.hidden = true;
            loading.hidden = true;
            standalone.hidden = false;
            standaloneTitle.textContent = art.title;
            standaloneImage.alt = art.alt || art.title;
            standaloneImage.src = art.fullImage;
            standaloneFull.href = art.fullImage;
            standaloneStudy.hidden = !source.sourceHref;
            if (source.sourceHref) standaloneStudy.href = new URL(source.sourceHref, location.origin).href;
            const share = new URL(location.href);
            share.searchParams.set('picture', art.id);
            if (page > 1) share.searchParams.set('gallery-page', String(page));
            else share.searchParams.delete('gallery-page');
            history.replaceState(null, '', share);
            grid.removeAttribute('aria-busy'); render(); show();
            standalone.querySelector('[data-gallery-close]').focus({preventScroll:true});
            return;
        }
        standalone.hidden = true;
        const url = originalURL(source);
        fallback.href = url.href;
        frame.title = 'Artwork study: ' + art.title;
        frame.hidden = true;
        loading.hidden = false;
        document.getElementById('artGalleryLoadingText').textContent = 'Opening ' + art.title + '…';
        // Keep the gallery visible until the original panel is ready, avoiding
        // a flash of the recovery controls during an ordinary picture opening.
        grid.setAttribute('aria-busy', 'true');
        count.textContent = 'Opening ' + art.title + '…';
        const share = new URL(location.href);
        share.searchParams.set('picture', art.id);
        if (page > 1) share.searchParams.set('gallery-page', String(page));
        else share.searchParams.delete('gallery-page');
        history.replaceState(null, '', share);
        url.searchParams.set('gallery-embed', '1');
        frame.src = url.href;
        clearTimeout(timer);
        timer = setTimeout(function () {
            document.getElementById('artGalleryLoadingText').textContent = 'This picture is taking a little longer. You can open its original study below.';
            show();
        }, 15000);
    }
    function matches() {
        const terms = clean(search.value).split(/\s+/).filter(Boolean);
        return artworks.filter(art => (!category.value || art.categories.includes(category.value))
            && (!book.value || bookIndex.get(art.id).includes(book.value))
            && (!theme.value || art.theme === theme.value)
            && terms.every(term => searchIndex.get(art.id).includes(term)));
    }
    function render() {
        const results = matches();
        const totalPages = Math.max(1, Math.ceil(results.length / pageSize));
        page = Math.min(totalPages, Math.max(1, page));
        const first = (page - 1) * pageSize;
        const slice = results.slice(first, first + pageSize);
        const key = slice.map(art => art.id).join('|');
        if (lastKey !== key) {
            grid.replaceChildren(...slice.map(createCard));
            lastKey = key;
        }
        const scope = category.value || 'Browse artwork';
        heading.textContent = scope;
        heading.hidden = !results.length;
        count.textContent = results.length ?
            'Showing ' + (first + 1) + '-' + (first + slice.length) + ' of ' + results.length +
                (results.length === 1 ? ' artwork' : ' artworks') + (results.length !== artworks.length ? ' (' + artworks.length + ' in the gallery)' : '') :
            'No matching artwork';
        pagers.forEach(x => { x.hidden = totalPages <= 1; });
        positions.forEach(x => { x.textContent = 'Page ' + page + ' of ' + totalPages; });
        pagerButtons.forEach(x => { x.disabled = x.dataset.galleryDirection === '-1' ? page === 1 : page === totalPages; });
        number.value = String(page);
        number.max = String(totalPages);
        number.setAttribute('aria-description','of ' + totalPages + ' pages');
        document.getElementById('artGalleryEmpty').hidden = results.length !== 0;
    }
    function changePage(value) {
        if (!Number.isSafeInteger(value) || value < 1) return;
        page = value; render();
        const url = new URL(location.href);
        if (page > 1) url.searchParams.set('gallery-page', String(page));
        else url.searchParams.delete('gallery-page');
        history.replaceState(null, '', url);
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({block:'start',behavior:'instant'});
    }
    function changedFilter() {
        page = 1;
        const url = new URL(location.href); url.searchParams.delete('gallery-page');
        if (category.value === storiesLabel) url.searchParams.set('collection', 'sacred-stories');
        else url.searchParams.delete('collection');
        for (const [key, value] of [['section', category.value === storiesLabel ? '' : category.value], ['theme', theme.value], ['book', book.value], ['q', search.value]]) {
            if (value) url.searchParams.set(key,value); else url.searchParams.delete(key);
        }
        history.replaceState(null, '', url);
        render();
    }
    pagerButtons.forEach(b => b.addEventListener('click', () => changePage(page + Number(b.dataset.galleryDirection))));
    document.getElementById('artGalleryPageForm').addEventListener('submit', e => {e.preventDefault();changePage(Number(number.value));});
    search.addEventListener('input', changedFilter);
    [category,book,theme].forEach(el=>el.addEventListener('change',changedFilter));
    document.getElementById('artGalleryReset').addEventListener('click', function () {
        search.value = ''; category.value = ''; book.value = ''; theme.value = ''; changedFilter(); search.focus();
    });
    document.querySelectorAll('[data-gallery-close]').forEach(button => button.addEventListener('click', close));
    dialog.addEventListener('close', reset);
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && active && !dialog.open) { event.preventDefault(); close(); }
    });
    window.addEventListener('message', async function (event) {
        if (event.origin !== location.origin || event.source !== frame.contentWindow || !active) return;
        const data = event.data;
        if (!data || data.channel !== 'focuschrist-art-gallery') return;
        if (data.action === 'ready') {
            if (frame.contentDocument?.documentElement.dataset.galleryArtworkReady !== active.source.id) return;
            const readyActive = active;
            const readyDocument = frame.contentDocument;
            if (readyActive.source.page === '/answers/faith.html' && readyActive.source.kind === 'hero') {
                const panel = readyDocument.getElementById('heroDetailDialog');
                const image = panel && panel.querySelector('img');
                const full = panel && panel.querySelector('[data-full-image-viewer]');
                const exact = new URL(readyActive.art.fullImage, location.origin);
                // A gallery card names one exact work, not the current composition
                // of a narrower embedded study. Normal direct hero clicks remain responsive.
                if (image && full && exact.origin === location.origin && /^\/assets\//.test(exact.pathname)) {
                    image.src = exact.href;
                    image.alt = readyActive.art.alt || readyActive.art.title;
                    full.href = exact.href;
                    let versions = [];
                    try { versions = JSON.parse(full.dataset.fullImageVersions || '[]'); } catch (_) {}
                    if (Array.isArray(versions) && !versions.some(item => new URL(item.src, location.origin).pathname === exact.pathname)) {
                        versions.push({label:'Original artwork',src:exact.href});
                        full.dataset.fullImageVersions = JSON.stringify(versions);
                    }
                    await Promise.race([image.decode().catch(() => {}), new Promise(resolve => setTimeout(resolve, 2500))]);
                }
            }
            // The original controller and text remain intact. In a narrow Gallery frame,
            // long copy must scroll instead of squeezing a decoded native preview to zero.
            const nativePanel = readyDocument.querySelector('dialog[open]:has(> [data-fc-dual-close])');
            if (readyActive.source.page === '/answers/faith.html' && nativePanel && !readyDocument.getElementById('fc-gallery-native-preview-style')) {
                nativePanel.setAttribute('data-fc-gallery-native-preview', '');
                const style = readyDocument.createElement('style');
                style.id = 'fc-gallery-native-preview-style';
                style.textContent = '@media (max-width:820px){html body dialog[data-fc-gallery-native-preview][open]>[data-fc-dual-close]{max-block-size:none!important;block-size:auto!important}html body dialog[data-fc-gallery-native-preview][open] [data-fc-dual-close] :is(.fc-artwork-detail-media,.fc-missionary-detail-media){flex:0 0 auto!important;grid-template-rows:auto!important;min-block-size:0}html body dialog[data-fc-gallery-native-preview][open] [data-fc-dual-close] :is(.fc-artwork-detail-media,.fc-missionary-detail-media)>img{inline-size:auto;block-size:auto;max-inline-size:100%;max-block-size:min(38dvh,360px)}}';
                readyDocument.head.append(style);
            }
            if (active !== readyActive || frame.contentDocument !== readyDocument) return;
            clearTimeout(timer); frame.hidden = false; loading.hidden = true;
            grid.removeAttribute('aria-busy'); render(); show();
            frame.contentWindow.focus();
        } else if (data.action === 'selected') {
            const art = artworks.find(item => item.occurrences.some(source => source.id === data.source));
            if (art) {
                active = {art, source: art.occurrences.find(source => source.id === data.source)};
                const url = new URL(location.href); url.searchParams.set('picture', art.id); history.replaceState(null, '', url);
            }
        } else if (data.action === 'close') close();
        else if (data.action === 'navigate') {
            const url = new URL(data.url, location.origin);
            if (url.origin === location.origin && /\.html$/.test(url.pathname)) location.assign(url.href);
        } else if (data.action === 'share') {
            try {
                await navigator.clipboard.writeText(location.href);
                frame.contentWindow.postMessage({channel: 'focuschrist-art-gallery', action: 'shared'}, location.origin);
            } catch (_) {
                frame.contentWindow.postMessage({channel: 'focuschrist-art-gallery', action: 'share-fallback', url: location.href}, location.origin);
            }
        } else if (data.action === 'error') {
            clearTimeout(timer);
            document.getElementById('artGalleryLoadingText').textContent = 'The artwork panel could not open here. Please visit its original study.';
            show();
        }
    });
    function createCard(art) {
        const card = document.createElement('article');
        card.className = 'fc-gallery-card'; card.dataset.galleryCard = art.id;
        if (art.collection === 'sacred-stories') card.dataset.sacredStories = '';
        const link = document.createElement('a');
        link.className = 'fc-gallery-picture'; link.href = art.occurrences[0].kind === 'gallery-only' ? art.fullImage : originalURL(art.occurrences[0]);
        link.setAttribute('aria-label', 'Explore artwork: ' + art.title);
        if (art.collection !== 'sacred-stories') link.setAttribute('aria-haspopup', 'dialog');
        if (art.occurrences[0].sensitiveGate) {
            link.removeAttribute('aria-haspopup');
            link.setAttribute('aria-label', 'Sensitive scene: ' + art.title + '. Open the study to choose whether to view.');
        }
        const image = document.createElement('img');
        image.src = art.thumbnail; image.alt = art.alt || art.title; image.loading = 'lazy'; image.decoding = 'async';
        if (art.occurrences[0].sensitiveGate) image.alt = 'Sensitive scene: The Crucifixion. Open the study to choose whether to view.';
        link.appendChild(image);
        link.addEventListener('click', event => {
            if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault(); open(art, link);
        });
        const heading = document.createElement('h3'); heading.textContent = art.title;
        const origin = document.createElement('p');
        origin.textContent = art.collection === 'sacred-stories' ? art.collectionLabel + ' · ' + art.theme : (art.occurrences[0].kind === 'gallery-only' && !art.occurrences[0].sourceHref ? 'Gallery collection' : art.occurrences[0].pageTitle);
        card.append(link, heading, origin);
        if (art.occurrences.length > 1) {
            const details = document.createElement('details');
            const summary = document.createElement('summary'); summary.textContent = 'Also appears in ' + (art.occurrences.length - 1) + ' other ' + (art.occurrences.length === 2 ? 'study' : 'studies');
            details.appendChild(summary);
            art.occurrences.slice(1).forEach(source => {
                const other = document.createElement('a'); other.href = source.kind === 'gallery-only' ? (source.sourceHref || art.fullImage) : originalURL(source); other.textContent = source.pageTitle;
                other.addEventListener('click', event => { if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); open(art, other, source); });
                details.appendChild(other);
            });
            card.appendChild(details);
        }
        return card;
    }
    function loadCatalog(url) {
        return fetch(url).then(response => {
            if (!response.ok) throw new Error('Gallery unavailable');
            return response.json();
        });
    }
    const stories = loadCatalog('sacred-stories-gallery.json?v=20261229-sacred-art-revisions-3').catch(() => null);
    const bookCatalog = loadCatalog('art-gallery-books.json?v=sha256-b3d056690ada2ee6c48a');
    Promise.all([loadCatalog('art-gallery.json?v=sha256-f561ee00c2e03e005669'), stories, bookCatalog]).then(([catalog, storyCatalog, bookData]) => {
        if (!storyCatalog && entry.get('collection') === 'sacred-stories') throw new Error('Sacred Stories unavailable');
        artworks = [...catalog.artworks, ...(storyCatalog?.artworks || [])];
        if (bookData.version !== 1 || !bookData.byArt) throw new Error('Gallery book index unavailable');
        const siteBooks = new Map(Object.entries(bookData.byArt));
        artworks.forEach(art => bookIndex.set(art.id, [
            ...new Set([...(siteBooks.get(art.id) || []), art.collectionLabel].filter(Boolean))
        ]));
        [...new Set(artworks.flatMap(art => art.categories))].sort().forEach(label => {
            const option = document.createElement('option'); option.value = label; option.textContent = label; category.appendChild(option);
        });
        for (const [select, key, values] of [[book, 'book', [...bookIndex.values()].flat()], [theme, 'theme', artworks.map(art => art.theme)]]) {
            for (const value of [...new Set(values.filter(Boolean))].sort()) {
                select.add(new Option(value,value));
            }
            if ([...select.options].some(o=>o.value===entry.get(key))) select.value=entry.get(key);
        }
        if (storyCatalog && entry.get('collection') === 'sacred-stories') category.value = storiesLabel;
        else if ([...category.options].some(o=>o.value===entry.get('section'))) category.value=entry.get('section');
        search.value=entry.get('q')||'';
        artworks.forEach(art => searchIndex.set(art.id, clean([art.title, art.alt, art.searchTerms || '', ...bookIndex.get(art.id), ...art.categories, ...art.occurrences.map(source => source.pageTitle)].join(' '))));
        render();
        const requested = new URLSearchParams(location.search).get('picture');
        if (requested) {
            const art = artworks.find(item => item.id === (pictureAliases.get(requested) || requested));
            if (art) {
                if (art.collection === 'sacred-stories') category.value = storiesLabel;
                if (!matches().includes(art)) { search.value=''; book.value=''; theme.value=''; if (art.collection !== 'sacred-stories') category.value=''; }
                page = Math.floor(matches().indexOf(art) / pageSize) + 1;
                render();
                open(art, grid.querySelector('[data-gallery-card="' + art.id + '"] a'));
            }
            else count.textContent += '. That shared picture is no longer in the gallery.';
        }
    }).catch(() => { count.textContent = 'The gallery could not load. Please refresh or return to Art & Study.'; });
}());
