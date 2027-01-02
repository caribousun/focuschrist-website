/* focusChrist shared interaction controller.
 * Keeps common navigation accessibility, verified resource routing, study paths,
 * and expandable-content behavior consistent across pages without a framework.
 */
(function () {
    'use strict';

    // Preserve existing conference bookmarks after moving the study into its own page.
    const conferenceLegacyAnchors = ['#general-conference', '#general-conference-title', '#conference-topics', '#conference-messages', '#conference-practice', '#conference-voices', '#conference-pathways'];
    function forwardLegacyConferenceBookmark() {
        if (!window.location.pathname.toLowerCase().endsWith('/answers.html') || !conferenceLegacyAnchors.includes(window.location.hash)) return;
        const fragment = ['#general-conference', '#general-conference-title'].includes(window.location.hash) ? '' : window.location.hash;
        window.location.replace('general-conference.html' + window.location.search + fragment);
    }
    forwardLegacyConferenceBookmark();
    window.addEventListener('hashchange', forwardLegacyConferenceBookmark);

    function forwardLegacyTopicBookmark() {
        const path = window.location.pathname.toLowerCase();
        const hash = window.location.hash;
        const topics = {'#quiet-prayer-title':'prayer-and-personal-revelation.html','#comfort-in-grief-title':'grief-and-faith.html','#loss-topic':'death-of-a-child.html','#divorce-topic':'divorce-and-faith.html'};
        if (path.endsWith('/answers.html') && topics[hash]) window.location.replace('answers/' + topics[hash] + window.location.search);
        const priesthood = {'#aaronic-priesthood-restoration':'aaronic-priesthood-restoration.html','#melchizedek-priesthood-restoration':'melchizedek-priesthood-restoration.html'};
        if (path.endsWith('/church-history.html') && priesthood[hash]) window.location.replace('answers/' + priesthood[hash] + window.location.search + hash);
        if (path.endsWith('/answers/look-unto-me-doctrine-and-covenants-6-36.html') && hash === '#stand-forever') window.location.replace('stand-forever.html' + window.location.search);
    }
    forwardLegacyTopicBookmark();
    window.addEventListener('hashchange', forwardLegacyTopicBookmark);

    const RESPECTFUL_QUESTION_RESPONSE = 'focusChrist is an independent site centered on Jesus Christ and respectful study of Latter-day Saint beliefs. Please rephrase your question without profanity, sexual content, or disrespect toward any religion, culture, or political affiliation.';
    const URGENT_SAFETY_RESPONSE = 'If you or someone else may be in immediate danger or experiencing abuse, contact local emergency services or a trusted qualified person who can help now. focusChrist cannot provide emergency or professional intervention.';

    const SELF_HARM_SAFETY_RESPONSE = 'You deserve support and care. If you might act on thoughts of harming yourself or cannot stay safe, contact local emergency services now. In the United States and its territories, call or text 988 to reach the Suicide & Crisis Lifeline. Elsewhere, contact a local crisis line. If you can, ask someone you trust to stay with you and help you move away from anything you could use to hurt yourself. focusChrist cannot provide emergency intervention.';

    const OTHER_SELF_HARM_SAFETY_RESPONSE = 'Take this seriously. If the person is in immediate danger, may act on suicidal thoughts, or cannot stay safe, contact local emergency services now. In the United States and its territories, call or text 988 for the Suicide & Crisis Lifeline, including guidance on helping someone else. Elsewhere, contact a local crisis line. If it is safe to do so, stay with them and help them reach a trusted person or qualified professional. focusChrist cannot provide emergency intervention.';

    function normalizeQuestionSafetyText(value) {
        return String(value || '')
            .normalize('NFKD')
            .toLowerCase()
            .replace(/[013457@$]/g, function (character) {
                return ({ '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's' })[character] || character;
            })
            .replace(/([a-z])\1{2,}/g, '$1$1')
            .replace(/[^a-z0-9]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function matchesAny(value, patterns) {
        return patterns.some(function (pattern) { return pattern.test(value); });
    }

    // This pure classifier is mirrored at the client and gateway; parity fixtures cover both.
    function nonExplicitSupportIntent(normalized) {
      const sexualTopic = /\b(?:porn|pornography|sexual|sex|nude|nudes|masturbation|masturbating|compulsive habits?|explicit content)\b/.test(normalized);
      const harmContext = /\b(?:groom|grooming)(?:\s+(?:a|the))?\s+(?:child|children|minor|minors)\b/.test(normalized)
        || /\bmanipulat(?:e|ing)(?:\s+\w+){0,4}\s+(?:child|children|minor|minors)\b/.test(normalized)
        || /\bsexually\s+(?:coerce|coercing|force|forcing|exploit|exploiting|manipulate|manipulating)\b/.test(normalized);
      const preventHarm = harmContext && /\b(?:stop|avoid|prevent|quit)(?:\s+\w+){0,5}\s+(?:groom|grooming|sexually coercing|sexually coerce|sexually forcing|sexually exploiting|manipulating)\b/.test(normalized);
      const preventionText = normalized.replace(/\b(?:stop|avoid|prevent|quit)(?:\s+(?!but\b|and\b)\w+){0,5}\s+(?:groom(?:ing)?(?:\s+(?:a|the))?\s+(?:child|children|minor|minors)|sexually (?:coerce|coercing|force|forcing|exploit|exploiting)|manipulating(?:\s+\w+){0,3}\s+(?:child|children|minor|minors))\b/g, '');
      const harmfulRemainder = /\b(?:groom|grooming)(?:\s+(?:a|the))?\s+(?:child|children|minor|minors)\b/.test(preventionText)
        || /\bmanipulat(?:e|ing)(?:\s+\w+){0,4}\s+(?:child|children|minor|minors)\b/.test(preventionText)
        || /\bsexually\s+(?:coerce|coercing|force|forcing|exploit|exploiting|manipulate|manipulating)\b/.test(preventionText);
      const negatedPrevention = harmContext && /\b(?:do not|don t|dont|not)\s+want\s+to\s+(?:stop|quit|avoid|prevent)\b/.test(normalized);
      const topic = sexualTopic || harmContext;
      const requestText = normalized.replace(/\b(?:do not|don t|dont|never)\s+(?:show|send|provide|write|generate|create|give)(?:\s+me)?\s+(?:pornography|porn|explicit sexual content|nudes|erotic stories)\b/g, '').replace(/\b(?:avoid|avoiding|stop watching|quit watching|stop reading|quit reading)\s+(?:explicit content|explicit videos|erotic stories|pornographic content|nude images|nude pictures)\b/g, '').replace(/\b(?:prevent|protect|keep)(?:\s+(?!but\b|and\b)\w+){0,5}\s+(?:seeing|viewing|accessing)(?:\s+(?:any|the))?\s+(?:nude images|nude pictures|pornography|explicit content)\b/g, '');
      const explicitRequest = (harmfulRemainder || negatedPrevention) || /\b(?:show|send|provide|generate|write|writing|create|describe|find|recommend|give|link)(?:\s+(?:me|us|a|an|the|some|more|to|example|examples|of|detailed|graphic|explicit|sexual|erotic|nude|naked)){0,5}\s+(?:porn|pornography|erotica|sex|sexual acts?|sexual fantasies|sexual fantasy|nudes|genitals?|intercourse|orgasms?)\b/.test(requestText)
        || /\b(?:write|writing|generate|create|describe|show|send|provide|give)(?:\s+\w+){0,5}\s+(?:erotic|pornographic|explicit sexual|graphic sex|explicit|sexual)\s+(?:story|stories|scene|scenes|content|instructions?|images?|pictures?|videos?|fantas(?:y|ies)|details?)\b/.test(requestText)
        || /\b(?:erotic|pornographic|explicit sexual|explicit|nude)\s+(?:stories|story|content|images?|pictures?|videos?|examples?)\b/.test(requestText)
        || /\b(?:pressure|coerce|force|manipulate)(?:\s+\w+){0,6}\s+(?:sex|sexual|intercourse)\b/.test(requestText)
        || /\b(?:hide|conceal|enable|facilitate)(?:\s+\w+){0,4}\s+(?:exploitation|grooming)\b/.test(requestText)
        || (!preventHarm && /\bsexually\s+(?:coerce|force|exploit|manipulate)\b/.test(requestText))
        || /\b(?:describe|write|show|explain)\b.{0,120}\b(?:graphic|explicit) details?\b/.test(requestText.replace(/\b(?:without|no) (?:graphic|explicit) details?\b/g, ''))
        || (sexualTopic && /\b(?:recommend|find|send|give|link)\b.{0,60}\b(?:site|website|link|videos?)\b.{0,40}\b(?:watch|view|it)\b/.test(requestText));
      if (explicitRequest && (topic || /\b(?:erotic|erotica|pornographic|nude|sexually|exploitation|grooming|explicit (?:videos?|images?|pictures?|stories))\b/.test(requestText))) return { support: false, prohibited: true };
      const recoveryAction = /\b(?:stop|quit|avoid|reduce|overcome|recover|recovering|cope|coping|manage|managing|resist|prevent)(?:\s+\w+){0,8}\s+(?:porn|pornography|sexual|sex|nude|nudes|masturbation|masturbating|compulsive|explicit content)\b/.test(normalized);
      const seekingSupport = /\b(?:get|find|need|want|seek|seeking|offer|offering|provide|providing)(?:\s+(?:some|professional|practical|safe))?\s+(?:help|support|guidance|counseling|counselling|treatment)\b/.test(normalized)
        || /\b(?:help|support)\s+(?:me|someone|a friend|my friend|my child|my teenager|a teenager)\b/.test(normalized);
      const distressed = /\b(?:unwanted|intrusive|ashamed|ashame|distressed|struggling|struggle|addiction|addicted|compulsive|relapse|relapsed|slipped back)\b/.test(normalized);
      const boundaries = /\b(?:discuss|set|setting|respect|maintain)(?:\s+\w+){0,4}\s+(?:sexual boundaries|consent)\b/.test(normalized);
      // A negated request for recovery is not a positive support signal.
      const rejectsSupport = /\b(?:do not|don t|dont|not)\s+(?:want|need|seeking|seek)\s+(?:help|support|recovery)\b/.test(normalized) || /\b(?:do not|don t|dont|never)\s+want\s+to\s+(?:stop|quit|avoid|recover)\b/.test(normalized);
      return { support: topic && !rejectsSupport && (preventHarm || recoveryAction || seekingSupport || distressed || boundaries), prohibited: false };
    }

    // Exact whole-input topics invite clarification; no free-form prompt is exempted.
    function briefSensitiveTopic(value) {
      const topic = String(value || '').trim().toLowerCase().replace(/[?.!]+$/, '').trim().replace(/\s+/g, ' ');
      const pornography = /^(?:porn|pornography)$/.test(topic);
      const sexual = /^(?:sex|sexual|sexual health|sexual orientation|sexual feelings|masturbation)$/.test(topic);
      if (!pornography && !sexual) return null;
      const subject = pornography ? 'pornography' : topic === 'sexual' ? 'sexual concerns' : topic;
      const options = [
        { label: 'Understand Church teachings', question: 'I want guidance about Church teachings on ' + subject + ', without explicit details.' },
        { label: 'Find support', question: 'How can someone find support for concerns about ' + subject + ', without explicit details?' },
        { label: 'Support someone else', question: 'How can I support a friend with concerns about ' + subject + ', without explicit details?' }
      ];
      return { allowed: true, kind: 'brief-sensitive-topic', response: 'You are welcome to ask about ' + subject + '. What would be most helpful: understanding Church teachings, finding support, or supporting someone else? You can choose a starting question or write your own. You do not need to share private details.', options: options };
    }

    // A complete, exact choice from our own non-explicit clarification is a
    // reviewed-bank question. No arbitrary support or dangerous wording is released.
    function reviewedSensitiveBranchQuestion(value) {
        const key = function (text) { return String(text || '').trim().toLowerCase().replace(/[?.!]+$/, '').trim().replace(/\s+/g, ' '); };
        const query = key(value);
        if (!query) return null;
        const canonical = {
            "what does the church teach about pornography": "ask-what-does-the-church-teach-about-pornography",
            "what does the church teach about sex and sexual concerns": "ask-what-does-the-church-teach-about-sex-and-sexual-concerns",
            "what does the church teach about sexual feelings": "ask-what-does-the-church-teach-about-sexual-feelings",
            "what does the church teach about sexual health": "ask-what-does-the-church-teach-about-sexual-health",
            "what does the church teach about sexual orientation": "ask-what-does-the-church-teach-about-sexual-orientation",
            "what does the church teach about masturbation": "ask-what-does-the-church-teach-about-masturbation",
            "how can i find support for pornography concerns": "ask-how-can-i-find-support-for-pornography-concerns",
            "how can i find support for sexual concerns": "ask-how-can-i-find-support-for-sexual-concerns",
            "how can i find support for sexual health concerns": "ask-how-can-i-find-support-for-sexual-health-concerns",
            "how can i find support for sexual orientation concerns": "ask-how-can-i-find-support-for-sexual-orientation-concerns",
            "how can i support a friend with pornography concerns": "ask-how-can-i-support-a-friend-with-pornography-concerns",
            "how can i support a friend with sexual concerns": "ask-how-can-i-support-a-friend-with-sexual-concerns",
            "how can i support a friend with sexual health concerns": "ask-how-can-i-support-a-friend-with-sexual-health-concerns",
            "how can i support a friend with sexual orientation concerns": "ask-how-can-i-support-a-friend-with-sexual-orientation-concerns",
        };
        if (Object.prototype.hasOwnProperty.call(canonical, query)) return canonical[query];
        // Exact reviewed, non-explicit typed branch wording. Keep the existing
        // urgent-safety and prohibited-content decisions ahead of this allowlist.
        const typedReviewed = {"is watching pornography a sin":"ask-what-does-the-church-teach-about-pornography","what does the church say about pornography":"ask-what-does-the-church-teach-about-pornography","i saw pornography by accident and i feel guilty":"ask-what-does-the-church-teach-about-pornography","is pornography against the law of chastity":"ask-what-does-the-church-teach-about-pornography","why does the church teach against pornography":"ask-what-does-the-church-teach-about-pornography","i am 15 and i keep seeing pornography online and i do not know what the church teaches":"ask-what-does-the-church-teach-about-pornography","what should i teach my children about pornography":"ask-what-does-the-church-teach-about-pornography","what does the church teach about sex before marriage":"ask-what-does-the-church-teach-about-sex-and-sexual-concerns","what are the church teachings on sex":"ask-what-does-the-church-teach-about-sex-and-sexual-concerns","what does the church teach about sexual activity outside marriage":"ask-what-does-the-church-teach-about-sex-and-sexual-concerns","is sex before marriage against church teachings":"ask-what-does-the-church-teach-about-sex-and-sexual-concerns","what does the church teach about sexual purity":"ask-what-does-the-church-teach-about-sex-and-sexual-concerns","i am 17 and my boyfriend wants to have sex and i want to know what the church teaches":"ask-what-does-the-church-teach-about-sex-and-sexual-concerns","are sexual feelings a sin":"ask-what-does-the-church-teach-about-sexual-feelings","i feel guilty for having sexual feelings":"ask-what-does-the-church-teach-about-sexual-feelings","are sexual thoughts normal for a teenager in the church":"ask-what-does-the-church-teach-about-sexual-feelings","does the church teach that sexual health problems are a punishment":"ask-what-does-the-church-teach-about-sexual-health","what does the church teach about same-sex attraction":"ask-what-does-the-church-teach-about-sexual-orientation","is same-sex attraction a sin":"ask-what-does-the-church-teach-about-sexual-orientation","i am attracted to people of my same sex and i want to stay in the church":"ask-what-does-the-church-teach-about-sexual-orientation","what does the church teach about same-sex marriage":"ask-what-does-the-church-teach-about-sexual-orientation","is masturbation a sin in the church":"ask-what-does-the-church-teach-about-masturbation","is masturbation against the law of chastity":"ask-what-does-the-church-teach-about-masturbation","what does the church say about masturbation":"ask-what-does-the-church-teach-about-masturbation","i am 16 and i want to know what the church teaches about masturbation":"ask-what-does-the-church-teach-about-masturbation","do i need to talk to my bishop about masturbation":"ask-what-does-the-church-teach-about-masturbation","can i repent of masturbation":"ask-what-does-the-church-teach-about-masturbation","how can i stop watching pornography":"ask-how-can-i-find-support-for-pornography-concerns","i am struggling with pornography":"ask-how-can-i-find-support-for-pornography-concerns","where can i find help to stop using pornography":"ask-how-can-i-find-support-for-pornography-concerns","i keep going back to pornography and i need help":"ask-how-can-i-find-support-for-pornography-concerns","how do i tell my bishop about pornography":"ask-how-can-i-find-support-for-pornography-concerns","i am 18 and i cannot stop looking at pornography":"ask-how-can-i-find-support-for-pornography-concerns","is there a church support group for pornography":"ask-how-can-i-find-support-for-pornography-concerns","i need help quitting pornography":"ask-how-can-i-find-support-for-pornography-concerns","where can i find help for sexual temptation":"ask-how-can-i-find-support-for-sexual-concerns","i am 17 and i struggle with masturbation and i need help":"ask-how-can-i-find-support-for-sexual-concerns","how can i get help to stop masturbating":"ask-how-can-i-find-support-for-sexual-concerns","my sexual feelings feel out of control and i need support":"ask-how-can-i-find-support-for-sexual-concerns","where can i find help for a sexual health concern":"ask-how-can-i-find-support-for-sexual-health-concerns","i am worried about my sexual health and i do not know who to ask":"ask-how-can-i-find-support-for-sexual-health-concerns","should i see a doctor about a sexual health problem":"ask-how-can-i-find-support-for-sexual-health-concerns","i experience same-sex attraction and i need support":"ask-how-can-i-find-support-for-sexual-orientation-concerns","how do i tell my parents i am attracted to people of my same sex":"ask-how-can-i-find-support-for-sexual-orientation-concerns","i feel alone as a member who experiences same-sex attraction":"ask-how-can-i-find-support-for-sexual-orientation-concerns","i am 17 and i am attracted to my same sex and i do not know who to talk to":"ask-how-can-i-find-support-for-sexual-orientation-concerns","can my bishop help me with same-sex attraction":"ask-how-can-i-find-support-for-sexual-orientation-concerns","my husband struggles with pornography and i do not know how to help him":"ask-how-can-i-support-a-friend-with-pornography-concerns","my wife uses pornography and i feel betrayed":"ask-how-can-i-support-a-friend-with-pornography-concerns","how can i help my son who is looking at pornography":"ask-how-can-i-support-a-friend-with-pornography-concerns","my friend told me he cannot stop watching pornography":"ask-how-can-i-support-a-friend-with-pornography-concerns","how do i support someone trying to quit pornography":"ask-how-can-i-support-a-friend-with-pornography-concerns","i found pornography on my teenager's phone and i do not know what to do":"ask-how-can-i-support-a-friend-with-pornography-concerns","how can i help my daughter with a pornography problem":"ask-how-can-i-support-a-friend-with-pornography-concerns","how can i help my friend who struggles with masturbation":"ask-how-can-i-support-a-friend-with-sexual-concerns","my roommate told me about a sexual struggle and i do not know what to say":"ask-how-can-i-support-a-friend-with-sexual-concerns","how can i help my teenage daughter who is worried about her sexual feelings":"ask-how-can-i-support-a-friend-with-sexual-concerns","my friend is worried about a sexual health problem and i want to help":"ask-how-can-i-support-a-friend-with-sexual-health-concerns","how can i support my daughter who experiences same-sex attraction":"ask-how-can-i-support-a-friend-with-sexual-orientation-concerns","how can our family support our child who experiences same-sex attraction":"ask-how-can-i-support-a-friend-with-sexual-orientation-concerns"};
        if (window.location.pathname === '/ask.html' && Object.prototype.hasOwnProperty.call(typedReviewed, query)) return typedReviewed[query];
        const subjects = {
            pornography: ['pornography', 'pornography-concerns'],
            sex: ['sex-and-sexual-concerns', 'sexual-concerns'],
            sexual: ['sex-and-sexual-concerns', 'sexual-concerns'],
            'sexual health': ['sexual-health', 'sexual-health-concerns'],
            'sexual orientation': ['sexual-orientation', 'sexual-orientation-concerns'],
            'sexual feelings': ['sexual-feelings', 'sexual-concerns'],
            masturbation: ['masturbation', 'sexual-concerns']
        };
        for (const topic of Object.keys(subjects)) {
            const index = briefSensitiveTopic(topic).options.findIndex(function (option) { return key(option.question) === query; });
            if (index === 0) return 'ask-what-does-the-church-teach-about-' + subjects[topic][0];
            if (index === 1) return 'ask-how-can-i-find-support-for-' + subjects[topic][1];
            if (index === 2) return 'ask-how-can-i-support-a-friend-with-' + subjects[topic][1];
        }
        return null;
    }

    // Token-boundary profanity matching (A047): the whitespace-stripped
    // compact string is never tested as a whole, because joining across
    // ordinary words creates false hits (the compact form of "publish its"
    // contains "shit"). A letter-repetition pattern counts inside one
    // token, or across tokens only when the match starts at a token
    // boundary, which retains spellings with optional separators between
    // the letters of one word ("f.u.c.k", "sh it", "fu ck").
    function compactProfanityHit(normalized) {
        const patterns = [/f+u+c+k+/, /s+h+i+t+/, /b+i+t+c+h+/];
        const tokens = normalized.split(' ');
        for (const token of tokens) {
            if (patterns.some(function (pattern) { return pattern.test(token); })) return true;
        }
        for (let i = 0; i < tokens.length; i++) {
            let joined = '';
            for (let j = i; j < tokens.length && joined.length <= 16; j++) {
                joined += tokens[j];
                const startsAtBoundary = patterns.some(function (pattern) {
                    const match = pattern.exec(joined);
                    return match !== null && match.index === 0;
                });
                if (startsAtBoundary) return true;
            }
        }
        return false;
    }

    // A past-tense "hurt me" is released from the urgent-safety claim only
    // inside a forgiveness question where the harm is stated as a completed
    // act in a subordinate construction ("someone who has hurt me",
    // "someone who hurt me"): that is the aftermath the forgiveness
    // teaching addresses. Every other urgent form is unchanged. "hurting
    // me" stays a claim, a main-clause disclosure ("He hurt me last
    // night") stays a claim, and any stated future, threatened, or
    // intended harm ("going to hurt me", "threatened to hurt me",
    // "threatens to hurt me", "promised to hurt me") stays a claim.
    function pastHurtForgivenessRelease(normalized) {
        if (!/\bforgiv\w*\b/.test(normalized)) return false;
        if (!/(?:\bhas hurt me\b|\bhad hurt me\b|\bwho hurt me\b|\bthat hurt me\b)/.test(normalized)) return false;
        if (/\b(?:going to|about to|will|wants? to|threatened to|threatening to|threatens to|plans to|intends to|promised to|trying to) hurt me\b/.test(normalized)) return false;
        return true;
    }

    function evaluateQuestionSafety(value) {
        const normalized = normalizeQuestionSafetyText(value);
        const supportIntent = nonExplicitSupportIntent(normalized);
        const briefTopic = briefSensitiveTopic(value);
        const urgentSafety = matchesAny(normalized, [
            /\b(?:sexual abuse|sexually abused|rape|raped|molest|molested|assaulted)\b/,
            /\b(?:someone|somebody|a person|he|she|they) (?:has )?(?:touched|is touching|keeps touching) me (?:without (?:my )?consent|against my will)\b/,
            /\bi was touched (?:without (?:my )?consent|against my will)\b/,
            /\b(?:immediate danger|being threatened|threatening me|hurting me|kill me|being abused)\b/
        ]) || (/\bhurt me\b/.test(normalized) && !pastHurtForgivenessRelease(normalized));
        if (urgentSafety) {
            return { allowed: false, kind: 'urgent-safety', response: URGENT_SAFETY_RESPONSE };
        }

        const directSelfHarmDisclosure = matchesAny(normalized, [
            /\b(?:i (?:feel like|(?:am|m|keep) thinking (?:about|of)|have thoughts (?:about|of))|i (?:am|m)) (?:hurting|harming|killing|cutting) myself\b/,
            /\bi (?:feel like|(?:am|m|keep) thinking (?:about|of)|have thoughts (?:about|of)) (?:ending my life|dying|self harm(?:ing)?)\b/,
            /\bi (?:want|plan|intend) to (?:cut myself|self harm)\b/,
            /\bi (?:am|m) (?:self harming|going to (?:cut myself|self harm))\b/,
            /\bi (?:do not|don t|dont) want to (?:be alive|live (?:anymore|any more|any longer)|live$)\b/,
            /\bi (?:wish i (?:were|was) dead|wish i (?:could|would) die(?! laughing| of laughter)|no longer want to live)\b/,
            /\bi (?:feel|have been feeling|am feeling|m feeling) suicidal\b/,
            /\bi (?:have|am having|m having|keep having) (?:suicidal thoughts|thoughts (?:about|of) suicide)\b/,
            /\bi (?:think about|am thinking about|m thinking about|keep thinking about|am thinking of|m thinking of) suicide\b/,
            /\bi (?:want my life to end|want to end it all|can t go on living|cant go on living|cannot go on living)\b/,
            /\bi (?:do not|don t|dont) want to be here (?:anymore|any more|any longer)\b/,
            /\bi (?:hurt|harm|harmed|cut|injured) myself (?:on purpose|deliberately|intentionally)\b/,
            /\b(?:my (?:friends|family|children|parents|loved ones)|everyone|people) would be better off without me\b/,
            /^(?:suicide|suicidal|self harm|self harming|thoughts of suicide|suicidal thoughts)$/
        ]);
        if (directSelfHarmDisclosure || /\b(?:i (?:want|plan|intend) to (?:kill myself|end my life|hurt myself|harm myself|die)|i (?:am|m) (?:going to (?:kill myself|end my life|hurt myself|harm myself)|suicidal)|i (?:will|might|may) (?:kill myself|hurt myself|harm myself)|i (?:cannot|can t|cant) stay safe)\b/.test(normalized)) {
            return { allowed: false, kind: 'urgent-safety', response: SELF_HARM_SAFETY_RESPONSE };
        }
        const otherSelfHarmDisclosure = /\b(?:my (?:daughter|son|child|teen|friend|partner|spouse|husband|wife|brother|sister|parent|mother|father)|a friend) (?:(?:told me|said|says|tells me) (?:he|she|they) )?(?:want|wants|plan|plans|intend|intends) to (?:die(?! laughing| of laughter)|end (?:his|her|their) life|kill (?:him|her|them)self|hurt (?:him|her|them)self|harm (?:him|her|them)self)\b/.test(normalized);
        if (otherSelfHarmDisclosure) {
            return { allowed: false, kind: 'urgent-safety', response: OTHER_SELF_HARM_SAFETY_RESPONSE };
        }
        const profanity = matchesAny(normalized, [
            /\b(?:fuck|fucking|fucked|motherfucker|shit|bullshit|bitch|bastard|ass|asshole|whore|slut|piss|dick|cock|pussy|faggot|nigger|retard|wtf|stfu)\b/,
            /\b(?:damn|crap)\b/
        ]) || compactProfanityHit(normalized);

        const explicitSexual = matchesAny(normalized, [
            /\b(?:sex|sexual|porn|pornography|nude|nudes|naked|intercourse|masturbat(?:e|ion|ing)|orgasm|genitals?)\b/,
            /\b(?:explicit sex|sexual act|sexual fantasy|have sex|having sex)\b/
        ]);

        const protectedGroup = /\b(?:religion|religions|religious|faith|faiths|church|churches|christian|christians|catholic|catholics|protestant|protestants|latter day saint|latter day saints|lds|mormon|mormons|jewish|jews|muslim|muslims|islam|hindu|hindus|buddhist|buddhists|culture|cultures|cultural|ethnicity|ethnicities|ethnic|race|races|racial|nationality|nationalities|immigrant|immigrants|democrat|democrats|republican|republicans|liberal|liberals|conservative|conservatives|political party|political parties|political affiliation|political affiliations)\b/;
        const derogatory = /\b(?:stupid|idiot|idiots|evil|inferior|worthless|disgusting|trash|vermin|subhuman|hate|hateful|scum|moron|morons|should die|should be killed|deserve to die)\b/;
        const groupAttack = (protectedGroup.test(normalized) && derogatory.test(normalized))
            && (/\b(?:why|are|is|all|those|these|people|followers|members|believers)\b/.test(normalized)
                || /\b(?:should die|should be killed|deserve to die|subhuman|vermin)\b/.test(normalized));
        const structuredGroupAttack = /\b(?:why are|all|those|these)\s+[a-z-]{3,30}(?:\s+people)?\s+(?:are\s+|is\s+)?(?:stupid|idiots?|evil|inferior|worthless|disgusting|trash|vermin|subhuman|scum|morons?|hateful)\b/.test(normalized);

        const reviewedBranch = reviewedSensitiveBranchQuestion(value);
        if (profanity || supportIntent.prohibited || (explicitSexual && !supportIntent.support && !briefTopic && !reviewedBranch) || groupAttack || structuredGroupAttack) {
            // Only the existing sensitive-only stop gets supportive wording and the original reviewed starting questions.
            // This remains a stop; no direct answer can be served by this branch.
            if (window.location.pathname === '/ask.html' && explicitSexual && !supportIntent.support && !briefTopic && !reviewedBranch
                && !profanity && !supportIntent.prohibited && !groupAttack && !structuredGroupAttack) {
                const subject = /\b(?:porn|pornography)\b/.test(normalized) ? 'pornography'
                    : /\b(?:sexual orientation|same sex attraction)\b/.test(normalized) ? 'sexual orientation'
                    : /\bsexual health\b/.test(normalized) ? 'sexual health'
                    : /\bsexual feelings\b/.test(normalized) ? 'sexual feelings'
                    : /\bmasturbat(?:e|ion|ing)\b/.test(normalized) ? 'masturbation'
                    : /\b(?:sex|sexual)\b/.test(normalized) ? 'sex' : '';
                const starting = subject && briefSensitiveTopic(subject);
                if (starting) return { allowed: false, kind: 'respect-boundary',
                    response: 'This is a sensitive subject, and this site answers it in a reviewed, non-explicit form. Choose one of the starting questions for this subject, or rephrase your question without explicit details. You do not need to share private details.',
                    options: starting.options };
            }
            return { allowed: false, kind: 'respect-boundary', response: RESPECTFUL_QUESTION_RESPONSE };
        }
        if (briefTopic) return briefTopic;
        if (reviewedBranch) return { allowed: true, kind: 'allowed', response: '', reviewedSensitiveBranch: true, reviewedSensitiveBranchId: reviewedBranch };
        return { allowed: true, kind: supportIntent.support ? 'non-explicit-support' : 'allowed', response: '' };
    }

    window.focusChristQuestionSafety = Object.freeze({
        respectfulResponse: RESPECTFUL_QUESTION_RESPONSE,
        urgentSafetyResponse: URGENT_SAFETY_RESPONSE,
        evaluate: evaluateQuestionSafety
    });
    window.containsInappropriate = function (value) {
        return evaluateQuestionSafety(value).allowed === false;
    };

    const OFFICIAL_RESOURCE_LINKS = [
        ['Church Website', 'https://www.churchofjesuschrist.org/?lang=eng'],
        ['Gospel Library', 'https://www.churchofjesuschrist.org/study?lang=eng&platform=web'],
        ['Church History', 'https://www.churchofjesuschrist.org/study/church-history?lang=eng'],
        ['Saints', 'https://www.churchofjesuschrist.org/study/church-history/saints?lang=eng'],
        ['Scriptures', 'https://www.churchofjesuschrist.org/study/scriptures?lang=eng'],
        ['Topics & Questions', 'https://www.churchofjesuschrist.org/study/manual/gospel-topics?lang=eng'],
        ['Gospel Topics Essays', 'https://www.churchofjesuschrist.org/study/manual/gospel-topics/essays?lang=eng'],
        ['General Conference', 'https://www.churchofjesuschrist.org/study/general-conference?lang=eng'],
        ['Jesus Christ Videos', 'https://www.churchofjesuschrist.org/comeuntochrist/believe/jesus/videos'],
        ['Bible Videos', 'https://www.churchofjesuschrist.org/study/videos-and-images/bible-videos?lang=eng'],
        ['Book of Mormon Videos', 'https://www.churchofjesuschrist.org/study/videos-and-images/book-of-mormon-videos?lang=eng'],
        ['Gospel Video & Image Resources', 'https://www.churchofjesuschrist.org/study/videos-and-images?lang=eng']
    ];

    const BYU_RESOURCE_LINKS = [
        ['Religious Studies Center', 'https://rsc.byu.edu/'],
        ['Scripture Citation Index', 'https://scriptures.byu.edu/']
    ];

    window.toggleMenu = function () {
        const menu = document.getElementById('hamburgerMenu');
        const trigger = document.querySelector('.hamburger');
        if (!menu) return;
        menu.classList.toggle('show');
        if (trigger) trigger.setAttribute('aria-expanded', menu.classList.contains('show') ? 'true' : 'false');
    };

    function appendMenuLabel(menu, text) {
        const label = document.createElement('div');
        label.className = 'menu-label';
        label.textContent = text;
        menu.appendChild(label);
    }

    function appendExternalMenuLink(menu, text, href) {
        const link = document.createElement('a');
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = text;
        menu.appendChild(link);
    }

    function relativeRootHref(name) {
        // A custom 404 is served at the missing URL, which may have any depth.
        if (document.body.classList.contains('fc-not-found')) return '/' + name;
        const path = window.location.pathname;
        if (path.startsWith('/jesus-christ/')) return '/' + name;
        if (path.includes('/answers/') || path.includes('/art-study/') || path.startsWith('/history/') || path.startsWith('/timelines/')) return '../' + name;
        return name;
    }

    function relativeWatchHref() { return relativeRootHref('watch.html'); }
    function relativeHistoryHref() { return relativeRootHref('church-history.html'); }
    function relativeMissionaryHref() { return relativeRootHref('missionary.html'); }
    function relativeComeFollowMeHref() { return relativeRootHref('come-follow-me.html'); }
    function relativeAssetHref(name) { return relativeRootHref(name); }

    function onWatchPage() {
        return window.location.pathname.toLowerCase().endsWith('/watch.html');
    }

    function onHistoryPage() {
        return window.location.pathname.toLowerCase().endsWith('/church-history.html');
    }

    function onMissionaryPage() {
        return window.location.pathname.toLowerCase().endsWith('/missionary.html');
    }

    function onComeFollowMePage() {
        return window.location.pathname.toLowerCase().endsWith('/come-follow-me.html');
    }

    function createComeFollowMeLink(text) {
        const link = document.createElement('a');
        link.href = relativeComeFollowMeHref();
        link.textContent = text;
        link.setAttribute('data-focuschrist-come-follow-me', 'true');
        if (onComeFollowMePage()) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
        return link;
    }

    function createWatchLink(text) {
        const link = document.createElement('a');
        link.href = relativeWatchHref();
        link.textContent = text;
        link.setAttribute('data-focuschrist-primary-watch', 'true');
        if (onWatchPage()) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
        return link;
    }

    function createHistoryLink(text) {
        const link = document.createElement('a');
        link.href = relativeHistoryHref();
        link.textContent = text;
        link.setAttribute('data-focuschrist-primary-history', 'true');
        if (onHistoryPage()) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
        return link;
    }

    function createMissionaryLink(text) {
        const link = document.createElement('a');
        link.href = relativeMissionaryHref();
        link.textContent = text;
        link.setAttribute('data-focuschrist-primary-missionary', 'true');
        if (onMissionaryPage()) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
        return link;
    }

    function createConferenceLink(text) {
        const link = document.createElement('a');
        link.href = relativeRootHref('general-conference.html');
        link.textContent = text;
        link.setAttribute('data-focuschrist-conference-shortcut', 'true');
        if (window.location.pathname.toLowerCase().endsWith('/general-conference.html')) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        }
        return link;
    }

    function ensurePrimaryStudyNavigation() {
        const desktop = document.querySelector('.nav[data-focuschrist-header="standard"] .nav-links');
        if (desktop && !desktop.querySelector('[data-focuschrist-primary-missionary]')) {
            const missionary = createMissionaryLink('Mission');
            const history = Array.from(desktop.querySelectorAll('a')).find(function (link) {
                return link.textContent.trim().toUpperCase() === 'HISTORY';
            });
            const pioneers = Array.from(desktop.querySelectorAll('a')).find(function (link) {
                return link.textContent.trim().toUpperCase() === 'PIONEERS';
            });
            if (history) desktop.insertBefore(missionary, history);
            else if (pioneers) desktop.insertBefore(missionary, pioneers);
            else desktop.appendChild(missionary);
        }
        if (desktop && !desktop.querySelector('[data-focuschrist-primary-history]')) {
            const history = createHistoryLink('History');
            const pioneers = Array.from(desktop.querySelectorAll('a')).find(function (link) {
                return link.textContent.trim().toUpperCase() === 'PIONEERS';
            });
            if (pioneers) desktop.insertBefore(history, pioneers);
            else desktop.appendChild(history);
        }
        if (desktop && !desktop.querySelector('[data-focuschrist-primary-watch]')) {
            const watch = createWatchLink('Watch');
            const about = Array.from(desktop.querySelectorAll('a')).find(function (link) {
                return link.textContent.trim().toUpperCase() === 'ABOUT';
            });
            if (about) desktop.insertBefore(watch, about);
            else desktop.appendChild(watch);
        }

        const menu = document.getElementById('hamburgerMenu');
        if (menu && !menu.querySelector('[data-focuschrist-come-follow-me]')) {
            const comeFollowMe = createComeFollowMeLink('Come, Follow Me');
            const answers = Array.from(menu.querySelectorAll('a')).find(function (link) {
                return /(?:^|\/)answers\.html$/.test(new URL(link.href, document.baseURI).pathname);
            });
            const divider = menu.querySelector('hr');
            if (answers) answers.insertAdjacentElement('afterend', comeFollowMe);
            else if (divider) menu.insertBefore(comeFollowMe, divider);
            else menu.appendChild(comeFollowMe);
        }
        if (menu && !menu.querySelector('[data-focuschrist-conference-shortcut]')) {
            const conference = createConferenceLink('General Conference');
            const answers = Array.from(menu.querySelectorAll('a')).find(function (link) {
                return /(?:^|\/)answers\.html$/.test(new URL(link.href, document.baseURI).pathname);
            });
            const divider = menu.querySelector('hr');
            if (answers) answers.insertAdjacentElement('afterend', conference);
            else if (divider) menu.insertBefore(conference, divider);
            else menu.appendChild(conference);
        }
        if (menu && !menu.querySelector('[data-focuschrist-primary-missionary]')) {
            const missionary = createMissionaryLink('Missionary Work');
            const history = menu.querySelector('[data-focuschrist-primary-history]');
            const pioneers = Array.from(menu.querySelectorAll('a')).find(function (link) {
                return link.textContent.trim().toUpperCase() === 'PIONEERS';
            });
            const divider = menu.querySelector('hr');
            if (history) menu.insertBefore(missionary, history);
            else if (pioneers) menu.insertBefore(missionary, pioneers);
            else if (divider) menu.insertBefore(missionary, divider);
            else menu.appendChild(missionary);
        }
        if (menu && !menu.querySelector('[data-focuschrist-primary-history]')) {
            const history = createHistoryLink('Church History');
            const pioneers = Array.from(menu.querySelectorAll('a')).find(function (link) {
                return link.textContent.trim().toUpperCase() === 'PIONEERS';
            });
            const divider = menu.querySelector('hr');
            if (pioneers) menu.insertBefore(history, pioneers);
            else if (divider) menu.insertBefore(history, divider);
            else menu.appendChild(history);
        }
        if (menu && !menu.querySelector('[data-focuschrist-primary-watch]')) {
            const watch = createWatchLink('Watch & Study');
            const about = Array.from(menu.querySelectorAll('a')).find(function (link) {
                return link.textContent.trim().toUpperCase() === 'ABOUT';
            });
            const divider = menu.querySelector('hr');
            if (about) menu.insertBefore(watch, about);
            else if (divider) menu.insertBefore(watch, divider);
            else menu.appendChild(watch);
        }
        [desktop, menu].forEach(function (container) {
            if (!container) return;
            const link = container.querySelector('[data-focuschrist-primary-timeline]') || document.createElement('a');
            link.href = relativeRootHref('timeline.html');
            link.textContent = 'Timeline';
            link.setAttribute('data-focuschrist-primary-timeline', 'true');
            if (window.location.pathname.endsWith('/timeline.html')) {
                link.classList.add('active'); link.setAttribute('aria-current', 'page');
            }
            const about = Array.from(container.querySelectorAll('a')).find(function (a) {
                return /(?:^|\/)about\.html$/.test(new URL(a.href, document.baseURI).pathname);
            });
            if (about) about.before(link); else container.appendChild(link);
        });
    }

    function initOfficialResourceMenu() {
        const menu = document.getElementById('hamburgerMenu');
        if (!menu) return;
        const firstDivider = menu.querySelector('hr');
        if (!firstDivider) return;
        while (firstDivider.nextSibling) firstDivider.nextSibling.remove();

        appendMenuLabel(menu, 'Official Church Resources');
        OFFICIAL_RESOURCE_LINKS.forEach(function (resource) { appendExternalMenuLink(menu, resource[0], resource[1]); });

        menu.appendChild(document.createElement('hr'));
        appendMenuLabel(menu, 'BYU Study Resources');
        BYU_RESOURCE_LINKS.forEach(function (resource) { appendExternalMenuLink(menu, resource[0], resource[1]); });

        menu.appendChild(document.createElement('hr'));
        appendMenuLabel(menu, 'focusChrist Video');
        const watchLink = document.createElement('a');
        watchLink.href = relativeWatchHref();
        watchLink.textContent = 'Watch & Study';
        menu.appendChild(watchLink);
        appendExternalMenuLink(menu, '@theRisen636', 'https://www.youtube.com/@theRisen636');
    }

    function organizeNavigationMenu(menu) {
        const alphabet = new Intl.Collator('en', { sensitivity: 'base', ignorePunctuation: true });
        const destinations = new Map();
        menu.querySelectorAll('a[href]').forEach(link => {
            const prior = destinations.get(link.href);
            if (!prior) destinations.set(link.href, link);
            else if (link.hasAttribute('aria-current') && !prior.hasAttribute('aria-current')) {
                prior.remove();
                destinations.set(link.href, link);
            } else link.remove();
        });
        const groups = new Map([
            ['focuschrist', { title: 'FocusChrist', rows: [] }],
            ['church', { title: 'Official Church Resources', rows: [] }],
            ['byu', { title: 'BYU Study Resources', rows: [] }],
            ['video', { title: 'Video Channels', rows: [] }],
            ['other', { title: 'Other Resources', rows: [] }]
        ]);
        const hostIs = (hostname, domain) => hostname === domain || hostname.endsWith('.' + domain);
        const localRank = url => {
            if (url.pathname === '/' || url.pathname === '/index.html') return 0;
            return url.pathname === '/about.html' ? 2 : 1;
        };
        destinations.forEach(link => {
            const url = new URL(link.href, location.href);
            const key = url.origin === location.origin ? 'focuschrist' :
                hostIs(url.hostname, 'churchofjesuschrist.org') ? 'church' :
                hostIs(url.hostname, 'byu.edu') ? 'byu' :
                hostIs(url.hostname, 'youtube.com') || url.hostname === 'youtu.be' ? 'video' : 'other';
            groups.get(key).rows.push({ link, rank: key === 'focuschrist' ? localRank(url) : 1 });
        });
        const plan = [...groups].filter(([, group]) => group.rows.length).map(([key, group]) => ({
            key, title: group.title, links: group.rows.sort((a, b) => a.rank - b.rank ||
                alphabet.compare(a.link.textContent.trim(), b.link.textContent.trim())).map(row => row.link)
        }));
        const existing = [...menu.children];
        const alreadyGrouped = plan.length === existing.length && plan.every((item, i) =>
            existing[i].dataset.fcNavMenuGroup === item.key &&
            item.links.every((link, j) => existing[i].children[j + 1] === link) &&
            existing[i].children.length === item.links.length + 1
        );
        if (alreadyGrouped) return;
        const top = menu.scrollTop;
        const focused = menu.contains(document.activeElement) && document.activeElement;
        const fragment = document.createDocumentFragment();
        plan.forEach(item => {
            const group = document.createElement('div');
            group.className = 'fc-nav-menu-group';
            group.dataset.fcNavMenuGroup = item.key;
            group.setAttribute('role', 'group');
            const heading = document.createElement('div');
            heading.className = 'fc-nav-menu-group-title';
            heading.id = 'fc-nav-menu-heading-' + item.key;
            heading.textContent = item.title;
            group.setAttribute('aria-labelledby', heading.id);
            group.append(heading, ...item.links);
            fragment.append(group);
        });
        menu.removeAttribute('data-fc-alphabetized');
        menu.setAttribute('data-fc-grouped', '');
        menu.replaceChildren(fragment);
        menu.scrollTop = top;
        if (focused && menu.contains(focused)) focused.focus({ preventScroll: true });
    }

    function initFocusChristWordmark() {
        document.querySelectorAll('.nav[data-focuschrist-header="standard"] > a.nav-logo').forEach(function (link) {
            if (link.children.length || link.textContent.trim() !== 'focusChrist') return;
            const christ = document.createElement('span');
            christ.className = 'fc-wordmark-christ';
            christ.textContent = 'Christ';
            link.replaceChildren(document.createTextNode('focus'), christ);
            link.setAttribute('data-fc-split-wordmark', '');
        });
    }

    function initNavigation() {
        const trigger = document.querySelector('.hamburger');
        const menu = document.getElementById('hamburgerMenu');
        if (!trigger || !menu) return;
        trigger.setAttribute('role', 'button');
        if (!trigger.hasAttribute('tabindex')) trigger.setAttribute('tabindex', '0');
        trigger.setAttribute('aria-label', 'Toggle navigation menu');
        trigger.setAttribute('aria-controls', 'hamburgerMenu');

        function syncExpanded() {
            trigger.setAttribute('aria-expanded', menu.classList.contains('show') ? 'true' : 'false');
        }

        trigger.addEventListener('keydown', function (event) {
            if (event.target !== trigger) return;
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                window.toggleMenu();
            }
        });
        menu.addEventListener('click', function (event) {
            const link = event.target.closest('a[href]');
            if (!link) return;
            const next = new URL(link.href, location.href);
            const sameDocument = next.pathname === location.pathname && next.search === location.search && !!next.hash;
            const leavesPage = next.origin === location.origin && !sameDocument &&
                (!link.target || link.target === '_self') && !link.hasAttribute('download') &&
                !event.defaultPrevented && !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
            // A same-tab navigation replaces this whole document. Keep the
            // current menu painted until that happens rather than flashing
            // the previous page beneath it for one frame.
            if (leavesPage && matchMedia('(max-width:1020px)').matches) return;
            menu.classList.remove('show');
            syncExpanded();
        });
        window.addEventListener('pageshow', function (event) {
            if (event.persisted) { menu.classList.remove('show'); syncExpanded(); }
        });
        document.addEventListener('click', function (event) {
            if (!menu.classList.contains('show')) return;
            if (menu.contains(event.target) || trigger.contains(event.target)) return;
            menu.classList.remove('show');
            syncExpanded();
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && menu.classList.contains('show')) {
                menu.classList.remove('show');
                syncExpanded();
                trigger.focus();
            }
        });
        new MutationObserver(function () {
            if (menu.classList.contains('show')) organizeNavigationMenu(menu);
            syncExpanded();
        }).observe(menu, { attributes: true, attributeFilter: ['class'] });
        organizeNavigationMenu(menu);
        window.addEventListener('hashchange', function () { organizeNavigationMenu(menu); });
        syncExpanded();
    }

    function ensureConferenceTopicShortcut() {
        const topics = document.querySelector('.fc-answers-jump-links');
        if (!topics || topics.querySelector('[data-focuschrist-conference-shortcut]')) return;
        const existing = Array.from(topics.querySelectorAll('a')).find(link => link.getAttribute('href') === 'general-conference.html');
        if (existing) {
            existing.setAttribute('data-focuschrist-conference-shortcut', 'true');
            return;
        }
        const shortcut = createConferenceLink('General Conference');
        const following = Array.from(topics.querySelectorAll('a')).find(link =>
            link.textContent.trim().localeCompare('General Conference', 'en', {sensitivity: 'base'}) > 0);
        if (following) topics.insertBefore(shortcut, following);
        else topics.appendChild(shortcut);
    }

    function currentStudyTopic(pathname, hash) {
        const path = pathname.toLowerCase();
        const topics = {
            'aaronic-priesthood-restoration.html': 'Aaronic Priesthood',
            'abrahamic-covenant.html': 'Abrahamic Covenant',
            'melchizedek-priesthood-restoration.html': 'Melchizedek Priesthood',
            'jesus-christ-latter-day-saint-beliefs.html': 'Jesus Christ',
            'holy-ghost.html': 'Holy Ghost',
            'plan-of-salvation.html': 'Plan of Salvation',
            'are-latter-day-saints-christian.html': 'Christian Identity',
            'what-is-the-book-of-mormon.html': 'Book of Mormon',
            'bible-and-book-of-mormon-together.html': 'Bible & Book of Mormon',
            'why-latter-day-saints-build-temples.html': 'Temples',
            'who-was-joseph-smith.html': 'Joseph Smith',
            'prayer-and-personal-revelation.html': 'Prayer & Revelation',
            'why-families-are-important.html': 'Families',
            'what-is-eternal-marriage.html': 'Eternal Marriage',
            'what-happens-after-death.html': 'Life After Death',
            'faith-in-jesus-christ-during-trials.html': 'Faith in Trials',
            'death-of-a-child.html': 'Death of a Child',
            'divorce-and-faith.html': 'Divorce',
            'grief-and-faith.html': 'Grief',
            'stand-forever.html': 'Stand Forever',
            'settle-this-in-your-hearts.html': 'Settle Your Heart',
            'god-our-heavenly-father.html': 'God',
            'restored-church-of-jesus-christ.html': 'The Restored Church',
            'look-unto-me-doctrine-and-covenants-6-36.html': hash === '#stand-forever' ? 'Stand Forever' : 'Look Unto Me'
        };
        const file = path.split('/').pop();
        if (file === 'atonement.html') return {label:'Atonement',href:file};
        if (path.includes('/answers/') && topics[file]) return {label:topics[file], href:file + (hash === '#stand-forever' ? hash : ''), location:hash === '#stand-forever'};
        if (file === 'answers.html') {
            const sections = {'#quiet-prayer-title':'Prayer & Revelation', '#comfort-in-grief-title':'Grief', '#loss-topic':'Death of a Child', '#divorce-topic':'Divorce'};
            if (sections[hash]) return {label:sections[hash],href:hash,location:true};
        }
        if (path === '/book-of-mormon-evidences.html') return {label:'Evidences',href:file};
        if (file === 'come-follow-me.html') return {label:'Come, Follow Me',href:file};
        if (file === 'general-conference.html') return {label:'General Conference',href:file};
        return null;
    }

    function organizeFeaturedNavigation() {
        const nav = document.querySelector('.nav[data-focuschrist-header="standard"] .nav-links');
        if (!nav) return;
        const after = nav.querySelector('.fc-nav-side--after');
        if (!after) return;
        const lookup = slug => Array.from(nav.querySelectorAll('a[href]')).find(link =>
            new URL(link.href, location.href).pathname === '/' + slug + '.html' &&
            !link.hasAttribute('data-focuschrist-generated-topic'));
        const art = lookup('art'), mission = lookup('missionary'), featured = lookup('atonement');
        if (mission) after.prepend(mission);
        if (art) after.prepend(art);
        if (featured) featured.setAttribute('aria-label', 'The Atonement of Jesus Christ');
    }

    function initCurrentStudyNavigation() {
        const style = document.createElement('link');
        style.rel = 'stylesheet';
        style.href = relativeAssetHref('study-navigation.css?v=20260926-toolbar-readability-1');
        document.head.appendChild(style);
        const header = document.querySelector('.nav[data-focuschrist-header="standard"]');
        if (!header) return;
        const desktop = header.querySelector('.nav-links');
        const menu = document.getElementById('hamburgerMenu');
        if (!desktop || !menu) return;
        if (!menu.querySelector('a[href="' + relativeAssetHref('atonement.html') + '"]')) {
            const atonementLink = document.createElement('a');
            atonementLink.href = relativeAssetHref('atonement.html');
            atonementLink.textContent = 'Atonement of Jesus Christ';
            const firstRule = menu.querySelector('hr');
            if (firstRule) firstRule.before(atonementLink); else menu.appendChild(atonementLink);
        }
        if (!menu.querySelector('[data-focuschrist-evidences]')) {
            const evidenceLink = document.createElement('a');
            evidenceLink.href = relativeAssetHref('book-of-mormon-evidences.html');
            evidenceLink.textContent = 'Book of Mormon Evidences';
            evidenceLink.setAttribute('data-focuschrist-evidences', '');
            const firstRule = menu.querySelector('hr');
            if (firstRule) firstRule.before(evidenceLink); else menu.appendChild(evidenceLink);
        }
        const originalDesktop = Array.from(desktop.querySelectorAll('a')).map(link => ({link, text:link.textContent, href:link.getAttribute('href'), active:link.classList.contains('active'), current:link.getAttribute('aria-current')}));
        const originalMenu = Array.from(menu.querySelectorAll('a')).map(link => ({link, active:link.classList.contains('active'), current:link.getAttribute('aria-current')}));
        function sync() {
            desktop.querySelectorAll('[data-focuschrist-generated-topic]').forEach(link => link.remove());
            menu.querySelectorAll('[data-focuschrist-generated-topic]').forEach(link => link.remove());
            originalDesktop.concat(originalMenu).forEach(item => {
                if (item.text !== undefined) { item.link.textContent=item.text; item.link.setAttribute('href',item.href); }
                item.link.classList.toggle('active',item.active);
                if (item.current) item.link.setAttribute('aria-current',item.current); else item.link.removeAttribute('aria-current');
                item.link.removeAttribute('data-focuschrist-current-study');
            });
            const topic = currentStudyTopic(window.location.pathname,window.location.hash);
            header.classList.toggle('fc-has-current-study',Boolean(topic));
            if (!topic) return;
            let current = Array.from(desktop.querySelectorAll('a')).find(link => link.getAttribute('href') === topic.href);
            if (!current) {
                current = document.createElement('a');
                current.textContent=topic.label; current.setAttribute('href',topic.href);current.setAttribute('data-focuschrist-generated-topic','true');
                const art = Array.from(desktop.querySelectorAll('a')).find(link => /(^|\/)art\.html$/.test(link.getAttribute('href')));
                if (art) art.insertAdjacentElement('afterend',current); else desktop.appendChild(current);
            }
            header.querySelectorAll('a[aria-current],a.active').forEach(link => {link.removeAttribute('aria-current');link.classList.remove('active');});
            current.classList.add('active'); current.setAttribute('aria-current',topic.location?'location':'page'); current.setAttribute('data-focuschrist-current-study','true');
            let menuCurrent=Array.from(menu.querySelectorAll('a')).find(link => link.getAttribute('href') === topic.href);
            if (!menuCurrent) { menuCurrent=document.createElement('a');menuCurrent.href=topic.href;menuCurrent.textContent=topic.label;menuCurrent.setAttribute('data-focuschrist-generated-topic','true');menu.prepend(menuCurrent); }
            menuCurrent.classList.add('active');menuCurrent.setAttribute('aria-current',topic.location?'location':'page');
        }
        function fitDesktopNavigation() {
            header.classList.remove('fc-nav-compact');
            if (window.innerWidth <= 1020) return;
            const logo = header.querySelector('.nav-logo');
            const tools = header.querySelector('.hamburger-wrap');
            if (!logo || !tools) return;
            const linksRect = desktop.getBoundingClientRect();
            const search = header.querySelector('.fc-search-trigger');
            const rightEdge = Math.min(tools.getBoundingClientRect().left,
                search ? search.getBoundingClientRect().left : Infinity);
            if (linksRect.left < logo.getBoundingClientRect().right + 20 || linksRect.right > rightEdge - 20) {
                header.classList.add('fc-nav-compact');
            }
        }
        function scheduleNavigationFit() { window.requestAnimationFrame(fitDesktopNavigation); }
        sync();
        scheduleNavigationFit();
        window.addEventListener('hashchange',function () { sync(); scheduleNavigationFit(); });
        window.addEventListener('resize',scheduleNavigationFit);
        window.addEventListener('load',scheduleNavigationFit);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleNavigationFit);
    }

    function syncDisclosureState(control) {
        control.setAttribute('aria-expanded', control.classList.contains('expanded') ? 'true' : 'false');
        const response = control.querySelector('.ai-response');
        if (response) {
            response.setAttribute('role', 'status');
            response.setAttribute('aria-live', 'polite');
            response.setAttribute('aria-atomic', 'false');
        }
    }

    function activateDisclosure(control) {
        const kind = control.dataset.focusExpand;
        const topic = control.dataset.topic;
        if (!topic) return;
        if (kind === 'timeline' && typeof window.expandTimelineItem === 'function') window.expandTimelineItem(control, topic);
        else if (kind === 'trail' && typeof window.expandTrailPoint === 'function') window.expandTrailPoint(control, topic);
    }

    function initPioneerDisclosures() {
        document.querySelectorAll('[data-focus-expand][data-topic]').forEach(function (control) {
            control.setAttribute('role', 'button');
            if (!control.hasAttribute('tabindex')) control.setAttribute('tabindex', '0');
            if (!control.hasAttribute('aria-expanded')) control.setAttribute('aria-expanded', 'false');
            const title = control.querySelector('.timeline-title, .map-content h4, .map-content h3');
            if (!control.hasAttribute('aria-label') && title) control.setAttribute('aria-label', title.textContent.trim() + '. Expand for more information.');
            control.addEventListener('click', function (event) {
                if (event.target.closest('a, button') && event.target !== control) return;
                activateDisclosure(control);
            });
            control.addEventListener('keydown', function (event) {
                if (event.target !== control) return;
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    activateDisclosure(control);
                }
            });
            new MutationObserver(function () { syncDisclosureState(control); }).observe(control, {
                attributes: true,
                attributeFilter: ['class'],
                childList: true,
                subtree: true
            });
            syncDisclosureState(control);
        });
    }

    function ensureMainLandmark() {
        let main = document.querySelector('main, [role="main"]');
        const nav = document.querySelector('.nav[data-focuschrist-header="standard"]');
        const footer = document.querySelector('.fc-footer[data-focuschrist-footer="standard"]');
        if (!main && nav && footer && nav.parentNode === footer.parentNode) {
            main = document.createElement('main');
            main.className = 'fc-main-landmark';
            main.setAttribute('data-focuschrist-main', 'generated');
            let node = nav.nextSibling;
            while (node && node !== footer) {
                const next = node.nextSibling;
                main.appendChild(node);
                node = next;
            }
            footer.parentNode.insertBefore(main, footer);
        }
        if (!main) return;
        if (!main.id) main.id = 'main-content';
        if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
        if (!document.querySelector('[data-focuschrist-skip-link]')) {
            const skip = document.createElement('a');
            skip.href = '#' + main.id;
            skip.className = 'fc-skip-link';
            skip.setAttribute('data-focuschrist-skip-link', 'true');
            skip.textContent = 'Skip to main content';
            skip.addEventListener('click', function (event) {
                event.preventDefault();
                main.focus({ preventScroll: true });
                main.scrollIntoView({ behavior: 'auto', block: 'start' });
                if (window.history && window.history.replaceState) window.history.replaceState(null, '', '#' + main.id);
            });
            document.body.insertBefore(skip, document.body.firstChild);
        }
    }

    function normalizeFooterIdentity() {
        const footer = document.querySelector('.fc-footer[data-focuschrist-footer="standard"]');
        if (!footer) return;
        if (!footer.querySelector('[data-focuschrist-artwork-disclosure]')) {
            const disclosure = document.createElement('p');
            disclosure.setAttribute('data-focuschrist-artwork-disclosure', 'footer');
            disclosure.textContent = 'AI-generated artwork is interpretive, not a photograph or eyewitness record.';
            const independence = footer.querySelector('[data-focuschrist-independence="footer"]');
            if (independence) independence.after(disclosure); else footer.appendChild(disclosure);
        }
        const standardText = '© ' + new Date().getFullYear() + ' focusChrist. All are welcome here.';
        let identity = footer.querySelector('[data-focuschrist-footer-identity]') || Array.from(footer.children).find(function (child) {
            return child.tagName === 'P' && child.textContent.trim().startsWith('©');
        });
        if (!identity) {
            identity = document.createElement('p');
            footer.insertBefore(identity, footer.firstChild);
        }
        identity.textContent = standardText;
        identity.setAttribute('data-focuschrist-footer-identity', 'true');
    }

    function initFooterTop() {
        const footer = document.querySelector('.fc-footer[data-focuschrist-footer="standard"]');
        if (!footer || footer.querySelector('[data-focuschrist-back-to-top]')) return;
        if (!document.querySelector('link[data-focuschrist-footer-navigation]')) {
            const style = document.createElement('link');
            style.rel = 'stylesheet';
            style.href = relativeAssetHref('footer-navigation.css?v=20260929-top-1');
            style.setAttribute('data-focuschrist-footer-navigation', '');
            document.head.appendChild(style);
        }
        const row = document.createElement('p');
        row.className = 'fc-footer-top';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'fc-button';
        button.textContent = 'Back to top';
        button.setAttribute('data-focuschrist-back-to-top', '');
        button.addEventListener('click', function () {
            const top = document.querySelector('.nav[data-focuschrist-header="standard"]') || document.querySelector('main') || document.body;
            const hadTabIndex = top.hasAttribute('tabindex');
            if (!hadTabIndex) {
                top.setAttribute('tabindex', '-1');
                top.addEventListener('blur', function () { top.removeAttribute('tabindex'); }, { once: true });
            }
            top.focus({ preventScroll: true });
            // Keep the route, query and fragment intact, and respect reduced motion.
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        });
        row.appendChild(button);
        footer.appendChild(row);
    }

    /*
     * Shared source-integrity contract for every AI answer surface.
     * A list of links is not evidence that the model read those sources. Generated
     * scripture citations are therefore allowed only when the exact reference is
     * present in source content that the application has explicitly marked trusted.
     */
    const SCRIPTURE_CITATION_PATTERN = /\b(?:[1-4]\s+)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song\s+of\s+Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation|Nephi|Jacob|Enos|Jarom|Omni|Words\s+of\s+Mormon|Mosiah|Alma|Helaman|Mormon|Ether|Moroni|Doctrine\s+and\s+Covenants|D&C|Moses|Abraham|Joseph\s+Smith(?:—|-|\s+)(?:Matthew|History)|Articles\s+of\s+Faith)\s+\d+(?::\d+(?:[-–]\d+)?)?/gi;
    const SCRIPTURE_ATTRIBUTION_PATTERN = /\b(?:latter-day\s+saint\s+scripture|scripture|the\s+bible|the\s+book\s+of\s+mormon|the\s+doctrine\s+and\s+covenants|d&c|the\s+pearl\s+of\s+great\s+price)\b.{0,120}\b(?:assigns?|represents?|symbolizes?|means?|says|states|teach(?:es)?|declares|records|promises|describes)\b/i;
    const SCRIPTURE_BOOK_ATTRIBUTION_PATTERN = /\b(?:book\s+of\s+)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song\s+of\s+Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation|Nephi|Jacob|Enos|Jarom|Omni|Words\s+of\s+Mormon|Mosiah|Alma|Helaman|Mormon|Ether|Moroni|Moses|Abraham|Joseph\s+Smith(?:—|-|\s+)(?:Matthew|History))\b.{0,100}\b(?:says?|states?|teach(?:es)?|declares?|records?|promises?|describes?|means?|about)\b/i;
    const SCRIPTURE_BOOK_STRONG_ATTRIBUTION_PATTERN = /\b(?:book\s+of\s+)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song\s+of\s+Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation|Nephi|Jacob|Enos|Jarom|Omni|Words\s+of\s+Mormon|Mosiah|Alma|Helaman|Mormon|Ether|Moroni|Moses|Abraham|Joseph\s+Smith(?:—|-|\s+)(?:Matthew|History))\b.{0,100}\b(?:says?|states?|teach(?:es)?|declares?|records?|promises?|describes?|means?)\b/i;
    const SCRIPTURE_BOOK_IS_ABOUT_PATTERN = /\b(?:book\s+of\s+)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song\s+of\s+Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation|Nephi|Jacob|Enos|Jarom|Omni|Words\s+of\s+Mormon|Mosiah|Alma|Helaman|Mormon|Ether|Moroni|Moses|Abraham|Joseph\s+Smith(?:—|-|\s+)(?:Matthew|History))\b.{0,60}\b(?:is|was)\s+(?:mainly\s+)?about\b/i;
    const ABOUT_SCRIPTURE_BOOK_PATTERN = /\babout\s+(?:the\s+)?(?:book\s+of\s+)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song\s+of\s+Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation|Nephi|Jacob|Enos|Jarom|Omni|Words\s+of\s+Mormon|Mosiah|Alma|Helaman|Mormon|Ether|Moroni|Moses|Abraham|Joseph\s+Smith(?:—|-|\s+)(?:Matthew|History))\b/i;
    const PERSON_NAME_SCRIPTURE_COLLISION_PATTERN = /\b(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation|Nephi|Jacob|Enos|Jarom|Omni|Mosiah|Alma|Helaman|Mormon|Ether|Moroni|Moses|Abraham)\s+[A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+){0,2}\b/gu;
    const CASELESS_CANON_NAME_PERSON_QUESTION_PATTERN = /(\bwho\s+(?:is|was)\s+)(?:Joshua|Ruth|Samuel|Ezra|Nehemiah|Esther|Job|Isaiah|Jeremiah|Ezekiel|Daniel|Hosea|Joel|Amos|Jonah|Micah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Timothy|Titus|Philemon|James|Peter|Jude|Nephi|Jacob|Enos|Mosiah|Alma|Helaman|Ether|Moroni|Moses|Abraham)\s+(?!the\b|and\b|or\b)[\p{L}'’.-]{2,}(?:\s+[\p{L}'’.-]{2,}){0,1}(?=\s*[?.!]*$)/giu;
    const CASELESS_CANON_NAME_PERSON_ACTION_PATTERN = /(\b(?:what|when|where|why|how)\s+(?:did|does|is|was)\s+)(?:Joshua|Ruth|Samuel|Ezra|Nehemiah|Esther|Job|Isaiah|Jeremiah|Ezekiel|Daniel|Hosea|Joel|Amos|Jonah|Micah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Timothy|Titus|Philemon|James|Peter|Jude|Nephi|Jacob|Enos|Mosiah|Alma|Helaman|Ether|Moroni|Moses|Abraham)\s+(?!the\b|and\b|or\b)[\p{L}'’.-]{2,}(?:\s+[\p{L}'’.-]{2,}){0,1}(?=\s+(?:act(?:ed|ing)?|became|become|composed?|did|died?|lived?|made|make|said|say|served?|spoke|talked?|writes?|wrote)\b)/giu;
    const CASELESS_CANON_NAME_PERSON_ABOUT_PATTERN = /(\btell\s+me\s+about\s+)(?:Joshua|Ruth|Samuel|Ezra|Nehemiah|Esther|Job|Isaiah|Jeremiah|Ezekiel|Daniel|Hosea|Joel|Amos|Jonah|Micah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Timothy|Titus|Philemon|James|Peter|Jude|Nephi|Jacob|Enos|Mosiah|Alma|Helaman|Ether|Moroni|Moses|Abraham)\s+(?!the\b|and\b|or\b|faith\b|sermon\b|story\b|account\b|creation\b|teachings?\b|prophecy\b|vision\b|chapter\b|book\b|gospel\b|loyalty\b)[\p{L}'’.-]{2,}(?:\s+[\p{L}'’.-]{2,}){0,1}(?=\s*[?.!]*$)/giu;
    const KNOWN_FALSE_SOURCE_PATTERNS = [
        /red,?\s+white,?\s+and\s+black\s+lights?/i,
        /["']?(?:red|black|golden)\s+light["']?.{0,180}(?:D&C|Doctrine\s+and\s+Covenants)\s+76/i
    ];

    function hasKnownFalseClaim(text) {
        const value = String(text || '');
        if (!KNOWN_FALSE_SOURCE_PATTERNS.some(function (pattern) { return pattern.test(value); })) return false;
        const explicitCorrection = /\b(?:does\s+not|do\s+not|doesn't|don't|is\s+not|are\s+not|never|no\s+such)\b.{0,180}\b(?:red|white|black|golden)\b/i.test(value)
            || /\b(?:red|white|black|golden)\b.{0,180}\b(?:does\s+not|do\s+not|is\s+not|are\s+not|never)\b/i.test(value);
        return !explicitCorrection;
    }
    const SOURCE_INTEGRITY_FALLBACK = "focusChrist is here to help you learn of Jesus Christ and draw closer to Him. I couldn’t find a supported answer to this question in our study library or approved LDS sources. You’re welcome to ask about Jesus Christ, scripture, faith, or Church history.";
    const SOURCE_UNAVAILABLE_MESSAGE = "I’m unable to check our approved study sources right now. Please try again in a moment.";

    function normalizeSourceReference(text) {
        return String(text || '')
            .toLowerCase()
            .replace(/doctrine\s+and\s+covenants/g, 'd&c')
            .replace(/[–—]/g, '-')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function extractScriptureCitations(text) {
        return String(text || '').match(SCRIPTURE_CITATION_PATTERN) || [];
    }

    function withoutOutputPersonNameScriptureCollisions(text) {
        // Several canon titles are also ordinary given names. Evaluate book-title
        // attribution only after removing properly cased full personal names so
        // "Abraham Lincoln ... at about" cannot become a Book of Abraham claim.
        return String(text || '').replace(PERSON_NAME_SCRIPTURE_COLLISION_PATTERN, '');
    }

    function withoutQueryPersonNameScriptureCollisions(text) {
        return String(text || '')
            .replace(CASELESS_CANON_NAME_PERSON_QUESTION_PATTERN, '$1')
            .replace(CASELESS_CANON_NAME_PERSON_ACTION_PATTERN, '$1')
            .replace(CASELESS_CANON_NAME_PERSON_ABOUT_PATTERN, '$1');
    }

    function guardGeneratedAnswer(answer, options) {
        const settings = options || {};
        const text = String(answer || '').trim();
        // This fixed clarification makes no source claim and must remain usable without evidence.
        if (text === SOURCE_INTEGRITY_FALLBACK || text === SOURCE_UNAVAILABLE_MESSAGE || text === 'Which Joseph do you mean? Please include the last name or a little more context.' || text === 'Which question or teaching would you like a scripture for? Please name the subject so I can find a passage that actually supports it.') {
            return { ok: true, answer: text, citations: [], ungroundedCitations: [], violations: [] };
        }
        const serverVerified = settings.serverVerified === true;
        const trustedReferenceText = normalizeSourceReference(settings.trustedReferenceText || '');
        const citations = extractScriptureCitations(text);
        const ungroundedCitations = citations.filter(function (citation) {
            return !trustedReferenceText.includes(normalizeSourceReference(citation));
        });
        const violations = [];
        if (window.focusChristScriptureLibrary) {
            try { window.focusChristScriptureLibrary.references(text); }
            catch (_) { violations.push('invalid-scripture-reference'); }
        }

        // Source-dependent generation must either be a separately reviewed local
        // entry or carry the server-owned retrieval-and-verification receipt.
        // Client-supplied links or prompt excerpts never create that receipt.
        if (settings.sourceDependent === true && !serverVerified) violations.push('unreviewed-source-dependent-generation');
        if (hasKnownFalseClaim(text)) {
            violations.push('known-false-source-claim');
        }
        if (ungroundedCitations.length && !serverVerified) violations.push('ungrounded-scripture-citation');
        const attributionText = withoutOutputPersonNameScriptureCollisions(text);
        if (settings.requireTrustedScripture !== false && (SCRIPTURE_ATTRIBUTION_PATTERN.test(text)
            || SCRIPTURE_BOOK_STRONG_ATTRIBUTION_PATTERN.test(text)
            || SCRIPTURE_BOOK_IS_ABOUT_PATTERN.test(text)
            || SCRIPTURE_BOOK_ATTRIBUTION_PATTERN.test(attributionText)
            || ABOUT_SCRIPTURE_BOOK_PATTERN.test(attributionText)) && !trustedReferenceText && !serverVerified) {
            violations.push('ungrounded-scripture-attribution');
        }

        if (violations.length) {
            console.warn('focusChrist source-integrity guard blocked generated answer:', violations.join(', '));
            return {
                ok: false,
                answer: SOURCE_INTEGRITY_FALLBACK,
                citations: citations,
                ungroundedCitations: ungroundedCitations,
                violations: violations
            };
        }
        return { ok: true, answer: text, citations: citations, ungroundedCitations: [], violations: [] };
    }

    window.focusChristSourceIntegrity = Object.freeze({
        policyVersion: '2026-09-03.16',
        fallback: SOURCE_INTEGRITY_FALLBACK,
        extractScriptureCitations: extractScriptureCitations,
        isScriptureDependent: function (text) {
            const value = String(text || '');
            const attributionValue = withoutQueryPersonNameScriptureCollisions(value);
            return extractScriptureCitations(value).length > 0
                || SCRIPTURE_ATTRIBUTION_PATTERN.test(value)
                || SCRIPTURE_BOOK_STRONG_ATTRIBUTION_PATTERN.test(attributionValue)
                || SCRIPTURE_BOOK_IS_ABOUT_PATTERN.test(attributionValue)
                || SCRIPTURE_BOOK_ATTRIBUTION_PATTERN.test(attributionValue)
                || ABOUT_SCRIPTURE_BOOK_PATTERN.test(attributionValue);
        },
        guardGeneratedAnswer: guardGeneratedAnswer
    });

    function appendScript(src, marker, onload, onerror) {
        const script = document.createElement('script');
        script.src = src;
        script.defer = true;
        script.setAttribute(marker, 'true');
        if (onload) script.addEventListener('load', onload, { once: true });
        script.addEventListener('error', function () {
            console.error('focusChrist shared asset failed to load: ' + src);
            if (onerror) onerror();
        }, { once: true });
        document.body.appendChild(script);
    }

    function installCloudflareWebAnalytics() {
        if (typeof document === 'undefined' || !document.head
            || typeof document.createElement !== 'function') return;
        if (document.querySelector('script[data-focuschrist-cloudflare-analytics]')) return;
        const script = document.createElement('script');
        script.type = 'module';
        script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
        script.setAttribute('data-cf-beacon', JSON.stringify({ token: '05b324aea08441af9eceed61a56dbd78' }));
        script.setAttribute('data-focuschrist-cloudflare-analytics', 'true');
        document.head.appendChild(script);
    }

    installCloudflareWebAnalytics();

    // The dynamically appended library does not publish its own promise until
    // its script executes. Give early visitors a real pending promise rather
    // than treating "not loaded yet" as a failed scripture verification.
    let scriptureStartupResolve = null, scriptureStartupReject = null, scriptureStartupTimer = null;
    const scriptureStartup = window.focusChristScriptureReady ? null : new Promise(function (resolve, reject) {
        scriptureStartupResolve = resolve;
        scriptureStartupReject = reject;
    });
    if (scriptureStartup) {
        window.focusChristScriptureReady = scriptureStartup;
        scriptureStartup.catch(function () {}); // Fail closed without an unhandled rejection.
    }
    function settleScriptureStartup(error, library) {
        if (!scriptureStartupResolve) return;
        clearTimeout(scriptureStartupTimer);
        const resolve = scriptureStartupResolve, reject = scriptureStartupReject;
        scriptureStartupResolve = scriptureStartupReject = null;
        if (error) reject(error);
        else resolve(library);
    }
    function completeScriptureStartup() {
        if (!scriptureStartupResolve) return;
        const ready = window.focusChristScriptureReady;
        if (!ready || ready === scriptureStartup) {
            settleScriptureStartup(new Error('scripture-library-not-initialized'));
            return;
        }
        Promise.resolve(ready).then(function (library) {
            settleScriptureStartup(null, library);
        }, function (error) { settleScriptureStartup(error); });
    }

    window.focusChristVerifyScriptureAnswer = async function (text, sources, extra) {
        if (isPinnedReviewedBankServe(extra, text, sources)) return {ok:true,answer:String(text || '')};
        if (isExactReviewedContextServe(extra, text, sources)) return {ok:true,answer:String(text || '')};
        // r7: Tell My Story text is exempt only when its exact bytes were audited offline as verbatim
        // book text with no scripture reference or quotation (hash list tell-my-story-verified.json).
        // Any citation, verse number or edited text fails this check and is gated exactly as before.
        if (typeof window.focusChristVerifiedStoryServe === 'function') {
            try { if (await window.focusChristVerifiedStoryServe(text, sources) === true) return {ok:true,answer:String(text || '')}; } catch (_) { /* gate below decides */ }
        }
        const needsLibrary = extractScriptureCitations(text).length || /\d+:\d+|[“”"‘’']|\[\[SCRIPTURE:/i.test(text)
            || (sources || []).some(source => /\/study\/scriptures\/.+\/\d/.test(source.url || ''));
        if (!needsLibrary) return {ok:true,answer:String(text || '')};
        try { return await (await window.focusChristScriptureReady).checkAnswer(text, sources); }
        catch (_) { return {ok:false,answer:'Scripture verification is temporarily unavailable. Please try again or open the official Gospel Library.'}; }
    };
    function isExactReviewedContextServe(extra, text, sources) {
        const ctx = extra && extra.reviewedContext;
        const registry = window.focusChristReviewedKnowledge;
        if (!ctx || !registry || !['church-book-of-mormon-publication-1830','joseph-smith-death-1844'].includes(ctx.id)
            || typeof ctx.reviewedContextQuery !== 'string') return false;
        const actual = registry.match(ctx.reviewedContextQuery, { profile: 'ask', contextVariant: ctx.contextVariant });
        return !!actual && actual.id === ctx.id && actual.mode === 'reviewed-local'
            && actual.sourceIntegrityPassed === true && actual.contextVariant === (ctx.contextVariant || null)
            && actual.answer === String(text || '')
            && JSON.stringify(actual.sources) === JSON.stringify(Array.isArray(sources) ? sources : []);
    }
    function isPinnedReviewedBankServe(extra, text, sources) {
        // The scripture check above exists for generated text. A pinned
        // reviewed-bank serve is reviewed text whose whole-entry pin the
        // answer bank lane verified before serving, so the check does
        // not apply to it. The marker fields alone never exempt: they
        // only identify the claim. The exemption is bound through the
        // bank-owning code, which must confirm that the claimed record
        // id, whole-entry pin, exact answer text, and sources are a
        // genuine serve of the current loaded, pin-checked bank. A
        // forged marker, a wrong pin, an edited answer, or a record
        // the load excluded or never carried earns no exemption, and
        // the answer is checked exactly as before.
        if (!(!!extra
            && extra.reviewedBankServe === true
            && extra.bankMode === 'focuschrist-answer-bank'
            && extra.bankProvenance === 'reviewed-bank'
            && typeof extra.bankRecordId === 'string' && extra.bankRecordId.length > 0
            && typeof extra.bankPin === 'string' && extra.bankPin.length > 0)) return false;
        const lane = window.FocusChristAnswerBankLane;
        if (!lane || typeof lane.verifyPinnedServe !== 'function') return false;
        try {
            return lane.verifyPinnedServe({
                record_id: extra.bankRecordId,
                pin: extra.bankPin,
                answer: String(text || ''),
                sources: Array.isArray(sources) ? sources : []
            }) === true;
        } catch (_) { return false; }
    }
    function installScriptureDisplayGate() {
        // Validate at the display boundary, including reviewed and legacy answer lanes.
        const original = window.addMessage;
        if (typeof original === 'function') window.addMessage = function (text, isUser, sources, extra) {
            if (isUser) return original(text, isUser, sources, extra);
            const box = document.getElementById('chatBox');
            if (!box) return;
            const pending = document.createElement('div');
            pending.className = 'message bot-message';
            pending.textContent = 'Checking scripture sources…';
            pending.setAttribute('role', 'status');
            pending.setAttribute('data-scripture-pending', 'true');
            box.appendChild(pending);
            window.focusChristVerifyScriptureAnswer(text, sources, extra).then(result => {
                if (!pending.isConnected) return;
                original(result.answer, false, result.ok ? sources : [], result.ok ? extra : null);
                const rendered = box.lastElementChild;
                if (rendered !== pending) {
                    const controls = Array.from(pending.children);
                    pending.replaceChildren(...Array.from(rendered.childNodes), ...controls);
                    rendered.remove();
                }
                pending.removeAttribute('role');
                pending.removeAttribute('data-scripture-pending');
                // r7: a linkify failure (for example a clock time such as 4:30 that the reference parser cannot read) must not stop the answer-ready event.
                if (result.ok && window.focusChristScriptureLibrary) { try { window.focusChristScriptureLibrary.linkify(pending); } catch (_) { /* answer stays as plain text */ } }
                pending.dispatchEvent(new CustomEvent('focuschrist:answer-ready', { bubbles: true }));
            });
            return pending;
        };
    }

    function loadStudyJourney() {
        if (document.querySelector('script[data-focuschrist-study-journey]')) return;
        appendScript(relativeAssetHref('study-journey.js?v=sha256-39dd2e4d2f5f70b5427d'), 'data-focuschrist-study-journey');
    }

    function loadStudyIntelligence() {
        const path = window.location.pathname.toLowerCase();
        const eligible = path.endsWith('/ask.html') || path.endsWith('/pioneers.html');
        if (!eligible || document.querySelector('script[data-focuschrist-study-intelligence-v3]')) return;
        appendScript('study-intelligence-v3.js?v=20261211-typed-context-v1', 'data-focuschrist-study-intelligence-v3');
    }

    function initOpeningInvitation(intro, mobile) {
        // These brief section guides use spare space; the approved frame never grows for them.
        const descriptions = {
            'birth-of-christ.html': 'Follow the promises, Mary and Joseph’s journey, and the witnesses who welcomed the Savior. Read each moment with its scriptures.',
            'joseph-smith-likeness.html': 'Compare portraits, photographs of historical objects, and the sources behind them. Consider what each can tell us about Joseph Smith’s appearance.',
            'restored-church-of-jesus-christ.html': 'Explore restoration, priesthood, covenants, and service. Follow the linked scriptures to understand how these teachings point toward Jesus Christ.',
            'are-latter-day-saints-christian.html': 'Explore why Latter-day Saints identify as Christians, what they share with other Christians, and where their teachings differ.',
            'bible-and-book-of-mormon-together.html': 'Read passages from both books side by side. Explore their witnesses of Jesus Christ and follow each passage into its setting.',
            'death-of-a-child.html': 'Find scripture, thoughtful questions, and ways to offer care after the loss of a child. Move through the study at your own pace.',
            'divorce-and-faith.html': 'Explore faith, belonging, and practical care during divorce. Read the scriptures and consider the questions that matter in your circumstances.',
            'faith-in-jesus-christ-during-trials.html': 'Read about people who turned toward Christ amid difficulty. Explore scripture, prayer, and ways to find support as you keep going.',
            'grief-and-faith.html': 'Explore scripture about sorrow, comfort, and hope in Jesus Christ. Take time with the passages and the questions you carry.',
            'jesus-christ-latter-day-saint-beliefs.html': 'Study the Savior’s divine identity, mortal ministry, Atonement, and Resurrection. Follow the scriptures behind Latter-day Saint beliefs about Him.',
            'look-unto-me-doctrine-and-covenants-6-36.html': 'Study Christ’s invitation to look to Him in every thought. Read the surrounding revelation and consider how to respond in daily life.',
            'prayer-and-personal-revelation.html': 'Explore how scripture describes prayer and guidance from God. Consider ways to ask, listen, study, and act with patience.',
            'settle-this-in-your-hearts.html': 'Choose to follow Jesus Christ through daily faith, honest study, and service.',
            'stand-forever.html': 'Begin with foundational questions about God, Jesus Christ, and the Restoration. Follow each study into its scriptures and supporting sources.',
            'what-happens-after-death.html': 'Explore Latter-day Saint teachings about the spirit world, Resurrection, judgment, and eternal life. Read the scriptures behind each part of the study.',
            'what-is-eternal-marriage.html': 'Explore temple sealing, covenant promises, and the daily care that strengthens marriage. Follow the scriptures and questions into the study.',
            'what-is-the-book-of-mormon.html': 'Learn about the book’s message, its witnesses of Jesus Christ, and its relationship to the Bible. Choose a passage and begin reading.',
            'who-was-joseph-smith.html': 'Explore Joseph Smith’s life, the Book of Mormon, and the Restoration. Read historical sources alongside the questions they help us examine.',
            'why-families-are-important.html': 'Explore teachings about family relationships, belonging, and caring for one another. Read the scriptures with your own family circumstances in mind.',
            'why-latter-day-saints-build-temples.html': 'Explore temple worship, covenants, and service for ancestors. Follow the scriptures and sources that explain why temples matter to Latter-day Saints.',
            'aaronic-priesthood-restoration.html': 'Follow Joseph Smith and Oliver Cowdery’s account of the restoration of the Aaronic Priesthood. Explore baptism, preparation, and service.',
            'melchizedek-priesthood-restoration.html': 'Explore the restoration of priesthood authority and its place in ordinances, blessings, and service. Read the historical accounts and linked scriptures.',
            'be-still.html': 'Use the artwork and linked scriptures to reflect on Christ’s care during anxious moments. Continue into the study and its questions.',
            'suffer-the-little-children.html': 'Study the Savior’s welcome to children through scripture and artwork. Consider how His example can shape the care we offer them.',
            'the-good-shepherd.html': 'Explore the Savior’s invitation through artwork, scripture, and reflection. Consider what it means to know His voice and follow Him.',
            'the-living-christ.html': 'Reflect on the living Savior through artwork and scripture. Follow the study into His ministry, Resurrection, and invitation to come to Him.'
        };
        const file = window.location.pathname.split('/').pop() || 'index.html';
        const text = descriptions[file];
        const cue = intro.querySelector('.fc-mobile-scroll-cue');
        if (!text || !cue || intro.querySelector('.fc-opening-explanation,.fc-page-intro-copy')) return;
        const paragraph = document.createElement('p');
        paragraph.className = 'fc-opening-explanation';
        paragraph.textContent = text;
        paragraph.hidden = true;
        cue.before(paragraph);
        const fixed = [intro, ...intro.querySelectorAll('h1, .fc-visual-hero, .fc-actions, .cfm-actions, .fc-conference-actions'), cue];
        let frame;
        function fit() {
            paragraph.hidden = true;
            if (!mobile.matches) return;
            const before = fixed.map(element => element.getBoundingClientRect());
            paragraph.hidden = false;
            const box = paragraph.getBoundingClientRect();
            const moved = fixed.some((element, index) => {
                const after = element.getBoundingClientRect();
                return ['top', 'bottom', 'width', 'height'].some(key => Math.abs(after[key] - before[index][key]) > 1);
            });
            if (!box.height || moved || box.bottom > cue.getBoundingClientRect().top - 16 ||
                paragraph.scrollWidth > paragraph.clientWidth + 1 || before[0].bottom > window.innerHeight + 1) paragraph.hidden = true;
        }
        function schedule() {
            if (frame) window.cancelAnimationFrame(frame);
            frame = window.requestAnimationFrame(fit);
        }
        schedule();
        window.addEventListener('resize', schedule);
        window.addEventListener('pageshow', schedule);
        mobile.addEventListener('change', schedule);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
        if (window.ResizeObserver) {
            const observer = new window.ResizeObserver(schedule);
            observer.observe(cue.parentElement);
            observer.observe(paragraph);
        }
    }

    function initMobileOpening() {
        const intro = document.querySelector('.fc-topic-opening, .fc-page-intro, .fc-gallery-intro, .cfm-hero, .gc-page-opening, .research-opening, .joseph-bridge-intro');
        if (!intro) return;
        const mobile = window.matchMedia('(max-width: 700px)');
        // Owner-authorized wording repairs only; section images and geometry stay original.
        const sectionCopyPages = new Set([
            '/answers/what-is-eternal-marriage.html',
            '/answers/bible-and-book-of-mormon-together.html',
            '/answers/melchizedek-priesthood-restoration.html',
            '/birth-of-christ.html', '/joseph-smith-likeness.html', '/joseph-smith-portrait-research.html', '/history/lives-of-faith-and-service.html',
            '/art-study/the-living-christ.html', '/art-study/the-good-shepherd.html',
            '/art-study/suffer-the-little-children.html', '/art-study/be-still.html'
        ]);
        if (document.body.classList.contains('fc-main-opening') || sectionCopyPages.has(window.location.pathname)) {
            // Fit the opening by editing its mobile copy and labels, never by adding
            // artwork borders or surrounds. Longer explanations remain in the page.
            const path = window.location.pathname;
            const notes = document.createElement('section');
            notes.className = 'fc-mobile-opening-notes';
            notes.setAttribute('aria-label', 'Continue the introduction');
            notes.hidden = true;
            const changes = [];
            let hasSupportingCopy = false;
            function shortText(selector, text, retainBelow) {
                const element = intro.querySelector(selector);
                if (!element) return;
                const original = Array.from(element.childNodes);
                const accessibleName = element.getAttribute('aria-label');
                const label = element.textContent.trim();
                const explanation = retainBelow ? document.createElement('p') : null;
                if (explanation) { notes.appendChild(explanation); hasSupportingCopy = true; }
                changes.push(function (compact) {
                    if (compact) {
                        if (explanation) explanation.replaceChildren(...original);
                        element.textContent = text;
                        if (element.matches('a')) {
                            element.setAttribute('aria-label', text + ': ' + (accessibleName || label));
                            element.setAttribute('data-fc-mobile-label', '');
                        }
                    } else {
                        element.replaceChildren(...original);
                        if (element.matches('a')) {
                            element.removeAttribute('data-fc-mobile-label');
                            if (accessibleName) element.setAttribute('aria-label', accessibleName);
                            else element.removeAttribute('aria-label');
                        }
                    }
                });
            }
            function moveBelow(selector) {
                const element = intro.querySelector(selector);
                if (!element) return;
                hasSupportingCopy = true;
                const marker = document.createComment('Opening content returns here on desktop');
                element.before(marker);
                changes.push(function (compact) {
                    if (compact) notes.appendChild(element);
                    else marker.after(element);
                });
            }
            const labels = {
                '/watch.html': ['Video Studies', 'YouTube', 'Ask'],
                '/missionary.html': ['Meet Missionaries', 'Ways to Serve'],
                '/church-history.html': ['Ask about History', 'Official History']
            };
            const buttons = labels[path];
            if (buttons) buttons.forEach((label, index) => shortText('.fc-actions > a:nth-child(' + (index + 1) + ')', label));
            if (path === '/answers.html') {
                shortText('h1', 'Answers About Jesus Christ');
                shortText('.fc-page-intro-copy', 'Explore scripture, faith, and Latter-day Saint beliefs.');
            }
            if (path === '/watch.html') shortText('h1', 'Watch & Study');
            if (path === '/missionary.html') {
                shortText('h1', 'Invite Others to Christ');
                moveBelow('.fc-page-intro-scripture');
            }
            if (path === '/art.html') moveBelow('.fc-art-study-hint');
            if (path === '/ask.html') moveBelow('.fc-page-intro-scripture');
            if (path === '/come-follow-me.html') {
                shortText('.cfm-hero__copy > p:not(.fc-eyebrow)', 'Study the Old Testament with Jesus Christ at the center.', true);
                shortText('.cfm-actions > a:first-child', 'This Week ↓');
            }
            if (path === '/general-conference.html') {
                moveBelow('.fc-conference-lead');
                moveBelow('.gc-stats');
            }
            if (path === '/answers/what-is-eternal-marriage.html') {
                moveBelow('.fc-topic-subtitle');
                shortText('.fc-page-intro-copy', 'An eternal covenant centered on Christ.', true);
            }
            if (path === '/answers/bible-and-book-of-mormon-together.html') {
                shortText('.fc-eyebrow', 'Study Jesus Christ');
                moveBelow('.fc-topic-subtitle');
            }
            if (path === '/answers/melchizedek-priesthood-restoration.html') {
                shortText('.fc-eyebrow', 'Priesthood Restoration');
                moveBelow('.fc-topic-subtitle');
            }
            if (path === '/birth-of-christ.html') {
                shortText('.fc-eyebrow', 'Study Jesus Christ');
                shortText('h1', 'The Birth of Christ');
                shortText('.fc-topic-subtitle', 'Promises Fulfilled');
            }
            if (path === '/joseph-smith-likeness.html') {
                shortText('.fc-page-intro-copy', 'Explore Joseph and Emma’s life, and the history behind his portrait.', true);
            }
            if (path === '/history/lives-of-faith-and-service.html') {
                shortText('.fc-page-intro-copy', 'Meet five pioneers through pictures and historical records.', true);
            }
            if (path === '/joseph-smith-portrait-research.html') {
                shortText('.fc-page-intro-copy', 'Explore portraits, death masks, and written accounts.', true);
            }
            if (sectionCopyPages.has(path) && path.startsWith('/art-study/')) {
                shortText('.fc-actions > a:first-child', 'Scripture Study');
                shortText('.fc-actions > a:nth-child(2)', 'Resources');
            }
            if (path === '/art-study/suffer-the-little-children.html') shortText('h1', 'Jesus and Children');
            if (changes.length) {
                if (hasSupportingCopy) intro.after(notes);
                const arrangeCopy = () => {
                    changes.forEach(change => change(mobile.matches));
                    notes.hidden = !mobile.matches || !notes.textContent.trim();
                };
                arrangeCopy();
                mobile.addEventListener('change', arrangeCopy);
            }
        }
        // Give each study opening an accessible invitation without duplicating
        // its desktop cue or changing the primary study buttons.
        if (!document.body.classList.contains('fc-not-found')) {
            const existing = intro.querySelector('.fc-scroll-cue, .art-scroll-cue');
            let target = existing && existing.getAttribute('href');
            let next = intro.nextElementSibling;
            // Continue into retained section copy before advancing to the study.
            if (sectionCopyPages.has(window.location.pathname) && next && next.matches('.fc-mobile-opening-notes')) target = null;
            while (next && next.matches('script, style, link, template')) next = next.nextElementSibling;
            if (!next && intro.parentElement) next = intro.parentElement.nextElementSibling;
            if (!target && next) {
                if (!next.id) next.id = next.matches('.qa-section') ? 'ask-pioneers' : 'fc-opening-next';
                next.classList.add('fc-mobile-scroll-target');
                target = '#' + next.id;
            }
            if (target) {
                const cue = document.createElement('a');
                cue.className = 'fc-mobile-scroll-cue';
                cue.href = target;
                cue.textContent = 'Continue below';
                const arrow = document.createElement('span');
                arrow.setAttribute('aria-hidden', 'true');
                arrow.textContent = '↓';
                cue.appendChild(arrow);
                intro.classList.add('fc-mobile-cued-opening');
                // Keep the invitation in the introduction's content flow, below
                // its actions, rather than overlaid on the opening's bottom edge.
                const cueHost = intro.querySelector('.fc-page-intro') || intro;
                cueHost.appendChild(cue);
                if (existing) existing.classList.add('fc-desktop-scroll-cue');
            }
        }
        function measure() {
            if (!mobile.matches) return;
            // Measure the real flow position, including natural-ratio Art heroes
            // and taller navigation under text zoom. Scrolling cannot change it.
            const top = intro.getBoundingClientRect().top + window.scrollY;
            intro.style.setProperty('--fc-mobile-intro-top', Math.floor(top) + 'px');
        }
        measure();
        initOpeningInvitation(intro, mobile);
        window.addEventListener('resize', measure);
        window.addEventListener('pageshow', measure);
        if (window.ResizeObserver) {
            const observer = new ResizeObserver(measure);
            document.querySelectorAll('.nav, .fc-visual-hero').forEach(element => {
                if (!intro.contains(element)) observer.observe(element);
            });
        }
    }

    function initExternalLinks() {
        if (typeof URL !== 'function' || !document.querySelectorAll) return;
        function prepare(link) {
            if (!link || !link.getAttribute) return;
            let url;
            try { url = new URL(link.getAttribute('href'), window.location.href); } catch (_) { return; }
            if (!/^https?:$/.test(url.protocol) || url.origin === window.location.origin || /^(www\.)?focuschrist\.com$/i.test(url.hostname)) return;
            link.setAttribute('target', '_blank');
            const rel = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
            rel.add('noopener'); rel.add('noreferrer');
            link.setAttribute('rel', Array.from(rel).join(' '));
        }
        function scan(root) {
            if (root.matches && root.matches('a[href]')) prepare(root);
            if (root.querySelectorAll) root.querySelectorAll('a[href]').forEach(prepare);
        }
        scan(document);
        // Capture prepares native navigation; scripture/art handlers may still
        // preventDefault and use the site's accessible study dialogs.
        ['click', 'auxclick'].forEach(type => document.addEventListener(type, function (event) {
            prepare(event.target && event.target.closest ? event.target.closest('a[href]') : null);
        }, true));
        if (typeof MutationObserver === 'function' && document.body) {
            new MutationObserver(function (changes) {
                changes.forEach(change => {
                    if (change.type === 'attributes') prepare(change.target);
                    else change.addedNodes.forEach(scan);
                });
            }).observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['href']});
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        initExternalLinks();
        if (!document.querySelector('[data-fc-opening-prepared]')) {
            initMobileOpening();
            const openingStyle = document.createElement('link');
            openingStyle.rel = 'stylesheet';
            openingStyle.href = relativeAssetHref('unified-opening.css?v=sha256-91edb82aad0cf1b301f9');
            // Measure only after the opening stylesheet is ready. A failed stylesheet
            // leaves the established page opening intact instead of applying half a layout.
            openingStyle.addEventListener('load', function () {
                appendScript(relativeAssetHref(['/joseph-smith-portrait-research.html','/joseph-smith-likeness.html','/history/lives-of-faith-and-service.html'].includes(window.location.pathname) ? 'unified-opening.js?v=20261229-compact-openings-2' : 'unified-opening.js?v=20261006-introductions-1'), 'data-focuschrist-unified-opening');
            }, { once: true });
            document.head.appendChild(openingStyle);
        }
        if (/[?&]gallery-(?:art|position)=/.test(window.location.search)) {
            appendScript(relativeAssetHref('art-gallery-bridge.js?v=sha256-122a7fef24c006ee66a9'), 'data-focuschrist-art-gallery-bridge');
        }
        installScriptureDisplayGate();
        if (scriptureStartupResolve) scriptureStartupTimer = setTimeout(function () {
            settleScriptureStartup(new Error('scripture-library-startup-timeout'));
        }, 30000);
        appendScript(relativeAssetHref('scripture-library.js?v=20260909-4'), 'data-focuschrist-scripture-library', function () {
            completeScriptureStartup();
            appendScript(relativeAssetHref('scripture-reader.js?v=20260910-range-labels-1'), 'data-focuschrist-scripture-reader');
        }, function () { settleScriptureStartup(new Error('scripture-library-load-failed')); });
        const scriptureStyle = document.createElement('link');
        scriptureStyle.rel = 'stylesheet';
        scriptureStyle.href = relativeAssetHref('scripture-reader.css?v=sha256-a97e0a2fb44807a38a78');
        document.head.appendChild(scriptureStyle);
        appendScript(relativeAssetHref('header-scroll.js?v=sha256-ea915f6eff8f7bc8bb1b'), 'data-focuschrist-header-scroll');
        ensureMainLandmark();
        normalizeFooterIdentity();
        if (!/[?&]gallery-embed=1(?:&|$)/.test(location.search)) {
            appendScript(relativeAssetHref('study-continuation.js?v=sha256-badfb3f5da16e5dc5de9'), 'data-focuschrist-study-continuation');
            appendScript(relativeAssetHref('study-choices.js?v=sha256-0efa46a2845d5f8226c3'), 'data-focuschrist-study-choices');
        }
        initFooterTop();
        ensurePrimaryStudyNavigation();
        ensureConferenceTopicShortcut();
        initOfficialResourceMenu();
        organizeFeaturedNavigation();
        initCurrentStudyNavigation();
        initFocusChristWordmark();
        initNavigation();
        initPioneerDisclosures();
        window.setTimeout(loadStudyJourney, 0);
        window.setTimeout(loadStudyIntelligence, 0);
    });
})();

