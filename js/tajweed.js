// The Tajweed guide (#/tajweed[/rule]): every rule of tajweed as a card, in the reader's languages (English, Urdu,
// Hindi: up to two, like the meanings), each with real words from the muṣḥaf. Cards whose rule has a colour in
// Read in Mushaf say which colour; the colour key at the top links each colour to its rules.
import { esc, state, store, LANG_NAME, pickLang } from "./app.js";
import { RULES, page, pageOf, wordHTML } from "./mushaf.js";

const $ = (s, el = document) => el.querySelector(s);
const L = ["en", "ur", "hi"];

// [section id, {en, ur, hi}]
const SECTIONS = [
  ["nun", { en: "Nūn sākin and tanwīn", ur: "نون ساکن اور تنوین", hi: "नून साकिन और तनवीन" }],
  ["mim", { en: "Mīm sākin", ur: "میم ساکن", hi: "मीम साकिन" }],
  ["gq", { en: "Ghunna and qalqala", ur: "غنہ اور قلقلہ", hi: "ग़ुन्ना और क़लक़ला" }],
  ["madd", { en: "Madd: how long to stretch", ur: "مد: کتنا کھینچیں", hi: "मद्द: कितना खींचें" }],
  ["more", { en: "Letters and joining", ur: "حروف اور ملا کر پڑھنا", hi: "हुरूफ़ और मिला कर पढ़ना" }],
  ["waqf", { en: "Stopping signs (not coloured)", ur: "رموزِ اوقاف (رنگ کے بغیر)", hi: "वक़्फ़ की निशानियाँ (बिना रंग)" }],
];
// labels under an example
const LAB = {
  g: { en: "with ghunna", ur: "غنہ کے ساتھ", hi: "ग़ुन्ना के साथ" },
  ng: { en: "no ghunna", ur: "غنہ کے بغیر", hi: "बिना ग़ुन्ना" },
  heavy: { en: "heavy", ur: "پُر", hi: "पुर (भारी)" },
  light: { en: "light", ur: "باریک", hi: "बारीक (हल्का)" },
  sun: { en: "sun letter", ur: "حرفِ شمسی", hi: "शम्सी हर्फ़" },
  moon: { en: "moon letter", ur: "حرفِ قمری", hi: "क़मरी हर्फ़" },
  sughra: { en: "ṣughrā: 2 counts", ur: "صغریٰ: 2 حرکت", hi: "सुग़रा: 2 हरकत" },
  kubra: { en: "kubrā: 4–5 counts", ur: "کبریٰ: 4–5 حرکت", hi: "कुबरा: 4–5 हरकत" },
  start: { en: "read when you start here", ur: "یہاں سے شروع کریں تو پڑھیں", hi: "यहाँ से शुरू करें तो पढ़ें" },
  joined: { en: "silent when joined", ur: "ملا کر پڑھیں تو خاموش", hi: "मिला कर पढ़ें तो ख़ामोश" },
  same: { en: "same place", ur: "متجانسین", hi: "मुतजानिसैन" },
  close: { en: "close places", ur: "متقاربین", hi: "मुतक़ारिबैन" },
};

