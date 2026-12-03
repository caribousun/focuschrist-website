/* One chapter at a time, with the complete study and every bookmark preserved. */
(function () {
    'use strict';
    const nav = document.querySelector('.jj-local-nav');
    if (!nav) return;
    const toolbar = nav.closest('[data-jj-static-controls]');
    if (!toolbar) return;
    const root = toolbar.parentElement;
    const allLinks = Array.from(nav.querySelectorAll('a[href^="#"]'));
    const sections = allLinks.map(link => document.getElementById(link.hash.slice(1)));
    if (!sections.length || sections.some(section => !section || section.parentElement !== root)) return;
    // Reviewed adjacent sections remain intact, including their original bookmark IDs.
    const groups = [];
    for (let index = 0; index < sections.length; index++) {
        const section = sections[index];
        const leader = section.dataset.chapterGroup;
        if (leader && leader !== section.id) {
            const group = groups.at(-1);
            // Invalid metadata leaves the complete unenhanced study available.
            if (!group || group.leader.id !== leader) return;
            group.sections.push(section);
        } else {
            groups.push({ leader: section, sections: [section], link: allLinks[index] });
        }
    }
    const chapters = groups.map(group => group.leader);
    const links = groups.map(group => group.link);
    links.forEach((link, index) => {
        if (link.querySelector('.jj-chapter-label')) return;
        const title = link.textContent.trim();
        const number = document.createElement('span');
        number.className = 'jj-chapter-number';
        number.setAttribute('aria-hidden', 'true');
        number.textContent = String(index + 1).padStart(2, '0');
        const label = document.createElement('span');
        label.className = 'jj-chapter-label';
        label.textContent = title;
        link.setAttribute('aria-label', title);
        link.replaceChildren(number, label);
    });
    allLinks.forEach(link => {
        if (!links.includes(link)) { link.hidden = true; link.style.display = 'none'; }
    });
    const subject = nav.dataset.journeySubject || root.dataset.journeySubject || document.querySelector('h1')?.textContent.trim() || 'This study';
    const chapterTitle = index => chapters[index]?.querySelector('h2')?.textContent.trim() || '';
    function groupForTarget(target) {
        return groups.findIndex(group => group.sections.some(section => section === target || section.contains(target)));
    }
    let current = 0;
    let whole = false;
    const picker = toolbar.querySelector('.jj-chapter-picker');
    const position = toolbar.querySelector('.jj-chapter-position');
    const guide = toolbar.querySelector('.jj-reading-guide');
    const mode = toolbar.querySelector('.jj-mode');
    if (!picker || !position || !guide || !mode) return;
    mode.disabled = false;
    const steps = document.createElement('nav');
    steps.className = 'jj-chapter-steps';
    steps.setAttribute('aria-label', 'Chapters within this study');
    function button(text) {
        const item = document.createElement('button');
        item.type = 'button';
        item.textContent = text;
        steps.append(item);
        return item;
    }
    const previous = button('← Previous chapter');
    const next = button('Next chapter →');
    sections.at(-1).after(steps);
    function chapterForHash() {
        let id;
        try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return -1; }
        const target = document.getElementById(id);
        return groupForTarget(target);
    }
    function paint() {
        groups.forEach((group, index) => {
            group.sections.forEach(section => { section.hidden = !whole && index !== current; });
            if (index === current) links[index].setAttribute('aria-current', 'step');
            else links[index].removeAttribute('aria-current');
        });
        position.textContent = (whole ? 'The complete study' : 'Chapter ' + (current + 1) + ' of ' + chapters.length) + ' · ' + subject;
        mode.textContent = whole ? 'Read one chapter at a time' : 'Read the whole study';
        mode.setAttribute('aria-pressed', String(whole));
        guide.textContent = whole
            ? 'All chapters are shown below. Choose a chapter to return to reading one at a time.'
            : 'Choose a chapter to read it here, or select “Read the whole study” to show every chapter on one page.';
        previous.disabled = current === 0;
        next.disabled = current === chapters.length - 1;
        previous.textContent = current === 0 ? 'First chapter in this study' : '← Previous chapter in this study: ' + chapterTitle(current - 1);
        next.textContent = current === chapters.length - 1 ? 'Last chapter in this study' : 'Next chapter in this study: ' + chapterTitle(current + 1) + ' →';
        steps.hidden = whole;
        root.classList.toggle('jj-whole-study', whole);
        if (sections.some(section => section.hidden && section.contains(document.activeElement))) {
            const heading = chapters[current].querySelector('h2');
            heading.tabIndex = -1;
            heading.focus({ preventScroll: true });
        }
    }
    function show(index, focusHeading, updateHistory) {
        current = index;
        whole = false;
        paint();
        picker.open = false;
        if (updateHistory) history.pushState(null, '', '#' + chapters[current].id);
        if (focusHeading) {
            const heading = chapters[current].querySelector('h2');
            heading.tabIndex = -1;
            heading.focus({ preventScroll: true });
            const landing = toolbar.hasAttribute('data-jj-mobile-chapter-landing') && window.matchMedia('(max-width: 700px)').matches
                ? chapters[current]
                : toolbar;
            landing.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
    }
    links.forEach((link, index) => link.addEventListener('click', event => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        show(index, true, true);
    }));
    previous.addEventListener('click', () => show(current - 1, true, true));
    next.addEventListener('click', () => show(current + 1, true, true));
    mode.addEventListener('click', () => {
        whole = !whole;
        paint();
        if (!whole) toolbar.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    function restoreBookmark() {
        const index = chapterForHash();
        const destination = index < 0 && !location.hash ? 0 : index;
        if (destination >= 0 && destination !== current) {
            document.querySelectorAll('.fc-full-image-viewer[open], #fc-scripture-reader[open], #topicArtworkDetailDialog[open]').forEach(dialog => {
                dialog.addEventListener('close', () => {
                    if (document.querySelector('dialog[open]')) return;
                    const heading = chapters[current].querySelector('h2');
                    heading.tabIndex = -1;
                    heading.focus({ preventScroll: true });
                }, { once: true });
                dialog.close();
            });
        }
        if (index < 0) {
            if (!location.hash) { current = 0; paint(); }
            return;
        }
        current = index;
        paint();
        let target;
        try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) { return; }
        requestAnimationFrame(() => {
            if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
    }
    // Reveal bookmarked pictures before the shared gallery/reader follows their anchors.
    window.addEventListener('hashchange', restoreBookmark);
    window.addEventListener('popstate', restoreBookmark);
    document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a[href]');
        if (!link || nav.contains(link)) return;
        const url = new URL(link.href, location.href);
        if (url.pathname !== location.pathname || url.origin !== location.origin || !url.hash) return;
        let target;
        try { target = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch (_) { return; }
        const index = groupForTarget(target);
        if (index >= 0 && chapters[index].hidden) { current = index; paint(); }
    }, true);
    root.classList.add('jj-chapter-reader');
    document.body.classList.add('jj-enhanced');
    const initial = chapterForHash();
    if (initial >= 0) current = initial;
    paint();
    if (initial >= 0) restoreBookmark();
    // Printing always includes the full journey, regardless of the reading mode.
    window.addEventListener('beforeprint', () => sections.forEach(section => { section.hidden = false; }));
    window.addEventListener('afterprint', paint);
}());
