'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'hero-image-source.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/hero-image-source-map.json'), 'utf8'));
const rules = JSON.parse(source.match(/const SOURCE_RULES = (\[[^\n]+\]);/)[1]);
assert.deepEqual(rules, manifest.records.map(row => ({route: '/' + row.route, selector: row.selector, original: '/' + row.href, alternates: row.confirmed_variants.map(v => '/' + v.asset), versions: {
    phone: '/' + (row.confirmed_variants.find(v => v.condition.includes('max-width'))?.asset || row.href),
    wide: '/' + (row.confirmed_variants.find(v => v.condition.includes('min-width'))?.asset || row.href),
    ...(row.include_original ? { original: '/' + row.href } : {})
}})), 'Embedded rules and version choices must exactly match the reviewed map');
assert.equal(rules.length, 64);
assert.equal(new Set(rules.map(x => x.route)).size, 58);
assert.equal(rules.reduce((n, x) => n + x.alternates.length, 0), 76);
assert.equal(new Set(rules.map(x => x.route + '|' + x.original)).size, rules.length, 'No ambiguous original mapping');
const expectedRoutes = new Set(manifest.records.map(row => row.route));
const scopedTopicRoutes = new Set([
    'general-conference.html',
    'answers/abrahamic-covenant.html',
    'answers/what-is-eternal-marriage.html'
]);
assert.deepEqual(new Set(manifest.records.filter(row => row.controller === 'topic-artwork-details').map(row => row.route)), scopedTopicRoutes,
    'Exact reviewed topic-controller consumers in the hero map');