// Each card: [id, section, colour ("" = none), names {en, ur, hi}, how to read {en, ur, hi}, examples]
// An example: "s:a:w s:a:w" (the words, from the muṣḥaf) and an optional label key.
// id gh, iq and qa match the colour codes, so a colour chip in the Mushaf opens its card.
const CARDS = [
  ["izh", "nun", "", { en: "Iẓhār", ur: "اظہار", hi: "इज़हार" }, {
    en: "Before the six throat letters ء ه ع ح غ خ, read the ن sākin or tanwīn clearly, with no ghunna, and go straight on to the next letter.",
    ur: "حلق کے چھ حروف ء ه ع ح غ خ سے پہلے نون ساکن یا تنوین کو صاف پڑھیں، غنہ کے بغیر، اور سیدھا اگلے حرف پر جائیں۔",
    hi: "हल्क़ (गले) के छह हुरूफ़ ء ه ع ح غ خ से पहले नून साकिन या तनवीन को साफ़ पढ़ें, बिना ग़ुन्ना, और सीधे अगले हर्फ़ पर जाएँ।",
  }, [["106:4:6 106:4:7"], ["101:11:1 101:11:2"]]],
  ["idg", "nun", "id", { en: "Idghām with ghunna", ur: "ادغام با غنہ", hi: "इदग़ाम बा-ग़ुन्ना" }, {
    en: "Before ي ن م و the ن sākin or tanwīn merges into the next letter, which is read doubled, and the nasal ghunna is held for two counts. Inside one word (دُنۡيَا، صِنۡوَانٌ) the ن is read clearly instead.",
    ur: "ي ن م و سے پہلے نون ساکن یا تنوین اگلے حرف میں مل جاتا ہے، وہ حرف مشدد پڑھا جاتا ہے اور دو حرکت غنہ ہوتا ہے۔ ایک ہی لفظ کے اندر (دُنۡيَا، صِنۡوَانٌ) نون صاف پڑھا جاتا ہے۔",
    hi: "ي ن م و से पहले नून साकिन या तनवीन अगले हर्फ़ में मिल जाता है, वह हर्फ़ शद्दा के साथ पढ़ा जाता है और दो हरकत ग़ुन्ना होता है। एक ही लफ़्ज़ के अंदर (دُنۡيَا، صِنۡوَانٌ) नून साफ़ पढ़ा जाता है।",
  }, [["99:7:1 99:7:2", "g"], ["106:4:4 106:4:5", "g"]]],
  ["idw", "nun", "id", { en: "Idghām without ghunna", ur: "ادغام بلا غنہ", hi: "इदग़ाम बिला-ग़ुन्ना" }, {
    en: "Before ل and ر the ن sākin or tanwīn merges fully into the next letter, which is read doubled, with no ghunna. Together with ي ن م و these six letters are remembered as يَرۡمَلُوۡنَ.",
    ur: "ل اور ر سے پہلے نون ساکن یا تنوین پوری طرح اگلے حرف میں مل جاتا ہے، وہ حرف مشدد پڑھا جاتا ہے اور غنہ نہیں ہوتا۔ ي ن م و کے ساتھ یہ چھ حروف يَرۡمَلُوۡنَ سے یاد کیے جاتے ہیں۔",
    hi: "ل और र (ر) से पहले नून साकिन या तनवीन पूरी तरह अगले हर्फ़ में मिल जाता है, वह हर्फ़ शद्दा के साथ पढ़ा जाता है और ग़ुन्ना नहीं होता। ي ن م و के साथ ये छह हुरूफ़ يَرۡمَلُوۡنَ से याद किए जाते हैं।",
  }, [["2:5:4 2:5:5", "ng"], ["112:4:2 112:4:3", "ng"]]],
  ["iq", "nun", "iq", { en: "Iqlāb", ur: "اقلاب", hi: "इक़लाब" }, {
    en: "Before ب the ن sākin or tanwīn turns into a م sound, held with ghunna for two counts. The muṣḥaf shows a small م above it.",
    ur: "ب سے پہلے نون ساکن یا تنوین م کی آواز بن جاتا ہے، دو حرکت غنہ کے ساتھ۔ مصحف میں اس پر چھوٹا سا م لکھا ہوتا ہے۔",
    hi: "ب से पहले नून साकिन या तनवीन م (मीम) की आवाज़ बन जाता है, दो हरकत ग़ुन्ना के साथ। मुसहफ़ में उस पर छोटा सा م लिखा होता है।",
  }, [["2:27:5 2:27:6"], ["2:10:9 2:10:10"]]],
  ["ikh", "nun", "ik", { en: "Ikhfāʾ", ur: "اخفاء", hi: "इख़्फ़ा" }, {
    en: "Before the other 15 letters ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك, don't say the ن sākin or tanwīn clearly. Hide it in a light nasal sound for two counts, with the tongue already moving to the next letter.",
    ur: "باقی پندرہ حروف ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك سے پہلے نون ساکن یا تنوین صاف نہ پڑھیں۔ اسے دو حرکت ناک کی ہلکی آواز (غنہ) میں چھپائیں، اور زبان اگلے حرف کی طرف جا رہی ہو۔",
    hi: "बाक़ी पंद्रह हुरूफ़ ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك से पहले नून साकिन या तनवीन साफ़ न पढ़ें। उसे दो हरकत नाक की हल्की आवाज़ (ग़ुन्ना) में छुपाएँ, और ज़बान अगले हर्फ़ की तरफ़ जा रही हो।",
  }, [["2:4:7"], ["113:3:1 113:3:2"]]],

  ["iks", "mim", "ik", { en: "Ikhfāʾ shafawī", ur: "اخفاء شفوی", hi: "इख़्फ़ा-ए-शफ़वी" }, {
    en: "مۡ before ب: let the lips close lightly without pressing, and hold a ghunna for two counts before the ب.",
    ur: "میم ساکن کے بعد ب ہو تو ہونٹ ہلکے سے ملائیں، دبائیں نہیں، اور ب سے پہلے دو حرکت غنہ کریں۔",
    hi: "मीम साकिन के बाद ب हो तो होंठ हल्के से मिलाएँ, दबाएँ नहीं, और ب से पहले दो हरकत ग़ुन्ना करें।",
  }, [["105:4:1 105:4:2"], ["100:11:2 100:11:3"]]],
  ["ids", "mim", "id", { en: "Idghām shafawī", ur: "ادغام شفوی", hi: "इदग़ाम-ए-शफ़वी" }, {
    en: "مۡ before another م: the two join into one doubled مّ, held with ghunna for two counts.",
    ur: "میم ساکن کے بعد دوسرا م ہو تو دونوں مل کر ایک مشدد مّ بن جاتے ہیں، دو حرکت غنہ کے ساتھ۔",
    hi: "मीम साकिन के बाद दूसरा م हो तो दोनों मिल कर एक शद्दा वाला مّ बन जाते हैं, दो हरकत ग़ुन्ना के साथ।",
  }, [["106:4:2 106:4:3"], ["2:10:2 2:10:3"]]],
  ["izs", "mim", "", { en: "Iẓhār shafawī", ur: "اظہار شفوی", hi: "इज़हार-ए-शफ़वी" }, {
    en: "مۡ before any other letter: close the lips and say the م clearly, with no ghunna. Take special care before و and ف, which are also said with the lips.",
    ur: "میم ساکن کے بعد باقی کوئی بھی حرف ہو تو م صاف پڑھیں، غنہ کے بغیر۔ و اور ف سے پہلے خاص خیال رکھیں، کیونکہ وہ بھی ہونٹوں سے ادا ہوتے ہیں۔",
    hi: "मीम साकिन के बाद बाक़ी कोई भी हर्फ़ हो तो م साफ़ पढ़ें, बिना ग़ुन्ना। و और ف से पहले ख़ास ख़याल रखें, क्योंकि वे भी होंठों से अदा होते हैं।",
  }, [["1:7:4 1:7:5"], ["105:1:1 105:1:2"]]],

  ["gh", "gq", "gh", { en: "Ghunna", ur: "غنہ", hi: "ग़ुन्ना" }, {
    en: "Whenever ن or م has a shadda (نّ مّ), hold a nasal sound, through the nose, for two counts.",
    ur: "جب بھی ن یا م پر شد ہو (نّ مّ) تو ناک سے دو حرکت غنہ کریں۔",
    hi: "जब भी ن या م पर शद्दा हो (نّ مّ) तो नाक से दो हरकत ग़ुन्ना करें।",
  }, [["2:6:1"], ["114:5:5"]]],
  ["qa", "gq", "qa", { en: "Qalqala", ur: "قلقلہ", hi: "क़लक़ला" }, {
    en: "The five letters ق ط ب ج د (قُطۡبُ جَدٍّ) bounce with a small echo when they have a sukūn. The echo is light inside a word and strongest when you stop on the letter at the end of an āyah.",
    ur: "پانچ حروف ق ط ب ج د (قُطۡبُ جَدٍّ) پر سکون ہو تو آواز ہلکی سی اچھلتی ہے۔ لفظ کے اندر ہلکا، اور آیت کے آخر میں اس حرف پر رکیں تو سب سے زیادہ۔",
    hi: "पाँच हुरूफ़ ق ط ب ج د (قُطۡبُ جَدٍّ) पर सुकून हो तो आवाज़ हल्की सी उछलती है। लफ़्ज़ के अंदर हल्का, और आयत के आख़िर में उस हर्फ़ पर रुकें तो सबसे ज़्यादा।",
  }, [["112:2:2"], ["106:4:2"]]],

  ["mt", "madd", "", { en: "Madd ṭabīʿī (natural)", ur: "مدِ طبعی", hi: "मद्द-ए-तबई" }, {
    en: "A long vowel with nothing after it that makes it longer: ا after a fatḥa, و after a ḍamma, ي after a kasra, and the small standing alif. Stretch it for two counts. It has no colour.",
    ur: "زبر کے بعد ا، پیش کے بعد و، زیر کے بعد ي، اور کھڑا زبر، جب اس کے بعد ہمزہ یا سکون نہ ہو۔ دو حرکت کھینچیں۔ اس کا کوئی رنگ نہیں۔",
    hi: "ज़बर के बाद ا, पेश के बाद و, ज़ेर के बाद ي, और खड़ा ज़बर, जब उसके बाद हमज़ा या सुकून न हो। दो हरकत खींचें। इसका कोई रंग नहीं।",
  }, [["1:4:1"], ["1:7:1"]]],
  ["mmut", "madd", "", { en: "Madd wājib muttaṣil", ur: "مدِ واجب متصل", hi: "मद्द-ए-वाजिब मुत्तसिल" }, {
    en: "A long vowel followed by a hamza in the same word. Stretch it for four or five counts. The Indo-Pak muṣḥaf marks it with the wavy madd sign (~) above the letter, not a colour.",
    ur: "حرفِ مد کے بعد اسی لفظ میں ہمزہ ہو۔ چار یا پانچ حرکت کھینچیں۔ انڈو پاک مصحف میں اس پر مد کا لہر والا نشان (~) ہوتا ہے، رنگ نہیں۔",
    hi: "हर्फ़-ए-मद्द के बाद उसी लफ़्ज़ में हमज़ा हो। चार या पाँच हरकत खींचें। इंडो-पाक मुसहफ़ में उस पर मद्द का लहर वाला निशान (~) होता है, रंग नहीं।",
  }, [["110:1:2"], ["2:13:12"]]],
  ["mmun", "madd", "", { en: "Madd jāʾiz munfaṣil", ur: "مدِ جائز منفصل", hi: "मद्द-ए-जाइज़ मुनफ़सिल" }, {
    en: "A long vowel at the end of a word, with a hamza at the start of the next word. Stretch it for two, four or five counts, the same length each time in one recitation. It too carries the wavy sign (~), not a colour.",
    ur: "لفظ کے آخر میں حرفِ مد اور اگلے لفظ کے شروع میں ہمزہ۔ دو، چار یا پانچ حرکت کھینچیں، ایک تلاوت میں ہر جگہ ایک جیسا۔ اس پر بھی لہر والا نشان (~) ہوتا ہے، رنگ نہیں۔",
    hi: "लफ़्ज़ के आख़िर में हर्फ़-ए-मद्द और अगले लफ़्ज़ के शुरू में हमज़ा। दो, चार या पाँच हरकत खींचें, एक तिलावत में हर जगह एक जैसा। इस पर भी लहर वाला निशान (~) होता है, रंग नहीं।",
  }, [["97:1:1 97:1:2"], ["2:4:3 2:4:4"]]],
  ["ml", "madd", "md", { en: "Madd lāzim", ur: "مدِ لازم", hi: "मद्द-ए-लाज़िम" }, {
    en: "A long vowel followed by a sukūn or shadda that is always there, whether you stop or not. Stretch it for six counts. It comes in words like الضَّآلِّيۡنَ and in the opening letters of some sūrahs, like الٓمّٓ.",
    ur: "حرفِ مد کے بعد ایسا سکون یا شد ہو جو ہمیشہ رہتا ہے، رکیں یا نہ رکیں۔ چھ حرکت کھینچیں۔ یہ الضَّآلِّيۡنَ جیسے الفاظ میں، اور کچھ سورتوں کے شروع کے حروف میں آتا ہے، جیسے الٓمّٓ۔",
    hi: "हर्फ़-ए-मद्द के बाद ऐसा सुकून या शद्दा हो जो हमेशा रहता है, रुकें या न रुकें। छह हरकत खींचें। यह الضَّآلِّيۡنَ जैसे अल्फ़ाज़ में, और कुछ सूरतों के शुरू के हुरूफ़ में आता है, जैसे الٓمّٓ।",
  }, [["1:7:9"], ["2:1:1"]]],
  ["ma", "madd", "md", { en: "Madd ʿāriḍ lis-sukūn", ur: "مدِ عارض للسکون", hi: "मद्द-ए-आरिज़ लिस-सुकून" }, {
    en: "A long vowel just before the last letter of a word where you stop, such as at the end of an āyah: stopping gives that letter a sukūn. Stretch it for two, four or six counts. If you join on without stopping, it is a plain two-count madd.",
    ur: "جس لفظ پر آپ رکیں (جیسے آیت کا آخر) اس کے آخری حرف سے پہلے حرفِ مد ہو: رکنے سے آخری حرف ساکن ہو جاتا ہے۔ دو، چار یا چھ حرکت کھینچیں۔ ملا کر پڑھیں تو یہ عام دو حرکت کا مد ہے۔",
    hi: "जिस लफ़्ज़ पर आप रुकें (जैसे आयत का आख़िर) उसके आख़िरी हर्फ़ से पहले हर्फ़-ए-मद्द हो: रुकने से आख़िरी हर्फ़ साकिन हो जाता है। दो, चार या छह हरकत खींचें। मिला कर पढ़ें तो यह आम दो हरकत का मद्द है।",
  }, [["1:2:4"], ["1:4:3"]]],
  ["mle", "madd", "md", { en: "Madd līn", ur: "مدِ لین", hi: "मद्द-ए-लीन" }, {
    en: "و or ي with a sukūn after a fatḥa (اَوۡ، اَيۡ), just before the last letter when you stop. Read it softly and stretch it for two, four or six counts. Without a stop it is not stretched.",
    ur: "زبر کے بعد ساکن و یا ي (اَوۡ، اَيۡ)، جب اس کے بعد والے آخری حرف پر رکیں۔ نرمی سے پڑھیں اور دو، چار یا چھ حرکت کھینچیں۔ نہ رکیں تو نہیں کھینچا جاتا۔",
    hi: "ज़बर के बाद साकिन و या ي (اَوۡ، اَيۡ), जब उसके बाद वाले आख़िरी हर्फ़ पर रुकें। नरमी से पढ़ें और दो, चार या छह हरकत खींचें। न रुकें तो नहीं खींचा जाता।",
  }, [["106:1:2"], ["106:4:7"]]],
  ["mb", "madd", "", { en: "Madd badal", ur: "مدِ بدل", hi: "मद्द-ए-बदल" }, {
    en: "A hamza followed by a long vowel, as in اٰمَنُوۡا (aāmanū) and اِيۡمَان. Stretch it for two counts. It has no colour.",
    ur: "ہمزہ کے بعد حرفِ مد، جیسے اٰمَنُوۡا اور اِيۡمَان۔ دو حرکت کھینچیں۔ اس کا کوئی رنگ نہیں۔",
    hi: "हमज़ा के बाद हर्फ़-ए-मद्द, जैसे اٰمَنُوۡا और اِيۡمَان। दो हरकत खींचें। इसका कोई रंग नहीं।",
  }, [["103:3:3"], ["106:4:5"]]],
  ["msl", "madd", "", { en: "Madd ṣila (ṣughrā and kubrā)", ur: "مدِ صلہ (صغریٰ اور کبریٰ)", hi: "मद्द-ए-सिला (सुग़रा और कुबरा)" }, {
    en: "The ه that means 'him' or 'his', with a vowel letter on both sides of it, is read long: هُوۡ or هِيۡ. The muṣḥaf shows a small و or ي after it. Ṣughrā: two counts. Kubrā, when a hamza starts the next word: four or five counts, like munfaṣil. When you stop on the ه there is no ṣila.",
    ur: "ضمیر کی ه (اس کا، اسے) کے دونوں طرف حرکت والے حروف ہوں تو اسے لمبا پڑھیں: هُوۡ یا هِيۡ۔ مصحف میں اس کے بعد چھوٹا و یا ي ہوتا ہے۔ صغریٰ: دو حرکت۔ کبریٰ، جب اگلا لفظ ہمزہ سے شروع ہو: چار یا پانچ حرکت، منفصل کی طرح۔ ه پر رکیں تو صلہ نہیں ہوتا۔",
    hi: "ज़मीर की ه (उसका, उसे) के दोनों तरफ़ हरकत वाले हुरूफ़ हों तो उसे लंबा पढ़ें: हू या ही। मुसहफ़ में उसके बाद छोटा و या ي होता है। सुग़रा: दो हरकत। कुबरा, जब अगला लफ़्ज़ हमज़ा से शुरू हो: चार या पाँच हरकत, मुनफ़सिल की तरह। ه पर रुकें तो सिला नहीं होता।",
  }, [["112:4:3 112:4:4", "sughra"], ["104:3:3 104:3:4", "kubra"]]],

  ["lj", "more", "", { en: "The lām of Allah", ur: "لفظ اللہ کا لام", hi: "अल्लाह का लाम" }, {
    en: "The ل of اللّٰه is heavy (full-mouthed) after a fatḥa or ḍamma, and when you start with the word. It is light (thin) after a kasra, as in بِسۡمِ اللّٰهِ and لِلّٰهِ. It has no colour.",
    ur: "لفظ اللّٰه کا ل زبر یا پیش کے بعد، اور جب اسی لفظ سے شروع کریں، پُر (موٹا) پڑھا جاتا ہے۔ زیر کے بعد باریک، جیسے بِسۡمِ اللّٰهِ اور لِلّٰهِ۔ اس کا کوئی رنگ نہیں۔",
    hi: "लफ़्ज़ اللّٰه का ل ज़बर या पेश के बाद, और जब इसी लफ़्ज़ से शुरू करें, पुर (मोटा) पढ़ा जाता है। ज़ेर के बाद बारीक, जैसे بِسۡمِ اللّٰهِ और لِلّٰهِ। इसका कोई रंग नहीं।",
  }, [["112:1:2 112:1:3", "heavy"], ["1:2:2", "light"]]],
  ["ls", "more", "sl", { en: "Lām shamsiyya and qamariyya", ur: "لام شمسی اور قمری", hi: "लाम-ए-शम्सी और क़मरी" }, {
    en: "The ل of اَلۡ is silent before the 14 sun letters ت ث د ذ ر ز س ش ص ض ط ظ ل ن, and the sun letter is read doubled (اَلرَّحۡمٰنِ = ar-raḥmān): the silent ل is grey. Before the 14 moon letters ا ب ج ح خ ع غ ف ق ك م ه و ي (اِبۡغِ حَجَّكَ وَخَفۡ عَقِيۡمَه) the ل is read clearly.",
    ur: "اَلۡ کا ل چودہ شمسی حروف ت ث د ذ ر ز س ش ص ض ط ظ ل ن سے پہلے خاموش رہتا ہے اور شمسی حرف مشدد پڑھا جاتا ہے (اَلرَّحۡمٰنِ = اَرّحمٰن): خاموش ل سلیٹی رنگ کا ہے۔ چودہ قمری حروف ا ب ج ح خ ع غ ف ق ك م ه و ي (اِبۡغِ حَجَّكَ وَخَفۡ عَقِيۡمَه) سے پہلے ل صاف پڑھا جاتا ہے۔",
    hi: "اَلۡ का ل चौदह शम्सी हुरूफ़ ت ث د ذ ر ز س ش ص ض ط ظ ل ن से पहले ख़ामोश रहता है और शम्सी हर्फ़ शद्दा के साथ पढ़ा जाता है (اَلرَّحۡمٰنِ = अर्-रहमान): ख़ामोश ل स्लेटी रंग का है। चौदह क़मरी हुरूफ़ ا ب ج ح خ ع غ ف ق ك م ه و ي (اِبۡغِ حَجَّكَ وَخَفۡ عَقِيۡمَه) से पहले ل साफ़ पढ़ा जाता है।",
  }, [["1:3:1", "sun"], ["1:2:1", "moon"]]],
  ["hw", "more", "sl", { en: "Hamzat al-waṣl", ur: "ہمزۃ الوصل", hi: "हमज़ा-ए-वस्ल" }, {
    en: "The joining alif at the start of some words (اَلۡ، اِهۡدِ، اِسۡم، اُنۡظُرۡ). When you start with the word, say it as a hamza: a in اَلۡ, otherwise i, or u if the third letter has a ḍamma. When the word before runs into it, it is silent and shown grey.",
    ur: "کچھ الفاظ کے شروع کا ملانے والا الف (اَلۡ، اِهۡدِ، اِسۡم، اُنۡظُرۡ)۔ اسی لفظ سے شروع کریں تو ہمزہ کی طرح پڑھیں: اَلۡ میں زبر، ورنہ زیر، اور اگر تیسرے حرف پر پیش ہو تو پیش۔ پچھلے لفظ سے ملا کر پڑھیں تو خاموش رہتا ہے اور سلیٹی رنگ کا ہوتا ہے۔",
    hi: "कुछ अल्फ़ाज़ के शुरू का मिलाने वाला अलिफ़ (اَلۡ، اِهۡدِ، اِسۡم، اُنۡظُرۡ)। इसी लफ़्ज़ से शुरू करें तो हमज़ा की तरह पढ़ें: اَلۡ में ज़बर, वरना ज़ेर, और अगर तीसरे हर्फ़ पर पेश हो तो पेश। पिछले लफ़्ज़ से मिला कर पढ़ें तो ख़ामोश रहता है और स्लेटी रंग का होता है।",
  }, [["1:6:1", "start"], ["96:1:1 96:1:2", "joined"]]],
  ["sil", "more", "sl", { en: "Silent letters", ur: "خاموش حروف", hi: "ख़ामोश हुरूफ़" }, {
    en: "Some letters are written but never read, and are shown grey: the alif after the و of a plural verb (كَفَرُوۡا = kafarū), the و of اُولٰٓئِكَ, and the alif of اَنَا when you join on.",
    ur: "کچھ حروف لکھے ہوتے ہیں مگر پڑھے نہیں جاتے، اور سلیٹی رنگ کے ہیں: جمع کے فعل کے و کے بعد الف (كَفَرُوۡا = کَفَرُو)، اُولٰٓئِكَ کا و، اور ملا کر پڑھیں تو اَنَا کا الف۔",
    hi: "कुछ हुरूफ़ लिखे होते हैं मगर पढ़े नहीं जाते, और स्लेटी रंग के हैं: जमा के फ़ेल के و के बाद अलिफ़ (كَفَرُوۡا = कफ़रू), اُولٰٓئِكَ का و, और मिला कर पढ़ें तो اَنَا का अलिफ़।",
  }, [["2:6:3"], ["2:5:1"]]],
  ["mj", "more", "id", { en: "Idghām mutajānisain and mutaqāribain", ur: "ادغام متجانسین اور متقاربین", hi: "इदग़ाम मुतजानिसैन और मुतक़ारिबैन" }, {
    en: "A letter with a sukūn merges into the next letter when both come from the same place in the mouth (mutajānisain: دۡ into ت, تۡ into ط, ذۡ into ظ, بۡ into م) or from very close places (mutaqāribain: لۡ into ر, قۡ into ك). The first letter is not said, and the second is read doubled.",
    ur: "ساکن حرف اگلے حرف میں مل جاتا ہے جب دونوں منہ میں ایک ہی جگہ سے نکلیں (متجانسین: دۡ کا ت میں، تۡ کا ط میں، ذۡ کا ظ میں، بۡ کا م میں) یا بہت قریب جگہ سے (متقاربین: لۡ کا ر میں، قۡ کا ك میں)۔ پہلا حرف ادا نہیں ہوتا اور دوسرا مشدد پڑھا جاتا ہے۔",
    hi: "साकिन हर्फ़ अगले हर्फ़ में मिल जाता है जब दोनों मुँह में एक ही जगह से निकलें (मुतजानिसैन: دۡ का ت में, تۡ का ط में, ذۡ का ظ में, بۡ का م में) या बहुत क़रीब जगह से (मुतक़ारिबैन: لۡ का ر में, قۡ का ك में)। पहला हर्फ़ अदा नहीं होता और दूसरा शद्दा के साथ पढ़ा जाता है।",
  }, [["2:256:5 2:256:6", "same"], ["77:20:2", "close"], ["17:24:7 17:24:8", "close"]]],
  ["tf", "more", "", { en: "Heavy and light letters, and the rāʾ", ur: "پُر اور باریک حروف، اور را", hi: "पुर और बारीक हुरूफ़, और रा" }, {
    en: "Seven letters are always heavy, read with a full mouth: خ ص ض غ ط ق ظ (خُصَّ ضَغۡطٍ قِظۡ). The other letters are light. The ر is heavy with a fatḥa or ḍamma, or with a sukūn after a fatḥa or ḍamma. It is light with a kasra, or with a sukūn after a kasra (فِرۡعَوۡنَ). It has no colour.",
    ur: "سات حروف ہمیشہ پُر (منہ بھر کر) پڑھے جاتے ہیں: خ ص ض غ ط ق ظ (خُصَّ ضَغۡطٍ قِظۡ)۔ باقی حروف باریک ہیں۔ ر زبر یا پیش کے ساتھ، یا زبر یا پیش کے بعد ساکن ہو تو پُر۔ زیر کے ساتھ، یا زیر کے بعد ساکن ہو (فِرۡعَوۡنَ) تو باریک۔ اس کا کوئی رنگ نہیں۔",
    hi: "सात हुरूफ़ हमेशा पुर (मुँह भर कर) पढ़े जाते हैं: خ ص ض غ ط ق ظ (خُصَّ ضَغۡطٍ قِظۡ)। बाक़ी हुरूफ़ बारीक हैं। ر ज़बर या पेश के साथ, या ज़बर या पेश के बाद साकिन हो तो पुर। ज़ेर के साथ, या ज़ेर के बाद साकिन हो (فِرۡعَوۡنَ) तो बारीक। इसका कोई रंग नहीं।",
  }, [["1:2:3", "heavy"], ["113:2:2", "light"]]],
];