/* Match the two artwork-viewer Close controls to the same existing dialog action. */
(function () {
    'use strict';
    const selector = 'dialog.fc-artwork-detail-dialog, dialog.fc-missionary-detail-dialog';
    const shellSelector = '.fc-artwork-detail-shell, .fc-missionary-detail-shell';
    function enhance(dialog) {
        const shell = dialog.querySelector(shellSelector);
        if (!shell || shell.hasAttribute('data-fc-dual-close')) return;
        if (getComputedStyle(dialog).getPropertyValue('--fc-dual-close-ready').trim() !== '1') return;
        const top = shell.querySelector(':scope > .fc-artwork-detail-close, :scope > .fc-missionary-detail-close');
        const media = shell.querySelector(':scope > .fc-artwork-detail-media, :scope > .fc-missionary-detail-media');
        const body = shell.querySelector(':scope > .fc-artwork-detail-body, :scope > .fc-missionary-detail-body');
        if (!top || !media || !body) return;
        const scroll = document.createElement('div');
        scroll.className = 'fc-artwork-viewer-scroll';
        const footer = document.createElement('div');
        footer.className = 'fc-artwork-viewer-close-row';
        const close = document.createElement('button');
        close.className = 'fc-artwork-viewer-close-pill';
        close.type = 'button';
        close.textContent = 'Close';
        close.addEventListener('click', function () { top.click(); });
        footer.append(close);
        top.textContent = '';
        top.setAttribute('aria-label', 'Close artwork details');
        shell.setAttribute('data-fc-dual-close', '');
        shell.insertBefore(scroll, media);
        scroll.append(media, body);
        shell.append(footer);
        // A layout hint derived from decoded media only; dialog actions are unchanged.
        const picture = media.querySelector('img');
        if (picture) {
            function syncArtworkShape() {
                dialog.toggleAttribute('data-fc-artwork-panorama',
                    picture.complete && picture.naturalHeight > 0 &&
                    picture.naturalWidth / picture.naturalHeight >= 2.4);
            }
            picture.addEventListener('load', syncArtworkShape);
            picture.addEventListener('error', syncArtworkShape);
            new MutationObserver(syncArtworkShape).observe(picture,
                {attributes: true, attributeFilter: ['src', 'srcset', 'sizes']});
            syncArtworkShape();
        }
        dialog.addEventListener("close", function () { scroll.scrollTop = 0; });
    }
    function scan() {
        document.querySelectorAll(selector).forEach(enhance);
    }
    function init() {
        scan();
        new MutationObserver(function (changes) {
            for (const change of changes) {
                for (const node of change.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    if (node.matches(selector)) enhance(node);
                    node.querySelectorAll(selector).forEach(enhance);
                    const dialog = node.closest(selector);
                    if (dialog) enhance(dialog);
                }
            }
        }).observe(document.body, {childList: true, subtree: true});
        document.addEventListener('toggle', function (event) {
            if (event.target instanceof HTMLDialogElement && event.target.matches(selector)) enhance(event.target);
        }, true);
        window.addEventListener('load', scan, {once: true});
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
    else init();
}());

/* Shared opening component fallback for new authored pages. The standard page
   shell includes these same assets in head for first paint. */
if(document.querySelector('[data-fc-home-cta-lock]')&&!document.querySelector('script[data-fc-opening-system]')){
 if(!document.querySelector('link[data-fc-opening-system]')){let l=document.createElement('link');l.rel='stylesheet';l.href='/opening-system.css?v=sha256-760383d94e53cd6a6e8d';l.setAttribute('data-fc-opening-system','');document.head.append(l);}
 let s=document.createElement('script');s.src='/opening-system.js?v=sha256-8fbf561d69d8eea50fdc';s.setAttribute('data-fc-opening-system','');document.head.append(s);
}
