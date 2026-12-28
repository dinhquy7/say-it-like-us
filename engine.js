/**
 * SayItLikeUS — Hybrid Smart American English Engine
 * Works with ZERO API key on ANY custom sentence:
 *   1. Matches curated Vietnamese-to-US presets (only when closely matched)
 *   2. Runs multi-pass Vietnamese/ESL grammar, tense, preposition, and Americanization rules (100+ rules)
 *   3. Optionally enhances with free public LanguageTool en-US (level=picky) spelling & grammar API
 *   4. Synthesizes 4 distinct American registers (everyday, casual, workplace, texting)
 *   5. Produces word-level LCS diff + clear Vietnamese explanations
 */

(function (global) {
  "use strict";

  const PAST_MAP = {
    go: "went",
    come: "came",
    eat: "ate",
    drink: "drank",
    buy: "bought",
    see: "saw",
    meet: "met",
    make: "made",
    do: "did",
    have: "had",
    take: "took",
    give: "gave",
    get: "got",
    say: "said",
    tell: "told",
    send: "sent",
    sleep: "slept",
    wake: "woke",
    find: "found",
    leave: "left",
    lose: "lost",
    forget: "forgot",
    drive: "drove",
    run: "ran",
    write: "wrote",
    read: "read",
    speak: "spoke",
    break: "broke",
    pay: "paid",
    spend: "spent",
    think: "thought",
    feel: "felt",
    work: "worked",
    watch: "watched",
    play: "played",
    talk: "talked",
    call: "called",
    visit: "visited",
    stay: "stayed",
    finish: "finished",
    start: "started",
    study: "studied",
    try: "tried",
    walk: "walked",
    ask: "asked",
    help: "helped",
    cook: "cooked",
    order: "ordered"
  };

  const ING_MAP = {
    listen: "listening",
    eat: "eating",
    drink: "drinking",
    watch: "watching",
    play: "playing",
    read: "reading",
    cook: "cooking",
    travel: "traveling",
    swim: "swimming",
    run: "running",
    walk: "walking",
    sing: "singing",
    dance: "dancing",
    sleep: "sleeping",
    study: "studying",
    work: "working",
    talk: "talking",
    speak: "speaking",
    write: "writing",
    drive: "driving",
    shop: "shopping",
    learn: "learning",
    code: "coding",
    game: "gaming",
    draw: "drawing",
    paint: "painting",
    fix: "fixing",
    clean: "cleaning",
    make: "making",
    take: "taking",
    give: "giving",
    use: "using",
    hang: "hanging"
  };

  function toIng(verb) {
    const v = verb.toLowerCase();
    if (ING_MAP[v]) return ING_MAP[v];
    if (v.endsWith("ie")) return v.slice(0, -2) + "ying";
    if (v.endsWith("e") && !v.endsWith("ee")) return v.slice(0, -1) + "ing";
    return v + "ing";
  }

  const RULE_BANK = [
    // =========================================================================
    // PASS 1: Broken auxiliary / tense / word-order patterns (Vietnamese ESL)
    // =========================================================================
    {
      pattern: /\bdidn't\s+(went|ate|saw|did|came|bought|told|said|had|made|took|got|met|sent|slept|found|left|gave|spoke)\b/gi,
      replace: (m, v) => {
        const map = {
          went: "go", ate: "eat", saw: "see", did: "do", came: "come", bought: "buy",
          told: "tell", said: "say", had: "have", made: "make", took: "take",
          got: "get", met: "meet", sent: "send", slept: "sleep", found: "find",
          left: "leave", gave: "give", spoke: "speak"
        };
        return `didn't ${map[v.toLowerCase()] || v}`;
      },
      category: "grammar",
      fromLabel: "didn't + V2",
      toLabel: "didn't + V nguyên mẫu",
      explain: "Sau 'didn't', động từ luôn quay về dạng nguyên mẫu (didn't go, didn't see).",
      example: "I didn't go to the party last night."
    },
    {
      pattern: /\b(why)\s+(you|he|she|they|we)\s+(don't|doesn't|didn't|can't|won't|aren't|isn't)\b/gi,
      replace: (m, wh, subj, aux) => `${wh} ${aux.toLowerCase()} ${subj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "why you don't / didn't...",
      toLabel: "why don't / didn't you...",
      explain: "Trong câu hỏi tiếng Anh phải đảo trợ động từ lên trước chủ ngữ ('Why didn't you...?' thay vì 'Why you didn't...?').",
      example: "Why didn't you text me back?"
    },
    {
      pattern: /\bwhere\s+you\s+(go|going)\b/gi,
      replace: "where are you going",
      category: "grammar",
      fromLabel: "where you go",
      toLabel: "where are you going / where are you headed",
      explain: "Câu hỏi tiếp diễn cần trợ động từ 'are' trước 'you'. Người Mỹ rất hay hỏi 'Where are you headed?'.",
      example: "Hey, where are you headed?"
    },
    {
      pattern: /\bwhat\s+you\s+(do|doing)\b/gi,
      replace: "what are you doing",
      category: "grammar",
      fromLabel: "what you do / doing",
      toLabel: "what are you up to / doing",
      explain: "Cần trợ động từ 'are' trong câu hỏi. Ngoài 'What are you doing?', người Mỹ rất hay nói 'What are you up to?'.",
      example: "Hey, what are you up to tonight?"
    },
    {
      pattern: /\byou\s+(eat|ate)\s+(lunch|dinner|breakfast)\s+yet\b/gi,
      replace: (m, _, meal) => `have you had ${meal.toLowerCase()} yet`,
      category: "naturalness",
      fromLabel: "you eat [bữa] yet",
      toLabel: "have you had [bữa] yet / did you eat yet",
      explain: "Hỏi ăn cơm chưa bằng tiếng Anh Mỹ dùng 'Did you eat yet?' hoặc 'Have you had lunch yet?'.",
      example: "Hey, have you had lunch yet?"
    },
    {
      pattern: /\byou\s+eat\s+yet\b/gi,
      replace: "did you eat yet",
      category: "naturalness",
      fromLabel: "you eat yet",
      toLabel: "did you eat yet",
      explain: "Người Mỹ cực kỳ hay dùng 'Did you eat yet?' để hỏi thăm đã ăn chưa.",
      example: "Did you eat yet? Wanna grab something?"
    },
    {
      pattern: /\bhow\s+long\s+you\s+(live|lived|stay|stayed|work|worked)\b/gi,
      replace: (m, v) => {
        const past = { live: "lived", lived: "lived", stay: "stayed", stayed: "stayed", work: "worked", worked: "worked" };
        return `how long have you ${past[v.toLowerCase()]}`;
      },
      category: "grammar",
      fromLabel: "how long you live/work...",
      toLabel: "how long have you lived/worked...",
      explain: "Hỏi khoảng thời gian kéo dài tới hiện tại dùng thì hiện tại hoàn thành 'How long have you...?'",
      example: "How long have you lived in the US?"
    },
    {
      pattern: /\b(i|we|they|you)\s+not\s+(have|know|like|want|understand|need|think|care|remember|go|come|see|feel)\b/gi,
      replace: (m, subj, verb) => `${subj} don't ${verb.toLowerCase()}`,
      category: "grammar",
      fromLabel: "I not [động từ]",
      toLabel: "I don't [động từ]",
      explain: "Phủ định động từ thường ở hiện tại phải mượn trợ động từ 'don't' (VD: 'I don't know', 'I don't have').",
      example: "Honestly, I don't know what happened."
    },
    {
      pattern: /\b(he|she|it)\s+not\s+(have|know|like|want|understand|need|work|come|go)\b/gi,
      replace: (m, subj, verb) => `${subj} doesn't ${verb.toLowerCase()}`,
      category: "grammar",
      fromLabel: "he/she not [động từ]",
      toLabel: "he/she doesn't [động từ]",
      explain: "Ngôi thứ ba số ít phủ định dùng 'doesn't' + động từ nguyên mẫu.",
      example: "My laptop doesn't work right now."
    },
    {
      pattern: /\b(he|she|it)\s+don't\b/gi,
      replace: (m, subj) => `${subj} doesn't`,
      category: "grammar",
      fromLabel: "he/she don't",
      toLabel: "he/she doesn't",
      explain: "Chủ ngữ số ít (he/she/it) luôn đi với 'doesn't', không dùng 'don't'.",
      example: "She doesn't drink coffee after 3 PM."
    },
    {
      pattern: /\b(he|she)\s+have\b/gi,
      replace: (m, subj) => `${subj} has`,
      category: "grammar",
      fromLabel: "he/she have",
      toLabel: "he/she has",
      explain: "Ngôi thứ ba số ít chia động từ là 'has'.",
      example: "He has a meeting at 2."
    },
    {
      pattern: /\b(my\s+[a-z]+)\s+have\b/gi,
      replace: (m, subj) => `${subj} has`,
      category: "grammar",
      fromLabel: "my [danh từ số ít] have",
      toLabel: "my [danh từ số ít] has",
      explain: "Danh từ số ít ('my phone', 'my fridge', 'my friend') luôn đi với 'has'.",
      example: "My friend has a great recommendation."
    },
    {
      pattern: /\b(want|need|try|plan|decide|forget|forgot|remember|hope|wish)\s+(go|eat|drink|buy|ask|sleep|see|meet|talk|tell|check|fix|learn|find|get|make|work|play|watch|read|send|call|take|leave|stay|help|change|order)\b/gi,
      replace: (m, v1, v2) => `${v1} to ${v2.toLowerCase()}`,
      category: "grammar",
      fromLabel: "want/need + V nguyên mẫu",
      toLabel: "want/need to + V",
      explain: "Sau 'want / need / try / plan / decide' phải có 'to' trước động từ tiếp theo (VD: 'want to go', 'need to buy').",
      example: "I need to grab some groceries on my way home."
    },
    {
      pattern: /\bfor\s+(buy|get|eat|drink|check|fix|ask|see|meet|learn|find|make|help|send|work|sleep|go|take)\b/gi,
      replace: (m, verb) => `to ${verb.toLowerCase()}`,
      category: "grammar",
      fromLabel: "for + động từ (để làm gì)",
      toLabel: "to + động từ",
      explain: "Chỉ mục đích ('để mua', 'để hỏi', 'để xem') trong tiếng Anh dùng 'to + V', KHÔNG dùng 'for + V'.",
      example: "I ran to the store to pick up some milk."
    },
    {
      pattern: /\b(good|bad|great|terrible)\s+at\s+(play|speak|cook|write|read|sing|dance|swim|draw|run|drive|listen|talk|work|code|manage|fix)\b/gi,
      replace: (m, adj, verb) => `${adj} at ${toIng(verb)}`,
      category: "grammar",
      fromLabel: "good at + V nguyên mẫu",
      toLabel: "good at + V-ing",
      explain: "Sau giới từ ('at', 'in', 'about', 'for', 'without'), động từ luôn phải thêm đuôi '-ing' ('good at playing').",
      example: "He's really good at cooking."
    },
    {
      pattern: /\b(i)\s+(very\s+)?(busy|tired|hungry|thirsty|happy|sad|angry|mad|sorry|late|ready|free|full|sick|cold|hot|nervous|stressed|excited|confused|bored|scared|worried|fine|okay|ok|good|sure|done|here|home)\b/gi,
      replace: (m, subj, very, adj) => {
        const intensity = very ? "super " : "";
        return `I'm ${intensity}${adj.toLowerCase()}`;
      },
      category: "grammar",
      fromLabel: "I [tính từ] (thiếu to-be)",
      toLabel: "I'm [tính từ]",
      explain: "Trước tính từ phải có động từ to-be ('I'm tired', 'I'm busy'). Tiếng Việt bỏ 'thì/là' nên rất dễ quên 'am/is/are'.",
      example: "I'm super busy right now, can I call you back?"
    },
    {
      pattern: /\b(he|she)\s+(very\s+)?(busy|tired|hungry|happy|sad|angry|mad|nice|kind|friendly|smart|funny|tall|cute|late|sick|free|ready|good|bad|here|home)\b/gi,
      replace: (m, subj, very, adj) => {
        const cap = subj.charAt(0).toUpperCase() === subj.charAt(0) ? subj : subj.toLowerCase();
        const intensity = very ? "really " : "";
        return `${cap}'s ${intensity}${adj.toLowerCase()}`;
      },
      category: "grammar",
      fromLabel: "he/she [tính từ] (thiếu is)",
      toLabel: "he's / she's [tính từ]",
      explain: "Thiếu động từ to-be 'is' trước tính từ ('he's mad', 'she's really nice').",
      example: "She's really nice once you get to know her."
    },
    {
      pattern: /\b(my\s+(?:phone|laptop|computer|car|bike|screen|charger|wifi|internet|app|watch|tv|ac))\s+(broken|dead|slow|stuck|frozen|old|new)\b/gi,
      replace: (m, subj, adj) => `${subj} is ${adj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "my [đồ vật] broken/slow",
      toLabel: "my [đồ vật] is broken/slow",
      explain: "Cần có động từ 'is' nối giữa đồ vật và tính từ miêu tả tình trạng.",
      example: "My phone is completely dead."
    },
    {
      pattern: /\bsorry\s+for\s+late\b/gi,
      replace: "sorry I'm late",
      category: "grammar",
      fromLabel: "sorry for late",
      toLabel: "sorry I'm late / sorry for being late",
      explain: "Không nói 'sorry for late' vì sau 'for' cần danh từ hoặc V-ing. Người Mỹ hay nói gọn là 'Sorry I'm late!' hoặc 'Sorry I'm running late!'.",
      example: "Sorry I'm late — parking was a nightmare."
    },
    {
      pattern: /\bsorry\s+i\s+late\b/gi,
      replace: "sorry I'm running late",
      category: "naturalness",
      fromLabel: "sorry I late",
      toLabel: "sorry I'm running late",
      explain: "Cần có 'I'm' trước 'late'. Cụm 'running late' là cách nói phổ biến nhất ở Mỹ.",
      example: "Hey, sorry I'm running a few minutes late!"
    },
    {
      pattern: /\bcannot\s+open\b/gi,
      replace: "won't turn on",
      category: "vocab",
      fromLabel: "cannot open (thiết bị hỏng)",
      toLabel: "won't turn on",
      explain: "Khi máy tính/điện thoại bị lỗi không bật lên được, người Mỹ nói 'It won't turn on' (không dùng 'cannot open').",
      example: "My laptop won't turn on for some reason."
    },
    {
      pattern: /\b(open|opened)\s+(the\s+)?(light|lights)\b/gi,
      replace: (m, v, art, noun) => `${/^opened$/i.test(v) ? "turned on" : "turn on"} ${art || "the "}${noun.toLowerCase()}`,
      category: "phrasal_verb",
      fromLabel: "open the light",
      toLabel: "turn on the light",
      explain: "Đèn và thiết bị điện trong tiếng Anh luôn dùng 'turn on' (bật), không dịch sát chữ 'open'.",
      example: "Could you turn on the light? It's getting dark."
    },
    {
      pattern: /\b(close|closed)\s+(the\s+)?(light|lights)\b/gi,
      replace: (m, v, art, noun) => `${/^closed$/i.test(v) ? "turned off" : "turn off"} ${art || "the "}${noun.toLowerCase()}`,
      category: "phrasal_verb",
      fromLabel: "close the light",
      toLabel: "turn off the light",
      explain: "Tắt đèn dùng 'turn off', không dùng 'close'.",
      example: "Don't forget to turn off the lights before you leave."
    },
    {
      pattern: /\b(open|opened)\s+(the\s+)?(air conditioner|air-conditioner|ac|tv|television|fan|computer|laptop|music)\b/gi,
      replace: (m, v, art, dev) => {
        const verb = /^opened$/i.test(v) ? "turned on" : "turn on";
        const cleanDev = /air[\s-]conditioner/i.test(dev) ? "AC" : dev.toLowerCase() === "ac" ? "AC" : dev;
        return `${verb} ${art || "the "}${cleanDev}`;
      },
      category: "phrasal_verb",
      fromLabel: "open the AC / TV",
      toLabel: "turn on the AC / TV",
      explain: "Mọi thiết bị điện dùng 'turn on'; máy lạnh người Mỹ gọi ngắn là 'the AC'.",
      example: "Mind turning on the AC? It's pretty warm in here."
    },
    {
      pattern: /\b(close|closed)\s+(the\s+)?(air conditioner|air-conditioner|ac|tv|television|fan|computer|laptop|music)\b/gi,
      replace: (m, v, art, dev) => {
        const verb = /^closed$/i.test(v) ? "turned off" : "turn off";
        const cleanDev = /air[\s-]conditioner/i.test(dev) ? "AC" : dev.toLowerCase() === "ac" ? "AC" : dev;
        return `${verb} ${art || "the "}${cleanDev}`;
      },
      category: "phrasal_verb",
      fromLabel: "close the AC / TV",
      toLabel: "turn off the AC / TV",
      explain: "Tắt thiết bị điện luôn dùng 'turn off'.",
      example: "Can you turn off the TV? I'm trying to sleep."
    },

    // =========================================================================
    // PASS 2: Classic Vietlish / ESL vocabulary & collocation upgrades
    // =========================================================================
    {
      pattern: /\bvery\s+(like|love|want|miss|enjoy|need|hate|appreciate)\b/gi,
      replace: (m, verb) => `really ${verb.toLowerCase()}`,
      category: "grammar",
      fromLabel: "very + động từ",
      toLabel: "really + động từ",
      explain: "'Very' không đứng trước động từ thường. Người Mỹ luôn dùng 'really like / really want / really miss'.",
      example: "I really miss Vietnamese iced coffee."
    },
    {
      pattern: /\b(really\s+)?(like|love|enjoy)\s+(listen|eat|drink|watch|play|read|cook|travel|swim|run|walk|sing|dance|sleep|study|work|talk|drive|shop|learn)\b/gi,
      replace: (m, adv, v1, v2) => `${adv || ""}${v1.toLowerCase()} ${toIng(v2)}`,
      category: "grammar",
      fromLabel: "like/love + V nguyên mẫu",
      toLabel: "like/love + V-ing",
      explain: "Sau 'like / love / enjoy' khi nói về sở thích phải dùng V-ing (like listening, love eating).",
      example: "I really like listening to music while I work."
    },
    {
      pattern: /\b(i am|i'm)\s+boring\b/gi,
      replace: "I'm bored",
      category: "grammar",
      fromLabel: "I'm boring",
      toLabel: "I'm bored",
      explain: "'Boring' = gây chán; cảm thấy chán phải dùng 'I'm bored'.",
      example: "I'm so bored — wanna go grab coffee?"
    },
    {
      pattern: /\b(i am|i'm)\s+interesting\s+in\b/gi,
      replace: "I'm interested in",
      category: "grammar",
      fromLabel: "I'm interesting in",
      toLabel: "I'm interested in",
      explain: "Hứng thú với việc gì dùng 'interested in', không phải 'interesting in'.",
      example: "I'm really interested in learning more about that."
    },
    {
      pattern: /\b(i am|i'm)\s+agree(\s+with)?\b/gi,
      replace: (m, _, w) => `I agree${w || ""}`,
      category: "grammar",
      fromLabel: "I am agree",
      toLabel: "I agree",
      explain: "'Agree' là động từ thường, không dùng với 'am/is/are'.",
      example: "Yeah, I totally agree with you."
    },
    {
      pattern: /\bwait\s+me\b/gi,
      replace: "wait for me",
      category: "grammar",
      fromLabel: "wait me",
      toLabel: "wait for me",
      explain: "'Wait' cần giới từ 'for' trước đối tượng ('wait for me' hoặc 'wait up').",
      example: "Hey, wait up! Give me a second."
    },
    {
      pattern: /\breply\s+(my|your|his|her|the)\s+(message|messages|text|texts|email|emails)\b/gi,
      replace: (m, det, noun) => `reply to ${det.toLowerCase()} ${noun.toLowerCase()}`,
      category: "grammar",
      fromLabel: "reply my message",
      toLabel: "reply to my message / text me back",
      explain: "'Reply' luôn đi với giới từ 'to' ('reply to my message'), hoặc nói cực tự nhiên kiểu Mỹ là 'text me back'.",
      example: "Why didn't you reply to my text?"
    },
    {
      pattern: /\bangry\s+with\b/gi,
      replace: "mad at",
      category: "vocab",
      fromLabel: "angry with",
      toLabel: "mad at / upset with",
      explain: "Trong đời sống Mỹ, người bản xứ gần như luôn nói 'mad at [someone]' thay cho 'angry with'.",
      example: "Are you mad at me?"
    },
    {
      pattern: /\bhelp\s+(me|him|her|us|them)\s+to\s+([a-z]+)\b/gi,
      replace: (m, obj, verb) => `help ${obj.toLowerCase()} ${verb.toLowerCase()}`,
      category: "naturalness",
      fromLabel: "help me to [verb]",
      toLabel: "help me [verb]",
      explain: "Tiếng Anh Mỹ hiện đại bỏ 'to' sau 'help someone' ('help me check', 'help me fix').",
      example: "Could you help me figure this out?"
    },
    {
      pattern: /\bhave\s+a\s+question\s+want\s+to\s+ask(\s+you)?\b/gi,
      replace: "have a quick question",
      category: "naturalness",
      fromLabel: "have a question want to ask",
      toLabel: "have a quick question",
      explain: "Không nối 2 động từ 'have ... want' kiểu tiếng Việt. Nói 'Quick question' hoặc 'I have a quick question' cực tự nhiên.",
      example: "Hey, I have a quick question for you."
    },
    {
      pattern: /\bdiscuss\s+about\b/gi,
      replace: "talk about",
      category: "grammar",
      fromLabel: "discuss about",
      toLabel: "talk about / discuss",
      explain: "'Discuss' không đi với 'about'. Giao tiếp đời thường Mỹ chuộng 'talk about' hoặc 'go over'.",
      example: "Let's talk about it over lunch."
    },
    {
      pattern: /\bexplain\s+me\b/gi,
      replace: "explain to me",
      category: "grammar",
      fromLabel: "explain me",
      toLabel: "explain to me / walk me through",
      explain: "Cần giới từ 'to' ('explain that to me'), không nói 'explain me'.",
      example: "Can you explain that to me one more time?"
    },
    {
      pattern: /\blisten\s+(music|the\s+music|this\s+song|podcast|podcasts|me|him|her)\b/gi,
      replace: (m, obj) => `listen to ${obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "listen music / listen me",
      toLabel: "listen to music / listen to me",
      explain: "'Listen' luôn cần giới từ 'to' trước tân ngữ.",
      example: "I love listening to music on my drive home."
    },
    {
      pattern: /\blistening\s+(music|the\s+music|this\s+song|podcast|podcasts)\b/gi,
      replace: (m, obj) => `listening to ${obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "listening music",
      toLabel: "listening to music",
      explain: "'Listen' luôn đi kèm giới từ 'to' ('listening to music').",
      example: "I love listening to podcasts on my commute."
    },
    {
      pattern: /\bmarried\s+with\b/gi,
      replace: "married to",
      category: "grammar",
      fromLabel: "married with",
      toLabel: "married to",
      explain: "Kết hôn với ai luôn dùng 'married to'.",
      example: "She's married to a software engineer."
    },
    {
      pattern: /\b(go|went|head|come|get)\s+to\s+home\b/gi,
      replace: (m, v) => `${v.toLowerCase() === "go" ? "head" : v.toLowerCase()} home`,
      category: "grammar",
      fromLabel: "go to home",
      toLabel: "head home / go home",
      explain: "Không dùng 'to' trước 'home'. Người Mỹ rất hay nói 'head home'.",
      example: "I'm exhausted — I'm gonna head home now."
    },
    {
      pattern: /\bgo\s+home\b/gi,
      replace: "head home",
      category: "naturalness",
      fromLabel: "go home",
      toLabel: "head home",
      explain: "'Head home' nghe tự nhiên và chuẩn đời sống Mỹ hơn 'go home'.",
      example: "It's getting late, I should probably head home."
    },
    {
      pattern: /\bgo\s+(to\s+)?sleep\b/gi,
      replace: "get some sleep",
      category: "naturalness",
      fromLabel: "go sleep / go to sleep",
      toLabel: "get some sleep / head to bed",
      explain: "Khi nói muốn đi ngủ, người Mỹ rất hay nói 'get some sleep' hoặc 'head to bed' (và không bỏ 'to' trong 'go to sleep').",
      example: "I'm beat — I need to get some sleep."
    },
    {
      pattern: /\b(go|went|going)\s+to\s+supermarket\b/gi,
      replace: (m, v) => `${v.toLowerCase()} to the grocery store`,
      category: "vocab",
      fromLabel: "go/went to supermarket",
      toLabel: "go/went to the grocery store",
      explain: "Cần mạo từ 'the', và người Mỹ hay gọi siêu thị mua thực phẩm là 'the grocery store' hơn 'supermarket'.",
      example: "I gotta run to the grocery store real quick."
    },
    {
      pattern: /\bgo\s+to\s+see\s+doctor\b/gi,
      replace: "go see a doctor",
      category: "grammar",
      fromLabel: "go to see doctor",
      toLabel: "go see a doctor",
      explain: "Cần mạo từ 'a' trước 'doctor', và người Mỹ thường rút gọn 'go to see' thành 'go see'.",
      example: "You should really go see a doctor about that cough."
    },
    {
      pattern: /\bforgot\s+(my|the|your|his|her)\s+([a-z]+)\s+(at|in|on)\b/gi,
      replace: (m, det, noun, prep) => `left ${det.toLowerCase()} ${noun.toLowerCase()} ${prep.toLowerCase()}`,
      category: "vocab",
      fromLabel: "forgot [đồ] at [nơi]",
      toLabel: "left [đồ] at [nơi]",
      explain: "Khi có địa điểm cụ thể ('at home', 'in the car'), người bản xứ luôn dùng 'left' thay cho 'forgot'.",
      example: "Shoot, I left my wallet in the car."
    },
    {
      pattern: /\bcall\s+for\s+(you|him|her|me|them)\b/gi,
      replace: (m, obj) => `call ${obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "call for you",
      toLabel: "call you",
      explain: "Gọi điện cho ai là 'call someone' trực tiếp, không có 'for'.",
      example: "I'll call you as soon as I land."
    },
    {
      pattern: /\b(go\s+out\s+to\s+play|go\s+play)\b/gi,
      replace: "hang out",
      category: "vocab",
      fromLabel: "go out to play",
      toLabel: "hang out",
      explain: "Người lớn rủ đi chơi không dùng 'play'; người Mỹ luôn dùng 'hang out'.",
      example: "Wanna hang out this weekend?"
    },
    {
      pattern: /\bgo\s+to\s+eat\b/gi,
      replace: "grab something to eat",
      category: "vocab",
      fromLabel: "go to eat",
      toLabel: "grab something to eat",
      explain: "Rủ nhau đi ăn ở Mỹ cực kỳ hay dùng 'grab something to eat' hoặc 'grab a bite'.",
      example: "Let's grab something to eat after class."
    },
    {
      pattern: /\bice\s+(coffee|tea|latte|water|matcha)\b/gi,
      replace: (m, drink) => `iced ${drink.toLowerCase()}`,
      category: "vocab",
      fromLabel: "ice coffee / tea",
      toLabel: "iced coffee / tea",
      explain: "Đồ uống pha đá dùng tính từ 'iced' (có -ed).",
      example: "Can I get a medium iced coffee?"
    },
    {
      pattern: /\bgive\s+me\s+a\s+cup\s+of\b/gi,
      replace: "can I get a",
      category: "naturalness",
      fromLabel: "give me a cup of",
      toLabel: "can I get a",
      explain: "Gọi đồ ở quán Mỹ bằng 'Can I get...' lịch sự và tự nhiên hơn nhiều so với 'Give me...'.",
      example: "Hi, can I get an iced latte?"
    },
    {
      pattern: /\bmake\s+a\s+photo\b/gi,
      replace: "take a photo",
      category: "vocab",
      fromLabel: "make a photo",
      toLabel: "take a photo / snap a pic",
      explain: "Chụp ảnh luôn đi với động từ 'take'.",
      example: "Could you take a quick photo of us?"
    },
    {
      pattern: /\bdo\s+a\s+mistake\b/gi,
      replace: "make a mistake",
      category: "vocab",
      fromLabel: "do a mistake",
      toLabel: "make a mistake",
      explain: "Cụm từ chuẩn là 'make a mistake' (hoặc khẩu ngữ Mỹ: 'mess up').",
      example: "Everyone makes mistakes — don't sweat it."
    },
    {
      pattern: /\beat\s+(medicine|pill|pills)\b/gi,
      replace: (m, item) => `take ${item.toLowerCase()}`,
      category: "vocab",
      fromLabel: "eat medicine",
      toLabel: "take medicine",
      explain: "Uống thuốc trong tiếng Anh luôn dùng 'take medicine / take a pill'.",
      example: "Did you take your medicine today?"
    },
    {
      pattern: /\bdrink\s+soup\b/gi,
      replace: "have some soup",
      category: "vocab",
      fromLabel: "drink soup",
      toLabel: "have some soup / eat soup",
      explain: "Tiếng Anh không nói 'drink soup'; hãy nói 'eat soup' hoặc 'have some soup'.",
      example: "I'm gonna have some chicken soup for dinner."
    },
    {
      pattern: /\btraffic\s+jam\b/gi,
      replace: "heavy traffic",
      category: "vocab",
      fromLabel: "traffic jam",
      toLabel: "heavy traffic / stuck in traffic",
      explain: "Người Mỹ hay nói 'heavy traffic', 'bad traffic' hoặc 'stuck in traffic'.",
      example: "I got stuck in heavy traffic on the freeway."
    },
    {
      pattern: /\b(today\s+weather|the\s+weather\s+today)\s+(is\s+)?very\s+([a-z]+)\b/gi,
      replace: (m, _, __, adj) => `it's so ${adj.toLowerCase()} today`,
      category: "naturalness",
      fromLabel: "today weather very [tính từ]",
      toLabel: "it's so [tính từ] today",
      explain: "Nói về thời tiết luôn dùng chủ ngữ giả 'It's so ... today'.",
      example: "It's so nice out today!"
    },
    {
      pattern: /\b(informations|advices|equipments|furnitures|homeworks|staffs)\b/gi,
      replace: (m) => m.slice(0, -1).toLowerCase(),
      category: "grammar",
      fromLabel: "informations / advices...",
      toLabel: "information / advice (không thêm s)",
      explain: "Danh từ không đếm được trong tiếng Anh không bao giờ thêm '-s'.",
      example: "Thanks for the advice — that really helps!"
    },
    {
      pattern: /\bmore\s+better\b/gi,
      replace: "way better",
      category: "grammar",
      fromLabel: "more better",
      toLabel: "way better / much better",
      explain: "'Better' đã là so sánh hơn nên không ghép với 'more'. Khẩu ngữ Mỹ cực thích dùng 'way better'.",
      example: "This version sounds way better!"
    },
    {
      pattern: /\breturn\s+back\b/gi,
      replace: "get back",
      category: "naturalness",
      fromLabel: "return back",
      toLabel: "get back / come back",
      explain: "'Return' đã có nghĩa quay lại nên thừa chữ 'back'.",
      example: "Text me when you get back."
    },
    {
      pattern: /\brepeat\s+again\b/gi,
      replace: "say that again",
      category: "naturalness",
      fromLabel: "repeat again",
      toLabel: "say that again",
      explain: "'Repeat' đã có nghĩa lặp lại nên không thêm 'again'.",
      example: "Sorry, could you say that again?"
    },
    {
      pattern: /\baccording\s+to\s+me\b/gi,
      replace: "in my opinion",
      category: "naturalness",
      fromLabel: "according to me",
      toLabel: "in my opinion / honestly, I think",
      explain: "Không dùng 'according to me' cho chính mình; dùng 'In my opinion' hoặc 'Honestly, I think'.",
      example: "Honestly, I think we should wait a bit."
    },
    {
      pattern: /\bwhat\s+do\s+you\s+mean\s+of\s+(this|that|it)\b/gi,
      replace: (m, ref) => `what do you mean by ${ref.toLowerCase()}`,
      category: "grammar",
      fromLabel: "what do you mean of...",
      toLabel: "what do you mean by...",
      explain: "Cấu trúc đúng là 'What do you mean by [this/that]?'.",
      example: "Wait, what do you mean by that?"
    },
    {
      pattern: /\bthank\s+you\s+for\s+your\s+help\s+me\b/gi,
      replace: "thanks so much for helping me",
      category: "grammar",
      fromLabel: "thank you for your help me",
      toLabel: "thanks so much for helping me",
      explain: "Sau 'for' dùng danh từ ('for your help') hoặc V-ing ('for helping me').",
      example: "Thanks so much for helping me out!"
    },
    {
      pattern: /\b(money|time|food|water|sleep|space)\s+enough\b/gi,
      replace: (m, noun) => `enough ${noun.toLowerCase()}`,
      category: "grammar",
      fromLabel: "[danh từ] enough",
      toLabel: "enough [danh từ]",
      explain: "'Enough' luôn đứng TRƯỚC danh từ ('enough money', 'enough time').",
      example: "I don't think we have enough time."
    },
    {
      pattern: /\bi\s+think\s+it's\s+not\s+([a-z]+)\b/gi,
      replace: (m, adj) => `I don't think it's ${adj.toLowerCase()}`,
      category: "naturalness",
      fromLabel: "I think it's not...",
      toLabel: "I don't think it's...",
      explain: "Trong tiếng Anh, phủ định đặt ở mệnh đề đầu ('I don't think it's...').",
      example: "I don't think it's worth the money."
    },
    {
      pattern: /\blong\s+time\s+no\s+see\b/gi,
      replace: "it's been a while",
      category: "naturalness",
      fromLabel: "long time no see",
      toLabel: "it's been a while",
      explain: "'It's been a while!' hoặc 'It's been forever!' nghe rất tự nhiên khi gặp lại bạn cũ ở Mỹ.",
      example: "Hey! It's been a while — how have you been?"
    },
    {
      pattern: /\bfinding\s+a\s+job\b/gi,
      replace: "looking for a job",
      category: "vocab",
      fromLabel: "finding a job",
      toLabel: "looking for a job / job hunting",
      explain: "'Look for' = đang đi tìm; 'find' = đã tìm thấy.",
      example: "I'm currently looking for a new job."
    },
    {
      pattern: /\b(i am|i'm)\s+finding\b/gi,
      replace: "I'm looking for",
      category: "phrasal_verb",
      fromLabel: "I'm finding...",
      toLabel: "I'm looking for...",
      explain: "Đang tìm kiếm thứ gì luôn dùng 'looking for'.",
      example: "I'm looking for a good Vietnamese restaurant nearby."
    },
    {
      pattern: /\btell\s+to\s+(me|him|her|us|them)\b/gi,
      replace: (m, obj) => `tell ${obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "tell to me",
      toLabel: "tell me",
      explain: "'Tell' đi thẳng với người nghe, không có 'to'.",
      example: "Tell me if anything changes."
    },
    {
      pattern: /\bsuggest\s+(me|him|her|us|them)\s+to\b/gi,
      replace: (m, obj) => `suggest that ${obj.toLowerCase() === "me" ? "I" : obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "suggest me to [verb]",
      toLabel: "suggest that I [verb]",
      explain: "Không có cấu trúc 'suggest someone to do something' trong tiếng Anh.",
      example: "She suggested that we grab coffee first."
    },
    {
      pattern: /\bcan\s+able\s+to\b/gi,
      replace: "can",
      category: "grammar",
      fromLabel: "can able to",
      toLabel: "can",
      explain: "Chỉ dùng 'can' hoặc 'be able to', không ghép cả hai.",
      example: "I can make it around 6."
    },
    {
      pattern: /\bhow\s+to\s+say\b/gi,
      replace: "how do you say",
      category: "naturalness",
      fromLabel: "how to say...",
      toLabel: "how do you say...",
      explain: "Khi hỏi trực tiếp, dùng 'How do you say...?' tự nhiên hơn 'How to say...?'.",
      example: "How do you say that in English?"
    },
    {
      pattern: /\bdepend\s+(of|in)\b/gi,
      replace: "depend on",
      category: "grammar",
      fromLabel: "depend of / in",
      toLabel: "depend on",
      explain: "'Depend' luôn đi với giới từ 'on'.",
      example: "It really depends on the weather."
    },
    {
      pattern: /\bsend\s+me\s+the\s+link\s+of\b/gi,
      replace: "send me the link to",
      category: "grammar",
      fromLabel: "the link of...",
      toLabel: "the link to...",
      explain: "'Link' luôn đi với giới từ 'to' ('the link to that video').",
      example: "Can you send me the link to that article?"
    },
    {
      pattern: /\bwhat\s+you\s+are\s+talking\b(?!\s+about)/gi,
      replace: "what you're talking about",
      category: "grammar",
      fromLabel: "what you are talking",
      toLabel: "what you're talking about",
      explain: "Phải có 'about' ở cuối ('what you're talking about').",
      example: "Wait, I have no idea what you're talking about."
    },

    // =========================================================================
    // PASS 3: Everyday American Fluency, Contractions & Textbook-to-US Upgrades
    // =========================================================================
    {
      pattern: /\bnot\s+delicious\b/gi,
      replace: "not very good",
      category: "vocab",
      fromLabel: "not delicious",
      toLabel: "not very good / kinda bland",
      explain: "Người Mỹ hầu như không bao giờ chê đồ ăn là 'not delicious' — họ nói 'not very good', 'not great' hoặc 'kinda bland'.",
      example: "Honestly, the food there wasn't great."
    },
    {
      pattern: /\b(very\s+)?delicious\b/gi,
      replace: "so good",
      category: "vocab",
      fromLabel: "very delicious / delicious",
      toLabel: "so good / amazing",
      explain: "Trong giao tiếp đời thường ở Mỹ, khen đồ ăn là 'This is so good!' tự nhiên hơn 'delicious' rất nhiều.",
      example: "Oh man, this pho is so good!"
    },
    {
      pattern: /\bvery\s+(tired|hungry|hot|cold|big|small|good|bad|funny|scary|hard|difficult|expensive|busy|happy|angry|sad|cute|fast)\b/gi,
      replace: (m, adj) => {
        const upgrades = {
          tired: "exhausted",
          hungry: "starving",
          hot: "boiling",
          cold: "freezing",
          big: "huge",
          small: "tiny",
          good: "really good",
          bad: "pretty bad",
          funny: "hilarious",
          scary: "terrifying",
          hard: "super hard",
          difficult: "really tough",
          expensive: "pretty pricey",
          busy: "super busy",
          happy: "super happy",
          angry: "really mad",
          sad: "really bummed",
          cute: "adorable",
          fast: "super fast"
        };
        return upgrades[adj.toLowerCase()] || `really ${adj.toLowerCase()}`;
      },
      category: "vocab",
      fromLabel: "very + tính từ cơ bản",
      toLabel: "từ Mỹ giàu sắc thái (exhausted, starving, huge, pricey...)",
      explain: "Thay vì lặp lại 'very + tính từ', người Mỹ dùng từ sắc thái mạnh và tự nhiên hơn ('exhausted', 'starving', 'freezing', 'pricey').",
      example: "I'm starving — let's grab lunch!"
    },
    {
      pattern: /\bthank\s+you\s+very\s+much\b/gi,
      replace: "thanks so much",
      category: "naturalness",
      fromLabel: "thank you very much",
      toLabel: "thanks so much / appreciate it",
      explain: "'Thanks so much!' nghe ấm áp và đúng chất Mỹ đời thường hơn 'Thank you very much'.",
      example: "Thanks so much — I really appreciate it!"
    },
    {
      pattern: /\bhow\s+are\s+you\s+doing\b/gi,
      replace: "how's it going",
      category: "naturalness",
      fromLabel: "how are you doing",
      toLabel: "how's it going",
      explain: "'How's it going?' là câu chào hỏi cửa miệng số 1 trong đời sống Mỹ.",
      example: "Hey! How's it going?"
    },
    {
      pattern: /\byou\s+are\s+welcome\b/gi,
      replace: "no problem",
      category: "naturalness",
      fromLabel: "you are welcome",
      toLabel: "no problem / anytime",
      explain: "Ở Mỹ, người ta đáp lại lời cảm ơn bằng 'No problem!', 'Of course!' hoặc 'Anytime!' nhiều hơn 'You're welcome'.",
      example: "No problem at all — anytime!"
    },
    {
      pattern: /\bplease\s+tell\s+me\b/gi,
      replace: "let me know",
      category: "naturalness",
      fromLabel: "please tell me",
      toLabel: "let me know",
      explain: "'Let me know' nghe nhẹ nhàng, thân thiện và chuẩn phong cách Mỹ hơn 'please tell me'.",
      example: "Just let me know what works for you."
    },
    {
      pattern: /\bi\s+want\s+to\s+buy\b/gi,
      replace: "I'm looking to get",
      category: "vocab",
      fromLabel: "I want to buy",
      toLabel: "I'm looking to get / pick up",
      explain: "Khi mua sắm ở Mỹ, 'get' hoặc 'pick up' được dùng cực phổ biến thay cho 'buy'.",
      example: "I'm looking to pick up a new pair of headphones."
    },
    {
      pattern: /\bi\s+have\s+to\b/gi,
      replace: "I need to",
      category: "naturalness",
      fromLabel: "I have to",
      toLabel: "I need to / I gotta",
      explain: "'I need to' hoặc khẩu ngữ 'I gotta' nghe trôi chảy hơn trong văn nói Mỹ.",
      example: "I gotta run — catch you later!"
    },
    {
      pattern: /\ba\s+lot\s+of\b/gi,
      replace: "a ton of",
      category: "vocab",
      fromLabel: "a lot of",
      toLabel: "a ton of",
      explain: "'A ton of' là cách nói cực kỳ Mỹ thay cho 'a lot of'.",
      example: "I have a ton of work to finish today."
    },
    {
      pattern: /\b(purchase|obtain|assist|require|commence|immediately|approximately|currently|sufficient|beverage)\b/gi,
      replace: (m) => {
        const casualMap = {
          purchase: "buy",
          obtain: "get",
          assist: "help",
          require: "need",
          commence: "start",
          immediately: "right away",
          approximately: "around",
          currently: "right now",
          sufficient: "enough",
          beverage: "drink"
        };
        return casualMap[m.toLowerCase()] || m;
      },
      category: "vocab",
      fromLabel: "từ trang trọng sách vở",
      toLabel: "từ đời sống Mỹ (buy, get, help, around, right now...)",
      explain: "Trong giao tiếp Mỹ hàng ngày, dùng từ ngắn gọn gần gũi thay vì từ học thuật kiểu IELTS.",
      example: "I'll be there around 5 right after work."
    },
    {
      pattern: /\bI\s+am\b/g,
      replace: "I'm",
      category: "naturalness",
      fromLabel: "I am",
      toLabel: "I'm",
      explain: "Người Mỹ luôn dùng dạng viết tắt (contractions) khi nói chuyện để câu mượt và đỡ cứng.",
      example: "I'm on my way!"
    },
    {
      pattern: /\battend\s+(the\s+)?(meeting|class|party|event)\b/gi,
      replace: (m, art, noun) => `make it to ${art || "the "}${noun.toLowerCase()}`,
      category: "naturalness",
      fromLabel: "attend the meeting/event",
      toLabel: "make it to the meeting/event",
      explain: "Trong giao tiếp Mỹ hằng ngày, 'make it to the meeting' tự nhiên hơn 'attend the meeting' rất nhiều.",
      example: "Not sure if I can make it to the meeting tomorrow."
    },
    {
      pattern: /\bin\s+order\s+to\b/gi,
      replace: "to",
      category: "naturalness",
      fromLabel: "in order to",
      toLabel: "to",
      explain: "Người Mỹ bỏ cụm dài dòng 'in order to', chỉ dùng 'to' ngắn gọn.",
      example: "I left early to beat the traffic."
    },
    {
      pattern: /\bat\s+(this|the)\s+moment\b/gi,
      replace: "right now",
      category: "vocab",
      fromLabel: "at the moment / at this moment",
      toLabel: "right now",
      explain: "'Right now' tự nhiên và phổ biến hơn hẳn 'at this moment' trong đời sống Mỹ.",
      example: "I'm a bit tied up right now."
    },
    {
      pattern: /\bcan\s+you\s+tell\s+me\s+(where|what|when|how|why)\b/gi,
      replace: (m, wh) => `do you know ${wh.toLowerCase()}`,
      category: "naturalness",
      fromLabel: "can you tell me where/what...",
      toLabel: "do you know where/what...",
      explain: "Khi hỏi thông tin đời thường, người Mỹ hay mở đầu bằng 'Do you know...?' hoặc 'Any idea...?' nghe tự nhiên hơn.",
      example: "Hey, do you know where the nearest subway station is?"
    },
    {
      pattern: /\bi\s+want\s+to\s+ask\s+you\s+about\b/gi,
      replace: "I wanted to ask you about",
      category: "naturalness",
      fromLabel: "I want to ask you about",
      toLabel: "I wanted to ask you about",
      explain: "Dùng quá khứ nhẹ 'I wanted to ask...' là cách nói lịch sự và cực chuẩn văn hóa giao tiếp Mỹ.",
      example: "Hey, I wanted to ask you about next week's schedule."
    },
    {
      pattern: /\bdo\s+you\s+want\s+to\b/gi,
      replace: "want to",
      category: "naturalness",
      fromLabel: "do you want to",
      toLabel: "want to / wanna",
      explain: "Trong khẩu ngữ Mỹ, người ta hay rút gọn 'Do you want to...?' thành 'Want to...?' hoặc 'Wanna...?'.",
      example: "Want to grab some tacos for lunch?"
    },
    {
      pattern: /\b(do not|does not|did not|cannot|will not|would not|should not|could not|have not|has not|is not|are not|was not|were not|that is|there is|what is|who is|where is|it is|he is|she is|we are|they are|you are|I will|you will|we will|I would)\b/gi,
      replace: (m) => {
        const cMap = {
          "do not": "don't", "does not": "doesn't", "did not": "didn't", "cannot": "can't",
          "will not": "won't", "would not": "wouldn't", "should not": "shouldn't", "could not": "couldn't",
          "have not": "haven't", "has not": "hasn't", "is not": "isn't", "are not": "aren't",
          "was not": "wasn't", "were not": "weren't", "that is": "that's", "there is": "there's",
          "what is": "what's", "who is": "who's", "where is": "where's", "it is": "it's",
          "he is": "he's", "she is": "she's", "we are": "we're", "they are": "they're",
          "you are": "you're", "i will": "I'll", "you will": "you'll", "we will": "we'll",
          "i would": "I'd"
        };
        return cMap[m.toLowerCase()] || m;
      },
      category: "naturalness",
      fromLabel: "dạng đầy đủ (do not, it is, I will...)",
      toLabel: "dạng rút gọn (don't, it's, I'll...)",
      explain: "Tiếng Anh Mỹ đời thường ưu tiên dạng rút gọn (contractions) để giọng điệu tự nhiên, thân thiện.",
      example: "It's totally fine — I'll handle it."
    },
    {
      pattern: /\bI\s+have\s+(been|got|seen|done|had|made|gone|heard|tried|finished|already|never|just)\b/g,
      replace: (m, next) => `I've ${next}`,
      category: "naturalness",
      fromLabel: "I have + V3",
      toLabel: "I've + V3",
      explain: "Trong tiếng Anh Mỹ, 'I have' được rút gọn thành 'I've' khi đi với phân từ/trạng từ ('I've been', 'I've got'), còn trước danh từ vẫn giữ 'I have'.",
      example: "I've been super busy all week."
    }
  ];

  /**
   * Past-tense detector: if sentence mentions yesterday / last night / last week / ago,
   * upgrade obvious base-form verbs right after subject (e.g. "Yesterday I go" -> "Yesterday I went").
   */
  function fixPastTimeMarkers(text, appliedChanges, seenKeys) {
    const hasPastCue = /\b(yesterday|last\s+(?:night|week|month|year|weekend|friday|monday|sunday)|ago)\b/i.test(text);
    if (!hasPastCue) return text;

    const regex = /\b(I|we|they|he|she|you)\s+(go|come|eat|drink|buy|see|meet|make|do|have|take|give|get|say|tell|send|sleep|wake|find|leave|lose|forget|drive|run|write|speak|break|pay|spend|think|feel|work|watch|play|talk|call|visit|stay|finish|start|study|walk|ask|help|cook|order)\b/g;
    let updated = text;
    updated = updated.replace(regex, (match, subj, verb) => {
      const past = PAST_MAP[verb.toLowerCase()];
      if (!past || past === verb.toLowerCase()) return match;
      const key = `past:${verb.toLowerCase()}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        appliedChanges.push({
          category: "grammar",
          from: `${subj} ${verb}`,
          to: `${subj} ${past}`,
          explanation_vi: `Câu có mốc thời gian quá khứ (yesterday / last... / ago) nên động từ '${verb}' phải chia quá khứ thành '${past}'.`,
          example: `Yesterday ${subj === "I" ? "I" : subj.toLowerCase()} ${past} early.`
        });
      }
      return `${subj} ${past}`;
    });
    return updated;
  }

  function normalizeForMatch(str) {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function similarityScore(a, b) {
    const setA = new Set(normalizeForMatch(a).split(" ").filter(Boolean));
    const setB = new Set(normalizeForMatch(b).split(" ").filter(Boolean));
    if (!setA.size || !setB.size) return 0;
    let overlap = 0;
    for (const w of setA) {
      if (setB.has(w)) overlap++;
    }
    return overlap / Math.max(setA.size, setB.size);
  }

  function cleanSentenceCase(str) {
    let out = str.replace(/\s+/g, " ").replace(/\s+([,.!?])/g, "$1").trim();
    if (!out) return out;
    out = out.charAt(0).toUpperCase() + out.slice(1);
    out = out.replace(/(^|[.!?]\s+)([a-z])/g, (_, p1, ch) => p1 + ch.toUpperCase());
    out = out.replace(/\bi\b/g, "I");
    out = out.replace(/\bi'm\b/g, "I'm");
    out = out.replace(/\bi'll\b/g, "I'll");
    out = out.replace(/\bi've\b/g, "I've");
    out = out.replace(/\bi'd\b/g, "I'd");
    if (!/[.!?]$/.test(out)) {
      const isQuestion = /^(can|could|would|will|do|does|did|have|has|are|is|am|what|where|when|why|how|who|mind)\b/i.test(out);
      out += isQuestion ? "?" : ".";
    }
    return out;
  }

  function buildVariants(everyday, context) {
    const base = cleanSentenceCase(everyday);

    // Casual / Spoken US
    let casual = base
      .replace(/\bgoing to\b/gi, "gonna")
      .replace(/\bwant to\b/gi, "wanna")
      .replace(/\bneed to\b/gi, "gotta")
      .replace(/\bCould you\b/g, "Mind if you")
      .replace(/\bCan I get\b/g, "I'll do")
      .replace(/\bvery\b/gi, "super")
      .replace(/\bApologies\b/g, "My bad")
      .replace(/\bSorry\b/g, "My bad, sorry");
    if (casual === base) {
      if (/\?$/.test(base)) casual = `Hey, ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
      else if (context === "social") casual = `Honestly, ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
      else casual = `Yeah, ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
    }
    casual = cleanSentenceCase(casual);

    // Polite / US Workplace
    let workplace = base
      .replace(/\bMy bad,?\s*/gi, "Apologies — ")
      .replace(/\bsuper\b/gi, "really")
      .replace(/\bwanna\b/gi, "would like to")
      .replace(/\bgonna\b/gi, "going to")
      .replace(/\bgotta\b/gi, "need to")
      .replace(/\ba ton of\b/gi, "a lot of")
      .replace(/\bCan you\b/g, "Could you please")
      .replace(/\bCan I get\b/g, "Could I please have")
      .replace(/\bHey,?\s*/g, "Hi, ");
    if (workplace === base) {
      if (/\?$/.test(base)) {
        workplace = `Hi, ${base.charAt(0).toLowerCase()}${base.slice(1).replace(/\?$/, " when you get a chance?")}`;
      } else {
        workplace = `Just a quick heads-up — ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
      }
    }
    workplace = cleanSentenceCase(workplace);

    // Texting / DM Short
    let texting = base
      .replace(/\babout\b/gi, "~")
      .replace(/\bminutes\b/gi, "mins")
      .replace(/\bCould you please\b/gi, "Can u")
      .replace(/\bCould you\b/gi, "Can u")
      .replace(/\bplease\b/gi, "pls")
      .replace(/\bI'm not sure\b/gi, "Not sure")
      .replace(/\bThanks so much\b/gi, "Tysm")
      .replace(/\bgoing to\b/gi, "gonna")
      .replace(/\bwant to\b/gi, "wanna")
      .replace(/\.$/, "");
    if (texting === base.replace(/\.$/, "") && texting.length > 24) {
      texting = texting.replace(/^I'm\s+/, "").replace(/^I\s+/, "");
      texting = texting.charAt(0).toUpperCase() + texting.slice(1);
    }

    return { everyday: base, casual, workplace, texting };
  }

  function extractTakeaways(changes, everyday) {
    const picked = [];
    for (const ch of changes) {
      if (picked.length >= 3) break;
      if (ch.category === "phrasal_verb" || ch.category === "vocab" || ch.category === "naturalness" || ch.example) {
        picked.push({
          phrase: ch.to,
          meaning_vi: ch.explanation_vi.split(/\.\s+/)[0].replace(/\.+$/, "") + ".",
          example: ch.example || everyday
        });
      }
    }
    if (picked.length === 0) {
      picked.push({
        phrase: "Use natural contractions",
        meaning_vi: "Dùng dạng rút gọn (I'm, don't, it's, can't) để câu nói mềm mại như người Mỹ.",
        example: everyday
      });
      picked.push({
        phrase: "Direct & friendly US tone",
        meaning_vi: "Tiếng Anh Mỹ ưu tiên câu ngắn, trực diện nhưng vẫn thân thiện.",
        example: "Hey, just checking in — let me know what works for you!"
      });
    }
    return picked;
  }

  function contextTip(context) {
    const tips = {
      everyday: "Người Mỹ ưu tiên câu ngắn, dùng dạng rút gọn (I'm, don't, it's) và cụm động từ (turn on, figure out, hang out) thay vì từ học thuật dài dòng.",
      workplace: "Công sở Mỹ ưa chuộng phong cách rõ ràng, ấm áp và không quá trịnh trọng — cụm 'when you get a chance' hay 'quick question' cực kỳ hiệu quả.",
      cafe: "Khi gọi đồ hay mua hàng ở Mỹ, mở đầu bằng 'Can I get...' hoặc 'Could I have...' và kết thúc bằng 'please/thanks' luôn ghi điểm thân thiện.",
      social: "Với bạn bè Mỹ, dùng từ biểu cảm tự nhiên như 'super', 'grab food', 'hang out', 'I'm down' sẽ giúp bạn hòa nhập rất nhanh.",
      texting: "Tin nhắn kiểu Mỹ thường lược bớt chủ ngữ đầu câu ('Running late!', 'Sounds good!') và dùng từ ngắn gọn, không cần dấu chấm cuối câu."
    };
    return tips[context] || tips.everyday;
  }

  /**
   * Free public LanguageTool en-US grammar & spelling enhancement (no API key needed).
   * Applies non-overlapping high-confidence fixes and translates rule category into Vietnamese.
   */
  async function runLanguageToolPass(text) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const body = new URLSearchParams({
        text,
        language: "en-US",
        level: "picky"
      });
      const res = await fetch("https://api.languagetool.org/v2/check", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: controller.signal
      });
      if (!res.ok) return { text, changes: [], used: false };
      const data = await res.json();
      const matches = (data.matches || [])
        .filter((m) => m.replacements && m.replacements.length > 0 && m.length > 0)
        // Skip noisy punctuation/whitespace rules
        .filter((m) => !/WHITESPACE|TYPOGRAPHY|UPPERCASE_SENTENCE_START/i.test(m.rule?.id || ""));

      if (!matches.length) return { text, changes: [], used: true };

      // Sort right-to-left so offsets stay valid while splicing
      const sorted = [...matches].sort((a, b) => b.offset - a.offset);
      let updated = text;
      let lastAppliedStart = Infinity;
      const ltChanges = [];

      for (const m of sorted) {
        const start = m.offset;
        const end = m.offset + m.length;
        if (end > lastAppliedStart) continue; // avoid overlap
        const origSlice = updated.slice(start, end);
        const replacement = m.replacements[0].value;
        if (!replacement || origSlice.toLowerCase() === replacement.toLowerCase()) continue;

        updated = updated.slice(0, start) + replacement + updated.slice(end);
        lastAppliedStart = start;

        const catId = m.rule?.category?.id || "";
        const isSpelling = /TYPOS|SPELLING/i.test(catId);
        ltChanges.unshift({
          category: isSpelling ? "vocab" : "grammar",
          from: origSlice,
          to: replacement,
          explanation_vi: isSpelling
            ? `Sửa lỗi chính tả từ '${origSlice}' thành '${replacement}' (${m.message}).`
            : `Sửa lỗi ngữ pháp tiếng Anh Mỹ: '${origSlice}' → '${replacement}' (${m.message}).`,
          example: ""
        });
      }
      return { text: updated, changes: ltChanges, used: true };
    } catch (_) {
      return { text, changes: [], used: false };
    } finally {
      clearTimeout(timer);
    }
  }

  function applyLocalRules(trimmed) {
    let working = trimmed;
    const appliedChanges = [];
    const seenKeys = new Set();

    // Past-tense check first if past time marker exists
    working = fixPastTimeMarkers(working, appliedChanges, seenKeys);

    // Run 2 passes over RULE_BANK so cascading rules (e.g. 'want go to home' -> 'want to head home') all fire
    for (let pass = 0; pass < 2; pass++) {
      let changedInPass = false;
      for (const rule of RULE_BANK) {
        rule.pattern.lastIndex = 0;
        if (rule.pattern.test(working)) {
          rule.pattern.lastIndex = 0;
          const matchText = working.match(rule.pattern)?.[0] || rule.fromLabel;
          const nextWorking = working.replace(rule.pattern, rule.replace);
          if (nextWorking !== working) {
            working = nextWorking;
            changedInPass = true;
            const dedupKey = `${rule.fromLabel}->${rule.toLabel}`;
            if (!seenKeys.has(dedupKey)) {
              seenKeys.add(dedupKey);
              appliedChanges.push({
                category: rule.category,
                from: matchText,
                to: rule.toLabel,
                explanation_vi: rule.explain,
                example: rule.example || ""
              });
            }
          }
        }
      }
      if (!changedInPass) break;
    }

    return { working, appliedChanges };
  }

  function assembleLocalResult(trimmed, working, appliedChanges, context, usedOnlineGrammar) {
    const everyday = cleanSentenceCase(working);
    const variants = buildVariants(everyday, context);
    const fixCount = appliedChanges.length;

    let originalScore = 78;
    if (fixCount >= 4) originalScore = 36;
    else if (fixCount === 3) originalScore = 46;
    else if (fixCount === 2) originalScore = 56;
    else if (fixCount === 1) originalScore = 67;
    else if (trimmed !== everyday) originalScore = 74;

    if (fixCount === 0) {
      appliedChanges.push({
        category: "naturalness",
        from: trimmed,
        to: everyday,
        explanation_vi:
          "Câu gốc của bạn không có lỗi ngữ pháp cơ bản rõ rệt. Bạn có thể chuyển qua 4 tab sắc thái phía trên (Thân mật, Công sở Mỹ, Nhắn tin) để chọn giọng điệu tự nhiên nhất — hoặc bật Gemini AI trong Cài đặt nếu muốn viết lại sâu theo ý tưởng phức tạp."
      });
    }

    const issueSummary =
      fixCount >= 2
        ? `Phát hiện và sửa ${fixCount} điểm ngữ pháp, chính tả & cách diễn đạt để câu giống người Mỹ nói hằng ngày hơn.`
        : fixCount === 1
          ? "Đã chỉnh 1 điểm ngữ pháp/cách diễn đạt quan trọng và tạo 4 sắc thái tiếng Anh Mỹ cho câu của bạn."
          : "Câu gốc khá đúng ngữ pháp — hãy thử chuyển giữa 4 sắc thái phía trên (hoặc bật Gemini AI để diễn đạt lại sâu hơn).";

    return {
      original: trimmed,
      original_score: originalScore,
      rewritten_score: Math.min(97, Math.max(91, originalScore + 24)),
      detected_issue_summary_vi: issueSummary,
      variants,
      changes: appliedChanges,
      takeaways: extractTakeaways(appliedChanges, everyday),
      cultural_tip_vi: contextTip(context),
      engine: "local",
      model: usedOnlineGrammar ? "Free Hybrid Engine (Local + US Grammar)" : "Local Smart Engine"
    };
  }

  function rewriteLocally(inputText, context) {
    const trimmed = (inputText || "").trim();
    const presets = global.SAY_PRESETS || [];
    for (const preset of presets) {
      if (similarityScore(trimmed, preset.original) >= 0.85) {
        return {
          ...preset,
          original: trimmed,
          engine: "local",
          model: "Local Smart Engine (Curated)"
        };
      }
    }
    const { working, appliedChanges } = applyLocalRules(trimmed);
    return assembleLocalResult(trimmed, working, appliedChanges, context, false);
  }

  function detectVietnamese(text) {
    // Vietnamese-specific diacritics
    if (/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(text)) {
      return true;
    }
    // Common unaccented Vietnamese words heuristic (require >= 3 distinct matches)
    const vnWords = /\b(toi|minh|ban|khong|duoc|hom|nay|ngay|mai|qua|di|lam|an|uong|nha|ngu|met|bua|giup|noi|tieng|anh|viet|rat|lam|roi|chua|tai|sao|the|nao|muon|can|nhung|vi|nen|voi|cua|cho)\b/gi;
    const matches = new Set((text.toLowerCase().match(vnWords) || []));
    return matches.size >= 3;
  }

  async function translateVietnameseToEnglish(text) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=vi|en`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const translated = (data?.responseData?.translatedText || "").trim();
      if (!translated || translated.toLowerCase() === text.toLowerCase()) return null;
      return translated;
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function translateEnglishToVietnamese(text) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|vi`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const translated = (data?.responseData?.translatedText || "").trim();
      if (!translated || translated.toLowerCase() === text.toLowerCase()) return null;
      return translated;
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function softenToSaigonTone(viText, tone) {
    if (!viText) return "";
    let s = viText
      .replace(/\bkhông phải\b/gi, "đâu phải")
      .replace(/\bkhông biết\b/gi, "hông biết")
      .replace(/\bkhông muốn\b/gi, "hông muốn")
      .replace(/\bkhông thể\b/gi, "hông thể")
      .replace(/\bkhông có\b/gi, "hông có")
      .replace(/\brất mệt\b/gi, "mệt muốn xỉu")
      .replace(/\brất đói\b/gi, "đói meo luôn")
      .replace(/\bđi đến siêu thị\b/gi, "đi siêu thị")
      .replace(/\bxin vui lòng\b/gi, "làm ơn")
      .trim();

    if (tone === "casual") {
      return s.replace(/\.$/, "") + " nha!";
    }
    if (tone === "workplace") {
      return viText.replace(/\.$/, "") + " nha bạn.";
    }
    if (tone === "texting") {
      return s.replace(/\.$/, "") + " á";
    }
    return s;
  }

  async function rewriteFreeSmart(inputText, context) {
    const trimmed = (inputText || "").trim();
    const presets = global.SAY_PRESETS || [];
    for (const preset of presets) {
      if (similarityScore(trimmed, preset.original) >= 0.85) {
        return {
          ...preset,
          original: trimmed,
          engine: "local",
          model: "Free Smart Engine (Mẫu kinh điển)"
        };
      }
    }

    let baseEnglish = trimmed;
    const prefixChanges = [];
    let wasTranslatedFromVi = false;

    // 0. If user typed/spoke Vietnamese, translate to English first via free public API
    if (detectVietnamese(trimmed)) {
      const translated = await translateVietnameseToEnglish(trimmed);
      if (translated) {
        wasTranslatedFromVi = true;
        baseEnglish = translated;
        prefixChanges.push({
          category: "vocab",
          from: trimmed,
          to: translated,
          explanation_vi: "Phát hiện câu tiếng Việt → đã dịch sang tiếng Anh rồi chỉnh lại theo kiểu Mỹ.",
          example: translated
        });
      }
    }

    // 1. Run our Vietnamese-ESL + US rules first
    const { working: afterLocal, appliedChanges } = applyLocalRules(baseEnglish);

    // 2. Run free LanguageTool en-US grammar & spelling pass on top
    const lt = await runLanguageToolPass(cleanSentenceCase(afterLocal));
    let finalWorking = lt.text;
    const combinedChanges = [...prefixChanges, ...appliedChanges, ...lt.changes];

    // 3. Re-run local rules once more if LanguageTool unlocked new phrasing
    if (lt.changes.length > 0) {
      const second = applyLocalRules(finalWorking);
      finalWorking = second.working;
      for (const ch of second.appliedChanges) {
        if (!combinedChanges.some((c) => c.from.toLowerCase() === ch.from.toLowerCase() && c.to === ch.to)) {
          combinedChanges.push(ch);
        }
      }
    }

    const hadZeroRealFixes = !wasTranslatedFromVi && combinedChanges.length === 0;
    const result = assembleLocalResult(trimmed, finalWorking, [...combinedChanges], context, lt.used);
    result.noRealChange = hadZeroRealFixes;

    // Build Saigon everyday Vietnamese meaning for all 4 tones
    let baseVi = wasTranslatedFromVi ? trimmed : await translateEnglishToVietnamese(result.variants.everyday);
    if (!baseVi) {
      baseVi = "Bật Gemini AI để xem bản dịch nghĩa đời sống kiểu Sài Gòn sát sắc thái nhất nha!";
    }
    result.saigon_vi = {
      everyday: softenToSaigonTone(baseVi, "everyday"),
      casual: softenToSaigonTone(baseVi, "casual"),
      workplace: softenToSaigonTone(baseVi, "workplace"),
      texting: softenToSaigonTone(baseVi, "texting")
    };

    if (wasTranslatedFromVi) {
      result.original_score = 20;
      result.rewritten_score = 92;
      result.detected_issue_summary_vi =
        "Đã chuyển câu tiếng Việt sang tiếng Anh tự nhiên theo 4 sắc thái Mỹ.";
      result.model = "Free Hybrid Engine (Việt→Mỹ)";
    } else if (result.noRealChange) {
      result.original_score = 82;
      result.rewritten_score = 86;
    }
    return result;
  }

  /**
   * Word-level Longest Common Subsequence (LCS) diff
   */
  function computeWordDiff(originalStr, targetStr) {
    const a = (originalStr || "").trim().split(/\s+/).filter(Boolean);
    const b = (targetStr || "").trim().split(/\s+/).filter(Boolean);
    const m = a.length;
    const n = b.length;

    const clean = (w) => w.toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, "");
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (clean(a[i]) && clean(a[i]) === clean(b[j])) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
    }

    const rawOps = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (clean(a[i]) && clean(a[i]) === clean(b[j])) {
        rawOps.push({ type: "same", text: b[j] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        rawOps.push({ type: "del", text: a[i] });
        i++;
      } else {
        rawOps.push({ type: "add", text: b[j] });
        j++;
      }
    }
    while (i < m) rawOps.push({ type: "del", text: a[i++] });
    while (j < n) rawOps.push({ type: "add", text: b[j++] });

    const merged = [];
    for (const op of rawOps) {
      const prev = merged[merged.length - 1];
      if (prev && prev.type === op.type) {
        prev.text += " " + op.text;
      } else {
        merged.push({ ...op });
      }
    }
    return merged;
  }

  global.SayEngine = {
    rewriteLocally,
    rewriteFreeSmart,
    computeWordDiff
  };
})(window);