// stopping signs: [sign as written in the table, example words, meaning {en, ur, hi}]
const SIGNS = [
  ["م", "36:76:3 36:76:4", { en: "Waqf lāzim: you must stop here, or the meaning changes.", ur: "وقفِ لازم: یہاں رکنا ضروری ہے، ورنہ معنی بدل جاتا ہے۔", hi: "वक़्फ़-ए-लाज़िम: यहाँ रुकना ज़रूरी है, वरना मानी बदल जाता है।" }],
  ["ط", "96:19:1 96:19:2", { en: "Waqf muṭlaq: stop here; the sentence is complete.", ur: "وقفِ مطلق: یہاں رکیں، بات پوری ہو گئی۔", hi: "वक़्फ़-ए-मुतलक़: यहाँ रुकें, बात पूरी हो गई।" }],
  ["ج", "97:4:6 97:4:7", { en: "Waqf jāʾiz: you may stop or go on; stopping is a little better.", ur: "وقفِ جائز: رک بھی سکتے ہیں اور ملا بھی سکتے ہیں، رکنا کچھ بہتر ہے۔", hi: "वक़्फ़-ए-जाइज़: रुक भी सकते हैं और मिला भी सकते हैं, रुकना कुछ बेहतर है।" }],
  ["قف", "2:83:8 2:83:9", { en: "Qif: stop here (stopping is better).", ur: "قِف: یہاں رک جائیں (رکنا بہتر ہے)۔", hi: "क़िफ़: यहाँ रुक जाएँ (रुकना बेहतर है)।" }],
  ["صلى", "77:23:1 77:23:2", { en: "Al-waṣlu awlā: you may stop, but going on is better.", ur: "الوصل اولیٰ: رک سکتے ہیں، مگر ملا کر پڑھنا بہتر ہے۔", hi: "अल-वस्लु औला: रुक सकते हैं, मगर मिला कर पढ़ना बेहतर है।" }],
  ["لا", "1:7:4 1:7:5", { en: "Don't stop here. If you do, go back a word or two and read on. On an āyah's end you may stop.", ur: "یہاں نہ رکیں۔ رک جائیں تو ایک دو لفظ پیچھے سے دوبارہ پڑھیں۔ آیت کے آخر پر ہو تو رک سکتے ہیں۔", hi: "यहाँ न रुकें। रुक जाएँ तो एक दो लफ़्ज़ पीछे से दोबारा पढ़ें। आयत के आख़िर पर हो तो रुक सकते हैं।" }],
  ["∴ ∴", "2:2:3 2:2:4 2:2:5 2:2:6", { en: "Muʿānaqa: two sets of three dots close together. Stop at one of them, not at both.", ur: "معانقہ: قریب قریب تین تین نقطوں کے دو نشان۔ ان میں سے ایک پر رکیں، دونوں پر نہیں۔", hi: "मुआनक़ा: पास पास तीन तीन नुक़्तों के दो निशान। इनमें से एक पर रुकें, दोनों पर नहीं।" }],
  ["قلى", "", { en: "Al-waqfu awlā: stopping is better. Arab (Madani) muṣḥafs print it; this Indo-Pak muṣḥaf uses ط and قف instead.", ur: "الوقف اولیٰ: رکنا بہتر ہے۔ یہ عرب (مدنی) مصحفوں میں ہوتا ہے؛ اس انڈو پاک مصحف میں اس کی جگہ ط اور قف ہیں۔", hi: "अल-वक़्फ़ु औला: रुकना बेहतर है। यह अरब (मदनी) मुसहफ़ों में होता है; इस इंडो-पाक मुसहफ़ में इसकी जगह ط और क़िफ़ (قف) हैं।" }],
];
const WAQF = {
  en: "The small letters above the line tell you where to stop for a breath and where to go on. ○ The end of an āyah is always a good place to stop.",
  ur: "سطر کے اوپر چھوٹے حروف بتاتے ہیں کہ کہاں سانس کے لیے رکیں اور کہاں ملا کر پڑھیں۔ ○ آیت کا آخر ہمیشہ رکنے کی اچھی جگہ ہے۔",
  hi: "सतर के ऊपर छोटे हुरूफ़ बताते हैं कि कहाँ साँस के लिए रुकें और कहाँ मिला कर पढ़ें। ○ आयत का आख़िर हमेशा रुकने की अच्छी जगह है।",
};

