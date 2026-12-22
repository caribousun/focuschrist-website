/* art.html only: bring in the new background pictures when their sections come near the screen. */
(function () {
    var root = document.documentElement;
    var targets = document.querySelectorAll('[data-focuschrist-continuation-bridge], section.fc-gallery-entry, section[data-focuschrist-featured-art-study="true"]');
    function show() { root.classList.add('fc-art-bg-ready'); }
    if (!('IntersectionObserver' in window) || !targets.length) { show(); return; }
    var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) { show(); io.disconnect(); return; }
        }
    }, { rootMargin: '600px 0px' });
    for (var j = 0; j < targets.length; j++) { io.observe(targets[j]); }
})();