const matchedCompositionRoutes = new Set([
    "answers/what-happens-after-death.html",
    "answers/prayer-and-personal-revelation.html",
    "answers/faith-in-jesus-christ-during-trials.html",
    "art-study/the-living-christ.html",
    "answers/melchizedek-priesthood-restoration.html",
    "jesus-christ/before-bethlehem.html",
    "jesus-christ/miracles-and-compassion.html",
    "jesus-christ/mortal-ministry.html",
    "jesus-christ/parables/good-samaritan.html",
    "jesus-christ/parables/persistent-widow.html",
    "jesus-christ/parables/royal-wedding.html",
    "jesus-christ/parables/two-debtors.html",
    "jesus-christ/redeemer-and-risen-lord.html",
    "jesus-christ/restoration-and-today.html",
    "jesus-christ/risen-savior-in-the-book-of-mormon.html",
    "jesus-christ/teachings-and-parables.html",
    "history/joseph-millett.html",
    "spiritual-whirlwinds.html",
    "history/elizabeth-crook-panting.html",
    "history/john-tanner.html",
    "history/eleazer-miller.html",
    "history/john-rowe-moyle.html",
    "be-still-and-know.html"
]);
const threeVersionRoutes = new Set([
    "jesus-christ/before-bethlehem.html",
    "jesus-christ/miracles-and-compassion.html",
    "jesus-christ/mortal-ministry.html",
    "jesus-christ/restoration-and-today.html",
    "jesus-christ/risen-savior-in-the-book-of-mormon.html",
    "jesus-christ/teachings-and-parables.html",
    "spiritual-whirlwinds.html",
    "history/elizabeth-crook-panting.html"
]);
assert.deepEqual(new Set(manifest.records.filter(row => row.include_original).map(row => row.route)), threeVersionRoutes, 'Exact original artwork alternatives are retained');
function checkController(scripts, helper, route, name) {
    const controllers = scripts.filter(match => match[1].split(/[?#]/)[0].split('/').pop() === name + '.js');
    assert.equal(controllers.length, 1, route + ': exactly one controller reference');
    const controller = controllers[0];
    assert(helper.index < controller.index, route + ': helper loads before controller');
    const version = matchedCompositionRoutes.has(route) ? '20261230-matched-composition'
        : route === 'jesus-christ/doctrine-of-christ.html' ? '20261202-doctrine-art'
        : route === 'timelines/life-of-christ-journey-map.html' ? '20261007-timeline-panels-1'
        : scopedTopicRoutes.has(route) && name === 'topic-artwork-details' ? '20261021-continue-motion-1' : '20261006-visible-art-1';
    assert(controller[1].endsWith(name + '.js?v=' + version), route + ': exact controller version');
}
const canonicalRoutes = [...fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname.slice(1) || 'index.html');
for (const route of canonicalRoutes) {
    const html = fs.readFileSync(path.join(root, route), 'utf8');
    const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)];
    const helpers = scripts.filter(match => /(?:^|\/)hero-image-source\.js(?:\?|$)/.test(match[1]));
    assert.equal(helpers.length, expectedRoutes.has(route) ? 1 : 0, route + ': exact helper consumer set');
    if (!expectedRoutes.has(route)) continue;
    assert(helpers[0][1].endsWith('hero-image-source.js?v=' + (threeVersionRoutes.has(route) ? '20261230-matched-composition-2' : matchedCompositionRoutes.has(route) ? '20261230-matched-composition' : route === 'jesus-christ/doctrine-of-christ.html' ? '20261202-doctrine-art' : route === 'timelines/life-of-christ-journey-map.html' ? '20261007-timeline-panels-1' : '20261006-visible-art-1')));
    const sync = matchedCompositionRoutes.has(route) && (route.startsWith('history/') || route === 'spiritual-whirlwinds.html' || route === 'be-still-and-know.html');
    assert.equal(/\bdefer\b/.test(helpers[0][0]), !sync, route + ': helper and controller execution order');
    assert(!/\basync\b/.test(helpers[0][0]));
    for (const row of manifest.records.filter(row => row.route === route)) {
        checkController(scripts, helpers[0], route, row.controller);
    }
}
// Exercise the same validator against absent, stale, unknown, duplicate and mixed bindings.
const scriptFixture = (src, index = 10) => Object.assign(['<script src="' + src + '"></script>', src], {index});
for (const route of scopedTopicRoutes) {
    const current = 'topic-artwork-details.js?v=20261021-continue-motion-1';
    const stale = 'topic-artwork-details.js?v=20261006-visible-art-1';
    const helper = {index: 0};
    checkController([scriptFixture(current)], helper, route, 'topic-artwork-details');
    for (const sources of [[], [stale], ['topic-artwork-details.js?v=unknown'], ['topic-artwork-details.js'],
        [current, current], [current, stale], [stale, current], [current, 'topic-artwork-details.js']]) {
        assert.throws(() => checkController(sources.map(src => scriptFixture(src)), helper, route, 'topic-artwork-details'),
            assert.AssertionError, route + ': rejects ' + JSON.stringify(sources));
    }
    assert.throws(() => checkController([scriptFixture(current, -1)], helper, route, 'topic-artwork-details'), assert.AssertionError);
}
assert.throws(() => checkController([scriptFixture('artwork-details.js?v=20261007-scoped-root-1')], {index: 0}, 'ask.html', 'artwork-details'), assert.AssertionError,
    'Scoped token cannot escape to unrelated controllers');
for (const row of manifest.records) {
    assert(fs.existsSync(path.join(root, row.route)));
    assert(fs.existsSync(path.join(root, row.href)));
    for (const variant of row.confirmed_variants) {
        assert(fs.existsSync(path.join(root, variant.asset)));
        assert(variant.condition && variant.mechanism && variant.evidence);
    }
}
const origin = 'https://focuschrist.com';
const style = values => Object.assign({display: 'block', visibility: 'visible', opacity: '1', content: '""', backgroundImage: 'none'}, values);
const window = {location: {origin, href: origin + '/', pathname: '/'}, getComputedStyle: (element, pseudo) => pseudo ? element.before : element.style};
vm.runInNewContext(source, {window, URL});
function element() {
    return {isConnected: true, nodeType: 1, parentElement: null, style: style(), before: style(), getClientRects() { return [{}]; }};
}
function fixture(rule, selected, mechanism = 'picture') {
    window.location.pathname = rule.route;
    window.location.href = origin + rule.route;
    const trigger = element(); trigger.href = origin + rule.original;
    trigger.matches = selector => selector === rule.selector;
    trigger.picture = null;
    trigger.querySelector = selector => selector === 'picture img' ? trigger.picture : null;
    if (mechanism === 'picture') {
        trigger.picture = element(); trigger.picture.parentElement = trigger; trigger.picture.currentSrc = selected;
    } else trigger.before.backgroundImage = 'url("' + selected + '")';
    return trigger;
}
let choices = 0;
for (const rule of rules) {
    for (const selected of rule.alternates) {
        const record = manifest.records.find(x => '/' + x.route === rule.route && '/' + x.href === rule.original);
        const variant = record.confirmed_variants.find(x => '/' + x.asset === selected);
        const mechanism = variant.mechanism.includes('currentSrc') ? 'picture' : 'background';
        const trigger = fixture(rule, origin + selected, mechanism);
        const original = trigger.href;
        assert.equal(window.fcHeroImageSource(trigger), origin + selected, rule.route + ': selected composition');
        assert.equal(trigger.href, original, 'Original no-JS fallback is never mutated');
        const options = JSON.parse(JSON.stringify(window.fcHeroImageOptions(trigger)));
        assert.deepEqual(options, [{label: 'Phone version', src: origin + rule.versions.phone}, {label: 'Wide version', src: origin + rule.versions.wide}, ...(rule.versions.original ? [{label: 'Original artwork', src: origin + rule.versions.original}] : [])]);
        for (const option of options) assert([rule.original, ...rule.alternates].includes(new URL(option.src).pathname), 'Version choices stay within exact reviewed assets');
        assert.equal(trigger.href, original, 'Version options never mutate fallback');
        if (mechanism === 'picture') trigger.picture.currentSrc = origin + rule.original;
        else trigger.before.backgroundImage = 'url("' + origin + rule.original + '")';
        assert.equal(window.fcHeroImageSource(trigger), original, 'Reopened original composition retains full original');
        choices++;
    }
}
const rule = rules.find(r => r.route === '/art-study/suffer-the-little-children.html');
let trigger = fixture(rule, origin + rule.alternates[0]);
trigger.href += '?version=original'; trigger.picture.currentSrc += '?version=selected#image';
assert.equal(window.fcHeroImageSource(trigger), origin + rule.alternates[0] + '?version=selected#image', 'Known source path preserves selected query/hash');
assert(window.fcHeroImageOptions(trigger).some(option => option.src === window.fcHeroImageSource(trigger)), 'Selected alternate query/hash remains an exact viewer option');
const askRule = rules.find(r => r.route === '/ask.html');
trigger = fixture(askRule, origin + askRule.original);
trigger.href += '?v=20260905-approved-red#image';
assert(window.fcHeroImageOptions(trigger).some(option => option.src === trigger.href), 'Original query/hash remains an exact viewer option');
for (const selected of ['', origin + '/unknown.webp', 'https://external.example' + rule.alternates[0], 'data:image/png,abc', 'javascript:alert(1)', origin + '/answers.html']) {
    trigger = fixture(rule, selected); assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Unlisted/nonlocal/nonimage stays original');
}
trigger = fixture(rule, origin + rule.alternates[0]);trigger.href = origin + '/different-original.webp';
assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Exact original pair required');
trigger = fixture(rule, origin + rule.alternates[0]);window.location.pathname = '/unlisted.html';
assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Exact route required');
trigger = fixture(rule, origin + rule.alternates[0]);trigger.matches = () => false;
assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Exact trigger required');
for (const property of ['display', 'visibility', 'opacity']) {
    trigger = fixture(rule, origin + rule.alternates[0]);trigger.picture.style[property] = {display:'none', visibility:'hidden', opacity:'0'}[property];
    assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Hidden picture not selected');
}
trigger = fixture(rule, origin + rule.alternates[0]);trigger.picture.getClientRects = () => [];
assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Unrendered picture not selected');
trigger = fixture(rule, origin + rule.alternates[0]);trigger.getClientRects = () => [];
assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Unrendered trigger not selected');
trigger = fixture(rule, origin + rule.alternates[0]);
const hiddenPicture = element();hiddenPicture.style.display = 'none';hiddenPicture.parentElement = trigger;
trigger.picture.parentElement = hiddenPicture;
assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Hidden picture ancestor not selected');
trigger.before.backgroundImage = 'url("' + origin + rule.alternates[1] + '")';
assert.equal(window.fcHeroImageSource(trigger), origin + rule.alternates[1], 'Visible background can own scene when picture is hidden');
for (const state of [{display:'none'}, {visibility:'hidden'}, {opacity:'0'}, {content:'none'}]) {
    trigger = fixture(rule, origin + rule.alternates[0], 'background');Object.assign(trigger.before, state);
    assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Hidden pseudo-element not selected');
}
trigger = fixture(rule, origin + rule.original);trigger.before.backgroundImage = 'url("' + origin + rule.alternates[0] + '")';
assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Visible original picture takes priority over background');
for (const original of ['/assets/heroes/joseph-gateway-20261004.png', '/assets/heroes/topics/living-christ-full.webp', '/assets/heroes/topics/melchizedek-full.webp']) {
    trigger = fixture(rule, origin + rule.alternates[0]);trigger.href = origin + original;
    assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Intentional high-resolution original preserved');
}
const unlistedParable = {route: '/jesus-christ/parables/lost-sheep.html', selector:'a[data-hero-viewer]', original:'/assets/page-art/jesus-journey/lost-sheep-01-full.webp'};
trigger = fixture(unlistedParable, origin + '/assets/page-art/jesus-journey/lost-sheep-01-960.webp', 'background');
assert.equal(window.fcHeroImageSource(trigger), trigger.href, 'Same-composition lower-resolution variants do not replace the original');
assert.equal(window.fcHeroImageSource(null), null);
assert.equal(window.fcHeroImageOptions(null).length, 0);
for (const mutation of ['route', 'selector', 'original', 'origin']) {
    trigger = fixture(rule, origin + rule.alternates[0]);
    if (mutation === 'route') window.location.pathname = '/unlisted.html';
    if (mutation === 'selector') trigger.matches = () => false;
    if (mutation === 'original') trigger.href = origin + '/different-original.webp';
    if (mutation === 'origin') trigger.href = 'https://external.example' + rule.original;
    assert.equal(window.fcHeroImageOptions(trigger).length, 0, 'Unlisted version scope: ' + mutation);
}
console.log(`Hero image source QA PASS: ${rules.length} exact bindings, ${choices} selected compositions, fallback/visibility/origin/query guards.`);