// the colour key: [colour, what it shows {en, ur, hi}]; the cards with that colour are listed after it
const KEY = {
  gh: { en: "nūn and mīm with shadda", ur: "مشدد نون اور میم", hi: "शद्दा वाले नून और मीम" },
  ik: { en: "hidden nūn and mīm", ur: "چھپا ہوا نون اور میم", hi: "छुपा हुआ नून और मीम" },
  iq: { en: "nūn read as mīm", ur: "نون میم بن جاتا ہے", hi: "नून मीम बन जाता है" },
  id: { en: "merged into the next letter", ur: "اگلے حرف میں مل جاتا ہے", hi: "अगले हर्फ़ में मिल जाता है" },
  qa: { en: "an echo on ق ط ب ج د", ur: "ق ط ب ج د کی گونج", hi: "ق ط ب ج د की गूँज" },
  md: { en: "stretched 4 to 6 counts", ur: "چار سے چھ حرکت کھینچیں", hi: "चार से छह हरकत खींचें" },
  sl: { en: "written but not read", ur: "لکھا ہے، پڑھا نہیں جاتا", hi: "लिखा है, पढ़ा नहीं जाता" },
};
const UI = {
  title: { en: "Tajweed guide", ur: "تجوید کے قواعد", hi: "तजवीद के क़ायदे" },
  sub: { en: "How to read the Quran's letters correctly. In Read in Mushaf each colour shows one of these rules. Tap an example to see it on its muṣḥaf page.", ur: "قرآن کے حروف صحیح پڑھنے کے قاعدے۔ مصحف میں ہر رنگ ان میں سے ایک قاعدہ دکھاتا ہے۔ کسی مثال کو دبائیں تو وہ مصحف کے صفحے پر کھل جائے گی۔", hi: "क़ुरआन के हुरूफ़ सही पढ़ने के क़ायदे। मुसहफ़ में हर रंग इनमें से एक क़ायदा दिखाता है। किसी मिसाल को दबाएँ तो वह मुसहफ़ के पन्ने पर खुल जाएगी।" },
  key: { en: "The colours", ur: "رنگ", hi: "रंग" },
  none: { en: "No colour", ur: "کوئی رنگ نہیں", hi: "कोई रंग नहीं" },
  counts: { en: "One count (ḥaraka) is about the time of one short vowel.", ur: "ایک حرکت تقریباً ایک چھوٹی حرکت (زبر، زیر یا پیش) پڑھنے کا وقت ہے۔", hi: "एक हरकत लगभग एक छोटी हरकत (ज़बर, ज़ेर या पेश) पढ़ने का वक़्त है।" },
};

