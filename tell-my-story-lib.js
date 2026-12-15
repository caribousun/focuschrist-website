/* Tell My Story, Too: parsing, ownership and verified-text helpers (r7; r8 citation line change).
   Pure functions plus one hash helper. Loaded before pioneer-experience.js.
   Works in the browser (window.FocusTellMyStory) and in Node (module.exports) so the
   offline audit uses exactly the code the page runs. */
(function (root) {
    'use strict';
    var BUILD_ID = 'focus-tell-my-story-lib-2026-12-14-r7';
    var NAME_LINE = /^[A-Z][A-Z\s.'’-]{2,}$/;

    function isNameLine(line) {
        var t = String(line || '').trim();
        if (!NAME_LINE.test(t)) return false;
        if (/PAGE|TELL MY/.test(t) || /COMPANY\s*$/.test(t)) return false;
        return /[A-Z]{2}/.test(t);
    }
    // Book section headings that end the person above them (they are not people and not entries).
    var SECTION_SET = { 'RESCUERS': 1, 'WOMEN OF THE RESCUE': 1, 'PIONEER SONGS': 1, 'DEDICATION': 1, 'ACKNOWLEDGMENTS': 1 };
    function isSectionHeader(line) {
        var t = String(line || '').trim();
        if (SECTION_SET[t]) return true;
        return /^[A-Z][A-Z\s.'’-]*\bCOMPANY(?:\s*-\s*PAGE\s*\d+)?\s*$/.test(t);
    }
    function hasBornSoon(lines, from) {
        for (var k = from; k < Math.min(lines.length, from + 4); k += 1) {
            if (/^\s*(?:Born\b|BABY\b)|(?:Handcart|Wagon)\s+Compan(?:y|ies)/i.test(lines[k])) return true;
        }
        return false;
    }
    // Returns [{name, index, nameLines, fullStory}]; a name may span up to three consecutive
    // all-caps lines (for example "ELIZABETH SIMPSON HAIGH" + "BRADSHAW"). Section headers
    // such as "WILLIE COMPANY" are never entries. An entry must show Born, BABY or a Handcart/Wagon Company line right after the name.
    function parse(text) {
        var lines = String(text || '').split('\n');
        var starts = [];
        for (var i = 0; i < lines.length; i += 1) {
            if (!isNameLine(lines[i])) continue;
            if (starts.length && starts[starts.length - 1].lastLine >= i) continue;
            var parts = [lines[i].trim()], last = i;
            while (parts.length < 3 && last + 1 < lines.length && isNameLine(lines[last + 1])) {
                parts.push(lines[last + 1].trim()); last += 1;
            }
            if (!hasBornSoon(lines, last + 1)) continue;
            starts.push({ name: parts.join(' ').replace(/\s+/g, ' '), index: i, lastLine: last, nameLines: parts.length });
        }
        return starts.map(function (entry, n) {
            var end = starts[n + 1] ? starts[n + 1].index : lines.length;
            for (var j = entry.lastLine + 1; j < end; j += 1) { if (isSectionHeader(lines[j])) { end = j; break; } }
            return { name: entry.name, index: entry.index, nameLines: entry.nameLines, fullStory: lines.slice(entry.index, end).join('\n').trim() };
        });
    }
    function clean(choice) {
        var name = String(choice && choice.name || '').trim();
        var story = String(choice && (choice.fullStory || choice.story) || '').trim();
        if (!name || !story) return '';
        var escapedName = name.replace(/[.*+?^\$\{\}()|[\]\\]/g, '\\$&');
        var continuationHeader = new RegExp('^\\s*\\(' + escapedName + '\\s*-\\s*Page\\s+\\d+\\)\\s*$', 'gim');
        story = story
            .replace(/--- PAGE \d+ ---/g, '')
            .replace(/This biographical sketch comes from[\s\S]*?non-commercial purposes\./gi, '')
            .replace(continuationHeader, '')
            .replace(/^\s*\d+\s*$/gm, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
        // Drop running-head residue left at the end of a story by the page-break removal ("Martin / Company", "Songs").
        var tail = story.split('\n');
        while (tail.length > 1 && /^\s*(?:Martin|Willie|Hunt|Hodgett|Handcart|Company|Songs|Rescuers|Women of the Rescue|Pioneer Songs)\s*$/i.test(tail[tail.length - 1])) tail.pop();
        story = tail.join('\n').replace(/\s+$/, '');
        return story ? 'From Tell My Story, Too:\n\n' + story : '';
    }
    function squash(value) { return String(value || '').toUpperCase().replace(/[^A-Z0-9]+/g, ''); }
    function countOtherHeadings(lines) {
        var count = 0;
        for (var i = 0; i < lines.length; i += 1) {
            if (isNameLine(lines[i]) && hasBornSoon(lines, i + 1)) count += 1;
        }
        return count;
    }
    // The story must open with the selected person's own heading, and must not contain a
    // second person's heading (two stories joined together). Otherwise it is refused.
    function belongsTo(choice) {
        var name = squash(choice && choice.name);
        if (!name) return false;
        var story = String(choice && (choice.fullStory || choice.story) || '').trim().split('\n');
        var head = '';
        for (var i = 0; i < Math.min(story.length, 4); i += 1) {
            head += story[i];
            if (squash(head) === name) return countOtherHeadings(story.slice(i + 1)) === 0;
            if (squash(head).length >= name.length) break;
        }
        return false;
    }
    function sha256Hex(text) {
        var subtle = root.crypto && root.crypto.subtle;
        if (!subtle) return Promise.reject(new Error('sha256-unavailable'));
        return subtle.digest('SHA-256', new TextEncoder().encode(String(text))).then(function (buffer) {
            return Array.prototype.map.call(new Uint8Array(buffer), function (n) { return n.toString(16).padStart(2, '0'); }).join('');
        });
    }
    var verifiedPromise = null;
    function loadVerified() {
        if (!verifiedPromise) {
            verifiedPromise = fetch('tell-my-story-verified.json', { cache: 'no-cache' })
                .then(function (response) { if (!response.ok) throw new Error('verified-list-unavailable'); return response.json(); })
                .then(function (data) {
                    var set = Object.create(null);
                    (data && Array.isArray(data.entries) ? data.entries : []).forEach(function (entry) { if (entry && /^[0-9a-f]{64}$/.test(entry.sha256)) set[entry.sha256] = entry.name; });
                    return set;
                })
                .catch(function () { verifiedPromise = null; return Object.create(null); });
        }
        return verifiedPromise;
    }
    // True only when the exact displayed text was audited offline as verbatim book text with
    // no scripture reference and no scripture wording, AND still contains neither now.
    // The audited list contains only exact texts reviewed as free of scripture citations
    // (clock times and bibliographic volume:page numbers were reviewed one by one). Any other text,
    // including any edited or appended citation, has a different hash and goes to the normal gate.
    async function isVerifiedStoryText(text, sources) {
        var value = String(text || '');
        if (!/^From Tell My Story, Too:\n\n/.test(value)) return false;
        if (!Array.isArray(sources) || !sources.some(function (s) { return s && s.url === 'tell-my-story-too.txt'; })) return false;
        if (/\[\[SCRIPTURE:/i.test(value)) return false;
        var integrity = root.focusChristSourceIntegrity;
        // r8: a citation-looking phrase no longer blocks a listed text by itself. The exemption is still bound to the
        // exact audited bytes (SHA-256 below), so any edit, added citation or added quotation changes the hash and is gated as before.
        // Reviewed cases: 'John 9' (a child's age, Ann Jewell Rowley) and the exact James 1:5 quotation (Peter Winward).
        var set = await loadVerified();
        var hash = await sha256Hex(value);
        return Boolean(set[hash]);
    }
    var api = { BUILD_ID: BUILD_ID, parse: parse, clean: clean, belongsTo: belongsTo, isNameLine: isNameLine, isVerifiedStoryText: isVerifiedStoryText, sha256Hex: sha256Hex };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else { root.FocusTellMyStory = api; root.focusChristVerifiedStoryServe = isVerifiedStoryText; }
})(typeof window !== 'undefined' ? window : globalThis);
