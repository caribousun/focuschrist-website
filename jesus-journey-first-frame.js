/* Full study by default; the chapter directory jumps to the existing anchors. */
(function () {
    'use strict';
    const nav = document.querySelector('.jj-local-nav');
    if (!nav) return;
    let toolbar = nav.closest('[data-jj-static-controls]');
    const root = toolbar ? toolbar.parentElement : nav.parentElement;
    const allLinks = Array.from(nav.querySelectorAll('a[href^="#"]'));
    const sections = allLinks.map(link => document.getElementById(link.hash.slice(1)));
    if (!sections.length || sections.some(section => !section || section.parentElement !== root)) return;
    const groups = [];
    for (let index = 0; index < sections.length; index++) {
        const section = sections[index];
        const leader = section.dataset.chapterGroup;
        if (leader && leader !== section.id) {
            const group = groups.at(-1);
            if (!group || group.leader.id !== leader) return; // fail open
            group.sections.push(section);
        } else groups.push({leader: section, sections: [section], link: allLinks[index]});
    }
    const links = groups.map(group => group.link);
    links.forEach((link, index) => {
        const existing = link.querySelector('.jj-chapter-label');
        if (existing) { link.setAttribute('aria-label', existing.textContent.trim()); return; }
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
    allLinks.forEach(link => { if (!links.includes(link)) { link.hidden = true; link.style.display = 'none'; } });
    let picker, summary, position, guide;
    if (toolbar) {
        picker = toolbar.querySelector('.jj-chapter-picker');
        summary = picker?.querySelector('summary');
        position = toolbar.querySelector('.jj-chapter-position');
        guide = toolbar.querySelector('.jj-reading-guide');
        if (!picker || !summary || !position || !guide) return;
        // Older cached markup may still have the obsolete switch; never enable it.
        toolbar.querySelector('.jj-mode')?.remove();
    } else {
        toolbar = document.createElement('div');
        toolbar.className = 'jj-chapter-controls';
        picker = document.createElement('details');
        picker.className = 'jj-chapter-picker';
        summary = document.createElement('summary');
        position = document.createElement('p');
        position.className = 'jj-chapter-position';
        guide = document.createElement('p');
        guide.className = 'jj-reading-guide';
        guide.id = 'jj-reading-guide';
        nav.before(toolbar);
        picker.append(summary, nav);
        toolbar.append(position, guide, picker);
    }
    toolbar.setAttribute('data-jj-jump', '');
    summary.textContent = 'Jump to a chapter';
    summary.setAttribute('aria-describedby', guide.id);
    position.removeAttribute('aria-live');
    position.textContent = 'The complete study';
    guide.textContent = 'Read in order or jump to any chapter.';
    sections.forEach(section => { section.hidden = false; });
    root.classList.add('jj-chapter-reader', 'jj-whole-study');
    document.body.classList.add('jj-enhanced');
    let current = -1;
    function targetFromHash() {
        try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); }
        catch (_) { return null; }
    }
    function select(target) {
        const index = target ? groups.findIndex(group => group.sections.some(section => section === target || section.contains(target))) : -1;
        current = index;
        links.forEach((link, i) => {
            if (i === index) link.setAttribute('aria-current', 'step');
            else link.removeAttribute('aria-current');
        });
        return index;
    }
    function focusHeading(section) {
        const heading = section?.querySelector('h2') || section;
        if (!heading) return;
        heading.tabIndex = -1;
        heading.focus({preventScroll: true});
    }
    function land(target, focus) {
        if (!target) return;
        if (focus) focusHeading(target);
        target.scrollIntoView({block: 'start', behavior: 'instant'});
    }
    links.forEach((link, index) => link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const target = groups[index].leader;
        picker.open = false;
        if (location.hash !== '#' + target.id) history.pushState(null, '', '#' + target.id);
        select(target);
        land(target, true);
    }));
    function restoreBookmark() {
        const target = targetFromHash();
        const old = current;
        const index = select(target);
        if (old >= 0 && old !== index) {
            const dialogs = Array.from(document.querySelectorAll('.fc-full-image-viewer[open], #fc-scripture-reader[open], #topicArtworkDetailDialog[open]'));
            dialogs.forEach(dialog => {
                dialog.addEventListener('close', () => {
                    if (!document.querySelector('dialog[open]')) focusHeading(groups[index >= 0 ? index : 0]?.leader);
                }, {once: true});
                dialog.close();
            });
        }
        if (index >= 0) requestAnimationFrame(() => {
            if (targetFromHash() === target) land(target, false);
        });
    }
    window.addEventListener('hashchange', restoreBookmark);
    window.addEventListener('popstate', restoreBookmark);
    if (targetFromHash()) restoreBookmark();
}());