const langs = () => { const ls = state.langs.filter((l) => L.includes(l)); return ls.length ? ls : ["en"]; };
// English or Hindi text with Arabic words in it: the Arabic is set in the muṣḥaf's font
const arIn = (t) => esc(t).replace(/[؀-ۿݐ-ݿ]+(?:[ ،][؀-ۿݐ-ݿ]+)*/g, (x) => `<span class="tjar" dir="rtl">${x}</span>`);
const para = (o, cls = "") => langs().map((l) => `<p class="${l}${cls}" lang="${l}"${l === "ur" ? ' dir="rtl"' : ""}>${l === "ur" ? esc(o[l]) : arIn(o[l])}</p>`).join("");
const name = (o) => `${esc(o.en)} <span class="ur">${esc(o.ur)}</span>${langs().includes("hi") ? ` <span class="hi" lang="hi">${esc(o.hi)}</span>` : ""}`;
const lab = (o) => esc(o[langs()[0]]);
const dot = (c) => (c ? `<i class="t-${c}">●</i>` : `<i class="t-no">○</i>`);

function exHTML(words, spec, k) {
  const locs = spec.split(" "), [s, a, w] = locs[0].split(":");
  return `<a class="mpage tj" dir="rtl" href="#/mushaf/s/${s}/${a}/${w}">${locs.map((loc) => (words.has(loc) ? wordHTML(words.get(loc)) : "")).join(" ")}<span class="note" dir="ltr">${s}:${a}${k ? ` · ${lab(LAB[k])}` : ""}</span></a>`;
}

