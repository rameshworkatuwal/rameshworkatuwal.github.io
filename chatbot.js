/* ============================================================
   chatbot.js — "Ask Ritesh" assistant.
   Self-contained: answers come from the site's own content, no API
   key, no server. Understands English and romanized Nepali.
   Pairs with chatbot.css (loaded automatically).
   ============================================================ */
(function () {
  'use strict';
  if (window.__rkBot) return;
  window.__rkBot = true;

  var VERSION = '20261230p';
  var STORE = 'rk-bot-v1';
  var EMAIL = 'riteshkatwal25@gmail.com';

  /* ---------- knowledge ---------- */
  // Each intent: keywords (matched as word prefixes), replies in en / ne
  // (romanized Nepali). A reply is a list of variants; "||" splits one reply
  // into separate chat bubbles. "more" is the deeper answer for "tell me more".
  // {n} becomes ", <visitor name>" once we know it.
  var K = [
    {
      id: 'greet',
      k: ['hi', 'hello', 'hey', 'hii', 'hiii', 'helo', 'namaste', 'namaskar', 'hola', 'yo', 'sup', 'good morning', 'good evening', 'good afternoon', 'k cha', 'kasto cha', 'sanchai', 'oi'],
      weak: true,
      en: ["Hey{n}! 👋 Good to see you here.||What brings you by? Looking to hire, collaborate, or just curious about Ritesh?", "Hello{n}! Nice of you to stop by.||I know pretty much everything on this site, so ask me anything about Ritesh's work."],
      ne: ["Namaste{n}! 🙏 Swagat cha.||K kura ma help garu? Kaam ko lagi ho ki Ritesh ko barema jannu matra?", "Hajur namaste{n}! Aaunu bhayeko ma khusi lagyo.||Ritesh ko barema je pani sodhnus, ma batauchu."],
      s: ['about', 'whyhire', 'portfolio', 'contact']
    },
    {
      id: 'howareyou',
      k: ['how are you', 'how r u', 'how are u', 'hows it going', 'how is it going', 'whats up', 'wassup', 'k xa', 'k cha', 'kasto cha', 'sanchai hunuhuncha', 'thik cha', 'kasto chau', 'kasto hunuhuncha'],
      en: ["Doing great, thanks for asking{n}! 😊 Always happy when someone drops by.||How about you? Anything I can help you find?", "All good here! Just hanging out on Ritesh's site waiting for good questions.||Got one for me?"],
      ne: ["Ekdam thik cha, sodhnu bhayeko ma dhanyabad{n}! 😊||Tapai lai kasto cha? K ma help garu?", "Sanchai cha! Ritesh ko site ma basera ramro prashna ko parkhai gardai thiye.||Sodhnus na k jannu cha?"],
      s: ['about', 'fun', 'portfolio']
    },
    {
      id: 'about',
      k: ['who', 'about', 'ritesh', 'rameshwor', 'introduce', 'intro', 'tell me about', 'ko ho', 'ko hun', 'ko hunuhuncha', 'chinaunu', 'barema', 'bio', 'profile', 'summary', 'what does he do', 'what he do'],
      weak: true,
      en: ["Rameshwor Katuwal (Ritesh) is a video editor, photographer and content creator, Kathmandu-born and now living in Dubai. 🎬||He's spent 7+ years making content that people actually watch: short-form edits, travel photography, SEO writing, and even a Nepali history channel with 28K+ followers."],
      ne: ["Rameshwor Katuwal (Ritesh) video editor, photographer ra content creator hunuhuncha. Kathmandu ma janmanu bhayo, ahile Dubai ma hunuhuncha. 🎬||7+ barsa dekhi manche le sachikai herne content banaudai aaunu bhayeko cha: short video edit, travel photo, SEO writing, ra 28K+ followers bhayeko Nepali itihas ko channel pani."],
      more: {
        en: "What makes him a bit different is the mix: he's a creative who also did real accounting work for years.||So he edits like a storyteller but thinks about results like a numbers person. Clients get both the craft and the reporting.",
        ne: "Uhaa ko khas kura bhaneko mix ho: creative manche, tara barsau samma accounting ko kaam pani garnu bhayeko.||Tesaile storyteller jasto edit garnu huncha, tara result ko hisab pani bujhnu huncha."
      },
      l: [['About', 'about.html']],
      s: ['more', 'experience', 'whyhire']
    },
    {
      id: 'whyhire',
      k: ['why hire', 'why should', 'why him', 'why ritesh', 'what makes', 'strength', 'strengths', 'best at', 'good editor', 'worth', 'kina rakhne', 'kina hire', 'kina choose', 'unique', 'different'],
      en: ["Honestly? Three reasons. 🙌||1. Speed with quality: as a freelancer he shipped up to 5 finished short videos a day, with thumbnails and subtitles.\n2. He knows what goes viral: his own history channel has videos past 500K–1M+ views.\n3. He's all-round: editing, shooting, SEO writing and reporting, so you don't need three different people."],
      ne: ["Sidha bhannu parda, tin ota karan. 🙌||1. Chito ra ramro: freelance ma din ko 5 ota samma video, thumbnail ra subtitle sahit deliver garnu bhayo.\n2. Viral k huncha thaha cha: afnai channel ka video 500K–1M+ views pugeka chan.\n3. All-rounder: edit, shoot, SEO writing ra report, sabai eutai manche bata."],
      l: [['See his work', 'portfolio.html']],
      s: ['availability', 'video', 'contact']
    },
    {
      id: 'location',
      k: ['where', 'location', 'live', 'lives', 'based', 'dubai', 'uae', 'kathmandu', 'country', 'city', 'kaha', 'kata', 'basnu', 'bascha', 'sharjah', 'where is he from'],
      en: ["He lives in Dubai right now 🌇, and can work anywhere in Dubai or Sharjah, or remotely.||Home is Kathmandu, Nepal, which is probably why so much of his photography is from there."],
      ne: ["Ahile Dubai ma basnu huncha 🌇, Dubai, Sharjah wa remote jata pani kaam garna milcha.||Ghar chai Kathmandu, Nepal. Tesaile uhaa ka dherai photo Nepal kai chan."],
      more: {
        en: "He moved to Dubai on 2 August 2026. He wrote about those first three months on his blog, and it's a really honest read.",
        ne: "2 August 2026 ma Dubai aaunu bhayo. Pahila ko 3 mahina ko katha blog ma lekhnu bhayeko cha, ekdam dil chune lekh cha."
      },
      l: [['3 Months in Dubai', '3-months-in-dubai.html']],
      s: ['more', 'availability', 'contact']
    },
    {
      id: 'contact',
      k: ['contact', 'email', 'mail', 'reach', 'message', 'touch', 'talk to him', 'connect', 'sampark', 'phone', 'number', 'whatsapp', 'call', 'dm'],
      en: ["Easiest way is email: " + EMAIL + " ✉️||He's also on LinkedIn and Instagram if you prefer a DM. Tell him what you're working on and he'll get back to you."],
      ne: ["Sabai bhanda sajilo email ho: " + EMAIL + " ✉️||LinkedIn ra Instagram ma pani DM garna saknu huncha. K kaam ho bhanera lekhnus, uhaa reply garnu huncha."],
      l: [['Send email', 'mailto:' + EMAIL], ['LinkedIn', 'https://www.linkedin.com/in/riteshkatwal/'], ['Instagram', 'https://www.instagram.com/riteshhrk/']],
      copy: true,
      s: ['availability', 'whyhire']
    },
    {
      id: 'availability',
      k: ['available', 'availability', 'hire', 'hiring', 'job', 'vacancy', 'freelance', 'contract', 'part time', 'full time', 'part-time', 'full-time', 'open to', 'work with', 'rate', 'rates', 'price', 'charge', 'cost', 'salary', 'pay', 'budget', 'talab', 'kaam', 'jagir', 'khali', 'paisa', 'rakhna', 'project for'],
      en: ["Good news{n}: yes, he's available! 🎉||He's open to full-time roles, and also takes contract, part-time and freelance work, in Dubai, Sharjah or remote.\n\nRates depend on the project, so the quickest route is a short email to " + EMAIL + " with what you need."],
      ne: ["Ramro khabar{n}: hajur, uhaa available hunuhuncha! 🎉||Full-time job, ani contract, part-time ra freelance kaam pani garnu huncha, Dubai, Sharjah wa remote.\n\nRate project anusar huncha, tesaile k chahiyeko ho " + EMAIL + " ma chhoto email garnus."],
      l: [['Send email', 'mailto:' + EMAIL]],
      copy: true,
      s: ['whyhire', 'experience', 'portfolio']
    },
    {
      id: 'experience',
      k: ['experience', 'career', 'worked', 'company', 'companies', 'employer', 'history', 'cv', 'resume', 'background', 'years', 'anubhav', 'barsa', 'kati barsa', 'prabhu', 'jwc', 'hansikar', 'top nepal', 'ims', 'previous', 'past'],
      en: ["7+ years, six roles, and a nice mix of creative and business work. 💼||• Freelance Video Editor, Remote (Dec 2025 – Apr 2026)\n• Junior Accountant & Social Media Manager, Prabhu Motors (Oct 2021 – Jan 2026)\n• SEO Content Editor, JWC India (Mar 2024 – Dec 2025)\n• SEO Content Writer, Hansikar (Nov 2022 – Mar 2024)\n• Content Writer, Top Nepal (Apr 2020 – Nov 2022)\n• Sales Executive, IMS Group Nepal (Oct 2017 – Jan 2019)"],
      ne: ["7+ barsa, 6 ota role, creative ra business duwai ko ramro mix. 💼||• Freelance Video Editor, Remote (Dec 2025 – Apr 2026)\n• Junior Accountant & Social Media Manager, Prabhu Motors (Oct 2021 – Jan 2026)\n• SEO Content Editor, JWC India (Mar 2024 – Dec 2025)\n• SEO Content Writer, Hansikar (Nov 2022 – Mar 2024)\n• Content Writer, Top Nepal (Apr 2020 – Nov 2022)\n• Sales Executive, IMS Group Nepal (Oct 2017 – Jan 2019)"],
      more: {
        en: "The longest stint was Prabhu Motors, over four years. He kept the books in Tally ERP and, at the same time, ran their TikTok, Facebook, Instagram and YouTube.||Then at JWC India he moved from writing to editing a whole team's SEO content and reporting on it daily, weekly and monthly.",
        ne: "Sabai bhanda lamo Prabhu Motors ma, 4 barsa bhanda badi. Tally ERP ma account herne, sangai TikTok, Facebook, Instagram ra YouTube pani chalaune.||JWC India ma chai team ko SEO content edit garne ra daily, weekly, monthly report banaune kaam garnu bhayo."
      },
      l: [['Experience', 'experience.html']],
      s: ['more', 'skills', 'availability']
    },
    {
      id: 'skills',
      k: ['skill', 'skills', 'tool', 'tools', 'software', 'what is he good at', 'whats he good at', 'expertise', 'speciali', 'service', 'services', 'offer', 'what can', 'seep', 'k k', 'janchan', 'audaincha', 'excel', 'canva', 'figma', 'seo', 'marketing', 'abilities'],
      en: ["Here's his toolbox 🧰||• Video: Premiere Pro, CapCut, Filmora, scripting, subtitles, thumbnails\n• Photo: Lightroom, Canon & Sony cameras\n• Marketing: SEO, content strategy, social media, campaign reports\n• Accounts: Tally ERP / Prime, bookkeeping, bank reconciliation\n• Everyday: Excel, Google Workspace, Canva, Figma (basic), HTML/CSS"],
      ne: ["Uhaa ko toolbox 🧰||• Video: Premiere Pro, CapCut, Filmora, script, subtitle, thumbnail\n• Photo: Lightroom, Canon ra Sony camera\n• Marketing: SEO, content strategy, social media, report\n• Accounts: Tally ERP / Prime, bookkeeping, bank reconciliation\n• Aru: Excel, Google Workspace, Canva, Figma (basic), HTML/CSS"],
      l: [['Skills', 'skills.html']],
      s: ['video', 'photo', 'certifications']
    },
    {
      id: 'video',
      k: ['video', 'edit', 'editing', 'editor', 'premiere', 'capcut', 'filmora', 'reel', 'reels', 'short', 'shorts', 'subtitle', 'thumbnail', 'color grad', 'colour grad', 'motion', 'youtube video', 'ad', 'ads', 'promo'],
      en: ["Ah, video editing, that's where he really shines! 🎬||He cuts short-form for TikTok, Reels and Shorts: a hook in the first second, captions, colour grade, thumbnail, done.\n\nAs a freelancer he delivered up to 5 of these a day, and his own channel has edits that crossed 500K–1M+ views."],
      ne: ["Video editing, yo ta uhaa ko asli kaam ho! 🎬||TikTok, Reels ra Shorts ko lagi short video: pahilo second mai hook, caption, colour grade, thumbnail, sabai.\n\nFreelance ma din ko 5 ota samma deliver garnu bhayo, ra afnai channel ka video 500K–1M+ views pugeka chan."],
      more: {
        en: "A few highlights in the portfolio: adventure edits for Baba Adventure, social videos for Prabhu Motors, and Street Dogs, a Nepali rap music video he shot, directed and edited for his nephew Rabin Budhathoki.",
        ne: "Portfolio ma kehi ramra kaam: Baba Adventure ko adventure edit, Prabhu Motors ko social video, ra Street Dogs, bhanja Rabin Budhathoki ko Nepali rap music video, jun uhaa le aafai shoot, direct ra edit garnu bhayo."
      },
      l: [['See video work', 'portfolio.html']],
      s: ['more', 'channels', 'availability']
    },
    {
      id: 'photo',
      k: ['photo', 'photos', 'photography', 'photographer', 'picture', 'pictures', 'shoot', 'camera', 'gear', 'canon', 'sony', 'gopro', 'dji', 'lens', 'lightroom', 'tasbir', 'foto'],
      en: ["He loves this one 📸 Travel, street, festival and sports, from Nepal all the way to the Swiss Alps and Brno in the Czech Republic.||Cameras he's comfortable with: Canon EOS 2000D, 200D Mark II, Sony α6600, α7 III, GoPro and DJI Osmo Pocket 3."],
      ne: ["Yo ta uhaa ko man parne kaam 📸 Travel, street, festival ra sports, Nepal dekhi Switzerland ko Alps ra Czech Republic ko Brno samma.||Camera: Canon EOS 2000D, 200D Mark II, Sony α6600, α7 III, GoPro ra DJI Osmo Pocket 3."],
      more: {
        en: "Some albums worth opening: Switzerland, Brno, Tihar 2024, Kaleshwor Mahadev, Betana Wetland (wildlife) and a football match in Prague.",
        ne: "Herna layak album: Switzerland, Brno, Tihar 2024, Kaleshwor Mahadev, Betana Wetland (wildlife) ra Prague ko football match."
      },
      l: [['Photography', 'photography.html'], ['Gear', 'portfolio.html']],
      s: ['more', 'portfolio', 'video']
    },
    {
      id: 'portfolio',
      k: ['portfolio', 'work', 'works', 'sample', 'samples', 'project', 'projects', 'show', 'example', 'examples', 'gallery', 'album', 'kaam dekhau', 'herna', 'dekhau'],
      weak: true,
      en: ["Best way to get a feel for him is to see the work ✨||The portfolio has video edits (Baba Adventure, Prabhu Motors, the Street Dogs music video), photo albums like Switzerland, Brno and Tihar 2024, and the camera gear he uses."],
      ne: ["Uhaa lai bujhna kaam herna sabai bhanda ramro ✨||Portfolio ma video edit (Baba Adventure, Prabhu Motors, Street Dogs music video), Switzerland, Brno, Tihar 2024 jasta photo album, ra camera gear chan."],
      l: [["Ritesh's Portfolio", 'portfolio.html'], ['Photography', 'photography.html']],
      s: ['video', 'photo', 'contact']
    },
    {
      id: 'channels',
      k: ['channel', 'channels', 'youtube', 'tiktok', 'subscriber', 'subscribers', 'follower', 'followers', 'history channel', 'nepal history', 'mythology', 'gizmokura', 'vlog', 'creator', 'viral', 'views'],
      en: ["Oh, this is a fun one! 🔥 He started Nepal History Channel, retelling Nepal's myths, legends and forgotten history in short videos.||It's grown to 28K+ followers across YouTube, TikTok and Instagram, with several videos going viral.\n\nHe also has Ritesh Katwal (travel & culture) and GizmoKura (tech reviews) on YouTube."],
      ne: ["Yo ta maja ko kura! 🔥 Uhaa le Nepal History Channel suru garnu bhayo, Nepal ka mithak, katha ra birsiyeko itihas chhota video ma.||YouTube, TikTok ra Instagram ma 28K+ followers pugyo, dherai video viral bhaye.\n\nYouTube ma Ritesh Katwal (travel) ra GizmoKura (tech review) pani cha."],
      l: [['Channels', 'youtube.html'], ['TikTok', 'https://www.tiktok.com/@nepalhistory.chan']],
      s: ['video', 'social', 'fun']
    },
    {
      id: 'social',
      k: ['social', 'instagram', 'insta', 'ig', 'linkedin', 'facebook', 'fb', 'follow', 'handle', 'account', 'accounts'],
      en: ["Come say hi 👋||• Instagram @riteshhrk\n• LinkedIn /in/riteshkatwal\n• YouTube @RiteshKatwal\n• Facebook"],
      ne: ["Yaha bhetnus 👋||• Instagram @riteshhrk\n• LinkedIn /in/riteshkatwal\n• YouTube @RiteshKatwal\n• Facebook"],
      l: [['Instagram', 'https://www.instagram.com/riteshhrk/'], ['LinkedIn', 'https://www.linkedin.com/in/riteshkatwal/'], ['YouTube', 'https://www.youtube.com/@RiteshKatwal'], ['Facebook', 'https://www.facebook.com/profile.php?id=100063894348763']],
      s: ['channels', 'contact']
    },
    {
      id: 'education',
      k: ['education', 'study', 'studied', 'degree', 'university', 'college', 'bachelor', 'qualification', 'padhai', 'padhnu', 'padheko', 'bbs', 'school'],
      en: ["He has a Bachelor of Business Studies (BBS) 🎓||That business side is why he's comfortable with reports, numbers and accounts, not just the creative stuff."],
      ne: ["Uhaa le Bachelor of Business Studies (BBS) padhnu bhayo 🎓||Tesaile creative matra haina, report, number ra account ma pani dakshya hunuhuncha."],
      s: ['certifications', 'experience']
    },
    {
      id: 'certifications',
      k: ['certificat', 'certified', 'course', 'courses', 'training', 'linkedin learning', 'license'],
      en: ["He keeps learning 📚 Four LinkedIn Learning certificates so far:||• Understanding Logistics\n• Excel Essential Training (Microsoft 365)\n• Accounting Foundations: Bookkeeping\n• Communicating with Confidence"],
      ne: ["Uhaa sikdai nai hunuhuncha 📚 LinkedIn Learning ka 4 ota certificate:||• Understanding Logistics\n• Excel Essential Training (Microsoft 365)\n• Accounting Foundations: Bookkeeping\n• Communicating with Confidence"],
      l: [['Certifications', 'skills.html#certifications']],
      s: ['skills', 'education']
    },
    {
      id: 'languages',
      k: ['language', 'languages', 'speak', 'english', 'hindi', 'nepali', 'bhasa', 'bolnu', 'arabic'],
      en: ["Three: Nepali (native), English and Hindi, both fluent. 🗣️||So whether your audience is in Nepal, India or the Gulf, he can write and edit for them."],
      ne: ["Tin ota: Nepali (matri bhasa), English ra Hindi, duwai ramro. 🗣️||Tesaile Nepal, India wa Gulf jaha ko audience bhaye pani content banauna saknu huncha."],
      s: ['about', 'contact']
    },
    {
      id: 'accounting',
      k: ['accounting', 'accountant', 'accounts', 'bookkeeping', 'finance', 'invoice', 'reconciliation', 'tally', 'lekha', 'hisab'],
      en: ["Yep, the creative guy does accounts too 😄||At Prabhu Motors (2021–2026) he handled invoices, receipts, payments and bank reconciliations in Tally ERP, and supported monthly bookkeeping and reporting."],
      ne: ["Hajur, creative manche le account pani herchan 😄||Prabhu Motors ma (2021–2026) Tally ERP ma invoice, receipt, payment, bank reconciliation, ra monthly bookkeeping ra report ko kaam garnu bhayo."],
      s: ['experience', 'skills']
    },
    {
      id: 'fun',
      k: ['hobby', 'hobbies', 'free time', 'fun', 'interest', 'interests', 'passion', 'like to do', 'enjoy', 'football', 'travel', 'personality', 'what is he like', 'whats he like', 'kasto manche', 'man parne', 'ruchi', 'shokh'],
      en: ["From everything on this site, you can tell what he loves: ✈️ travelling with a camera, ⚽ football (he even shot for Manamaiju FC and a match in Prague), 📜 Nepal's history and myths, and 💻 tech, which is why GizmoKura exists.||Basically someone who can't go anywhere without turning it into a story."],
      ne: ["Site herda nai thaha huncha uhaa lai k man parcha: ✈️ camera boki ghumna, ⚽ football (Manamaiju FC ra Prague ko match pani khichnu bhayo), 📜 Nepal ko itihas ra katha, ani 💻 tech, tesaile GizmoKura cha.||Jaha gaye pani katha banai halne manche!"],
      s: ['channels', 'photo', 'blog']
    },
    {
      id: 'blog',
      k: ['blog', 'story', 'stories', 'writing', 'article', 'post', 'dubai journey', '3 months', 'three months', 'katha'],
      en: ["He writes a personal blog ✍️ The latest is \"3 Months in Dubai\": leaving home on 2 August 2026 and everything that came after the airport.||It's short and very real. Worth a read."],
      ne: ["Uhaa personal blog lekhnu huncha ✍️ Pachillo \"3 Months in Dubai\": 2 August 2026 ma ghar chodeko din dekhi ko yatra.||Chhoto, tara ekdam man chune lekh cha."],
      l: [['Read the blog', 'blog.html'], ['3 Months in Dubai', '3-months-in-dubai.html']],
      s: ['location', 'fun']
    },
    {
      id: 'sports',
      k: ['sport', 'sports', 'score', 'scores', 'match', 'live score', 'cricket', 'premier league', 'khel', 'fixtures'],
      en: ["Football fan? ⚽ There's a Live Sports page on the site with live scores and fixtures."],
      ne: ["Football man parcha? ⚽ Site ma Live Sports page cha, live score ra fixtures herna milcha."],
      l: [['Live Sports', 'sports.html']],
      s: ['fun', 'portfolio']
    },
    {
      id: 'personal',
      k: ['age', 'old', 'how old', 'married', 'wife', 'girlfriend', 'gf', 'single', 'family', 'religion', 'birthday', 'umer', 'biha', 'kati barsa ko', 'address', 'salary of'],
      en: ["Ha, that's a bit personal for me to share{n} 🙈||I stick to his work stuff. If you'd like to know him better, just drop him a message, he's friendly!"],
      ne: ["Haha, yo ali personal kura bhayo{n} 🙈||Ma kaam sanga sambandhit kura matra batauchu. Najik bata chinna man cha bhane uhaa lai message garnus, ekdam friendly hunuhuncha!"],
      s: ['contact', 'fun']
    },
    {
      id: 'joke',
      k: ['joke', 'funny', 'make me laugh', 'hasau', 'jokes', 'bore', 'bored'],
      en: ["Why did the video editor break up with the timeline? 🎞️||Too many cuts, not enough commitment. 😄", "A video editor's favourite drink? ☕||Anything that renders him awake. 😄"],
      ne: ["Video editor le timeline sanga break up kina garyo? 🎞️||Cut dherai, commitment kam! 😄", "Editor ko man parne kura k ho? ☕||Render sakiyeko notification! 😄"],
      s: ['video', 'fun']
    },
    {
      id: 'compliment',
      k: ['nice site', 'cool site', 'great site', 'love the site', 'love this', 'beautiful', 'amazing', 'impressive', 'good work', 'well done', 'website ramro', 'dami', 'kadak', 'jhakkas'],
      en: ["Aww, thank you{n}! 🥹 I'll pass that on to Ritesh, he put a lot of love into it.||Want to see the work that inspired it?"],
      ne: ["Aww, dhanyabad{n}! 🥹 Ritesh lai bhandinchu, uhaa le dherai maya le banaunu bhayeko ho.||Uhaa ko kaam herna chahanu huncha?"],
      s: ['portfolio', 'channels']
    },
    {
      id: 'bot',
      k: ['are you a bot', 'are you human', 'are you real', 'are you ritesh', 'are you ai', 'you a bot', 'bot', 'robot', 'human', 'real person', 'timi ko', 'tapai ko', 'chatgpt', 'who made', 'who built', 'your name', 'timro naam', 'k ho timi'],
      en: ["I'm Ritesh's little assistant 🤖 I live on this site and know everything on its pages.||I'm not Ritesh himself though. For anything real, " + EMAIL + " reaches him directly."],
      ne: ["Ma Ritesh ko sano assistant hu 🤖 Yo site ma basdachu ra yaha ka sabai kura thaha cha.||Tara ma Ritesh aafai haina. Sidhai kura garna " + EMAIL + " ma email garnus."],
      s: ['about', 'contact']
    },
    {
      id: 'thanks',
      k: ['thanks', 'thank', 'thx', 'ty', 'tnx', 'dhanyabad', 'dhanyavad', 'thank you'],
      en: ["You're welcome{n}! 😊 Anything else you're curious about?", "Anytime{n}! If you end up working with him, I think you'll enjoy it. 🙌"],
      ne: ["Swagat cha{n}! 😊 Aru kei jannu cha?", "Jaile pani{n}! Uhaa sanga kaam garnu bhayo bhane pakka maja lagcha. 🙌"],
      s: ['portfolio', 'contact']
    },
    {
      id: 'ok',
      k: ['ok', 'okay', 'okk', 'cool', 'nice', 'great', 'awesome', 'hmm', 'acha', 'achha', 'ramro', 'babal', 'wow', 'lol', 'haha', 'hehe', 'thik'],
      weak: true,
      en: ["😄 Glad that helped! What else would you like to know?", "Right? 😊 Want me to show you something else?"],
      ne: ["😄 Kaam lagyo bhane khusi! Aru k jannu cha?", "Haina ta? 😊 Aru kei dekhau?"],
      s: ['portfolio', 'whyhire', 'fun']
    },
    {
      id: 'bye',
      k: ['bye', 'goodbye', 'see you', 'see ya', 'later', 'gn', 'good night', 'cya', 'jau', 'bida', 'pheri bhetaula'],
      en: ["Bye{n}! 👋 Thanks for stopping by. The door's always open: " + EMAIL],
      ne: ["Pheri bhetaula{n}! 👋 Aaunu bhayeko ma dhanyabad. Jaile pani sampark garnus: " + EMAIL],
      s: []
    }
  ];
  var BY = {};
  K.forEach(function (i) { BY[i.id] = i; });

  var CHIP = {
    about: ['Who is Ritesh?', 'Ritesh ko ho?'],
    whyhire: ['Why hire him?', 'Kina hire garne?'],
    experience: ['Experience', 'Anubhav'],
    skills: ['Skills', 'Skills'],
    video: ['Video editing', 'Video editing'],
    photo: ['Photography', 'Photography'],
    portfolio: ['Show me his work', 'Kaam dekhau'],
    contact: ['Contact', 'Sampark'],
    availability: ['Is he available?', 'Available hunuhuncha?'],
    channels: ['His channels', 'Channels'],
    social: ['Socials', 'Socials'],
    certifications: ['Certifications', 'Certifications'],
    education: ['Education', 'Padhai'],
    fun: ['What is he like?', 'Kasto manche?'],
    blog: ['Blog', 'Blog'],
    location: ['Where is he?', 'Kaha hunuhuncha?'],
    more: ['Tell me more', 'Aru bhana']
  };

  var MORE_RX = /^(more|tell me more|go on|continue|and\??|then\??|what else|anything else|elaborate|details?|explain|aru|aru bhana|aru bhanu|ani\??|ani k|thap|thap bhana|detail ma|ra\??)$/;

  // Romanized Nepali signal words.
  var NE_STRONG = ['ho', 'cha', 'chha', 'huncha', 'hunuhuncha', 'kasari', 'kaha', 'kati', 'garne', 'garnu', 'garnus', 'ke', 'k', 'kun', 'kina', 'timi', 'tapai', 'tapain', 'hajur', 'mero', 'uhaa', 'uha', 'bhaneko', 'xa', 'ni', 'ra', 'lai', 'ko', 'ma', 'pani', 'kasto', 'namaste', 'dhanyabad', 'dhanyavad', 'sathi', 'dai', 'sanchai', 'babal', 'kaam', 'barema', 'sampark', 'padhai', 'jagir', 'aaucha', 'aauncha', 'aucha', 'auncha', 'sakcha', 'sakchan', 'bascha', 'hau', 'hola', 'garcha', 'gareko', 'chan', 'chaina', 'aru', 'ani', 'bhana', 'dekhau', 'naam', 'acha', 'achha', 'thik', 'hasau', 'jau'];
  var EN_HINT = ['the', 'is', 'are', 'what', 'how', 'does', 'do', 'can', 'his', 'he', 'you', 'your', 'about', 'with', 'for', 'and', 'of', 'to', 'me', 'tell', 'show', 'my', 'i', 'im', 'where', 'who', 'why'];

  var FALLBACK = {
    en: ["Hmm, that one's outside what I know{n} 🤔||I'm best with his work: video, photos, experience, channels, or how to reach him. Try one of these?", "Hmm, I don't have an answer for that one 😅||Ritesh would know though: " + EMAIL + ". Or ask me about his work!"],
    ne: ["Hmm, yo kura chai malai thaha bhayena{n} 🤔||Ma uhaa ko kaam ko barema ramro sanga batauchu: video, photo, anubhav, channel, wa sampark. Yi madhye kunai sodhnus na?", "Ramro prashna, tara yo site ma chaina 😅||Ritesh lai sidhai sodhnus: " + EMAIL + ". Natra uhaa ko kaam ko barema sodhnus!"]
  };

  /* ---------- matching ---------- */
  function norm(t) {
    return (' ' + String(t).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9@.+\-ऀ-ॿ ]+/g, ' ').replace(/\s+/g, ' ') + ' ');
  }
  function words(t) { return norm(t).trim().split(' ').filter(Boolean); }

  function detectLang(text) {
    var w = words(text), ne = 0, en = 0;
    if (/[ऀ-ॿ]/.test(text)) return 'ne';
    w.forEach(function (x) {
      if (NE_STRONG.indexOf(x) > -1) ne++;
      if (EN_HINT.indexOf(x) > -1) en++;
    });
    if (ne >= 2 && ne >= en) return 'ne';
    if (ne >= 1 && en === 0) return 'ne';
    if (en > ne) return 'en';
    return null;
  }

  function score(text, intent) {
    var n = norm(text), s = 0;
    intent.k.forEach(function (kw) {
      if (kw.indexOf(' ') > -1) {
        if (n.indexOf(' ' + kw + ' ') > -1 || n.indexOf(' ' + kw) > -1) s += 3;
      } else if (kw.length <= 3) {
        if (n.indexOf(' ' + kw + ' ') > -1) s += 2;
      } else if (n.indexOf(' ' + kw) > -1) {
        s += 2;
      }
    });
    if (intent.weak) s -= 0.5;
    return s;
  }

  // Best intent, plus a strong second topic when the visitor asked two things at once.
  function match(text) {
    var ranked = K.map(function (i) { return { i: i, s: score(text, i) }; })
      .filter(function (x) { return x.s >= 1.5; })
      .sort(function (a, b) { return b.s - a.s; });
    if (!ranked.length) return [];
    var out = [ranked[0].i];
    var talk = ['greet', 'howareyou', 'ok', 'thanks', 'bye', 'compliment', 'joke', 'bot', 'about', 'portfolio'];
    var near = { whyhire: 'availability skills video', availability: 'whyhire contact', skills: 'video photo accounting', video: 'channels skills portfolio', photo: 'portfolio skills', accounting: 'experience skills', experience: 'accounting', channels: 'video social', portfolio: 'video photo' };
    var rel = ranked[1] && ((near[ranked[0].i.id] || '').indexOf(ranked[1].i.id) > -1 || (near[ranked[1].i.id] || '').indexOf(ranked[0].i.id) > -1);
    if (ranked[1] && !rel && ranked[1].s >= 2 && !ranked[1].i.weak && talk.indexOf(ranked[1].i.id) < 0 && talk.indexOf(ranked[0].i.id) < 0) out.push(ranked[1].i);
    // "hi, is he available?": skip the greeting and answer the real question
    if (out[0].id === 'greet' && ranked[1] && ranked[1].s >= 1.5) out = [ranked[1].i];
    return out;
  }

  var STOP_NAMES = ['looking', 'interested', 'here', 'just', 'a', 'an', 'the', 'fine', 'good', 'ok', 'okay', 'from', 'not', 'very', 'so', 'also', 'hiring', 'trying', 'curious', 'thik', 'ramro', 'sanchai', 'yes', 'no', 'ho', 'haina', 'cha'];
  function findName(text, expecting) {
    var m = String(text).match(/\b(?:my name is|my names|my name's|call me|this is|mero naam|mero nam|naam)\s+([A-Za-z][A-Za-z\-]{1,20})/i) ||
      String(text).match(/^\s*(?:i am|im|i'm|ma)\s+([A-Za-z][A-Za-z\-]{1,20})\s*(?:ho|hu|hun)?\s*[.!]?\s*$/i);
    var w = words(text);
    if (!m && expecting && w.length >= 1 && w.length <= 2 && /^[a-z\-]{2,20}$/.test(w[0])) m = [null, w[0]];
    if (!m) return null;
    var n = m[1].toLowerCase();
    if (STOP_NAMES.indexOf(n) > -1 || NE_STRONG.indexOf(n) > -1 || EN_HINT.indexOf(n) > -1) return null;
    return n.charAt(0).toUpperCase() + n.slice(1);
  }

  /* ---------- state ---------- */
  var state = { lang: null, log: [], open: false, name: null, asked: false, last: null, used: {}, turns: 0 };
  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (saved && Array.isArray(saved.log)) for (var key in saved) state[key] = saved[key];
  } catch (e) {}
  function save() {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ lang: state.lang, log: state.log.slice(-60), open: state.open, name: state.name, asked: state.asked, last: state.last, used: state.used, turns: state.turns }));
    } catch (e) {}
  }
  function L() { return state.lang || 'en'; }

  /* ---------- DOM ---------- */
  function h(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function fmt(s) {
    var out = esc(s).replace(/\n/g, '<br>');
    return out.replace(new RegExp(EMAIL.replace(/\./g, '\\.'), 'g'), '<a href="mailto:' + EMAIL + '">' + EMAIL + '</a>');
  }

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 20.5l1.5-4.6A8.4 8.4 0 0 1 3 11.5 8.6 8.6 0 0 1 12 3a8.6 8.6 0 0 1 9 8.5z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" stroke-width="2.6"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>';
  var ICON_RESET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';

  var root, btn, panel, list, form, input, chipsRow, lastFocus;

  function build() {
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'chatbot.css?v=' + VERSION;
    document.head.appendChild(css);

    root = h('div', 'rkb');
    root.setAttribute('data-rkb', '');

    btn = h('button', 'rkb-btn', '<span class="rkb-btn-i rkb-i-chat">' + ICON_CHAT + '</span><span class="rkb-btn-i rkb-i-x">' + ICON_X + '</span>');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Chat with Ritesh\'s assistant');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'rkb-panel');

    panel = h('section', 'rkb-panel');
    panel.id = 'rkb-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Ask Ritesh');
    panel.hidden = true;
    panel.innerHTML =
      '<header class="rkb-head">' +
        '<span class="rkb-av"><img src="profile.jpg" alt="" width="40" height="40" decoding="async"><i class="rkb-dot"></i></span>' +
        '<span class="rkb-who"><b>Ask Ritesh</b><small>Assistant</small></span>' +
        '<button type="button" class="rkb-hbtn rkb-reset" aria-label="Clear chat" title="Clear chat">' + ICON_RESET + '</button>' +
        '<button type="button" class="rkb-hbtn rkb-close" aria-label="Close chat">' + ICON_X + '</button>' +
      '</header>' +
      '<div class="rkb-list" role="log" aria-live="polite"></div>' +
      '<div class="rkb-chips"></div>' +
      '<form class="rkb-form" autocomplete="off">' +
        '<input class="rkb-in" type="text" enterkeyhint="send" maxlength="300" aria-label="Type a message" placeholder="Ask anything…">' +
        '<button class="rkb-send" type="submit" aria-label="Send" disabled>' + ICON_SEND + '</button>' +
      '</form>';

    root.appendChild(panel);
    root.appendChild(btn);
    document.body.appendChild(root);

    list = panel.querySelector('.rkb-list');
    chipsRow = panel.querySelector('.rkb-chips');
    form = panel.querySelector('.rkb-form');
    input = panel.querySelector('.rkb-in');
    var send = panel.querySelector('.rkb-send');

    btn.addEventListener('click', function () { toggle(); });
    panel.querySelector('.rkb-close').addEventListener('click', function () { toggle(false); });
    panel.querySelector('.rkb-reset').addEventListener('click', reset);
    input.addEventListener('input', function () { send.disabled = !input.value.trim(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) return;
      input.value = '';
      send.disabled = true;
      ask(v);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open) { toggle(false); }
    });

    renderLog();
    placeAboveToggle();
    window.addEventListener('resize', placeAboveToggle);
    // theme.js may add its toggle after us
    setTimeout(placeAboveToggle, 400);
    setTimeout(placeAboveToggle, 1500);

    if (state.open) toggle(true, true);
    requestAnimationFrame(function () { root.classList.add('rkb-in-view'); });
  }

  // Stack the launcher above the theme toggle so the two never overlap.
  function placeAboveToggle() {
    var t = document.getElementById('themeToggle');
    var right = 20, bottom = 20;
    if (t) {
      var cs = getComputedStyle(t);
      if (cs.display !== 'none' && cs.position === 'fixed') {
        var r = t.getBoundingClientRect();
        var vw = document.documentElement.clientWidth;
        right = Math.max(12, Math.round(vw - r.right - (56 - r.width) / 2));
        bottom = Math.round(window.innerHeight - r.top + 12);
      }
    }
    root.style.setProperty('--rkb-r', right + 'px');
    root.style.setProperty('--rkb-b', bottom + 'px');
  }

  function toggle(force, instant) {
    var open = typeof force === 'boolean' ? force : !state.open;
    state.open = open;
    save();
    btn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('rkb-open', open);
    if (open) {
      lastFocus = document.activeElement;
      panel.hidden = false;
      if (instant) panel.classList.add('rkb-show');
      else requestAnimationFrame(function () { requestAnimationFrame(function () { panel.classList.add('rkb-show'); }); });
      if (!state.log.length) welcome();
      list.scrollTop = list.scrollHeight;
      if (!instant && window.matchMedia('(hover:hover)').matches) setTimeout(function () { input.focus({ preventScroll: true }); }, 220);
      document.documentElement.classList.add('rkb-lock');
    } else {
      panel.classList.remove('rkb-show');
      document.documentElement.classList.remove('rkb-lock');
      setTimeout(function () { if (!state.open) panel.hidden = true; }, 320);
      if (lastFocus && lastFocus.focus && panel.contains(document.activeElement)) btn.focus({ preventScroll: true });
    }
  }

  function hello() {
    var hr = new Date().getHours();
    if (hr >= 5 && hr < 12) return ['Good morning', 'Subha prabhat'];
    if (hr >= 12 && hr < 17) return ['Good afternoon', 'Namaste'];
    return ['Good evening', 'Subha sandhya'];
  }

  function welcome() {
    var g = hello();
    var parts = {
      en: [g[0] + "! 👋 I'm Ritesh's assistant.", "Ask me anything about his work, what he's like, or how to reach him. Nepali ma sodhda pani hunchha 🙂"],
      ne: [g[1] + "! 👋 Ma Ritesh ko assistant hu.", "Uhaa ko kaam, swabhav wa sampark ko barema je pani sodhnus. English ma pani milcha 🙂"]
    };
    reply(parts[L()], { s: ['about', 'whyhire', 'portfolio', 'availability'] }, true);
  }

  function reset() {
    state.log = []; state.lang = null; state.name = null; state.asked = false;
    state.last = null; state.used = {}; state.turns = 0;
    list.innerHTML = '';
    save();
    welcome();
  }

  function push(msg, animate) {
    state.log.push(msg);
    save();
    draw(msg, animate);
    chips(msg.s);
    list.scrollTop = list.scrollHeight;
  }

  function textOf(msg) {
    if (typeof msg.t === 'string') return msg.t;
    return msg.t[L()] || msg.t.en;
  }

  function nameBit() { return state.name ? ', ' + state.name : ''; }
  function fill(t) { return String(t).replace(/\{n\}/g, nameBit()); }

  // Pick a variant, avoiding the one used last time for the same intent.
  function pick(id, arr) {
    if (!Array.isArray(arr)) return arr;
    if (arr.length === 1) return arr[0];
    var prev = state.used[id], i;
    do { i = Math.floor(Math.random() * arr.length); } while (i === prev);
    state.used[id] = i;
    return arr[i];
  }
  function split(t) { return fill(t).split('||').map(function (x) { return x.trim(); }).filter(Boolean); }
  function lang(o) { return o[L()] || o.en; }

  var busy = false;
  var reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  // Send bot bubbles one after another with a typing indicator, like a person would.
  function reply(parts, opts, instant) {
    opts = opts || {};
    if (instant) {
      parts.forEach(function (p, i) {
        var last = i === parts.length - 1, at = i === (opts.at != null ? opts.at : parts.length - 1);
        push({ who: 'bot', t: p, l: at ? opts.l : null, copy: at ? opts.copy : false, s: last ? opts.s : null }, true);
      });
      return;
    }
    busy = true;
    var i = 0;
    (function next() {
      if (i >= parts.length) { busy = false; return; }
      var p = parts[i], last = i === parts.length - 1, at = i === (opts.at != null ? opts.at : parts.length - 1);
      var typing = h('div', 'rkb-row rkb-bot rkb-pop', '<div class="rkb-bub rkb-typing" aria-label="Typing"><i></i><i></i><i></i></div>');
      list.appendChild(typing);
      list.scrollTop = list.scrollHeight;
      var delay = reduce ? 120 : Math.min(1500, (i === 0 ? 450 : 650) + p.length * 4);
      setTimeout(function () {
        typing.remove();
        push({ who: 'bot', t: p, l: at ? opts.l : null, copy: at ? opts.copy : false, s: last ? opts.s : null }, true);
        i++;
        next();
      }, delay);
    })();
  }

  function answerFor(intent) {
    state.last = intent.id;
    return split(pick(intent.id, lang(intent)));
  }

  function chipsFor(ids) {
    // never suggest the topic we just answered; offer "tell me more" when there is more
    return (ids || []).filter(function (x) { return x !== 'more' || (state.last && BY[state.last] && BY[state.last].more); });
  }

  function ask(text, forced) {
    if (busy) return;
    var detected = detectLang(text);
    if (detected) state.lang = detected;
    push({ who: 'me', t: text }, true);
    chipsRow.innerHTML = '';
    chipsRow.hidden = true;
    state.turns++;

    var parts, opts = {};
    var n = norm(text).trim();
    var expectingName = state.asked === 'pending';
    var intents = forced && forced !== 'more' ? [BY[forced]] : (forced ? [] : match(text));
    var name = findName(text, expectingName && !intents.length);
    if (expectingName && intents.length && !name) state.asked = true;

    if (forced === 'more' || MORE_RX.test(n)) {
      var cur = state.last && BY[state.last];
      if (cur && cur.more) {
        parts = split(lang(cur.more));
        opts = { l: cur.l, s: (cur.s || []).filter(function (x) { return x !== 'more'; }) };
        state.last = null;
      } else {
        parts = split(L() === 'ne' ? "Yo bisaya ma maile jati thaha cha sabai bhane{n} 😊||Aba arko kura sodhnus na?" : "That's everything I know on that one{n} 😊||Want to explore something else?");
        opts = { s: ['whyhire', 'fun', 'channels', 'contact'] };
      }
    } else if (name && (!intents.length || /name|naam|call me/i.test(text))) {
      state.name = name;
      state.asked = true;
      parts = split(L() === 'ne'
        ? pick('nm', ["Tapai lai bhetera khusi lagyo, " + name + "! 😊||Aba bhannus, Ritesh ko barema k jannu cha?", "Wow, ramro naam " + name + "! 🙌||K ma help garu?"])
        : pick('nm', ["Nice to meet you, " + name + "! 😊||So, what would you like to know about Ritesh?", "Great name, " + name + "! 🙌||What can I help you with?"]));
      opts = { s: ['whyhire', 'portfolio', 'fun', 'availability'] };
    } else if (intents.length) {
      parts = answerFor(intents[0]);
      opts = { l: intents[0].l, copy: intents[0].copy, s: chipsFor(intents[0].s) };
      if (intents[1]) {
        var second = intents[1];
        parts.push(L() === 'ne' ? 'Ani tapai le sodhnu bhayeko arko kura:' : 'And since you also asked:');
        parts = parts.concat(answerFor(second));
        opts = { l: (intents[0].l || []).concat(second.l || []).slice(0, 4), copy: intents[0].copy || second.copy, s: chipsFor(second.s) };
      }
    } else {
      if (expectingName) state.asked = true;
      parts = split(pick('fallback', lang(FALLBACK)));
      opts = { s: ['about', 'video', 'portfolio', 'contact'] };
    }

    // After a couple of real exchanges, ask their name once, like a person would.
    if (!state.name && !state.asked && state.turns >= 2 && intents.length && ['bye', 'personal'].indexOf(intents[0].id) < 0) {
      state.asked = 'pending';
      opts.at = parts.length - 1;
      parts.push(L() === 'ne' ? 'Ani hajur ko naam k ho ni? 🙂' : 'By the way, what should I call you? 🙂');
    }
    save();
    reply(parts, opts);
  }

  function draw(msg, animate) {
    var row = h('div', 'rkb-row rkb-' + msg.who + (animate ? ' rkb-pop' : ''));
    var b = h('div', 'rkb-bub', msg.who === 'me' ? esc(msg.t) : fmt(textOf(msg)));
    row.appendChild(b);
    if (msg.l && msg.l.length) {
      var lk = h('div', 'rkb-links');
      msg.l.forEach(function (x) {
        var a = h('a', 'rkb-link', esc(x[0]) + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>');
        a.href = x[1];
        if (/^https?:/.test(x[1])) { a.target = '_blank'; a.rel = 'noopener'; }
        lk.appendChild(a);
      });
      if (msg.copy) {
        var c = h('button', 'rkb-link rkb-copy', 'Copy email');
        c.type = 'button';
        c.addEventListener('click', function () {
          var done = function () { c.textContent = 'Copied ✓'; setTimeout(function () { c.textContent = 'Copy email'; }, 1600); };
          if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(done, done); else done();
        });
        lk.appendChild(c);
      }
      row.appendChild(lk);
    }
    list.appendChild(row);
    list.scrollTop = list.scrollHeight;
  }

  function renderLog() {
    list.innerHTML = '';
    state.log.forEach(function (m) { draw(m, false); });
    var last = state.log[state.log.length - 1];
    chips(last && last.s);
    list.scrollTop = list.scrollHeight;
  }

  function chips(ids) {
    chipsRow.innerHTML = '';
    (ids || []).forEach(function (id) {
      var c = CHIP[id];
      if (!c) return;
      var b = h('button', 'rkb-chip', esc(c[L() === 'ne' ? 1 : 0]));
      b.type = 'button';
      b.addEventListener('click', function () { ask(c[L() === 'ne' ? 1 : 0], id); });
      chipsRow.appendChild(b);
    });
    chipsRow.hidden = !chipsRow.children.length;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
