/* focusChrist Pioneer conversation experience.
 * Page-specific historical context hardening for Journey, Trail, Pioneer Topics,
 * Tell My Story, and free-form pioneer questions.
 */
(function () {
    'use strict';

    const PROXY_URL = 'https://focuschrist-groq-proxy.caribousun.workers.dev';
    const PIONEER_POLICY_VERSION = '2026-09-03.16';
    let pioneerRequestSerial = 0;

    const PIONEER_TOPIC_ANSWERS = Object.freeze({
        'Exodus from Nauvoo': {
            answer: 'The Latter-day Saint exodus from Nauvoo began in February 1846 after years of conflict and mounting hostility made it unsafe for Church members to remain. Although leaders had planned a spring departure, threats of violence pushed the first companies onto the road during winter. Families crossed the Mississippi River, gathered at temporary camps, and began a slow, muddy passage across Iowa.\n\nThe journey exposed how difficult it was to move an entire religious community. Travelers needed animals, wagons, food, shelter, skilled labor, and cooperation. Camps such as Garden Grove and Mount Pisgah were established to plant crops and help those who followed. By the Missouri River, the Saints created Winter Quarters and neighboring settlements where they could survive, organize, and prepare for the next stage.\n\nThe Nauvoo exodus was therefore not one departure on one day. Thousands left between February and September 1846, and later emigrants continued west in organized companies. For believers, the migration became a story of covenant, gathering, loss, and hope. Historically, it also reveals the physical cost of displacement and the extensive planning required before the 1847 journey to the Salt Lake Valley.',
            sources: [['Departure from Nauvoo', 'https://www.churchofjesuschrist.org/study/history/topics/departure-from-nauvoo?lang=eng']]
        },
        'Winter Quarters': {
            answer: 'Winter Quarters was a temporary Latter-day Saint settlement on the west side of the Missouri River in present-day Omaha, Nebraska. It was established in 1846 after mud, sickness, and shortages slowed the Saints’ crossing of Iowa. With winter approaching, families built log cabins, sod structures, and dugouts while nearby settlements developed on both sides of the river.\n\nLife there was demanding. Inadequate shelter, poor nutrition, malaria, scurvy, and other illnesses contributed to hundreds of deaths. Residents cared for the sick, planted crops, operated workshops, organized livestock and supplies, and helped arriving emigrants. The community was temporary, but it functioned as the Church’s principal staging area while leaders prepared a route and an advance company for the West.\n\nBrigham Young left Winter Quarters in April 1847 to join the vanguard pioneer company. Those who remained continued outfitting later companies. As the Saints’ permitted stay on Omaha lands neared its end, most moved across the river into Iowa, and Kanesville became the principal emigration center. Winter Quarters is remembered both for severe loss and for the organized labor that made later migration possible.',
            sources: [['Winter Quarters', 'https://www.churchofjesuschrist.org/study/history/topics/winter-quarters?lang=eng']]
        },
        'Handcart Companies': {
            answer: 'From 1856 through 1860, 10 Latter-day Saint emigrating companies crossed the plains with handcarts. Church leaders introduced the plan to reduce the expense of gathering converts who could not afford wagon travel. Travelers generally walked while pulling two-wheeled carts containing limited clothing, bedding, food, and personal possessions. Supply wagons accompanied the companies with heavier provisions and equipment.\n\nHandcart travel demanded discipline and endurance, but disaster was not inevitable. Eight of the 10 companies completed the journey without the catastrophic mortality associated with the Willie and Martin companies. Those two companies left late in 1856, encountered worsening shortages, and were trapped by severe snow and cold in present-day Wyoming. The Hunt and Hodgetts wagon companies were also stranded.\n\nAfter Brigham Young learned of their condition, rescuers carried food, clothing, wagons, and assistance east from Utah. Approximately 250 people among the stranded companies died after exposure, frostbite, hunger, and exhaustion. A complete handcart history therefore holds several truths together: the plan enabled thousands to gather, most companies arrived safely, the 1856 planning failures had devastating consequences, and the rescue represented remarkable collective service.',
            sources: [['Handcart Companies', 'https://www.churchofjesuschrist.org/study/history/topics/handcart-companies?lang=eng']]
        },
        'Brigham Young': {
            answer: 'Brigham Young was born in Vermont in 1801, joined the Church in 1832, and became an Apostle in 1835. Following the deaths of Joseph and Hyrum Smith in 1844, the Quorum of the Twelve Apostles, with Young as its president, provided Church leadership. He directed preparations to complete temple ordinances in Nauvoo and organize the Saints’ departure.\n\nYoung led the 1847 vanguard company toward the Great Basin. The company mapped the route, recorded landmarks, prepared the way for later travelers, and entered the Salt Lake Valley in July. Young then supervised a much larger migration and encouraged settlements throughout the Intermountain West. He became the second President of the Church in 1847 and later served as the first governor of Utah Territory.\n\nHis legacy is extensive and complicated. Under his leadership, converts gathered from many nations, communities and irrigation systems were established, missionary work expanded, and temples were planned or built. The era also included conflict, plural marriage, restrictive racial policies, and difficult relations with Native peoples and the federal government. Studying Brigham Young responsibly requires both attention to his central role in pioneer survival and settlement and honest engagement with the full historical record.',
            sources: [['Brigham Young', 'https://www.churchofjesuschrist.org/study/history/topics/brigham-young?lang=eng']]
        },
        'Joseph Smith': {
            answer: 'Joseph Smith (1805–1844) was the founding prophet and first President of The Church of Jesus Christ of Latter-day Saints. He organized the Church in 1830, led its early communities through Ohio, Missouri, and Illinois, and directed the building of the Nauvoo Temple before his death in Carthage, Illinois, in June 1844. His leadership shaped the religious community whose members later left Nauvoo and began the westward pioneer migration in 1846.\n\nJoseph Smith died in June 1844. Brigham Young and other leaders organized the 1846 exodus and the 1847 vanguard company after his death. To study his life responsibly, compare the official Church history narrative with specific documents and recognize that his legacy includes both sincere religious devotion and difficult historical questions.',
            sources: [['Joseph Smith', 'https://www.churchofjesuschrist.org/study/history/topics/joseph-smith?lang=eng'], ['The Church in Nauvoo', 'https://www.churchofjesuschrist.org/study/history/topics/nauvoo?lang=eng'], ["Departure from Nauvoo", "https://www.churchofjesuschrist.org/study/history/topics/departure-from-nauvoo?lang=eng"]]
        },
        'Salt Lake Valley': {
            answer: 'Orson Pratt and Erastus Snow scouted into the Salt Lake Valley on July 21, 1847. The advance working party followed on July 22; Brigham Young, delayed by illness, arrived on July 24. The company had traveled more than a thousand miles from the Missouri River, following established portions of western trails before turning through the mountains toward the valley.\n\nWork began immediately. Pioneers diverted water, broke dry soil, planted late crops, surveyed a city, and constructed a fort for protection and shared labor. Later companies arrived that same year, and continued immigration transformed the valley into the administrative and spiritual center of the Church. Irrigation, cooperation, and organized settlement became defining features of early community building.\n\nThe valley was not vacant or without prior claims. Ute, Shoshone, and other Native peoples had long known, traveled through, hunted in, and used the wider region. As Latter-day Saint settlements expanded, different understandings of land and resources contributed to trade and cooperation but also displacement and conflict. The Salt Lake Valley story is therefore both an account of refuge and determined settlement and part of a larger western history whose consequences affected existing Native communities.',
            sources: [['Salt Lake Valley', 'https://www.churchofjesuschrist.org/study/history/topics/salt-lake-valley?lang=eng'], ['Pioneer Settlements', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-settlements?lang=eng'], ["Church History Library: Pioneer Day questions", "https://churchhistorylibrary.churchofjesuschrist.org/blog/ask-us-top-five-reference-questions-about-pioneer-day?lang=eng"], ["Historical account of the 1847 trek", "https://www.nps.gov/mopi/learn/historyculture/the-1847-trek.htm"]]
        },
        'Pioneer Life': {
            answer: 'Pioneer life was shaped by work, weather, health, family circumstances, and the resources of each company. On the trail, a day could include yoking animals, loading wagons, pulling handcarts, walking many miles, gathering fuel and water, cooking, washing, repairing equipment, caring for children and the sick, and guarding livestock at night. Progress depended on rivers, storms, terrain, grazing, and the condition of both people and animals.\n\nLife also included worship and community. Companies prayed, held meetings, sang, danced, celebrated, mourned, and recorded experiences in journals. Disagreements, fear, boredom, humor, births, illness, and deaths appear alongside expressions of faith. Sundays were often used for rest and worship when circumstances allowed.\n\nArrival did not end the hardship. Settlers built temporary shelter, planted crops, dug irrigation ditches, made furniture and clothing, established schools, and organized Church and civic life. Neighbors exchanged labor and supplies because few households could meet every need alone. There was no single pioneer experience: wagon owners, handcart travelers, immigrants, children, single adults, enslaved or free Black pioneers, and families from different nations faced distinct opportunities and burdens.',
            sources: [['Pioneer Trek', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-trek?lang=eng'], ['Pioneer Settlements', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-settlements?lang=eng'], ["Peder Madsen’s diary", "https://history.churchofjesuschrist.org/chd/transcript?lang=eng&name=transcript-for-peder-madsen-diary-1856-april-september-translated-by-don-h-smith"], ["National Park Service: emigrant trails", "https://www.nps.gov/articles/000/traveling-emigrant-trails.htm"], ["National Park Service: Hark Lay", "https://www.nps.gov/people/hark-lay.htm"]]
        },
        'Women Pioneers': {
            answer: 'Women were not simply passengers in the pioneer migration. They prepared food and clothing, drove teams, pulled handcarts, gathered fuel, cared for animals, nursed the sick, watched children, kept journals, and sometimes managed households or wagons after a husband or family member died. Some gave birth during the journey and then resumed travel under difficult conditions.\n\nTheir responsibilities continued in the settlements. Women cultivated gardens, preserved food, made and repaired clothing, taught children, practiced midwifery and nursing, operated businesses, and helped organize charitable and religious work. The last recorded Nauvoo Relief Society meeting was in March 1844, and formal meetings were suspended in March 1845. Women continued to help one another on the trail. Relief Societies were organized locally in Utah in the 1850s, and broader organization resumed in 1867.\n\nWomen’s records resist a single heroic stereotype. Some expressed confidence and spiritual conviction; others recorded homesickness, exhaustion, grief, frustration, or disagreement with decisions made around them. Converts arrived from Britain, Scandinavia, Europe, the United States, and elsewhere, bringing different skills and expectations. Reading named women’s journals and biographies allows their choices and voices to remain visible instead of reducing them to anonymous symbols of sacrifice.',
            sources: [['Latter-day Saint Women\'s History', 'https://www.churchofjesuschrist.org/study/church-history/womens-history?lang=eng'], ['Church History Biographical Database', 'https://history.churchofjesuschrist.org/chd/landing?lang=eng'], ["Relief Society history", "https://www.churchofjesuschrist.org/study/history/topics/relief-society?lang=eng"], ["Lucy Meserve Smith’s account of the 1856 rescue", "https://www.churchofjesuschrist.org/study/church-historians-press/the-first-fifty-years-of-relief-society/part-2/2-4?lang=eng"], ["Mary Jane McCleve’s recollections", "https://history.churchofjesuschrist.org/chd/transcript?lang=eng&name=transcript-for-meeks-mary-jane-mccleve-biography-personal-recollections-of-mary"]]
        },
        'Pioneer Faith': {
            answer: 'Many Latter-day Saint pioneers understood gathering as a covenant commitment to Jesus Christ. Converts left homes, relatives, languages, and familiar cultures because they believed God had restored the gospel and called the Saints to gather. Temple covenants made in Nauvoo, teachings about Zion, and hope for a community where they could worship together gave religious meaning to the migration.\n\nFaith appeared in daily practices as much as in dramatic stories. Travelers prayed, read scripture, blessed the sick, worshipped on Sundays, sang hymns, shared food, buried loved ones, and served exhausted companions. The hymn Come, Come, Ye Saints, written during the 1846 crossing of Iowa, gave words to both hardship and hope. For many, rescue and mutual care became evidence of discipleship.\n\nTheir records also contain fear, anger, doubt, loneliness, and spiritual struggle. Faith did not make travelers immune to grief or guarantee the outcome they wanted. Some later remembered divine help; others emphasized endurance, practical cooperation, or loss. Pioneer faith is most meaningful when studied through individual voices and when sacrifice is connected to Christlike service rather than romanticized suffering.',
            sources: [['Pioneer Trek', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-trek?lang=eng'], ['Hymns of the Trail', 'https://history.churchofjesuschrist.org/content/museum/museum-treasures-hymns-of-the-trail?lang=eng']]
        },
        'Pioneer Miracles': {
            answer: 'Pioneer journals and later reminiscences sometimes describe healing, protection, unexpected food, timely rescue, or strength that participants understood as divine help. These accounts mattered because believers interpreted their journey through faith in Jesus Christ and expected God to sustain them, even when deliverance did not remove hardship or prevent death.\n\nThe 1856 handcart rescue is often discussed in this way. Rescuers left Utah with food, clothing, wagons, and teams after learning that late companies were stranded. Their arrival saved lives, but many still died. The event combines providential interpretation with concrete human choices: warnings, delays, weather, inadequate supplies, leadership decisions, and sacrificial service all belong in the history.\n\nAnother familiar story concerns gulls consuming crickets that threatened crops in 1848. Contemporary records support serious crop damage and efforts by gulls and settlers to control the insects, while the fully developed “miracle of the gulls” narrative took shape over time. These accounts let us honor the pioneers’ expressions of faith while identifying who recorded each experience, when it was recorded, and what the contemporary record or later recollection reports.',
            sources: [['Crickets and Seagulls', 'https://www.churchofjesuschrist.org/study/history/topics/crickets-and-seagulls?lang=eng'], ['Handcart Companies', 'https://www.churchofjesuschrist.org/study/history/topics/handcart-companies?lang=eng'], ["Willie company journal", "https://history.churchofjesuschrist.org/chd/transcript?lang=eng&name=transcript-for-james-g-willie-emigrating-company-journal-1856-may-november-16-53"]]
        },
        'Pioneer Legacy': {
            answer: 'The Latter-day Saint pioneer legacy includes covenant faith, migration, rescue, family sacrifice, temple building, missionary work, and the creation of communities across the Intermountain West. Tens of thousands of converts gathered from the United States, Britain, Scandinavia, continental Europe, and elsewhere. They carried languages, trades, music, worship practices, and family traditions that shaped the developing settlements.\n\nTheir legacy is also practical. Pioneers organized irrigation, roads, farms, schools, workshops, stores, and systems of mutual aid. Handcart rescue stories continue to teach service and responsibility for people in danger. Modern pioneer remembrance often extends the principle beyond ancestry, recognizing people throughout the world who accept the gospel, establish the Church in a new place, or faithfully begin again after displacement and loss.\n\nHonest remembrance also includes difficult consequences. Settlement altered Native lands and resources and contributed to displacement, conflict, and cultural disruption. Pioneer society reflected 19th-century inequalities and included contested policies and practices. Honoring courage does not require erasing complexity. A mature legacy listens to individual records, distinguishes history from later legend, acknowledges harm, and asks how faith can produce humility, reconciliation, and service today.',
            sources: [['Pioneer Settlements', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-settlements?lang=eng'], ['Pioneer Trek', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-trek?lang=eng']]
        },
        'Martin Handcart Company': {
            answer: 'Edward Martin led the fifth handcart company of 1856. Its members were largely European converts who traveled by ship and rail before beginning the overland journey. Delays meant the company left Iowa City in late July and Florence, Nebraska, in late August. That schedule placed hundreds of people far from Utah as autumn weather worsened and provisions diminished.\n\nAfter crossing the North Platte River, travelers faced snow, bitter cold, exhaustion, frostbite, and hunger. The company took shelter near Devil’s Gate at the place now known as Martin’s Cove. Rescuers sent from Utah brought flour, clothing, wagons, teams, and physical assistance, but relief came after severe suffering had already begun. River crossings and continued travel remained dangerous even after rescuers arrived.\n\nThe survivors reached Salt Lake City on November 30. The broader disaster involving the Willie and Martin handcart companies and the Hunt and Hodgetts wagon companies stranded close to 1,500 people; approximately 250 died. The Martin story deserves more than a triumphant summary. It includes sincere faith and extraordinary rescue alongside late departure, inadequate provisions, preventable risk, grief, and the lasting testimony of individual survivors.',
            sources: [['Handcart Companies', 'https://www.churchofjesuschrist.org/study/history/topics/handcart-companies?lang=eng'], ['Go and Bring Them In', 'https://www.churchofjesuschrist.org/study/ensign/2006/12/go-and-bring-them-in?lang=eng']]
        },
        'Willie Handcart Company': {
            answer: 'James G. Willie led the fourth handcart company of 1856. Many company members were European converts with limited resources. They left Iowa City in July and departed Florence, Nebraska, in August, later than was considered safe for crossing the high plains and mountains. As the journey continued, food was rationed and physical strength declined.\n\nAn early winter storm struck in present-day Wyoming. The company became immobilized near the Sweetwater River, and some travelers died from exposure, hunger, illness, and exhaustion. Captain Willie and Joseph Elder went ahead to find rescuers, who reached the company with food and assistance. The climb over Rocky Ridge remained one of the most punishing portions of the journey, even with rescue underway.\n\nSurvivors arrived in Salt Lake City on November 9. The Willie company was one of 10 handcart companies, and most of the others did not suffer comparable catastrophe. Its history should therefore be told specifically rather than made representative of all handcart travel. It preserves devotion, courage, and rescue, but it also demonstrates the consequences of late travel, dwindling supplies, severe weather, and decisions that exposed vulnerable people to extraordinary danger.',
            sources: [['Handcart Companies', 'https://www.churchofjesuschrist.org/study/history/topics/handcart-companies?lang=eng'], ['Five Things about the Handcart Rescue', 'https://www.churchofjesuschrist.org/learn/history/sites/wyoming/discover/five-things-you-might-not-know-about-the-handcart-rescue?lang=eng']]
        },
        'Pioneer Daily Life': {
            answer: 'A travel day commonly began before or near sunrise. Families prepared breakfast, repacked bedding and cooking equipment, gathered animals, and arranged wagons or handcarts. After prayer and instructions, the company moved according to weather, trail conditions, water, grass, health, and the strength of its animals or travelers. Distances varied, and river crossings, steep grades, broken equipment, or missing livestock could consume an entire day.\n\nAt camp, the work continued. Travelers collected water and fuel, cooked, washed, repaired shoes and clothing, greased wagon wheels, tended animals, nursed the sick, watched children, stood guard, and sometimes wrote in journals. Companies also sang, danced, visited, held meetings, and buried those who died. Sundays were often reserved for worship and rest when circumstances permitted.\n\nDaily life changed after arrival. Families first needed shelter, food, water, and winter preparation. They built homes and public structures, planted and harvested, dug irrigation ditches, taught children, practiced trades, and participated in Church and civic life. Routine depended heavily on gender expectations, age, health, wealth, occupation, country of origin, and whether a person traveled by wagon, handcart, or another method.',
            sources: [['Pioneer Trek', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-trek?lang=eng'], ['1847 Trek Daily Summaries', 'https://newsroom.churchofjesuschrist.org/article/how-brigham-young-first-arrived-in-the-salt-lake-valley']]
        },
        'Pioneer Children': {
            answer: 'Children made the pioneer journey as infants, toddlers, adolescents, and nearly grown workers, so their experiences varied widely. Older children often walked and helped drive animals, gather buffalo chips or wood, fetch water, watch younger siblings, prepare camp, or pull a handcart. Younger children rode when space and circumstances allowed, but crowded wagons and limited weight sometimes required nearly everyone who could walk to do so.\n\nTrail life still contained childhood. Records mention games, songs, friendships, curiosity about landmarks and animals, and excitement over unusual events. Some children learned practical skills from adults or received informal lessons. At the same time, they experienced storms, hunger, illness, accidents, homesickness, and the deaths of parents, siblings, or friends. Babies were born on the trail, and some children were buried beside it.\n\nAfter arrival, children helped with gardens, livestock, household work, water, fuel, and younger family members while settlements built schools and community institutions. Their memories later became an important part of pioneer history. The best way to understand pioneer children is to read named biographies and family records, allowing joy, labor, fear, resilience, and loss to remain together.',
            sources: [['Church History Biographical Database', 'https://history.churchofjesuschrist.org/chd/landing?lang=eng'], ['Pioneer Trek', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-trek?lang=eng'], ["National Park Service: emigrant trails", "https://www.nps.gov/articles/000/traveling-emigrant-trails.htm"], ["Mary Jane McCleve’s recollections", "https://history.churchofjesuschrist.org/chd/transcript?lang=eng&name=transcript-for-meeks-mary-jane-mccleve-biography-personal-recollections-of-mary"], ["Elizabeth Crook pioneer record", "https://history.churchofjesuschrist.org/chd/individual/elizabeth-crook-1827?lang=eng"]]
        },
        'Pioneer Food': {
            answer: 'Pioneer food was selected for durability, weight, cost, and ease of cooking. Depending on the company and family, supplies could include flour or meal, bacon, beans, rice, dried fruit, sugar, salt, and other staples. Milk, butter, eggs, fresh meat, or vegetables were available only when animals, trade, hunting, gathering, or local conditions made them possible. Menus therefore changed throughout the journey rather than following one universal pioneer diet.\n\nCooking required water, fuel, tools, and time. Families used campfires, but wood was scarce on some portions of the plains, so travelers gathered brush or dried animal dung. Water could be muddy, alkaline, contaminated, or distant from the trail. Weather and wind complicated cooking, while illness made ordinary food preparation more difficult. Companies carefully managed provisions because every pound had to be carried by a wagon, animal, or handcart.\n\nShortages became dangerous when travel took longer than expected. Rations were reduced in the late 1856 handcart companies, contributing to weakness as severe weather arrived. Food history should distinguish ordinary meals from emergency conditions and use company records where possible. It reveals planning, inequality, ingenuity, cultural preference, environmental limits, and the life-saving importance of supply and rescue.',
            sources: [['Pioneer Trek', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-trek?lang=eng'], ['Handcart Companies', 'https://www.churchofjesuschrist.org/study/history/topics/handcart-companies?lang=eng'], ["Peder Madsen’s diary", "https://history.churchofjesuschrist.org/chd/transcript?lang=eng&name=transcript-for-peder-madsen-diary-1856-april-september-translated-by-don-h-smith"], ["Daniel D. McArthur company journal", "https://history.churchofjesuschrist.org/chd/transcript?lang=eng&name=transcript-for-daniel-duncan-mcarthur-emigrating-company-journal-1856-may"], ["National Park Service historic trail study", "https://irma.nps.gov/DataStore/FileSource/Get/2198181?filename=Kimball_1991_MormonPioneerNationalHistoricTrailHRS.pdf"]]
        },
        'Pioneer Clothing': {
            answer: 'Latter-day Saint pioneers generally wore the ordinary clothing of their time rather than a special pioneer uniform. Women and girls commonly traveled in dresses or skirts with layers, aprons, shawls, hats or bonnets, stockings, and shoes. Men and boys wore shirts, trousers, suspenders or vests, coats, hats, and boots or shoes. Exact garments varied with age, means, occupation, country of origin, personal preference, and the season of travel.\n\nTrail clothing had to protect against sun, dust, wind, rain, cold, insects, and constant walking. Wool provided warmth; linen and cotton could be used for lighter garments. Aprons and outer layers protected clothing during work. Shoes were especially important and often wore through, requiring patching or replacement. Limited wagon or handcart space meant travelers could not carry a large wardrobe, and repeated repair was part of daily life.\n\nModern costumes can create the misleading impression that every pioneer looked alike. Contemporary photographs, surviving garments, inventories, journals, and named biographies show more variety. Clothing also tells a deeper story about labor and resources: fabric had to be purchased, carried, spun, woven, cut, sewn, altered, handed down, or mended, and that work frequently fell to women and girls.',
            sources: [['Church History Biographical Database', 'https://history.churchofjesuschrist.org/chd/landing?lang=eng'], ['Pioneer Trek', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-trek?lang=eng'], ["National Park Service: emigrant trails", "https://www.nps.gov/articles/000/traveling-emigrant-trails.htm"], ["Mary Jane McCleve’s recollections", "https://history.churchofjesuschrist.org/chd/transcript?lang=eng&name=transcript-for-meeks-mary-jane-mccleve-biography-personal-recollections-of-mary"], ["First Fifty Years of Relief Society", "https://www.churchofjesuschrist.org/study/church-historians-press/the-first-fifty-years-of-relief-society/part-2?lang=eng"]]
        },
        'Pioneer Trails': {
            answer: 'The Latter-day Saint pioneer trail was a connected migration route rather than an entirely separate road. From Nauvoo, the 1846 exodus crossed Iowa toward the Missouri River. Winter Quarters and nearby Iowa settlements became staging areas. Beginning in 1847, companies traveled west along portions of existing Platte River routes also used by other emigrants, traders, missionaries, Native peoples, and the military.\n\nImportant landmarks included the Platte River, Chimney Rock, Scotts Bluff, Fort Laramie, Independence Rock, Devil’s Gate, the Sweetwater River, South Pass, Fort Bridger, Echo Canyon, and Emigration Canyon. Brigham Young’s vanguard company gathered measurements and route information for those who followed. Trail choices depended on water, grass, river conditions, seasons, roads, ferries, and changing outfitting centers.\n\nLater companies did not all begin in Nauvoo or follow every segment in the same way. European converts might arrive by ship, travel by rail or river, outfit in Iowa City or Florence, and then join the overland route. Wagon and handcart companies also differed in pace and carrying capacity. Studying maps alongside company journals helps separate one traveler’s experience from the broader system that moved tens of thousands west.',
            sources: [['Pioneer Trek', 'https://www.churchofjesuschrist.org/study/history/topics/pioneer-trek?lang=eng'], ['Mormon Handcart Trail', 'https://history.churchofjesuschrist.org/article/interactive-map-mormon-handcart-trail?lang=eng']]
        }
    });

    function reviewedTopicAnswer(topic) {
        const entry = PIONEER_TOPIC_ANSWERS[String(topic || '').trim()];
        if (!entry) return null;
        return {
            id: 'pioneer-topic-' + String(topic).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
            answer: entry.answer,
            sources: entry.sources.map(function (source) {
                return { text: source[0], label: source[0], url: source[1], tier: 'Official Church History' };
            }),
            mode: 'reviewed-local-pioneer-topic',
            sourceIntegrityPassed: true,
            verifiedGrounding: true
        };
    }

    const PIONEER_PAGE_CONTEXT = [
        'PIONEER PAGE HARD CONTEXT:',
        '- This page is about 19th-century Latter-day Saint pioneer and related Church history.',
        '- UI-generated prompts from The Journey, The Trail, Willie & Martin Companies, and Pioneer Topics MUST be interpreted in Latter-day Saint pioneer context.',
        '- Ambiguous historical words on this page default to pioneer meaning unless the visitor explicitly asks for a different meaning.',
        '- In particular, "Exodus from Nauvoo" means the 1846 departure and westward migration of Latter-day Saints from Nauvoo, Illinois, across Iowa toward the Missouri River/Winter Quarters. It does NOT mean the biblical Book of Exodus.',
        '- Official Church history records that the first wagons left Nauvoo on February 4, 1846; thousands departed between February and September 1846; the difficult Iowa crossing led to the establishment of Winter Quarters; and the 1847 pioneer company later continued west toward the Salt Lake Valley.',
        '- Terms such as Nauvoo, Winter Quarters, Mormon Battalion, Mormon Trail, handcart company, Willie Company, Martin Company, rescue, Sweetwater, Martins Cove, Brigham Young, Salt Lake Valley, and pioneer exodus belong to this historical frame unless the visitor clearly says otherwise.'
    ].join('\n');

    const EXPLICIT_NON_PIONEER_RE = /\b(?:bible|biblical|old testament|book of exodus|moses|egypt|egyptian|israelites|ancient israel|sinai|pharaoh)\b/i;

    function chatBox() { return document.getElementById('chatBox'); }
    function userInput() { return document.getElementById('userInput'); }
    function sendButton() { return document.getElementById('sendBtn'); }
    function composerLabel() { return document.getElementById('pioneerComposerLabel'); }

    function resolvePioneerContext(question) {
        const registry = window.focusChristReviewedKnowledge;
        if (!registry || typeof registry.resolveFollowup !== 'function') {
            return { query: question, resolved: false, entryId: null, contextQuestion: null };
        }
        return registry.resolveFollowup(question, { profile: 'pioneers', history: recentHistory() });
    }

    function reviewedPioneerKnowledge(question, suppliedResolution) {
        const registry = window.focusChristReviewedKnowledge;
        if (!registry || typeof registry.match !== 'function') return null;
        const resolution = suppliedResolution || (typeof registry.resolveFollowup === 'function'
            ? registry.resolveFollowup(question, { profile: 'pioneers', history: recentHistory() })
            : { query: question, resolved: false, entryId: null });
        if (resolution.genericContext === true) return null;
        const normalizedOriginal = typeof registry.normalize === 'function' ? registry.normalize(question) : String(question || '').toLowerCase().trim();
        const josephAgeIntent = /^how old was joseph smith when he (?:died|was killed|was martyred)$|^what was joseph smith s age (?:at (?:his )?death|when he (?:died|was killed|was martyred))$/.test(normalizedOriginal);
        const reviewed = josephAgeIntent
            ? registry.match('When did Joseph Smith die?', { profile: 'pioneers', contextVariant: 'age-at-death' })
            : registry.match(resolution.query, { profile: 'pioneers', contextVariant: resolution.contextVariant });
        if (!reviewed) return null;
        const overviewIds = ['pioneer-handcart-travel-1856', 'pioneer-nauvoo-exodus-1846', 'pioneer-winter-quarters-overview'];
        if (overviewIds.indexOf(reviewed.id) !== -1) {
            const normalize = typeof registry.normalize === 'function' ? registry.normalize : function (value) { return String(value || '').toLowerCase().trim(); };
            const query = normalize(resolution.query);
            const entry = (registry.entries || []).find(function (item) { return item.id === reviewed.id; });
            const known = entry && (entry.match.exact || []).concat(entry.positiveTests || []).some(function (value) { return normalize(value) === query; });
            // These legacy rules contain topic/date tokens. Require the whole
            // question to request the reviewed overview or its actual timing.
            let intent = false;
            if (reviewed.id === 'pioneer-handcart-travel-1856') {
                intent = /^(?:when|what year|what date|in what year) did (?:the )?(?:(?:latter day saint|lds|mormon|pioneer) )?hand ?carts?(?: (?:travel|migration|journeys?|companies|plan))? (?:begin|start|end|stop|first appear|come into use)$/.test(query) ||
                    /^(?:when|what year|what date|in what year) (?:was|were) (?:the )?(?:(?:latter day saint|lds|mormon|pioneer) )?hand ?carts?(?: (?:travel|migration|journeys?|companies|plan))? (?:first )?(?:used|introduced)(?: by (?:the )?(?:(?:latter day saint|lds|mormon) )?pioneers)?$/.test(query) ||
                    /^(?:when|what year|what date|in what year) did (?:the )?(?:(?:latter day saint|lds|mormon) )?pioneers (?:begin|start|stop) using hand ?carts?$/.test(query);
            } else if (reviewed.id === 'pioneer-nauvoo-exodus-1846') {
                intent = /^(?:when|why|how|what year|what date|in what year) did (?:the )?(?:saints|latter day saints|mormons|pioneers) (?:leave(?: from)?|depart(?: from)?|flee|escape|begin leaving|start leaving) nauvoo(?: and (?:head|travel|move|go) west)?(?: in 1846)?$/.test(query) ||
                    /^(?:when|why|how|what year|in what year) did (?:the )?(?:nauvoo exodus|departure from nauvoo|pioneer exodus) (?:begin|start|happen|occur)$/.test(query) ||
                    /^(?:(?:what (?:was|is)|tell me(?: more)? about|describe|explain) )?(?:the )?(?:nauvoo exodus|departure from nauvoo|pioneer exodus)$/.test(query);
            } else {
                intent = /^(?:(?:what (?:was|is)|tell me(?: more)? about|describe|explain) )?(?:the )?(?:temporary settlement (?:of|at) )?winter quarters$/.test(query) ||
                    /^(?:what was life like|what was daily life like) (?:for (?:the )?(?:saints|pioneers) )?(?:at|in) winter quarters$/.test(query) ||
                    /^(?:when|why|how|what year|in what year) did (?:the )?(?:saints|latter day saints|mormons|pioneers) (?:stop|pause|settle|camp|stay|gather)(?: at| in) winter quarters$/.test(query) ||
                    /^(?:when|why|how|what year|in what year) (?:was winter quarters (?:established|founded|built)|did (?:the )?(?:saints|pioneers) (?:establish|found|build) winter quarters)$/.test(query);
            }
            const contextTiming = resolution.resolved === true && resolution.entryId === reviewed.id && /^(?:when|what year) did (?:they|it|that) (?:begin|start|end|stop)$/.test(normalize(question));
            if (!known && !intent && !contextTiming) return null;
        }
        return Object.assign({}, reviewed, {
            contextResolved: resolution.resolved === true,
            contextEntryId: resolution.entryId || null,
            contextQuestion: resolution.contextQuestion || null
        });
    }

    function reviewedPioneerFamilyQuestion(question) {
        const text = String(question || '').toLowerCase().replace(/[’‘]/g, "'");
        // Exact family identities only: do not revive the legacy loose book matcher.
        const elizabeth = /\belizabeth (?:crook(?: panting)?|panting(?: crook)?)\b|\bcrook panting\b/.test(text);
        const jane = /\bjane panting(?: bell)?\b|\bjane(?:'s)? (?:later |second )?witness\b/.test(text);
        const cave = /\bcave\b|\bdried (?:buffalo )?meat\b/.test(text);
        if (!elizabeth && !jane) return null;
        // Family accounts support particular identities, events and known
        // facts. An incidental mention of a handcart, child or journey is not
        // a reviewed answer to a visitor's unrelated specific detail.
        const q = text.replace(/[?.!]+$/, '').replace(/\s+/g, ' ').trim();
        const name = '(?:elizabeth (?:crook(?: panting)?|panting(?: crook)?)|crook panting|jane panting(?: bell)?)';
        const named = name + '(?: and (?:her )?children)?';
        const familyOverview = new RegExp('^(?:(?:who (?:was|is)|tell me(?: more)? about|what about|describe|explain|what happened to) )?' + named + '$').test(q) ||
            new RegExp('^(?:tell me(?: more)? about|tell me|describe|explain|what (?:was|is)) (?:the )?(?:story|life|(?:handcart )?journey|biography) of ' + named + '$').test(q) ||
            new RegExp('^(?:tell me(?: more)? about|describe|explain|what (?:was|is)) ' + name + "'s (?:story|life|(?:handcart )?journey|biography)$").test(q);
        const familyFact = new RegExp('^how old (?:was|were) ' + name + "(?:'s children)?(?: in 1856| on the (?:trail|journey)| during the (?:trail|journey)| when (?:she|they) (?:traveled west|crossed the plains|reached (?:the )?salt lake(?: city| valley)?))?$").test(q) ||
            new RegExp('^(?:who were|what were the names of) ' + name + "'s children$").test(q) ||
            new RegExp('^how many children did ' + name + ' (?:take|bring|travel with)(?: on the journey)?$').test(q) ||
            new RegExp('^(?:what|which) (?:handcart )?company (?:was ' + name + ' in|did ' + name + ' (?:join|travel with))$').test(q) ||
            new RegExp('^when did ' + name + ' (?:travel west|cross the plains|cross the atlantic|reach (?:the )?salt lake(?: city| valley)?|arrive in (?:the )?salt lake(?: city| valley)?)$').test(q);
        const caveTopic = cave || /\bstranger\b|\bmiracle\b/.test(text);
        const caveIntent = caveTopic && (/^(?:tell me(?: more)? about|describe|explain|what happened)\b/.test(q) ||
            /^(?:how did|what did|where did|when did) .*\b(?:find|receive|bring|share|get|enter|discover|meet)\b/.test(q) ||
            /^(?:where(?: exactly)?|when(?: exactly)?) (?:was|is) .*\b(?:cave|encounter|event|miracle)\b/.test(q) || /^(?:who was|who gave|who helped) .*\b(?:man|stranger|meat|cave)\b/.test(q) ||
            /^what was .*\b(?:date|location|identity|story|account)\b/.test(q) || /^what (?:was|is) (?:the )?(?:name|identity) of .*\b(?:man|stranger)\b/.test(q) || /^(?:was|did) .*\b(?:christ|angel|stranger|miracle|meat|cave)\b/.test(q));
        const witnessIntent = jane && /\b(?:witness|meeting|recollection|encounter)\b/.test(q) &&
            (/^(?:tell me(?: more)? about|describe|explain|what happened)\b/.test(q) || /^what (?:was|is) .*\b(?:witness|account|story|recollection)\b/.test(q) || /^what (?:was|is) (?:the )?(?:name|identity) of .*\b(?:man|boy|witness)\b/.test(q) ||
                /^(?:when|where|how) did .*\b(?:hear|meet|visit|tell|recount|happen|occur)\b/.test(q) || /^(?:when|where) (?:was|is) .*\b(?:witness|meeting|encounter)\b/.test(q) ||
                /^(?:who was|who gave|who helped) .*\b(?:man|boy|witness)\b/.test(q) || /^did .*\b(?:see|witness|hear|meet)\b/.test(q));
        if (!familyOverview && !familyFact && !caveIntent && !witnessIntent) return null;
        // Jane's later children are not part of the verified 1856 family overview.
        if (jane && /'s children\b/.test(q)) return null;
        const sources = [
            { text: 'Elizabeth Crook Panting and her children', url: '/history/elizabeth-crook-panting.html' },
            { text: 'Elizabeth in the Church History database', url: 'https://history.churchofjesuschrist.org/chd/individual/elizabeth-crook-1827?lang=eng' }
        ];
        let answer;
        const janeOnly = jane && !elizabeth;
        const voyage = /^when did .*\bcross the atlantic$/.test(q);
        const janeTravelChildren = janeOnly && /^how many children did .*\b(?:take|bring|travel with)(?: on the journey)?$/.test(q);
        const arrival = /^when did .*\b(?:reach|arrive in) (?:the )?salt lake(?: city| valley)?$/.test(q);
        if (voyage) {
            answer = (janeOnly ? 'Jane Panting was an infant traveling with her mother, Elizabeth, and brother, Christopher. ' : 'Elizabeth and her children, Christopher and Jane, traveled together. ') + 'The ship Thornton left Liverpool on May 4, 1856, and arrived in New York on June 14, 1856. The passenger record lists all three.';
            sources.push({ text: 'Thornton passenger and voyage record', url: 'https://saintsbysea.byu.edu/mii/voyage/343' });
            if (janeOnly) sources.push({ text: 'Jane Panting in the Church History database', url: 'https://history.churchofjesuschrist.org/chd/individual/jane-panting-1855?lang=eng' });
        } else if (janeTravelChildren) {
            answer = 'On the 1856 Willie handcart journey, Jane Panting was one year old. She traveled with her mother, Elizabeth, and her older brother, Christopher. Jane was a child of the family, rather than a mother traveling with children of her own.';
            sources.push({ text: 'Jane Panting in the Church History database', url: 'https://history.churchofjesuschrist.org/chd/individual/jane-panting-1855?lang=eng' });
        } else if (arrival) {
            answer = (janeOnly ? 'Jane Panting, one year old, arrived with her mother Elizabeth and brother Christopher' : 'Elizabeth Crook Panting and her children Christopher and Jane arrived') + ' in Salt Lake City with the Willie handcart company on November 9, 1856.';
            if (janeOnly) sources.push({ text: 'Jane Panting in the Church History database', url: 'https://history.churchofjesuschrist.org/chd/individual/jane-panting-1855?lang=eng' });
        } else if (jane || /\bjane\b|\bsecond witness\b/.test(text)) {
            answer = 'Jane Panting Bell was Elizabeth Crook Panting’s daughter. She was one during the Willie company’s overland journey in 1856. Jane’s second witness belongs to her later life; she was not an eyewitness to entering the cave.\n\nThe family account collected in Tell My Story, Too relates that Jane attended a Mother’s Day church meeting while visiting a daughter in Pocatello. An elderly man recalled being a hungry boy in the Willie company and receiving dried meat from a woman who said it had been provided miraculously. Jane wept and identified that woman as her mother.\n\nJane later related the encounter to her niece, June Cranney Monson. The surviving account does not name the man or give the meeting’s year. This is a later family recollection, not a contemporary transcript of the meeting.';
            sources.unshift({ text: 'Jane’s later witness', url: '/history/elizabeth-crook-panting.html#janes-later-witness' });
            sources.push({ text: 'Jane Panting in the Church History database', url: 'https://history.churchofjesuschrist.org/chd/individual/jane-panting-1855?lang=eng' });
        } else if (cave || /\bstranger\b|\bmiracle\b/.test(text)) {
            answer = 'In the account preserved by Elizabeth Crook Panting’s family, she went to gather buffalo chips for fuel during the hungry Willie company journey. An unfamiliar man asked about her situation and led her over a small hill to a cave where dried buffalo meat was hanging. He filled her apron with meat and instructed her to share it with others in need.\n\nAfter he showed her the direction back to camp, Elizabeth turned to thank him and could no longer find either the man or the cave. The meat remained. The family remembered her returning and sharing it with hungry people. Jennie Edith Bell Mason’s later family biography also records the cave, dried meat and return to the company.\n\nThe principal family account supplies neither an exact date nor a securely identified location. It does not establish the stranger’s identity as Christ, an angel or any named person. Elizabeth’s cave account is separate from Martin’s Cove and from Ephraim Hanks’s later provision of buffalo meat.';
            sources.unshift({ text: 'The gift in the cave', url: '/history/elizabeth-crook-panting.html#the-gift' });
            sources.push({ text: 'Mason family biography — Church History Library', url: 'https://history.churchofjesuschrist.org/chd/transcript?lang=eng&name=transcript-for-mason-jennie-edith-bell-elizabeth-panting-and-jane-panting-bell' });
        } else {
            // This is an overview, not a claim to answer every conceivable family detail.
            // Specific questions beyond this reviewed account continue through research.
            if (!familyOverview && !familyFact) return null;
            answer = 'Elizabeth Crook Panting traveled in the Willie handcart company in 1856 with Christopher, five at the start of the overland journey, and Jane, one. Christopher turned six on the way west, and Elizabeth turned twenty-nine in October. The Church History database records all three in the company, which reached Salt Lake City on November 9.\n\nTheir journey began with an Atlantic crossing aboard the Thornton. Family recollections describe Elizabeth’s difficult departure from England, caring for her children during the trek, and receiving dried buffalo meat from an unidentified man in a cave and sharing it in camp. Those recollections are identified as family accounts; the cave’s exact location, date and the stranger’s identity are not established.\n\nYears later, Jane heard an elderly man in a Pocatello meeting recall receiving the shared meat as a boy. She identified the woman as her mother and later related the encounter to June Cranney Monson. Jane’s second witness is this later encounter, not a claim that she witnessed the cave herself. The full page study preserves the family narrative and distinguishes it from contemporary company records.';
        }
        return { id: 'pioneer-reviewed-elizabeth-family', answer, sources,
            mode: 'reviewed-local-pioneer-family', sourceIntegrityPassed: true, verifiedGrounding: true };
    }

    // The Willie company encountered several Sweetwater crossings. A broad company
    // overview is not a reviewed answer to an unspecified geographic crossing question.
    function ambiguousWillieSweetwaterLocation(question) {
        const q = String(question || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
        return /\bwillie\b/.test(q) && /\bsweetwater\b/.test(q) && /\bcross(?:ed|ing|ings)?\b/.test(q) &&
            (/^where\b/.test(q) || /^which\b.*\bcross(?:ing|ings)?\b/.test(q) || /^(?:what|which)\b.*\blocation\b/.test(q));
    }

    function directPioneerQuestion(question) {
        const family = reviewedPioneerFamilyQuestion(question);
        if (family) return family;
        // A reviewed topic overview is a match only when the visitor actually
        // asks for that overview. Mentioning its name inside a specific question
        // is not evidence that the overview answers the question.
        const text = String(question || '').toLowerCase().replace(/[’‘]/g, "'")
            .replace(/\s+/g, ' ').trim().replace(/[?.!]+$/, '').replace(/\s+please$/, '').replace(/^please\s+/, '').trim();
        const subject = text.replace(/^(?:(?:who|what) (?:is|are|was|were)|tell me(?: more)? about|describe|explain|give me (?:an? )?(?:overview|summary) of|i (?:want|would like) to learn about|can you tell me about)\s+/, '')
            .replace(/^the\s+/, '');
        const aliases = {
            'handcart': 'Handcart Companies', 'handcarts': 'Handcart Companies', 'handcart company': 'Handcart Companies',
            'willie company': 'Willie Handcart Company', 'martin company': 'Martin Handcart Company',
            'pioneer meals': 'Pioneer Food', 'daily life': 'Pioneer Daily Life', 'life on the trail': 'Pioneer Daily Life',
            'women on the pioneer trail': 'Women Pioneers', 'pioneer women': 'Women Pioneers'
        };
        let topic = Object.keys(PIONEER_TOPIC_ANSWERS).find(function (name) { return name.toLowerCase() === subject; }) ||
            (Object.prototype.hasOwnProperty.call(aliases, subject) ? aliases[subject] : null);
        if (!topic && /^what did (?:the )?pioneers eat(?: on the trail)?$/.test(text)) topic = 'Pioneer Food';
        if (!topic && /^what was (?:daily )?life like(?: for (?:the )?pioneers| on the trail)$/.test(text)) topic = 'Pioneer Daily Life';
        if (!topic && /^what was life like for (?:the )?pioneer children(?: on the trail)?$/.test(text)) topic = 'Pioneer Children';
        return topic ? reviewedTopicAnswer(topic) : null;
    }

    function appendTextParagraph(parent, text) {
        const p = document.createElement('p');
        p.textContent = text;
        parent.appendChild(p);
    }

    function safeSourceHref(value) {
        try {
            const url = new URL(value, window.location.href);
            if (url.protocol === 'http:' || url.protocol === 'https:' || url.origin === window.location.origin) return url.href;
        } catch (_error) {}
        return '#';
    }

    function bringPioneerEntryIntoView(entry) {
        if (!entry || typeof entry.scrollIntoView !== 'function') return;
        const box = entry.parentElement;
        if (box && typeof box.querySelector === 'function' && box.querySelector('[data-scripture-pending]')) return;
        try {
            entry.scrollIntoView({ behavior: 'auto', block: 'start' });
        } catch (error) {
            entry.scrollIntoView();
        }
    }

    window.addMessage = function (text, isUser, sources = [], extraBtn = null) {
        const box = chatBox();
        if (!box) return null;

        const message = document.createElement('div');
        message.className = 'message ' + (isUser ? 'user-message' : 'bot-message');

        let rawText = String(text || '');
        if (!rawText.includes('\n') && rawText.length > 100) rawText = rawText.replace(/([.!?])\s+/g, '$1\n');
        const paragraphs = rawText.split('\n').map(function (item) { return item.trim(); }).filter(Boolean);

        if (isUser) {
            const p = document.createElement('p');
            const strong = document.createElement('strong');
            strong.textContent = 'You asked: ';
            p.appendChild(strong);
            p.appendChild(document.createTextNode(paragraphs[0] || rawText));
            message.appendChild(p);
        } else {
            (paragraphs.length ? paragraphs : [rawText]).forEach(function (paragraph) { appendTextParagraph(message, paragraph); });
        }

        if (!isUser && Array.isArray(sources) && sources.length) {
            const sourceWrap = document.createElement('div');
            sourceWrap.className = 'sources';
            const title = document.createElement('div');
            title.className = 'sources-title';
            title.textContent = 'Sources';
            sourceWrap.appendChild(title);
            const group = document.createElement('div');
            group.className = 'sources-group sources-group--referenced';
            const groupTitle = document.createElement('div');
            groupTitle.className = 'sources-group-title';
            groupTitle.textContent = 'Referenced sources';
            const list = document.createElement('div');
            list.className = 'sources-list';
            group.appendChild(groupTitle);
            group.appendChild(list);
            sources.forEach(function (source) {
                if (!source || !source.url) return;
                const href = safeSourceHref(source.url);
                if (href === '#') return;
                const link = document.createElement('a');
                const internal = new URL(href).origin === window.location.origin;
                link.className = internal ? 'source-link source-link--internal' : 'source-link';
                link.href = href;
                if (!internal) {
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                }
                link.textContent = source.text || 'Source';
                list.appendChild(link);
            });
            if (list.children.length) {
                sourceWrap.appendChild(group);
                message.appendChild(sourceWrap);
            }
        }

        if (!isUser && extraBtn && extraBtn.text) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'pioneer-extra-action';
            button.textContent = extraBtn.text;
            if (extraBtn.action === 'askTellMyStory()' && typeof window.askTellMyStory === 'function') {
                button.addEventListener('click', function () { window.askTellMyStory(); });
            }
            message.appendChild(button);
        }

        box.appendChild(message);
        bringPioneerEntryIntoView(message);
        return message;
    };

    function recentHistory() {
        if (typeof conversationHistory === 'undefined' || !Array.isArray(conversationHistory)) return [];
        return conversationHistory.slice(-10).filter(function (item) {
            return item && (item.role === 'user' || item.role === 'assistant') && item.content;
        });
    }

    function rememberExchange(question, answer, contextReceipt) {
        if (typeof conversationHistory === 'undefined' || !Array.isArray(conversationHistory)) return;
        const userTurn = { role: 'user', content: question };
        if (contextReceipt && (contextReceipt.contextEntryId || contextReceipt.entryId)) {
            userTurn.contextEntryId = contextReceipt.contextEntryId || contextReceipt.entryId;
        }
        if (contextReceipt && contextReceipt.contextQuestion) userTurn.contextQuestion = contextReceipt.contextQuestion;
        conversationHistory.push(userTurn);
        conversationHistory.push({ role: 'assistant', content: String(answer || '') });
        while (conversationHistory.length > 20) conversationHistory.shift();
    }

    function normalizeDisplayText(text) {
        return String(text || '')
            .replace(/[\u00A0\u2007\u202F]/g, ' ')
            .replace(/[\u2010\u2011\u2012\u2013\u2014\u2212]/g, '-')
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201C\u201D]/g, '"')
            .replace(/\u2026/g, '...')
            .replace(/[ \t]+\n/g, '\n')
            .replace(/[ \t]{2,}/g, ' ')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }

    function buildSystemPrompt(question, pageReference) {
        const explicitOtherContext = EXPLICIT_NON_PIONEER_RE.test(question);
        return [
            'You are the historical study assistant on the focusChrist Pioneers page.',
            PIONEER_PAGE_CONTEXT,
            '',
            explicitOtherContext
                ? 'The visitor has explicitly signaled a biblical or non-pioneer context. Answer that explicit request directly, while not confusing it with the Pioneer-page default.'
                : 'No explicit non-pioneer context was requested. Stay inside the Latter-day Saint pioneer/history frame.',
            '',
            'HISTORICAL DISCIPLINE:',
            '- Answer the exact historical topic first.',
            '- Never switch an ambiguous Pioneer-page label to an unrelated biblical, general-history, or modern topic merely because a keyword overlaps.',
            '- Distinguish well-established fact from recollection, tradition, inference, disputed interpretation, or devotional retelling.',
            '- Never invent dates, people, quotations, journal language, miracles, statistics, source titles, URLs, or certainty.',
            '- If a precise detail is not grounded by the page context supplied here and you are not confident, state that limitation briefly instead of guessing.',
            '- Do not romanticize suffering. Do not manufacture providential claims or miracles.',
            '- Do not portray focusChrist as an official Church website.',
            '- Do not invent source URLs. The page provides verified source-routing separately.',
            '',
            'FAITH AND TONE:',
            '- Explain faith when it is genuinely part of the historical record or the visitor asks about it.',
            '- Do not append a canned testimony, blessing, or forced devotional closing.',
            '- Give a complete, useful answer unless the visitor explicitly asks for brevity. Never answer a sincere question with only one or two words.',
            '- For a simple fact, state the answer directly and add the context needed to understand it. For a nuanced topic, normally use two to five short paragraphs.',
            '- Be respectful, readable, and historically focused.',
            '- Use plain text, short paragraphs, and simple hyphen bullets only when useful.',
            '- End with a complete sentence.',
            pageReference ? '\nPAGE-SUPPLIED CONTEXT FOR THIS INTERACTION:\n' + pageReference : ''
        ].filter(Boolean).join('\n');
    }

    async function requestPioneerAI(question, pageReference, disclosureKey) {
        if (!disclosureKey && window.focusChristScriptureReady) {
            try {
                const direct = await (await window.focusChristScriptureReady).lookupRequest(question);
                if (direct) return direct;
            } catch (_) { /* Continue through the guarded service. */ }
        }
        // Zero-token policy: no Worker call for any Pioneer miss (fail closed if router missing).
        if (!window.FocusAskRouter || !window.FocusAskRouter.aiEnabled()) {
            const miss = window.FocusAskRouter
                ? await window.FocusAskRouter.missResponse(String(question || ''), { page: 'pioneers', profile: 'pioneer-study', queue: !disclosureKey })
                : { answer: 'Thank you for asking. I don’t have a reviewed answer for that yet.', sources: [], localMiss: true };
            return Object.assign({}, miss, { pioneerContext: true, sourceIntegrityPassed: false });
        }
        const messages = [{ role: 'system', content: buildSystemPrompt(question, pageReference || '') }];
        if (!disclosureKey) recentHistory().forEach(function (item) { messages.push({ role: item.role, content: String(item.content) }); });
        messages.push({ role: 'user', content: question });

        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? window.setTimeout(function () { controller.abort(); }, 75000) : null;
        try {
            const response = await fetch(PROXY_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: messages,
                    focuschrist_page: 'pioneers',
                    focuschrist_pioneer_topic: disclosureKey || undefined,
                    focuschrist_profile: 'pioneer-study',
                    temperature: 0.2,
                    max_tokens: 1200
                }),
                signal: controller ? controller.signal : undefined
            });
            if (!response.ok) throw new Error('Pioneer study service returned ' + response.status);
            const data = await response.json();
            const raw = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
            const sources = Array.isArray(data.focuschrist_sources) ? data.focuschrist_sources : [];
            const serverVerified = data.focuschrist_source_integrity_verified === true;
            let answer = normalizeDisplayText(raw);
            if (!answer) throw new Error('Empty Pioneer study response');
            const integrity = window.focusChristSourceIntegrity && typeof window.focusChristSourceIntegrity.guardGeneratedAnswer === 'function'
                ? window.focusChristSourceIntegrity.guardGeneratedAnswer(answer, {
                    trustedReferenceText: sources.map(function (source) { return (source.text || '') + ' ' + (source.url || ''); }).join('\n'),
                    requireTrustedScripture: true,
                    sourceDependent: true,
                    serverVerified: serverVerified
                })
                : { ok: false, answer: 'I cannot verify the source claim well enough to present it as authoritative.' };
            answer = integrity.answer;
            return {
                answer: answer,
                sources: integrity.ok ? sources : [],
                pioneerContext: true,
                sourceIntegrityPassed: integrity.ok && serverVerified,
                sourceIntegrityStatus: serverVerified ? String(data.focuschrist_gateway_mode || 'retrieval-researched-and-verified') : String(data.focuschrist_gateway_mode || 'verification-unavailable'),
                sourcePolicyVersion: String(data.focuschrist_source_policy || '')
            };
        } finally {
            if (timer) window.clearTimeout(timer);
        }
    }

    window.focusChristPioneerAskAI = requestPioneerAI;

    function setConversationMode(active) {
        const label = composerLabel();
        const input = userInput();
        if (label) label.textContent = active ? 'Continue the conversation' : 'Ask a pioneer question';
        if (input) input.placeholder = active ? 'Ask a follow-up question...' : 'Ask a sincere pioneer question...';
        document.body.classList.toggle('pioneer-conversation-active', !!active);
    }

    function preferredScrollBehavior() {
        return 'instant';
    }

    function fixedHeaderOffset() {
        const header = document.querySelector('.nav[data-focuschrist-header="standard"]');
        if (!header) return 20;
        const style = window.getComputedStyle(header);
        if (style.position !== 'fixed') return 20;
        return Math.ceil(header.getBoundingClientRect().bottom) + 24;
    }

    function scrollPageToElement(element) {
        if (!element) return;
        const top = element.getBoundingClientRect().top + window.scrollY - fixedHeaderOffset();
        window.scrollTo({ top: Math.max(0, top), behavior: preferredScrollBehavior() });
    }

    const pioneerViewportLimits = new WeakMap();
    function ensurePioneerInputVisible() {
        const input = userInput();
        if (!input || input.disabled || !input.isConnected || document.activeElement !== input) return;
        const viewport = window.visualViewport;
        const viewportTop = viewport ? viewport.offsetTop : 0;
        const safeTop = Math.max(viewportTop + 12, fixedHeaderOffset());
        const safeBottom = viewportTop + (viewport ? viewport.height : window.innerHeight) - 12;
        if (safeBottom <= safeTop) return;
        const composer = input.closest('.input-area') || input;
        const box = chatBox();
        if (box && box.querySelector('.bot-message')) {
            const boxRect = box.getBoundingClientRect();
            let tail = composer.getBoundingClientRect().bottom - boxRect.bottom;
            // Keep an answer beginning alongside the input when a keyboard
            // leaves too little room for the complete mobile button stack.
            if (safeBottom - safeTop - tail < 120) tail = input.getBoundingClientRect().bottom - boxRect.bottom;
            const available = safeBottom - safeTop - tail;
            if (available >= 80) {
                if (!pioneerViewportLimits.has(box)) {
                    const style = window.getComputedStyle(box);
                    pioneerViewportLimits.set(box, {max: parseFloat(style.maxHeight) || 560, min: parseFloat(style.minHeight) || 0});
                }
                const limits = pioneerViewportLimits.get(box);
                const height = Math.min(limits.max, available);
                box.style.maxHeight = height + 'px';
                box.style.minHeight = Math.min(limits.min, height) + 'px';
                // Align the joint transcript/composer layout, not the field
                // alone. Native focus/selection scrolling cannot leave all of
                // the answer above the viewport on the next completion.
                const top = box.getBoundingClientRect().top;
                window.scrollTo({top: Math.max(0, window.scrollY + top - safeTop), behavior:'auto'});
                return;
            }
        }
        let rect = composer.getBoundingClientRect();
        if (rect.height > safeBottom - safeTop) rect = input.getBoundingClientRect();
        const delta = rect.top < safeTop ? rect.top - safeTop
            : rect.bottom > safeBottom ? rect.bottom - safeBottom : 0;
        if (delta) window.scrollTo({top: Math.max(0, window.scrollY + delta), behavior:'auto'});
    }

    function focusPioneerInput() {
        const input = userInput();
        if (!input || input.disabled || !input.isConnected) return;
        try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
        input.setAttribute('data-focuschrist-composer-ready', 'true');
        if (document.activeElement === input && typeof input.setSelectionRange === 'function') {
            const end = input.value.length;
            input.setSelectionRange(end, end);
        }
        ensurePioneerInputVisible();
        if (window.requestAnimationFrame) window.requestAnimationFrame(ensurePioneerInputVisible);
    }

    window.addEventListener('resize', ensurePioneerInputVisible);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', ensurePioneerInputVisible);

    function ensurePioneerEntryStyles() {
        if (document.getElementById('pioneer-entry-styles')) return;
        const style = document.createElement('style');
        style.id = 'pioneer-entry-styles';
        style.textContent = `
            html[data-focuschrist-pioneer-entry-active] body.fc-site .qa-container {
                border-color: rgba(240,195,106,.68);
                box-shadow: var(--fc-shadow), 0 0 0 3px rgba(240,195,106,.10);
            }
        `;
        document.head.appendChild(style);
    }

    function focusPioneerComposer(updateHash) {
        const section = document.querySelector('.qa-section');
        const container = document.querySelector('.qa-container');
        const input = userInput();
        if (!section || !container || !input) return;

        section.id = 'ask-pioneers';
        document.documentElement.setAttribute('data-focuschrist-pioneer-entry-active', 'true');
        scrollPageToElement(container);

        window.setTimeout(function () {
            try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
        }, 260);

        if (updateHash && window.history && typeof window.history.replaceState === 'function') {
            window.history.replaceState(null, '', '#ask-pioneers');
        }
    }

    function initTopPioneerAskEntry() {
        const section = document.querySelector('.qa-section');
        const intro = document.querySelector('.fc-page-intro .fc-container--standard');
        const input = userInput();
        if (!section || !intro || !input) return;

        ensurePioneerEntryStyles();
        section.id = 'ask-pioneers';

        const link = document.querySelector('[data-focuschrist-top-pioneer-ask-cta] a');
        link?.addEventListener('click', function (event) {
            if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            focusPioneerComposer(true);
        });
        input.addEventListener('focus', function () {
            document.documentElement.setAttribute('data-focuschrist-pioneer-entry-active', 'true');
        });

        window.addEventListener('hashchange', function () {
            if (window.location.hash === '#ask-pioneers') focusPioneerComposer(false);
        });

        if (window.location.hash === '#ask-pioneers') {
            window.setTimeout(function () { focusPioneerComposer(false); }, 90);
        }
    }

    function removeWelcome() {
        const box = chatBox();
        if (!box) return;
        const welcome = box.querySelector('.welcome');
        if (welcome) welcome.remove();
    }

    function showLoading(container) {
        const box = container || chatBox();
        if (!box) return null;
        const loading = document.createElement('div');
        loading.className = 'loading';
        loading.setAttribute('role', 'status');
        loading.textContent = 'Searching pioneer history and study sources...';
        box.appendChild(loading);
        if (box === chatBox()) box.scrollTop = box.scrollHeight;
        return loading;
    }

    function promoteLatestExchangeToTop(answerCandidate) {
        const box = chatBox();
        if (!box) return;
        if (box.getAttribute('data-focuschrist-latest-first') === 'true') return;
        const answers = box.querySelectorAll('.bot-message');
        const users = box.querySelectorAll('.user-message');
        const answer = answerCandidate && answerCandidate.classList && answerCandidate.classList.contains('bot-message')
            ? answerCandidate
            : (answers.length ? answers[answers.length - 1] : null);
        const user = answer && answer.previousElementSibling && answer.previousElementSibling.classList.contains('user-message')
            ? answer.previousElementSibling
            : (users.length ? users[users.length - 1] : null);
        if (!answer) return;
        const first = box.firstElementChild;
        if (user && user !== first) box.insertBefore(user, first);
        const answerAnchor = user && user.isConnected ? user.nextSibling : box.firstElementChild;
        if (answer !== answerAnchor) box.insertBefore(answer, answerAnchor);
        box.setAttribute('data-focuschrist-latest-first', 'true');
    }

    let pioneerInteractionEpoch = 0;
    document.addEventListener('pointerdown', function () { pioneerInteractionEpoch += 1; }, true);
    document.addEventListener('keydown', function () { pioneerInteractionEpoch += 1; }, true);

    function afterPioneerAnswerMotion(answer, delay, action) {
        const box = chatBox();
        if (!box || !answer || !box.contains(answer)) return;
        const interaction = pioneerInteractionEpoch;
        const viewportY = window.scrollY;
        const transcriptY = box.scrollTop;
        window.setTimeout(function () {
            if (interaction !== pioneerInteractionEpoch || !box.contains(answer)
                || Math.abs(window.scrollY - viewportY) > 2
                || Math.abs(box.scrollTop - transcriptY) > 2) return;
            action();
        }, delay);
    }

    function positionAnswer(answerElement) {
        const box = chatBox();
        if (!box || !answerElement) return;
        if (typeof promoteLatestExchangeToTop === 'function') promoteLatestExchangeToTop(answerElement);
        if (!answerElement.classList || !answerElement.classList.contains('bot-message')) answerElement = box.querySelector('.bot-message') || answerElement;
        const questionElement = answerElement.previousElementSibling && answerElement.previousElementSibling.classList.contains('user-message')
            ? answerElement.previousElementSibling
            : null;
        const anchor = questionElement || answerElement;
        const boxRectBefore = box.getBoundingClientRect();
        const internalTop = Math.max(0, anchor.getBoundingClientRect().top - boxRectBefore.top + box.scrollTop - 12);
        // Keep the newest question at the top of the chat viewport so the
        // question and the beginning of its answer are visible together.
        box.scrollTo({ top: internalTop, behavior: 'auto' });
        const header = document.querySelector('.nav[data-focuschrist-header="standard"]');
        const headerHeight = header && getComputedStyle(header).position === 'fixed' ? header.getBoundingClientRect().bottom : 0;
        const safeTop = headerHeight + 18;
        const boxRect = box.getBoundingClientRect();
        if (boxRect.top < safeTop || boxRect.top > window.innerHeight * 0.72) {
            window.scrollTo({ top: Math.max(0, window.scrollY + boxRect.top - safeTop), behavior: 'auto' });
        }
        // Every completed answer leaves the next-question field clicked,
        // focused, and entirely visible with only the needed page adjustment.
        if (typeof focusPioneerInput === 'function') afterPioneerAnswerMotion(answerElement, 80, focusPioneerInput);
    }

    document.addEventListener('focuschrist:answer-ready', function (event) {
        afterPioneerAnswerMotion(event.target, 60, function () {
            const box = chatBox();
            if (box && event.target && event.target.classList && event.target.classList.contains('bot-message')) {
                const newerQuestion = Array.from(box.querySelectorAll('.user-message')).some(function (question) {
                    return Boolean(event.target.compareDocumentPosition(question) & 4);
                });
                if (newerQuestion) return;
                positionAnswer(event.target);
            }
        });
    });

    function pioneerRecordContext(choice) {
        const name = String(choice && choice.name || '').trim();
        return [
            'SELECTED PERSON FROM THE TELL MY STORY, TOO INDEX:',
            'Selected name: ' + name,
            'Retrieve this exact person’s complete entry from the server-owned Tell My Story, Too text, including continuation pages.',
            'Summarize that entry accurately without inventing details or reproducing long passages.',
            'Use official Church history records to corroborate identity and core chronology when available, while preserving attribution for family recollections and source traditions in the book.'
        ].join('\n');
    }

    function cleanLocalPioneerStory(choice) {
        if (window.FocusTellMyStory) return window.FocusTellMyStory.clean(choice);
        const name = String(choice && choice.name || '').trim();
        let story = String(choice && (choice.fullStory || choice.story) || '').trim();
        if (!name || !story) return '';
        const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const continuationHeader = new RegExp('^\\s*\\(' + escapedName + '\\s*-\\s*Page\\s+\\d+\\)\\s*$', 'gim');
        story = story
            .replace(/--- PAGE \d+ ---/g, '')
            .replace(/This biographical sketch comes from[\s\S]*?non-commercial purposes\./gi, '')
            .replace(continuationHeader, '')
            .replace(/^\s*\d+\s*$/gm, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
        return story ? 'From Tell My Story, Too:\n\n' + story : '';
    }

    function showLocalPioneerStory(choice, originalQuestion) {
        // r7: refuse a story that does not open with the selected person's own heading or that
        // has another person's entry joined into it (checked before anything is shown).
        if (window.FocusTellMyStory && !window.FocusTellMyStory.belongsTo(choice)) return null;
        const localStory = cleanLocalPioneerStory(choice);
        if (!localStory) return null;
        const selectedName = String(choice.name || '').trim();
        const question = originalQuestion && String(originalQuestion).trim()
            ? String(originalQuestion).trim() + ' — Selected: ' + selectedName
            : 'Selected: ' + selectedName;
        window.currentPioneerSelection = {
            name: selectedName,
            fullStory: String(choice.fullStory || choice.story || '')
        };
        document.documentElement.setAttribute('data-focuschrist-pioneer-answer-mode', 'reviewed-local-book-entry');
        const answer = window.addMessage(localStory, false, [{
            text: 'Tell My Story, Too — ' + selectedName,
            url: 'tell-my-story-too.txt'
        }]);
        rememberExchange(question, localStory.slice(0, 6000));
        setConversationMode(true);
        positionAnswer(answer);
        return answer;
    }

    async function answerSelectedPioneer(choice, originalQuestion, ownerRequestId) {
        if (!choice || !choice.name) return;
        const requestId = ownerRequestId || ++pioneerRequestSerial;
        window.storyChoices = null;
        const selectedName = String(choice.name).trim();
        window.addMessage('Selected: ' + selectedName, true);
        const localAnswer = showLocalPioneerStory(choice, originalQuestion);
        if (localAnswer) return;
        const loading = showLoading();
        try {
            const question = originalQuestion && String(originalQuestion).trim()
                ? String(originalQuestion).trim() + '\n\nSelected pioneer: ' + selectedName
                : 'Tell me about the Latter-day Saint pioneer ' + selectedName + '.';
            const response = await requestPioneerAI(question, pioneerRecordContext(choice));
            if (requestId !== pioneerRequestSerial) return;
            if (loading && loading.isConnected) loading.remove();
            rememberExchange(question, response.answer);
            const answer = window.addMessage(response.answer, false, response.sources || []);
            setConversationMode(true);
            positionAnswer(answer);
        } catch (error) {
            if (requestId !== pioneerRequestSerial) return;
            console.error('Selected pioneer research error:', error);
            if (loading && loading.isConnected) loading.remove();
            const answer = window.addMessage('I could not verify that pioneer record just now. Please try again or open the Church History Biographical Database.', false, [{
                text: 'Church History Biographical Database',
                url: 'https://history.churchofjesuschrist.org/chd/landing'
            }]);
            positionAnswer(answer);
        }
    }

    function renderPioneerChoices(match, originalQuestion) {
        const choices = Array.isArray(match && match.choices) ? match.choices : [];
        const answer = window.addMessage('I found more than one matching pioneer. Choose a person below so I use the correct record.', false);
        if (!answer || !choices.length) return answer;
        const group = document.createElement('div');
        group.className = 'pioneer-choice-list';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Choose a pioneer');
        choices.forEach(function (choice, index) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'pioneer-choice';
            button.textContent = String(choice.name || ('Pioneer ' + (index + 1)));
            button.addEventListener('click', function () {
                group.querySelectorAll('button').forEach(function (item) { item.disabled = true; });
                answerSelectedPioneer(choice, originalQuestion);
            });
            group.appendChild(button);
        });
        answer.appendChild(group);
        window.storyChoices = choices;
        return answer;
    }

    window.selectPioneerStory = function (index) {
        const choices = Array.isArray(window.storyChoices) ? window.storyChoices : [];
        const choice = choices[Number(index)];
        if (choice) answerSelectedPioneer(choice, '');
    };
    window.focusChristAnswerSelectedPioneer = answerSelectedPioneer;

    function controlPageReference(control, kind, mappedTopic) {
        if (!control) return kind + ': ' + mappedTopic;
        const date = control.querySelector('.timeline-date, .map-date');
        const title = control.querySelector('.timeline-title, .map-content h4, .map-content h3');
        const desc = control.querySelector('.timeline-desc, .map-content p');
        return [
            kind + ': ' + mappedTopic,
            date && date.textContent.trim() ? 'Displayed date: ' + date.textContent.trim() : '',
            title && title.textContent.trim() ? 'Displayed title: ' + title.textContent.trim() : '',
            desc && desc.textContent.trim() ? 'Displayed description: ' + desc.textContent.trim() : ''
        ].filter(Boolean).join('\n');
    }

    async function renderDisclosureAnswer(container, answer, sources) {
        const checked = window.focusChristVerifyScriptureAnswer
            ? await window.focusChristVerifyScriptureAnswer(answer, sources)
            : {ok:false,answer:'Scripture verification is temporarily unavailable. Please try again.'};
        answer = checked.answer;
        if (!checked.ok) sources = [];
        container.innerHTML = '';
        String(answer || '').split('\n').map(function (part) { return part.trim(); }).filter(Boolean).forEach(function (part) {
            const p = document.createElement('p');
            p.textContent = part;
            container.appendChild(p);
        });
        (Array.isArray(sources) ? sources : []).forEach(function (source) {
            let url;
            try { url = new URL(source.url); } catch (_error) { return; }
            if (url.protocol !== 'https:' || !(url.hostname === 'churchofjesuschrist.org' || url.hostname.endsWith('.churchofjesuschrist.org'))) return;
            const paragraph = document.createElement('p');
            const link = document.createElement('a');
            link.href = url.href;
            link.textContent = 'Read the source: ' + String(source.text || 'Official Church history');
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            paragraph.appendChild(link);
            container.appendChild(paragraph);
        });
        const collapse = document.createElement('button');
        collapse.type = 'button';
        collapse.className = 'pioneer-collapse-action';
        collapse.textContent = 'Collapse';
        collapse.addEventListener('click', function (event) {
            event.stopPropagation();
            container.style.display = 'none';
            const control = container.closest('[data-focus-expand]');
            if (control) {
                control.classList.remove('expanded');
                control.setAttribute('aria-expanded', 'false');
            }
        });
        container.appendChild(collapse);
        if (checked.ok && window.focusChristScriptureLibrary) window.focusChristScriptureLibrary.linkify(container);
        return checked;
    }

    async function researchDisclosure(control, aiResponse, mappedTopic, kind) {
        if (aiResponse.dataset.focuschristResearchState === 'pending') return;
        // Reviewed answer bank (step 1): a pinned bank entry for this
        // card serves locally; anything else continues to the existing
        // research path below, unchanged.
        if (window.FocusChristAnswerBankLane && typeof window.FocusChristAnswerBankLane.serveDisclosure === 'function'
            && window.FocusChristAnswerBankLane.serveDisclosure(control, aiResponse)) return;
        aiResponse.dataset.focuschristResearchState = 'pending';
        control.setAttribute('data-focuschrist-disclosure-mode', 'loading');
        aiResponse.setAttribute('aria-busy', 'true');
        aiResponse.innerHTML = '';
        const loadingText = document.createElement('p');
        loadingText.textContent = 'Researching this topic. The detailed answer will appear here.';
        aiResponse.appendChild(loadingText);
        try {
            const pageReference = controlPageReference(control, kind, mappedTopic);
            const heading = control.querySelector('.timeline-title, .map-content h4, .map-content h3');
            const subject = heading ? heading.textContent.trim() : mappedTopic;
            const query = 'Explain this Latter-day Saint pioneer history topic: ' + subject;
            const result = await requestPioneerAI(query, pageReference, control.getAttribute('data-topic'));
            if (result && result.localMiss) {
                await renderDisclosureAnswer(aiResponse, 'We don’t have a reviewed answer for this card yet. The historical sources linked on this page are the best next step.');
                aiResponse.dataset.focuschristResearchState = 'complete';
                control.setAttribute('data-focuschrist-disclosure-mode', 'local-miss');
                return;
            }
            if (!result || !result.sourceIntegrityPassed || !result.answer) {
                throw new Error('The detailed topic answer could not be verified');
            }
            const displayed = await renderDisclosureAnswer(aiResponse, result.answer, result.sources);
            if (!displayed.ok) throw new Error('Scripture verification rejected the topic answer');
            aiResponse.dataset.focuschristResearchState = 'complete';
            aiResponse.dataset.focuschristLoaded = 'verified-research';
            control.setAttribute('data-focuschrist-disclosure-mode', 'verified-research');
        } catch (error) {
            console.error('Pioneer disclosure error:', error);
            aiResponse.dataset.focuschristResearchState = 'error';
            control.setAttribute('data-focuschrist-disclosure-mode', 'research-unavailable');
            await renderDisclosureAnswer(aiResponse, 'A detailed answer could not be verified right now. You can try again or continue with the historical sources linked on this page.');
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'pioneer-collapse-action';
            retry.textContent = 'Try again';
            retry.addEventListener('click', function (event) {
                event.stopPropagation();
                return researchDisclosure(control, aiResponse, mappedTopic, kind);
            });
            aiResponse.appendChild(retry);
        } finally {
            aiResponse.setAttribute('aria-busy', 'false');
        }
    }

    async function runDisclosure(control, mappedTopic, kind) {
        const aiResponse = control ? control.querySelector('.ai-response') : null;
        if (!control || !aiResponse) return;

        document.querySelectorAll('[data-focus-expand].expanded').forEach(function (item) {
            if (item !== control) {
                item.classList.remove('expanded');
                item.setAttribute('aria-expanded', 'false');
                const response = item.querySelector('.ai-response');
                if (response) response.style.display = 'none';
            }
        });

        const isExpanding = !control.classList.contains('expanded');
        control.classList.toggle('expanded', isExpanding);
        control.setAttribute('aria-expanded', isExpanding ? 'true' : 'false');
        if (!isExpanding) {
            aiResponse.style.display = 'none';
            return;
        }

        aiResponse.style.display = 'block';
        // A collapse only hides the panel. Preserve its answer or pending request.
        if (aiResponse.dataset.focuschristResearchState) return;
        await researchDisclosure(control, aiResponse, mappedTopic, kind);
    }
    window.focusChristRunPioneerDisclosure = runDisclosure;

    function disclosureTopic(control) {
        const key = control ? String(control.getAttribute('data-topic') || '') : '';
        const mode = control ? String(control.getAttribute('data-focus-expand') || '') : '';
        if (mode === 'trail') {
            const mapped = typeof trailTopicMap !== 'undefined' && trailTopicMap[key] ? trailTopicMap[key] : key;
            return { mapped: mapped || 'Pioneer trail', kind: 'Trail' };
        }
        const mapped = typeof topicMap !== 'undefined' && topicMap[key] ? topicMap[key] : key;
        const isHandcart = /^(?:willie|martin)-/i.test(key);
        return { mapped: mapped || 'Pioneer journey', kind: isHandcart ? 'Willie & Martin Companies' : 'Journey' };
    }

    function ownDisclosureEvent(event) {
        if (!event || !event.target || typeof event.target.closest !== 'function') return;
        const control = event.target.closest('[data-focus-expand]');
        if (!control) return;
        if (event.target.closest('.ai-response')) return;
        if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        const topic = disclosureTopic(control);
        runDisclosure(control, topic.mapped, topic.kind);
    }

    function installDisclosureOwnership() {
        document.addEventListener('click', ownDisclosureEvent, true);
        document.addEventListener('keydown', ownDisclosureEvent, true);
        document.documentElement.setAttribute('data-focuschrist-pioneer-disclosure-controller', 'hardened');
    }

    window.expandTimelineItem = function (element, topic) {
        const mapped = typeof topicMap !== 'undefined' && topicMap[topic] ? topicMap[topic] : String(topic || 'Pioneer journey');
        const kind = /^(?:willie|martin)-/i.test(String(topic || '')) ? 'Willie & Martin Companies' : 'Journey';
        runDisclosure(element, mapped, kind);
    };

    window.expandTrailPoint = function (element, locationKey) {
        const mapped = typeof trailTopicMap !== 'undefined' && trailTopicMap[locationKey] ? trailTopicMap[locationKey] : String(locationKey || 'Pioneer trail');
        runDisclosure(element, mapped, 'Trail');
    };

    function approvedPioneerBankAnswer(question, exactRecordId) {
        const lane = window.FocusChristAnswerBankLane;
        if (!lane || typeof lane.answer !== 'function' || typeof lane.verifyPinnedServe !== 'function') return null;
        try {
            const hit = lane.answer({ question_text: question, profile: 'pioneers' });
            if (!hit || hit.status !== 'serve' || hit.mode !== 'focuschrist-answer-bank' ||
                hit.provenance !== 'reviewed-bank' || !hit.record_id ||
                !Array.isArray(hit.sources) || !hit.sources.length ||
                !lane.verifyPinnedServe(hit)) return null;
            if (exactRecordId && (hit.layer !== 'exact' || hit.record_id !== exactRecordId)) return null;
            if (hit.sources.some(function (item) {
                return !item || new URL(item.url, window.location.href).protocol !== 'https:' || safeSourceHref(item.url) === '#';
            })) return null;
            return {
                answer: hit.answer,
                sources: hit.sources.map(function (item) { return { label: item.text || 'Source', text: item.text || 'Source', url: item.url }; }),
                contextEntryId: hit.record_id,
                contextQuestion: hit.canonicalQuestion || question,
                bankRecordId: hit.record_id, bankLayer: hit.layer
            };
        } catch (_error) {
            return null;
        }
    }

    // Keep only suggestions whose reviewed answer passes the same scripture display check that
    // window.addMessage runs, so a tap never ends on the "could not confirm" notice.
    async function displayablePioneerOptions(options, wanted) {
        const verify = window.focusChristVerifyScriptureAnswer;
        const kept = [];
        for (const option of (options || [])) {
            if (kept.length >= wanted) break;
            if (!option || !option.served) continue;
            if (typeof verify === 'function') {
                let result = null;
                try { result = await verify(option.served.answer, option.served.sources || []); } catch (_e) { result = null; }
                if (!result || result.ok !== true) continue;
            }
            kept.push(option);
        }
        return kept;
    }

    async function appendPioneerFollowUpChips(message, served) {
        const lane = window.FocusChristAnswerBankLane;
        if (!message || !served || typeof served.bankRecordId !== 'string' || !served.bankRecordId ||
            !lane || typeof lane.followUpChips !== 'function' || message.querySelector('.pioneer-followup-options') ||
            message.hasAttribute('data-pioneer-followups-pending')) return;
        if (message.hasAttribute('data-scripture-pending')) {
            message.addEventListener('focuschrist:answer-ready', function () {
                appendPioneerFollowUpChips(message, served);
            }, { once: true });
            return;
        }
        // The display gate provides cited content only on a successful verification.
        if (!message.querySelector('.sources .source-link')) return;
        const related = lane.followUpChips(served.bankRecordId);
        if (!Array.isArray(related) || !related.length) return;
        // Reuse the Pioneer fallback's source-display preflight. A pinned target must also be
        // displayable under the existing scripture verifier, or it is not offered.
        const candidates = [];
        related.forEach(function (chip) {
            if (!chip || typeof chip.question !== 'string' || !chip.question ||
                typeof chip.record_id !== 'string' || !chip.record_id) return;
            const verified = approvedPioneerBankAnswer(chip.question, chip.record_id);
            if (verified) candidates.push({ question: chip.question, recordId: chip.record_id, served: verified });
        });
        if (!candidates.length || typeof window.focusChristVerifyScriptureAnswer !== 'function') return;
        message.setAttribute('data-pioneer-followups-pending', 'true');
        let options;
        try { options = await displayablePioneerOptions(candidates, 5); }
        catch (_error) { return; }
        finally { message.removeAttribute('data-pioneer-followups-pending'); }
        if (!message.isConnected || !message.querySelector('.sources .source-link') || message.querySelector('.pioneer-followup-options')) return;
        const group = document.createElement('div');
        group.className = 'pioneer-choice-list pioneer-followup-options';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Follow-up questions');
        group.setAttribute('data-followup-for', served.bankRecordId);
        options.forEach(function (chip) {
            const choice = document.createElement('button');
            choice.type = 'button';
            choice.className = 'pioneer-choice pioneer-followup-button';
            choice.textContent = chip.question;
            choice.setAttribute('data-followup-target', chip.recordId);
            choice.addEventListener('click', function () {
                const input = userInput();
                const button = sendButton();
                if (!input || !button || input.disabled || button.disabled) return;
                // Submit the reviewed canonical question through the existing safety, pin, and display checks.
                input.value = chip.question;
                window.sendMessage(chip.recordId);
            });
            group.appendChild(choice);
        });
        if (!group.children.length) return;
        const heading = document.createElement('div');
        heading.className = 'sources-title pioneer-followup-title';
        heading.textContent = 'Additional questions';
        message.appendChild(heading);
        message.appendChild(group);
    }

    function appendPioneerFriendlyOptions(message, options) {
        // Friendly fallback, build p2 (Dec 15 2026): label plus tappable reviewed pioneer questions.
        // Each button is bound to one reviewed record ID. Tapping it opens exactly that record
        // through the page's own reviewed-bank check; it never re-matches the label text.
        const heading = document.createElement('div');
        heading.className = 'sources-title pioneer-friendly-options-title';
        heading.textContent = 'Questions you might like';
        const list = document.createElement('div');
        list.className = 'pioneer-choice-list pioneer-friendly-options';
        list.setAttribute('role', 'group');
        list.setAttribute('aria-label', 'Questions you might like');
        options.slice(0, 3).forEach(function (option) {
            if (!option || !option.question || !option.recordId || !option.served || option.served.bankRecordId !== option.recordId) return;
            const choice = document.createElement('button');
            choice.type = 'button';
            choice.className = 'pioneer-choice';
            choice.textContent = option.label || option.question;
            choice.setAttribute('data-record-id', option.recordId);
            choice.addEventListener('click', function () {
                const input = userInput();
                const button = sendButton();
                if (!input || (button && button.disabled) || input.disabled) return;
                const fresh = approvedPioneerBankAnswer(option.question, option.recordId);
                const served = fresh && fresh.bankRecordId === option.recordId ? fresh : option.served;
                ++pioneerRequestSerial;
                const box = chatBox();
                if (box && typeof box.removeAttribute === 'function') box.removeAttribute('data-focuschrist-latest-first');
                window.addMessage(option.question, true);
                const answer = window.addMessage(served.answer, false, served.sources || []);
                if (answer) answer.dataset.focuschristReviewedBankRecord = option.recordId;
                appendPioneerFollowUpChips(answer, served);
                rememberExchange(option.question, served.answer, served);
                setConversationMode(true);
                positionAnswer(answer);
            });
            list.appendChild(choice);
        });
        if (list.children.length) {
            message.appendChild(heading);
            message.appendChild(list);
        }
    }

    window.sendMessage = async function (expectedFollowUpRecordId) {
        const input = userInput();
        const button = sendButton();
        if (!input || !button) return;
        const question = input.value.trim();
        if (!question) return;
        const safety = window.focusChristQuestionSafety && typeof window.focusChristQuestionSafety.evaluate === 'function'
            ? window.focusChristQuestionSafety.evaluate(question)
            : { allowed: !(typeof window.containsInappropriate === 'function' && window.containsInappropriate(question)), response: '' };
        if (!safety.allowed) {
            input.value = '';
            const answer = window.addMessage(safety.response || 'Please rephrase the question respectfully.', false);
            setConversationMode(true);
            positionAnswer(answer);
            try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
            return;
        }
        const requestId = ++pioneerRequestSerial;

        removeWelcome();
        const box = chatBox();
        if (box && typeof box.removeAttribute === 'function') box.removeAttribute('data-focuschrist-latest-first');
        window.addMessage(question, true);
        input.value = '';
        button.disabled = true;
        input.disabled = true;
        let loading = null;

        try {
            const contextResolution = resolvePioneerContext(question);
            // Give this reviewed exact question precedence over the broad Handcart topic.
            const handcartGearExact = /^how did (?:the handcart pioneers protect their hands and feet|handcart pioneers keep their hands from blistering)[?!.]*$/i.test(question.replace(/\s+/g, ' '))
                ? approvedPioneerBankAnswer(question, 'ask-how-did-the-handcart-pioneers-protect-their-hands-and-feet') : null;
            const crossPageRecords = ['ask-what-is-tithing', 'ask-what-is-sunday-school', 'ask-what-is-the-sacrament', 'ask-what-is-a-pioneer-trek-for-youth'];
            const crossPageCandidate = approvedPioneerBankAnswer(question);
            const crossPageExact = crossPageCandidate && crossPageCandidate.bankLayer === 'exact' && crossPageRecords.indexOf(crossPageCandidate.bankRecordId) !== -1
                ? crossPageCandidate : null;
            const exactFollowUp = typeof expectedFollowUpRecordId === 'string' && expectedFollowUpRecordId
                ? approvedPioneerBankAnswer(question, expectedFollowUpRecordId) : null;
            if (typeof expectedFollowUpRecordId === 'string' && expectedFollowUpRecordId && !exactFollowUp) {
                const unavailable = window.addMessage('That reviewed follow-up is not available in this study right now. Please try another pioneer question.', false);
                setConversationMode(true);
                positionAnswer(unavailable);
                return;
            }
            const exactReviewed = crossPageCandidate && crossPageCandidate.bankLayer === 'exact' ? crossPageCandidate : null;
            if (!exactFollowUp && !exactReviewed && ambiguousWillieSweetwaterLocation(question)) {
                const crossingQuestions = [
                    ['What was the Sixth Crossing of the Sweetwater?', 'ask-what-was-the-sixth-crossing-of-the-sweetwater'],
                    ['What was Three Crossings on the Sweetwater River?', 'ask-what-was-three-crossings-on-the-sweetwater-river'],
                    ['What happened at the Sweetwater River crossings?', 'ask-what-happened-at-the-sweetwater-river-crossings']
                ];
                const candidates = crossingQuestions.map(function (entry) {
                    return { question: entry[0], recordId: entry[1], served: approvedPioneerBankAnswer(entry[0], entry[1]) };
                }).filter(function (entry) { return entry.served; });
                const choices = await displayablePioneerOptions(candidates, 3);
                if (requestId !== pioneerRequestSerial) return;
                const clarification = choices.length
                    ? 'The Willie handcart company encountered more than one crossing of the Sweetwater River. Which crossing would you like to study?'
                    : 'I don’t have a confirmed location for that specific crossing. Please ask about a named Sweetwater crossing.';
                const response = window.addMessage(clarification, false);
                if (response && choices.length) appendPioneerFriendlyOptions(response, choices);
                rememberExchange(question, clarification, null);
                setConversationMode(true);
                positionAnswer(response);
                return;
            }
            let reviewed = exactFollowUp || handcartGearExact || crossPageExact || reviewedPioneerFamilyQuestion(question) ||
                exactReviewed || directPioneerQuestion(question) || reviewedPioneerKnowledge(question, contextResolution) || crossPageCandidate;
            // A context-resolved follow-up must not replay the record the visitor just read
            // unless it actually addresses the follow-up's own words.
            if (reviewed && contextResolution && contextResolution.resolved === true && window.FocusAskRouter
                && typeof window.FocusAskRouter.servesFollowup === 'function') {
                const priorTopic = window.FocusAskRouter.lastVerifiedTopic(recentHistory());
                const reviewedId = reviewed.bankRecordId || reviewed.id || reviewed.contextEntryId;
                const lastAssistant = recentHistory().filter(function (item) { return item.role === 'assistant'; }).pop();
                const replaysPrevious = !!(lastAssistant && String(lastAssistant.content || '').slice(0, 200) === String(reviewed.answer || '').slice(0, 200));
                if (((priorTopic && reviewedId && reviewedId === priorTopic.entryId) || replaysPrevious)
                    && !window.FocusAskRouter.servesFollowup(question, reviewed, true)) reviewed = null;
            }
            if (reviewed) {
                const answer = window.addMessage(reviewed.answer, false, reviewed.sources || []);
                if (answer && reviewed.bankRecordId) answer.dataset.focuschristReviewedBankRecord = reviewed.bankRecordId;
                appendPioneerFollowUpChips(answer, reviewed);
                rememberExchange(question, reviewed.answer, reviewed);
                setConversationMode(true);
                positionAnswer(answer);
                return;
            }

            const pioneerRouter = window.FocusAskRouter;
            if (!pioneerRouter || !pioneerRouter.aiEnabled()) {
                let local = null;
                if (pioneerRouter && (pioneerRouter.isElliptical(question) || contextResolution.genericContext === true)) {
                    const topic = pioneerRouter.lastVerifiedTopic(recentHistory());
                    if (topic) {
                        const rewritten = pioneerRouter.rewriteWithTopic(question, topic.question);
                        const hit = rewritten ? (approvedPioneerBankAnswer(rewritten) || reviewedPioneerKnowledge(rewritten, { query: rewritten, resolved: false, entryId: null })) : null;
                        if (hit && pioneerRouter.servesFollowup(question, hit, (hit.bankRecordId || hit.id) === topic.entryId)) local = hit;
                    }
                    if (!local) local = pioneerRouter.clarifyFollowup(topic);
                }
                if (!local && pioneerRouter && typeof pioneerRouter.normalizeQuery === 'function') {
                    const fixedPioneer = pioneerRouter.normalizeQuery(question);
                    if (fixedPioneer && fixedPioneer.toLowerCase() !== question.toLowerCase()) {
                        local = approvedPioneerBankAnswer(fixedPioneer) || reviewedPioneerKnowledge(fixedPioneer, { query: fixedPioneer, resolved: false, entryId: null });
                    }
                }
                if (!local && pioneerRouter && typeof pioneerRouter.subjectCandidates === 'function') {
                    const pioneerSubject = pioneerRouter.subjectCandidates(pioneerRouter.normalizeQuery(question) || question);
                    if (pioneerSubject && pioneerSubject.exact) local = approvedPioneerBankAnswer(pioneerSubject.exact);
                }
                if (!local) {
                    local = pioneerRouter ? await pioneerRouter.missResponse(question, { page: 'pioneers' })
                        : { answer: 'Thank you for asking. I don’t have a reviewed answer for that yet.', sources: [] };
                }
                // Friendlier fallback (copy candidate): only for a plain typed-question miss
                // from the local router, never for follow-up clarifications or served records.
                const pioneerFriendlyApi = window.FocusChristPioneerFriendlyFallback;
                if (pioneerFriendlyApi && local && local.localMiss === true && !local.bankRecordId && !local.clarification
                    && !local.safety && !local.greeting && !local.followupClarification
                    && /^Thank you for asking\./.test(String(local.answer || '')) && pioneerFriendlyApi.eligible(question)) {
                    let friendlyOptions = null;
                    try {
                        friendlyOptions = pioneerFriendlyApi.optionsFor(question, function (q, id) { return approvedPioneerBankAnswer(q, id); }, 8);
                        if (friendlyOptions) friendlyOptions = Object.assign({}, friendlyOptions, { options: await displayablePioneerOptions(friendlyOptions.options, 3) });
                    } catch (_e) { friendlyOptions = null; }
                    if (friendlyOptions && friendlyOptions.options && friendlyOptions.options.length >= 2) {
                        local = Object.assign({}, local, { answer: pioneerFriendlyApi.text, sources: [], clarification: true,
                            clarificationOptions: friendlyOptions.options, friendlyFallback: true, friendlyKind: friendlyOptions.kind });
                    }
                }
                const localAnswer = window.addMessage(local.answer, false, local.sources || []);
                if (localAnswer && local.bankRecordId) localAnswer.dataset.focuschristReviewedBankRecord = local.bankRecordId;
                appendPioneerFollowUpChips(localAnswer, local);
                if (localAnswer && local.friendlyFallback && local.clarification && Array.isArray(local.clarificationOptions) && local.clarificationOptions.length) {
                    appendPioneerFriendlyOptions(localAnswer, local.clarificationOptions);
                }
                rememberExchange(question, local.answer, (local.bankRecordId || local.id) ? { contextEntryId: local.bankRecordId || local.id, contextQuestion: local.contextQuestion || question } : null);
                setConversationMode(true);
                positionAnswer(localAnswer);
                return;
            }

            loading = showLoading();

            // Tell My Story, Too is an explicit optional experience. Do not run
            // its loose name matcher for ordinary Pioneer questions: a generic
            // question such as "Who was Joseph Smith?" can otherwise resolve to
            // an unrelated similarly named biography before the normal Pioneer
            // answer path has a chance to respond.
            const response = await requestPioneerAI(contextResolution.query || question, '');
            if (requestId !== pioneerRequestSerial) return;
            if (loading && loading.isConnected) loading.remove();
            rememberExchange(question, response.answer, contextResolution);
            const answer = window.addMessage(response.answer, false, response.sources || []);
            setConversationMode(true);
            positionAnswer(answer);
        } catch (error) {
            if (requestId !== pioneerRequestSerial) return;
            console.error('Pioneer conversation error:', error);
            if (loading && loading.isConnected) loading.remove();
            const answer = window.addMessage('I could not complete that pioneer-history answer just now. Please try again or continue with the verified Church history resources.', false);
            setConversationMode(true);
            positionAnswer(answer);
        } finally {
            if (requestId !== pioneerRequestSerial) return;
            button.disabled = false;
            input.disabled = false;
            try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
        }
    };

    window.askTellMyStory = async function () {
        const text = typeof loadTellMyStory === 'function' ? await loadTellMyStory() : '';
        if (!text) {
            window.addMessage('I could not load the pioneer index just now. Please try again.', false);
            return;
        }
        // r7: parser lives in tell-my-story-lib.js (joins split names such as
        // "ELIZABETH SIMPSON HAIGH" + "BRADSHAW", skips section headers like "WILLIE COMPANY").
        const candidates = window.FocusTellMyStory ? window.FocusTellMyStory.parse(text) : [];
        if (!candidates.length) {
            window.addMessage('I could not identify a pioneer record in the index just now.', false);
            return;
        }
        const selected = candidates[Math.floor(Math.random() * candidates.length)];
        await answerSelectedPioneer(selected, 'Tell me one verified pioneer story.');
    };

    window.askTopic = async function (topic) {
        const box = chatBox();
        if (!box) return;
        const requestId = ++pioneerRequestSerial;
        box.innerHTML = '';
        window.addMessage(topic, true);
        const pinnedTopic = approvedPioneerBankAnswer(topic);
        const reviewed = (pinnedTopic && pinnedTopic.bankLayer === 'exact' ? pinnedTopic : null) || reviewedTopicAnswer(topic) || reviewedPioneerKnowledge(topic);
        if (reviewed) {
            const answer = window.addMessage(reviewed.answer, false, reviewed.sources || []);
            if (answer && reviewed.bankRecordId) answer.dataset.focuschristReviewedBankRecord = reviewed.bankRecordId;
            appendPioneerFollowUpChips(answer, reviewed);
            rememberExchange(topic, reviewed.answer, reviewed);
            setConversationMode(true);
            positionAnswer(answer);
            return;
        }
        const loading = showLoading();
        try {
            const query = 'Latter-day Saint pioneer history - Pioneer Topic: ' + topic;
            const response = await requestPioneerAI(query, 'Pioneer Topic button selected: ' + topic);
            if (requestId !== pioneerRequestSerial) return;
            if (loading && loading.isConnected) loading.remove();
            rememberExchange(topic, response.answer);
            const answer = window.addMessage(response.answer, false, response.sources || []);
            setConversationMode(true);
            positionAnswer(answer);
        } catch (error) {
            if (requestId !== pioneerRequestSerial) return;
            console.error('Pioneer topic error:', error);
            if (loading && loading.isConnected) loading.remove();
            window.addMessage('I could not complete that pioneer-history topic just now. Please try again.', false);
        }
    };

    window.clearChat = function () {
        pioneerRequestSerial += 1;
        if (typeof conversationHistory !== 'undefined' && Array.isArray(conversationHistory)) conversationHistory.length = 0;
        try { sessionStorage.removeItem('focuschrist_history'); } catch (_error) {}
        const box = chatBox();
        if (box) {
            box.innerHTML = '';
            const welcome = document.createElement('div');
            welcome.className = 'welcome';
            const h3 = document.createElement('h3');
            h3.textContent = 'What would you like to understand?';
            const p = document.createElement('p');
            p.textContent = 'Ask about pioneer lives, journeys, and faith. Follow historical sources and related focusChrist studies beneath each answer.';
            welcome.appendChild(h3);
            welcome.appendChild(p);
            box.appendChild(welcome);
        }
        const input = userInput();
        const button = sendButton();
        if (input) {
            input.value = '';
            input.disabled = false;
        }
        if (button) {
            button.disabled = false;
            button.textContent = 'Ask';
        }
        setConversationMode(false);
        if (input) {
            try { input.focus({ preventScroll: true }); } catch (_error) { input.focus(); }
        }
    };

    installDisclosureOwnership();

    document.addEventListener('DOMContentLoaded', function () {
        const inputArea = document.querySelector('.qa-container .input-area');
        if (inputArea && !document.getElementById('pioneerComposerLabel')) {
            const label = document.createElement('div');
            label.id = 'pioneerComposerLabel';
            label.className = 'pioneer-composer-label';
            label.textContent = 'Ask a pioneer question';
            inputArea.parentNode.insertBefore(label, inputArea);
        }
        const box = chatBox();
        if (box) {
            box.setAttribute('aria-live', 'polite');
            box.setAttribute('aria-label', 'Pioneer study conversation');
        }
        document.querySelectorAll('.category-btn').forEach(function (link) {
            link.addEventListener('click', function (event) { event.preventDefault(); });
        });
        initTopPioneerAskEntry();
        const warmTellMyStory = function () {
            if (typeof loadTellMyStory === 'function') loadTellMyStory();
        };
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(warmTellMyStory);
        else window.setTimeout(warmTellMyStory, 250);
        setConversationMode(false);
        document.documentElement.setAttribute('data-focuschrist-pioneer-policy', PIONEER_POLICY_VERSION);
    });
})();