export async function tajweedGuide(rule) {
  const app = $("#app"), words = new Map();
  const locs = [...CARDS.flatMap((c) => c[5].flatMap((e) => e[0].split(" "))), ...SIGNS.flatMap((x) => (x[1] ? x[1].split(" ") : []))];
  await Promise.all([...new Set(locs.map((l) => l.split(":").slice(0, 2).join(":")))].map(async (sa) => {
    const [s, a] = sa.split(":").map(Number), d = await page(await pageOf(s, a)).catch(() => null);
    if (d) for (const l of d.l) if (l[0] === "t") for (const w of l[2]) if (locs.includes(w[0])) words.set(w[0], w);
  }));
  const ls = langs(), l0 = ls[0];
  const keyRow = ([c, en, ur]) => {
    const cards = CARDS.filter((x) => x[2] === c);
    return `<li id="t-${c === "gh" || c === "iq" || c === "qa" ? "k" + c : c}"><span class="kname">${dot(c)} ${esc(en)} <span class="ur">${esc(ur)}</span></span>
      <span class="kwhat" lang="${l0}">${esc(KEY[c][l0])}</span>
      <span class="kcards">${cards.map((x) => `<a href="#/tajweed/${x[0]}" lang="${l0}">${esc(x[3][l0])}</a>`).join("")}</span></li>`;
  };
  const card = ([id, , c, nm, how, ex]) => `<div class="card tjrule" id="t-${id}">
      <h3>${dot(c)} ${name(nm)}</h3>
      <div class="tjtag" lang="${l0}">${c ? `<i class="t-${c}">●</i> ${esc(RULES.find((r) => r[0] === c)[1])}` : `○ ${esc(UI.none[l0])}`}</div>
      ${para(how)}
      <div class="row tjex">${ex.map(([spec, k]) => exHTML(words, spec, k)).join("")}</div></div>`;
  app.innerHTML = `<h1>${esc(UI.title.en)}${l0 !== "en" ? ` <span class="${l0}" lang="${l0}">· ${esc(UI.title[l0])}</span>` : ""}</h1>
    <div class="seg tjlang" aria-label="Guide language">${L.map((l) => `<button data-tjlang="${l}" aria-pressed="${ls.includes(l)}">${LANG_NAME[l]}</button>`).join("")}</div>
    ${para(UI.sub, " sub")}
    <nav class="tjnav">${SECTIONS.map(([id, t]) => `<a href="#/tajweed/s-${id}" lang="${l0}">${esc(t[l0])}</a>`).join("")}</nav>
    <div class="card tjkey"><h2 lang="${l0}">${esc(UI.key[l0])}</h2><ul>${RULES.map(keyRow).join("")}</ul></div>
    ${SECTIONS.map(([sid, t]) => `<h2 class="tjsec" id="t-s-${sid}" lang="${l0}">${esc(t[l0])}</h2>
      ${sid === "madd" ? para(UI.counts, " note") : ""}
      ${sid === "waqf" ? `<div class="card tjrule">${para(WAQF)}<table class="tjsigns"><tbody>${SIGNS.map(([sg, ex, m]) => `<tr><th dir="rtl">${esc(sg)}</th><td>${para(m)}${ex ? `<div class="row tjex">${exHTML(words, ex)}</div>` : ""}</td></tr>`).join("")}</tbody></table></div>`
        : CARDS.filter((x) => x[1] === sid).map(card).join("")}`).join("")}
    <p class="note">The colours follow the tajweed data of <a href="https://quran.com" target="_blank" rel="noopener">Quran.com</a>; the muṣḥaf's own signs are unchanged. The Urdu and Hindi explanations were written with AI help.</p>
    <p><a class="btn primary" href="#/mushaf">📖 Back to the Mushaf</a></p>`;
  app.querySelector(".tjlang").onclick = (e) => {
    const b = e.target.closest("[data-tjlang]"); if (!b) return;
    if (!state.langs.length) state.langs = ["en"];
    pickLang(b.dataset.tjlang);
    if (!state.langs.length) { state.langs = [b.dataset.tjlang]; store.set("langs", state.langs); }
    const y = scrollY; tajweedGuide().then(() => scrollTo(0, y));
  };
  // old links: #/tajweed/id, /ik, /md, /sl open the colour's row in the key; /gh, /iq, /qa open their card
  const el = rule && document.getElementById(`t-${rule}`);
  if (el) { el.scrollIntoView({ block: "start" }); return true; }
}
