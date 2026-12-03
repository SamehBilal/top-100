// Languages: English (default) and Arabic (RTL).
// Strings are keyed by their English text, so anything missing falls back to English.

const KEY = 't100:lang';
const pick = () => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ar' || q === 'en') return q;
  try { const s = localStorage.getItem(KEY); if (s === 'ar' || s === 'en') return s; } catch {}
  return /^ar\b/i.test(navigator.language || '') ? 'ar' : 'en';
};
let lang = pick();

export const getLang = () => lang;
export const isAr = () => lang === 'ar';
export function applyLang() {
  const el = document.documentElement;
  el.lang = lang;
  el.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
export function setLang(l) {
  lang = l === 'ar' ? 'ar' : 'en';
  try { localStorage.setItem(KEY, lang); } catch {}
  applyLang();
}

export function t(s, vars) {
  let out = lang === 'ar' ? (AR[s] ?? s) : s;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return out;
}
export const tag = s => (lang === 'ar' ? (TAGS[s] ?? s) : s);
export const locale = () => (lang === 'ar' ? 'ar-EG' : 'en-GB');

/* ---------------- interface ---------------- */
const AR = {
  // shell
  'Top 100': 'توب 100',
  'Top 100 Egypt': 'توب 100 مصر',
  'Skip to content': 'انتقل إلى المحتوى',
  'Home': 'الرئيسية', 'Categories': 'الفئات', 'My list': 'قائمتي', 'How it works': 'كيف يعمل', 'About': 'عن الموقع', 'Browse': 'تصفّح', 'Search': 'بحث',
  'Search 1,000 picks': 'ابحث في 1,000 اختيار',
  'Search all lists': 'ابحث في كل القوائم',
  'Search movies, places, songs, apps…': 'ابحث عن أفلام، أماكن، أغاني، تطبيقات…',
  'Close search': 'إغلاق البحث',
  'Install app': 'ثبّت التطبيق',
  'Switch to light mode': 'الوضع الفاتح', 'Switch to dark mode': 'الوضع الداكن',
  'Switch language': 'تغيير اللغة',
  'The best 100 in Egypt, in 10 categories. Rankings are editorial picks; your ratings and list stay on this device.': 'أفضل 100 في مصر في 10 فئات. الترتيب اختيار تحريري، وتقييماتك وقائمتك تبقى على جهازك.',

  // home
  'Egypt · 10 categories · 1,000 picks': 'مصر · 10 فئات · 1,000 اختيار',
  'The best 100 <span class="intro__of">of</span> <em>everything</em> in Egypt.': 'أفضل 100 <span class="intro__of">في</span> <em>كل حاجة</em> في مصر.',
  'Movies, songs, places, restaurants, phones and more. Ranked, rated and ready, so every choice gets easier.': 'أفلام، أغاني، أماكن، مطاعم، موبايلات والمزيد. مرتّبة ومقيّمة وجاهزة، عشان كل اختيار يبقى أسهل.',
  'Search the lists': 'ابحث في القوائم', 'Browse categories': 'تصفّح الفئات',
  'Free': 'مجاني', 'Offline': 'بدون إنترنت', 'No account': 'بدون حساب', 'Highlights': 'المميزات',
  "Ahlan!<br>I'm Top 100": 'أهلاً!<br>أنا توب 100',
  'Ten top 100s': 'عشر قوائم توب 100', 'Pick a category': 'اختر فئة', 'All categories': 'كل الفئات',
  'Why Top 100': 'ليه توب 100',
  'Too many options, too little time. We rank the <mark>best of Egypt</mark>, from Umm Kulthum to koshary, so you spend less time searching and more time <mark>enjoying</mark>.':
    'اختيارات كتير ووقت قليل. إحنا بنرتّب <mark>أحسن ما في مصر</mark>، من أم كلثوم للكشري، عشان تقضي وقت أقل في البحث ووقت أكتر في <mark>الاستمتاع</mark>.',
  'Hall of fame': 'قاعة المشاهير', 'The number ones': 'المراكز الأولى',
  'This week': 'هذا الأسبوع', 'Trending now': 'الأكثر رواجاً', 'Trending this week': 'الأكثر رواجاً هذا الأسبوع',
  'Top 100 by the numbers': 'توب 100 بالأرقام',
  'Recently viewed': 'شوهد مؤخراً', 'Pick up where you left off': 'كمّل من حيث توقفت',
  'Browse. Rate. Save.': 'تصفّح. قيّم. احفظ.', 'Learn more': 'اعرف أكثر',
  'Rate': 'قيّم', 'Save': 'احفظ',
  'Open any of the 10 categories and explore its 100 ranked picks.': 'افتح أي فئة من الفئات العشر واستكشف اختياراتها المئة المرتّبة.',
  'Give anything a score from 1 to 10 and see how it compares.': 'أعطِ أي اختيار درجة من 1 إلى 10 وشوف مقارنته بالباقي.',
  'Heart your favourites to build your own list, even offline.': 'اضغط القلب على اللي بتحبه وكوّن قائمتك، حتى بدون إنترنت.',
  'Connect to the internet once to load the lists.': 'اتصل بالإنترنت مرة واحدة لتحميل القوائم.',
  'Pick of the day': 'اختيار اليوم', 'Open': 'افتح', 'Surprise me': 'فاجئني', 'votes': 'صوت',
  'This or that': 'ده ولا ده', 'Which one is better?': 'مين الأحسن؟', 'VS': 'ضد',
  'ranked higher': 'ترتيبه أعلى', 'You agree with the Top 100!': 'رأيك زي توب 100!', 'Bold pick — the list disagrees.': 'اختيار جريء، القائمة ليها رأي تاني.',
  'Streak: {s} · Played: {p}': 'متتالية: {s} · لعبت: {p}', 'Next pair': 'الزوج التالي', 'Skip': 'تخطَّ',
  'picks ranked': 'اختيار مرتّب', 'categories': 'فئات', 'community votes': 'صوت من المجتمع',
  'ratings & saves by you': 'تقييم وحفظ منك', 'rate your first pick': 'قيّم أول اختيار ليك',

  // categories & listing
  'Ten areas of everyday life, each with its own top 100.': 'عشر مجالات من الحياة اليومية، لكل منها قائمة توب 100.',
  '{n} saved · Top 100': '{n} محفوظ · توب 100',
  'Filter {cat}…': 'فلترة {cat}…', 'Filter {cat}': 'فلترة {cat}',
  'Sort by': 'ترتيب حسب', 'Rank': 'الترتيب', 'Top rated': 'الأعلى تقييماً', 'Most votes': 'الأكثر أصواتاً', 'A–Z': 'أبجدياً',
  'Your ratings': 'تقييماتك', 'Saved first': 'المحفوظ أولاً', 'Filter by tag': 'فلترة بالوسم', 'All': 'الكل',
  '<b>100</b> picks': '<b>100</b> اختيار', '<b>{n}</b> saved': '<b>{n}</b> محفوظ', '<b>{n}</b> rated by you': '<b>{n}</b> قيّمتها',
  'Nothing matches': 'مفيش نتائج', 'Try a different word or clear the filters.': 'جرّب كلمة تانية أو امسح الفلاتر.', 'Clear filters': 'امسح الفلاتر',
  'The top 10': 'أفضل 10', 'Top 3': 'أفضل 3', '{n} of 100': '{n} من 100',
  'Couldn’t load this list': 'تعذّر تحميل القائمة', 'Check your connection and try again. Lists you’ve opened before work offline.': 'تأكد من الاتصال وحاول مرة أخرى. القوائم اللي فتحتها قبل كده بتشتغل بدون إنترنت.',
  'Try again': 'حاول مرة أخرى',
  'Community rating': 'تقييم المجتمع', 'Your rating': 'تقييمك', 'You {n}': 'أنت {n}', 'Rank {n}': 'المركز {n}',
  'Save to My list: {name}': 'احفظ في قائمتي: {name}', 'Remove from My list: {name}': 'احذف من قائمتي: {name}',

  // my list
  'Saved on this device': 'محفوظ على هذا الجهاز',
  "Everything you've hearted or rated. It lives in this browser, no account needed.": 'كل اللي حبّيته أو قيّمته. محفوظ في المتصفح ده، بدون حساب.',
  'Share my list': 'شارك قائمتي', 'Back up': 'نسخة احتياطية', 'Restore backup': 'استرجع نسخة', 'Clear all': 'امسح الكل',
  'Your list is empty': 'قائمتك فاضية', 'Tap the heart on anything you love, or give it a rating, and it will show up here.': 'اضغط القلب على أي حاجة بتحبها أو قيّمها، وهتظهر هنا.',
  'Saved · {n}': 'محفوظ · {n}', 'Rated by you · {n}': 'قيّمتها · {n}',

  // about
  'About us': 'من نحن', 'Who are we?': 'إحنا مين؟',
  'Our mission is to limit the confusion that comes with the variety of options behind every decision, by giving everyone the power to share the pros and cons of their daily choices in categories like restaurants, drinks, places and more.':
    'مهمتنا نقلل الحيرة اللي بتيجي مع كثرة الاختيارات ورا كل قرار، بإننا نخلّي الكل يشارك مميزات وعيوب اختياراته اليومية في فئات زي المطاعم والمشروبات والأماكن وغيرها.',
  'Started as a student project in Egypt': 'بدأ كمشروع طلابي في مصر', 'Categories of everyday life': 'فئات من الحياة اليومية', 'Ranked picks to explore': 'اختيار مرتّب للاستكشاف',
  'Our team': 'فريقنا',

  // how
  'One list of 100 for every choice.': 'قائمة من 100 لكل اختيار.',
  'The Top 100 rank defines the best 100 items in each of our categories, so you can decide faster and discover more.': 'ترتيب توب 100 بيحدد أفضل 100 في كل فئة، عشان تقرر أسرع وتكتشف أكتر.',
  "Your browser can't play this video.": 'المتصفح لا يدعم تشغيل هذا الفيديو.',
  'Pick a category ': 'اختر فئة',
  'Movies, series, music, books, places, restaurants, cafés, drinks, mobiles or apps.': 'أفلام، مسلسلات، موسيقى، كتب، أماكن، مطاعم، كافيهات، مشروبات، موبايلات أو تطبيقات.',
  'Explore the ranking': 'استكشف الترتيب', 'See the top 10 up front, then the full 11 to 100. Filter by tag, search or re-sort.': 'شوف أفضل 10 في الأول، وبعدها من 11 لـ 100. فلتر بالوسوم أو ابحث أو غيّر الترتيب.',
  'Rate from 1 to 10': 'قيّم من 1 إلى 10', 'Open any pick to give it your score. Your ratings show next to the community score.': 'افتح أي اختيار وأعطه درجتك. تقييمك بيظهر جنب تقييم المجتمع.',
  'Build your list': 'كوّن قائمتك', 'Heart the things you love. Your list is saved on this device and works offline.': 'اضغط القلب على اللي بتحبه. قائمتك محفوظة على جهازك وبتشتغل بدون إنترنت.',
  'Good to know': 'معلومات مفيدة',
  'Does it work offline?': 'هل يعمل بدون إنترنت؟', 'Yes. Top 100 is a Progressive Web App. Once loaded, every list is stored on your device, so you can browse without a connection.': 'نعم. توب 100 تطبيق ويب تقدّمي، بعد أول تحميل كل القوائم بتتخزن على جهازك وتقدر تتصفح بدون اتصال.',
  'How do I install it?': 'إزاي أثبّته؟',
  'On iPhone or iPad, tap the Share button in Safari, then “Add to Home Screen”.': 'على آيفون أو آيباد، اضغط زر المشاركة في سفاري ثم «إضافة إلى الشاشة الرئيسية».',
  'Use the install button in the top bar (or your browser menu → “Install app” / “Add to Home screen”).': 'استخدم زر التثبيت في الشريط العلوي (أو قائمة المتصفح ← «تثبيت التطبيق» / «إضافة إلى الشاشة الرئيسية»).',
  'Where are my ratings stored?': 'فين بتتحفظ تقييماتي؟', "In your browser's local storage. Nothing is sent to a server and no account is needed. Clearing site data removes them.": 'في التخزين المحلي للمتصفح. مفيش حاجة بتتبعت لسيرفر ومش محتاج حساب. مسح بيانات الموقع بيمسحها.',
  'How are the rankings made?': 'الترتيب بيتعمل إزاي؟', 'Each list is an editorial ranking based on popularity and acclaim in Egypt. The community score next to each pick reflects that ranking.': 'كل قائمة ترتيب تحريري حسب الشعبية والإشادة في مصر، وتقييم المجتمع جنب كل اختيار بيعكس الترتيب ده.',
  'Not found': 'غير موجود', 'Page not found': 'الصفحة غير موجودة', 'That page isn’t in our top 100.': 'الصفحة دي مش في التوب 100 بتاعنا.', 'Go home': 'الرئيسية',

  // sheet
  '#{rank} in {cat}': '#{rank} في {cat}', 'Close': 'إغلاق',
  'Community · {n} votes': 'المجتمع · {n} صوت', 'Community · {n} votes incl. yours': 'المجتمع · {n} صوت شامل صوتك',
  'Rate it': 'قيّمه', 'Rate {v} out of 10': 'قيّم {v} من 10',
  'Saved': 'محفوظ', 'Save to My list': 'احفظ في قائمتي', 'Share': 'مشاركة', 'Find it': 'تلاقيه فين',
  'Neighbouring picks': 'الاختيارات المجاورة', 'Image:': 'الصورة:',
  'Watch trailer': 'شاهد الإعلان', 'IMDb': 'IMDb', 'Watch on YouTube': 'شاهد على يوتيوب', 'YouTube': 'يوتيوب', 'Spotify': 'سبوتيفاي', 'Anghami': 'أنغامي',
  'Goodreads': 'Goodreads', 'Google Books': 'كتب جوجل', 'Open in Maps': 'افتح في الخرائط', 'Photos': 'صور', 'Menu & reviews': 'المنيو والتقييمات', 'Reviews': 'التقييمات',
  'How it’s made': 'طريقة التحضير', 'Specs': 'المواصفات', 'Video review': 'مراجعة فيديو', 'Google Play': 'جوجل بلاي', 'App Store': 'آب ستور',

  // search
  'Clear': 'مسح', 'Loading lists…': 'جاري تحميل القوائم…', '{n} results': '{n} نتيجة', '1 result': 'نتيجة واحدة',
  'No matches for “{q}”': 'لا نتائج لـ «{q}»', '#{rank} in {cat} · {meta}': '#{rank} في {cat} · {meta}',

  // toasts & misc
  'Saved to My list': 'اتحفظ في قائمتي', 'Removed from My list': 'اتشال من قائمتي', 'View': 'عرض',
  'Copied to clipboard': 'اتنسخ', 'Sharing isn’t available here': 'المشاركة مش متاحة هنا',
  'My Top 100 list': 'قائمتي في توب 100', 'My Top 100 Egypt list:': 'قائمتي في توب 100 مصر:',
  '{name} is #{rank} in Top 100 {cat} Egypt': '{name} في المركز #{rank} في توب 100 {cat} مصر',
  'Backup downloaded': 'تم تنزيل النسخة', 'Restored {s} saved and {r} rated': 'تم استرجاع {s} محفوظ و{r} تقييم', 'That file isn’t a Top 100 backup': 'الملف ده مش نسخة من توب 100',
  'Remove all saved items and your ratings from this device?': 'امسح كل المحفوظات والتقييمات من الجهاز ده؟', 'My list cleared': 'اتمسحت القائمة',
  'Top 100 installed': 'تم تثبيت توب 100', 'A new version is available': 'فيه نسخة جديدة', 'Reload': 'حدّث',
  'You’re offline. Saved lists still work.': 'أنت غير متصل. القوائم المحفوظة لسه شغالة.', 'Back online': 'رجع الاتصال',

  // stages
  'Number one': 'المركز الأول', 'On the podium': 'على منصة التتويج', 'In the top 10': 'ضمن أفضل 10',
  'Details & rate': 'التفاصيل والتقييم', 'Previous': 'السابق', 'Next': 'التالي', 'you gave {n}': 'أنت أعطيت {n}',
  'Now showing': 'يُعرض الآن', 'Now playing': 'يعمل الآن', 'Previous channel': 'القناة السابقة', 'Next channel': 'القناة التالية', 'CH': 'قناة',
  'Gate': 'بوابة', 'The Menu': 'المنيو', 'Chef’s top ten': 'أفضل 10 من الشيف', 'Top 100 · Egypt': 'توب 100 · مصر', 'Today’s top 10': 'أفضل 10 النهارده',
  'Top 10 {cat}': 'أفضل 10 {cat}',
  'Top 100 Egypt presents': 'توب 100 مصر تقدّم', 'To': 'إلى', 'Destination': 'الوجهة', 'Cold & hot picks': 'مشروبات ساقعة وسخنة', 'Open or close the fridge': 'افتح أو اقفل التلاجة',
  'Top 10 phones': 'أفضل 10 موبايلات', 'Brand': 'الماركة', 'Highlight': 'ميزة', 'Phones': 'موبايلات', 'Apps': 'تطبيقات', 'Top 10 apps': 'أفضل 10 تطبيقات',
  'The best 100 of everything in Egypt': 'أفضل 100 في كل حاجة في مصر', 'in': 'في',
  'Remote control': 'الريموت', 'Power': 'تشغيل/إيقاف', 'Input': 'المدخل', 'Last channel': 'القناة السابقة', 'Channel 1': 'القناة 1',
  'Volume up': 'علّي الصوت', 'Volume down': 'وطّي الصوت', 'Vol': 'صوت', 'Mute': 'كتم', 'Info': 'معلومات', 'Channel surf': 'تقليب القنوات',
  'Remote light/dark': 'ريموت فاتح/داكن', 'Disc shelf': 'رف الأسطوانات', 'Artist': 'الفنان', 'Year': 'السنة',
  'Album shelf. Left and right arrows browse; Enter opens the album, Escape closes it.': 'رف الأسطوانات. الأسهم يمين وشمال للتنقل، Enter لفتح الألبوم وEscape لقفله.',

  // content pages
  'At a glance': 'نظرة سريعة', 'Every category, side by side': 'كل الفئات جنب بعض', 'Average score': 'متوسط التقييم', 'Votes': 'الأصوات', 'Top theme': 'أبرز وسم',
  'Across all 10': 'في الفئات العشر', 'Highest rated everywhere': 'الأعلى تقييماً في كل الفئات', 'Browse by theme': 'تصفّح حسب الموضوع', 'Picks that share a vibe': 'اختيارات ليها نفس الروح',
  'Theme': 'موضوع', '{n} picks tagged “{tag}” across {c} categories.': '{n} اختيار بوسم «{tag}» في {c} فئات.',
  'A good place to start': 'بداية كويسة', 'Start with the number ones': 'ابدأ بالمراكز الأولى', 'You looked at these': 'اتفرجت على دول',
  'saved picks': 'اختيار محفوظ', 'ratings given': 'تقييم أعطيته', 'your average score': 'متوسط تقييمك', 'favourite category': 'فئتك المفضلة',
  'Your taste': 'ذوقك', 'You vs the community': 'أنت والمجتمع', 'You': 'أنت', 'Community': 'المجتمع',
  'Bigger fan than most': 'معجب أكتر من الأغلبية', 'Tougher than most': 'أصعب من الأغلبية',
  'Picked for you': 'مختار ليك', 'Because of what you like': 'بناءً على اللي بتحبه',
  'Accounts, ads or trackers': 'حسابات أو إعلانات أو تتبع',
  'Our story': 'حكايتنا', 'From a student project to your pocket': 'من مشروع طلابي لجيبك',
  'Today': 'النهارده', 'Top 100 is born': 'بداية توب 100',
  'A group of students in Egypt set out to end the “where should we go?” debate with one ranked list for every everyday choice.': 'مجموعة طلاب في مصر قرروا ينهوا خناقة «نروح فين؟» بقائمة مرتّبة لكل اختيار يومي.',
  'The first website': 'أول موقع',
  'Built with Laravel and a database: ten categories, a rating system, an admin panel and the orange mascot you still see today.': 'اتعمل بـ Laravel وقاعدة بيانات: عشر فئات ونظام تقييم ولوحة تحكم والشخصية البرتقالي اللي لسه شايفها لحد النهارده.',
  'Rebuilt for every phone': 'اتعمل من جديد لكل موبايل',
  'A fast web app you can install, that works offline and needs no account. Your ratings and list stay on your device.': 'تطبيق ويب سريع تقدر تثبّته، بيشتغل بدون إنترنت ومش محتاج حساب. تقييماتك وقائمتك بتفضل على جهازك.',
  'Arabic, English and pictures': 'عربي وإنجليزي وصور',
  'Every page now speaks both languages, and the picks come with posters, photos and logos.': 'كل صفحة بقت باللغتين، والاختيارات معاها بوسترات وصور ولوجوهات.',
  'What we believe': 'اللي بنؤمن بيه', 'Three promises': 'تلات وعود',
  'Less scrolling, more deciding': 'تقليب أقل وقرار أسرع',
  'One clear top 100 per category beats a thousand reviews. Start at the top and you are already in good hands.': 'قائمة توب 100 واضحة لكل فئة أحسن من ألف مراجعة. ابدأ من فوق وأنت في أمان.',
  'Made for Egypt': 'معمول لمصر',
  'From Umm Kulthum to koshary, the lists are about what people here actually watch, eat, read, visit and use.': 'من أم كلثوم للكشري، القوائم عن اللي الناس هنا بتتفرج عليه وتاكله وتقراه وتزوره وتستخدمه فعلاً.',
  'Yours, privately': 'ليك وبخصوصية',
  'No sign-up, no ads, no tracking. What you save and rate never leaves your device unless you share it.': 'من غير تسجيل ولا إعلانات ولا تتبع. اللي بتحفظه وتقيّمه مش بيخرج من جهازك إلا لو شاركته.',
  'How we rank': 'إزاي بنرتّب', 'What puts a pick in the top 100': 'إيه اللي بيدخّل الاختيار التوب 100',
  '<b>Popularity in Egypt.</b> How widely something is watched, played, read, visited or used here.': '<b>الشعبية في مصر.</b> قد إيه الحاجة بتتشاف أو بتتسمع أو بتتقري أو بتتزار أو بتستخدم هنا.',
  '<b>Acclaim.</b> Awards, critics and the reputation it has earned over the years.': '<b>الإشادة.</b> الجوايز والنقاد والسمعة اللي كسبتها على مر السنين.',
  '<b>Staying power.</b> Classics that people still talk about rank alongside today’s favourites.': '<b>الاستمرارية.</b> الكلاسيكيات اللي الناس لسه بتتكلم عنها جنب مفضلات النهارده.',
  '<b>Your vote.</b> Ratings you give are blended into the score you see, so the list reflects you too.': '<b>صوتك.</b> تقييماتك بتدخل في الدرجة اللي بتشوفها، فالقائمة بتعبّر عنك كمان.',
  'Credits': 'شكر وتقدير', 'Thanks to': 'شكراً لـ', 'Pictures': 'الصور', 'Fonts': 'الخطوط', 'Artwork': 'الرسومات', 'Made with': 'معمول بـ',
  'Posters, photos and logos come from Wikipedia and Wikimedia Commons. Each pick links to its source.': 'البوسترات والصور واللوجوهات من ويكيبيديا وويكيميديا كومنز، وكل اختيار فيه رابط لمصدره.',
  'Archivo, JetBrains Mono and Cairo, from Google Fonts.': 'Archivo وJetBrains Mono والقاهرة، من خطوط جوجل.',
  'The mascot and category illustrations were drawn for the original Top 100.': 'الشخصية ورسومات الفئات اترسمت لتوب 100 الأصلي.',
  'Plain HTML, CSS and JavaScript. No frameworks, no servers.': 'HTML وCSS وJavaScript بس، من غير أطر عمل ولا سيرفرات.',
  'Search everything': 'ابحث في كل حاجة',
  'Find any of the 1,000 picks by name in English or Arabic. Press / from anywhere.': 'لاقي أي اختيار من الـ 1,000 بالاسم بالعربي أو الإنجليزي. اضغط / من أي مكان.',
  'Works offline': 'بيشتغل بدون إنترنت', 'Lists you have opened are saved on your device, so they work on the metro too.': 'القوائم اللي فتحتها بتتحفظ على جهازك، فبتشتغل حتى في المترو.',
  'Install it': 'ثبّته', 'Add Top 100 to your home screen and it opens like a regular app.': 'ضيف توب 100 للشاشة الرئيسية وهيفتح زي أي تطبيق.',
  'Arabic & English': 'عربي وإنجليزي', 'Switch languages from the top bar. The whole layout flips for Arabic.': 'غيّر اللغة من الشريط العلوي، والتصميم كله بيتقلب للعربي.',
  'Your list': 'قائمتك', 'Heart picks to save them. Back up your list to a file and restore it on another device.': 'اضغط القلب علشان تحفظ. خد نسخة من قائمتك في ملف واسترجعها على جهاز تاني.',
  'Send any pick or your whole list to friends in one tap.': 'ابعت أي اختيار أو قائمتك كلها لصحابك بضغطة واحدة.',
  'Light & dark': 'فاتح وداكن', 'Follows your device, or pick one with the sun/moon button.': 'بيمشي مع جهازك، أو اختار بزرار الشمس/القمر.',
  'Can’t decide? Let the home page pick something random for you.': 'محتار؟ خلّي الصفحة الرئيسية تختار لك حاجة عشوائية.',
  'The score': 'الدرجة', 'How the score is worked out': 'الدرجة بتتحسب إزاي', 'Score': 'الدرجة', 'score × votes + your vote': 'الدرجة × الأصوات + صوتك', 'votes + 1': 'الأصوات + 1',
  'Every pick starts with a community score and a vote count. When you rate it, your vote joins the others, so the score you see moves a little toward yours. One vote among thousands nudges it; it never takes over.': 'كل اختيار بيبدأ بدرجة من المجتمع وعدد أصوات. لما تقيّمه صوتك بينضم للباقي، فالدرجة اللي بتشوفها بتتحرك شوية ناحية تقييمك. صوت واحد وسط آلاف بيأثر بسيط ومش بيسيطر.',
  'Example: 9.0 from 1,000 votes, and you give it 10 → (9.0 × 1,000 + 10) ÷ 1,001 = 9.0 → it rounds the same, but it counts.': 'مثال: 9.0 من 1,000 صوت وأنت أعطيته 10 ← (9.0 × 1,000 + 10) ÷ 1,001 = 9.0 ← التقريب نفسه، بس صوتك اتحسب.',
  'Ten lists, ten stages': 'عشر قوائم، عشر طرق عرض',
  'Each category shows its top 10 in its own way. Click or hover any item to see it in the spotlight.': 'كل فئة بتعرض أفضل 10 بطريقتها. اضغط أو عدّي على أي عنصر علشان تشوفه في الواجهة.',
  'A cinema screen with a film strip': 'شاشة سينما وشريط فيلم', 'A retro TV with a channel remote': 'تلفزيون قديم وريموت للقنوات', 'A turntable and a crate of records': 'جرامافون وصندوق أسطوانات',
  'A bookshelf of spines': 'رف كتب', 'Boarding passes to every destination': 'تذاكر سفر لكل وجهة', 'A printed restaurant menu': 'منيو مطعم', 'A café chalkboard': 'سبورة كافيه',
  'A fridge of bottles and cups': 'تلاجة مشروبات وأكواب', 'A phone display table': 'ترابيزة عرض موبايلات', 'A phone home screen': 'شاشة رئيسية لموبايل',
  'Features': 'المميزات', 'Everything it can do': 'كل اللي يقدر يعمله', 'Keyboard': 'لوحة المفاتيح', 'Shortcuts': 'الاختصارات', 'Open search': 'افتح البحث',
  'Move through search results and open one': 'اتنقل بين نتائج البحث وافتح واحدة', 'Previous / next pick when a pick is open': 'الاختيار السابق / التالي لما يكون فيه اختيار مفتوح', 'Close search or the open pick': 'اقفل البحث أو الاختيار المفتوح',
  'Do you track me?': 'هل بتتبعوني؟',
  'No. There are no ads, no analytics and no accounts. Pictures load from Wikimedia and fonts from Google Fonts; nothing else leaves your device.': 'لأ. مفيش إعلانات ولا تحليلات ولا حسابات. الصور بتيجي من ويكيميديا والخطوط من جوجل، وغير كده مفيش حاجة بتخرج من جهازك.',
  'Can I move my list to another phone?': 'أقدر أنقل قائمتي لموبايل تاني؟',
  'Yes. On My list, tap “Back up” to download a small file, then “Restore backup” on the other device.': 'أيوه. من «قائمتي» اضغط «نسخة احتياطية» علشان تنزّل ملف صغير، وبعدين «استرجع نسخة» على الجهاز التاني.',
};

/* ---------------- categories ---------------- */
export const CAT_AR = {
  movies: { name: 'أفلام', singular: 'فيلم', tagline: 'أفضل 100 فيلم مصري على الإطلاق', blurb: 'من كلاسيكيات الزمن الجميل لأفلام الشباك.' },
  series: { name: 'مسلسلات', singular: 'مسلسل', tagline: 'أفضل 100 مسلسل مصري', blurb: 'مسلسلات رمضان والمشاهد اللي الكل لسه بيحفظها.' },
  music: { name: 'موسيقى', singular: 'أغنية', tagline: 'استكشف أفضل 100 أغنية في مصر', blurb: 'عمالقة الطرب وأغاني البوب والموجة الجديدة.' },
  books: { name: 'كتب', singular: 'كتاب', tagline: 'أفضل 100 كتاب لكتّاب مصريين', blurb: 'روايات وكلاسيكيات شكّلت الأدب العربي.' },
  places: { name: 'أماكن', singular: 'مكان', tagline: 'أفضل 100 مكان تزوره في مصر', blurb: 'أهرامات ومعابد وواحات وشعاب وحواري القاهرة القديمة.' },
  restaurants: { name: 'مطاعم', singular: 'مطعم', tagline: 'جعان؟ اختار مطعم من التوب 100', blurb: 'ملوك الكشري وأساطير السمك ومطابخ حديثة.' },
  cafes: { name: 'كافيهات', singular: 'كافيه', tagline: 'أفضل 100 كافيه في مصر', blurb: 'قهاوي تاريخية ومحلات قهوة الكل بيحبها.' },
  drinks: { name: 'مشروبات', singular: 'مشروب', tagline: 'أفضل 100 مشروب بيحبه المصريين', blurb: 'قصب وكركديه وسوبيا وكل اللي بينهم.' },
  mobiles: { name: 'موبايلات', singular: 'موبايل', tagline: 'اختيار موبايلك الجاي بقى أسهل', blurb: 'الموبايلات اللي مصر بتشتريها وبتحبها.' },
  apps: { name: 'تطبيقات', singular: 'تطبيق', tagline: 'أفضل 100 تطبيق مستخدم في مصر', blurb: 'دفع وتوصيل ومواصلات وكل حاجة يومية.' },
};

/* ---------------- tags ---------------- */
const TAGS = {
  '1970s': 'السبعينات', '1980s': 'الثمانينات', '1990s': 'التسعينات', '2000s': 'الألفينات', '2010s': 'العقد الثاني', '2020s': 'العشرينات',
  '5G': '5G', 'AI': 'ذكاء اصطناعي', 'Absurdist': 'عبثي', 'Account': 'حساب', 'Action': 'أكشن', 'Adventure': 'مغامرة', 'Ahwa': 'قهوة بلدي', 'Alexandria': 'الإسكندرية',
  'Allegory': 'رمزي', 'Anthem': 'نشيد', 'Arabic': 'عربي', 'Archaeology': 'آثار', 'Architecture': 'عمارة', 'Arts': 'فنون', 'Asian': 'آسيوي', 'Audio': 'صوتيات',
  'BNPL': 'اشترِ الآن وادفع لاحقاً', 'Bakery': 'مخبز', 'Banking': 'بنوك', 'Bar': 'بار', 'Battery': 'بطارية', 'Beach': 'شاطئ', 'Beer': 'بيرة', 'Bestseller': 'الأكثر مبيعاً',
  'Bills': 'فواتير', 'Biography': 'سيرة', 'Birdwatching': 'مراقبة الطيور', 'Blended': 'مخلوط', 'Booking': 'حجز', 'Books': 'كتب', 'Brand': 'ماركة', 'Breakfast': 'فطار',
  'Browser': 'متصفح', 'Brunch': 'برانش', 'Budget': 'اقتصادي', 'Burgers': 'برجر', 'Bus': 'أتوبيس', 'Business': 'أعمال', 'Café': 'كافيه', 'Caller ID': 'كاشف المتصل',
  'Calls': 'مكالمات', 'Calming': 'مهدّئ', 'Camera': 'كاميرا', 'Cards': 'بطاقات', 'Careers': 'وظائف', 'Cars': 'عربيات', 'Casual': 'كاجوال', 'Chain': 'سلسلة',
  'Channels': 'قنوات', 'Chinese': 'صيني', 'Chocolate': 'شوكولاتة', 'Church': 'كنيسة', 'Classic': 'كلاسيكي', 'Classifieds': 'إعلانات مبوبة', 'Coffee': 'قهوة',
  'Colloquial': 'عامية', 'Comedy': 'كوميدي', 'Community': 'مجتمع', 'Compact': 'صغير الحجم', 'Contemporary': 'معاصر', 'Coptic': 'قبطي', 'Courier': 'شحن', 'Courses': 'كورسات',
  'Crafts': 'حرف', 'Creativity': 'إبداع', 'Crime': 'جريمة', 'Criticism': 'نقد', 'Cruise': 'رحلة نيلية', 'Culture': 'ثقافة', 'Dahab': 'دهب', 'Dairy': 'ألبان',
  'Delivery': 'توصيل', 'Desert': 'صحراء', 'Design': 'تصميم', 'Dessert': 'حلويات', 'Desserts': 'حلويات', 'Diet': 'دايت', 'Diner': 'داينر', 'Dining': 'مطاعم',
  'Discovery': 'استكشاف', 'Display': 'شاشة', 'Diving': 'غوص', 'Doughnuts': 'دونتس', 'Downtown': 'وسط البلد', 'Drama': 'دراما', 'Drama OST': 'أغنية مسلسل',
  'Durable': 'متين', 'Dystopia': 'ديستوبيا', 'E-commerce': 'تجارة إلكترونية', 'Editing': 'مونتاج', 'Education': 'تعليم', 'Egyptian': 'مصري', 'Email': 'بريد',
  'Energy': 'طاقة', 'Engineering': 'هندسة', 'Entertainment': 'ترفيه', 'Entry-level': 'فئة أولى', 'Epic': 'ملحمي', 'Espionage': 'جاسوسية', 'Essay': 'مقال',
  'Experimental': 'تجريبي', 'Family': 'عائلي', 'Fantasy': 'فانتازيا', 'Fashion': 'موضة', 'Fast Charging': 'شحن سريع', 'Fast Food': 'وجبات سريعة', 'Feminist': 'نسوي',
  'Feteer': 'فطير', 'File Sharing': 'مشاركة ملفات', 'Film': 'فيلم', 'Fine Dining': 'مطاعم راقية', 'Fintech': 'تكنولوجيا مالية', 'Flagship': 'رائد', 'Foldable': 'قابل للطي',
  'Folk': 'فولكلور', 'Food': 'أكل', 'Fortress': 'قلعة', 'Fossils': 'حفريات', 'French': 'فرنسي', 'Fruit': 'فاكهة', 'Gaming': 'ألعاب', 'Garden': 'حديقة', 'Gardens': 'حدائق',
  'Gate': 'بوابة', 'Geography': 'جغرافيا', 'Global': 'عالمي', 'Government': 'حكومي', 'Grills': 'مشويات', 'Grocery': 'بقالة', 'Health': 'صحة', 'Healthy': 'صحي',
  'Heliopolis': 'مصر الجديدة', 'Herbal': 'أعشاب', 'Heritage': 'تراث', 'Hiking': 'تسلّق', 'Historic': 'تاريخي', 'Historical': 'تاريخي', 'History': 'تاريخ',
  'Home Cooking': 'أكل بيتي', 'Horror': 'رعب', 'Hot': 'سخن', 'Hotel': 'فندق', 'Hotels': 'فنادق', 'IPAF': 'البوكر العربية', 'Ice Cream': 'آيس كريم', 'Iconic': 'أيقوني',
  'Inspiration': 'إلهام', 'Instant': 'فوري', 'International': 'عالمي', 'Internet': 'إنترنت', 'Investing': 'استثمار', 'Islamic': 'إسلامي', 'Islamic Cairo': 'القاهرة الإسلامية',
  'Island': 'جزيرة', 'Italian': 'إيطالي', 'Jobs': 'وظائف', 'Juice': 'عصير', 'Koshari': 'كشري', 'Lake': 'بحيرة', 'Lakes': 'بحيرات', 'Landmark': 'معلم', 'Language': 'لغات',
  'Late Era': 'العصر المتأخر', 'Lebanese': 'لبناني', 'Legal': 'قانوني', 'Library': 'مكتبة', 'Lifestyle': 'لايف ستايل', 'Lite': 'خفيف', 'Literary': 'أدبي',
  'Live Music': 'موسيقى حية', 'Local': 'محلي', 'Lounge': 'لاونج', 'Luxor': 'الأقصر', 'Maadi': 'المعادي', 'Mahraganat': 'مهرجانات', 'Mall': 'مول', 'Malt': 'شعير',
  'Mamluk': 'مملوكي', 'Maps': 'خرائط', 'Marina': 'مارينا', 'Marine Life': 'حياة بحرية', 'Market': 'سوق', 'Marketplace': 'سوق إلكتروني', 'Mediterranean': 'متوسطي',
  'Meetings': 'اجتماعات', 'Memoir': 'مذكرات', 'Memorial': 'نصب تذكاري', 'Mental Health': 'صحة نفسية', 'Messaging': 'مراسلة', 'Mezze': 'مزّة', 'Mid-range': 'فئة متوسطة',
  'Milk': 'لبن', 'Milkshake': 'ميلك شيك', 'Mocktail': 'موكتيل', 'Modern': 'حديث', 'Modernist': 'حداثي', 'Monastery': 'دير', 'Monument': 'أثر', 'Mosque': 'مسجد',
  'Movies': 'أفلام', 'Mummies': 'مومياوات', 'Museum': 'متحف', 'Music': 'موسيقى', 'Musical': 'موسيقي', 'Mystery': 'غموض', 'Nature': 'طبيعة', 'Navigation': 'ملاحة',
  'Necropolis': 'جبانة', 'Neighbourhood': 'حي', 'Networking': 'تواصل مهني', 'New Cairo': 'القاهرة الجديدة', 'News': 'أخبار', 'Nightlife': 'سهر', 'Nile': 'النيل',
  'Nile View': 'على النيل', 'Non-Alcoholic': 'بدون كحول', 'Nonfiction': 'غير روائي', 'Novel': 'رواية', 'Novella': 'رواية قصيرة', 'Nubian': 'نوبي', 'Nubian Pop': 'بوب نوبي',
  'Oasis': 'واحة', 'Offal': 'كوارع وممبار', 'Ottoman': 'عثماني', 'Palace': 'قصر', 'Park': 'حديقة', 'Patisserie': 'حلواني', 'Patriotic': 'وطني', 'Payments': 'مدفوعات',
  'Performance': 'أداء', 'Pharaonic': 'فرعوني', 'Pharmacy': 'صيدلية', 'Philosophy': 'فلسفة', 'Photos': 'صور', 'Pigeon': 'حمام', 'Pioneer': 'رائد', 'Pizza': 'بيتزا',
  'Play': 'مسرحية', 'Podcasts': 'بودكاست', 'Poetry': 'شعر', 'Political': 'سياسي', 'Pop': 'بوب', 'Popular': 'شعبي', 'Portrait': 'بورتريه', 'Premium': 'فاخر',
  'Productivity': 'إنتاجية', 'Promenade': 'كورنيش', 'Proptech': 'عقارات رقمية', 'Protest': 'احتجاج', 'Pub': 'بار', 'Pyramid View': 'على الأهرامات', 'Pyramids': 'أهرامات',
  'Quick': 'سريع', 'Ramadan': 'رمضان', 'Rap': 'راب', 'Real Estate': 'عقارات', 'Realism': 'واقعية', 'Red Sea': 'البحر الأحمر', 'Refreshing': 'منعش', 'Religion': 'دين',
  'Religious': 'ديني', 'Repairable': 'قابل للإصلاح', 'Resort': 'منتجع', 'Restaurant': 'مطعم', 'Revolution': 'ثورة', 'Rice': 'رز', 'Rides': 'مشاوير', 'Road': 'طريق',
  'Roaster': 'محمصة', 'Rock': 'روك', 'Roman': 'روماني', 'Romance': 'رومانسي', 'Rooftop': 'روف', 'Royal': 'ملكي', 'S Pen': 'قلم S', 'Saga': 'ملحمة', 'Sandwiches': 'ساندوتشات',
  'Satire': 'ساخر', 'Savings': 'ادخار', 'School': 'مدرسة', 'Sci-Fi': 'خيال علمي', 'Sea View': 'على البحر', 'Seafood': 'مأكولات بحرية', 'Search': 'بحث', 'Seaside': 'ساحلي',
  'Series': 'مسلسل', 'Services': 'خدمات', 'Shaabi': 'شعبي', 'Shaabi Pop': 'بوب شعبي', 'Shawarma': 'شاورما', 'Shipping': 'شحن', 'Shisha': 'شيشة', 'Shopping': 'تسوق',
  'Short Stories': 'قصص قصيرة', 'Sinai': 'سيناء', 'Sitcom': 'سيت كوم', 'Skills': 'مهارات', 'Smoothie': 'سموذي', 'Snorkelling': 'سنوركل', 'Social': 'تواصل اجتماعي',
  'Soda': 'مشروب غازي', 'Specialty': 'قهوة مختصة', 'Spiritual': 'روحاني', 'Sports': 'رياضة', 'Stays': 'إقامة', 'Storage': 'تخزين', 'Streaming': 'بث', 'Street': 'شارع',
  'Street Food': 'أكل شارع', 'Study Spot': 'مكان للمذاكرة', 'Summer': 'صيفي', 'Super App': 'تطبيق شامل', 'Sushi': 'سوشي', 'Sweet': 'حلو', 'Synagogue': 'معبد يهودي',
  'Syrian': 'سوري', 'Tarab': 'طرب', 'Tea': 'شاي', 'Telecom': 'اتصالات', 'Temple': 'معبد', 'Text': 'نصوص', 'Thai': 'تايلاندي', 'Thriller': 'إثارة', 'Tombs': 'مقابر',
  'Traditional': 'تقليدي', 'Traffic': 'مرور', 'Transport': 'مواصلات', 'Travel': 'سفر', 'Trending': 'رائج', 'Turkish': 'تركي', 'UNESCO': 'يونسكو', 'Updates': 'تحديثات',
  'Upper Egypt': 'الصعيد', 'Utilities': 'خدمات', 'Value': 'قيمة مقابل سعر', 'Video': 'فيديو', 'Views': 'إطلالات', 'Village': 'قرية', 'Vlogging': 'فلوج', 'WWII': 'الحرب العالمية الثانية',
  'Wallet': 'محفظة', 'War': 'حرب', 'Water': 'مياه', 'Web': 'ويب', 'West Cairo': 'غرب القاهرة', 'Wildlife': 'حياة برية', 'Winter': 'شتوي', 'Work': 'شغل', 'Yemeni': 'يمني',
  'Zamalek': 'الزمالك',
};
