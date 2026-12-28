/**
 * SayItLikeUS — Local Smart American English Engine
 * Works completely offline / zero-API-key:
 *   1. Matches curated real-life Vietnamese-to-US presets (exact or fuzzy)
 *   2. Applies 45+ layered grammar, Vietlish/ESL, phrasal-verb, and collocation rules
 *   3. Synthesizes 4 distinct American registers (everyday, casual, workplace, texting)
 *   4. Generates word-level LCS diff and Vietnamese explanations
 */

(function (global) {
  "use strict";

  const RULE_BANK = [
    // --- Past tense auxiliary fix (run early so follow-up rules like 'go to home' also match) ---
    {
      pattern: /\bdidn't\s+(went|ate|saw|did|came|bought|told|said|had|made|took)\b/gi,
      replace: (m, v) => {
        const map = { went: "go", ate: "eat", saw: "see", did: "do", came: "come", bought: "buy", told: "tell", said: "say", had: "have", made: "make", took: "take" };
        return `didn't ${map[v.toLowerCase()] || v}`;
      },
      category: "grammar",
      fromLabel: "didn't + V2",
      toLabel: "didn't + V nguyên mẫu",
      explain: "Sau 'didn't', động từ luôn quay về dạng nguyên mẫu (didn't go, didn't see...).",
      example: "I didn't go to the party last night."
    },
    // --- Classic Vietlish / ESL vocabulary & collocation traps ---
    {
      pattern: /\b(open|opened)\s+(the\s+)?(light|lights)\b/gi,
      replace: (m, v, art, noun) => `${/^opened$/i.test(v) ? "turned on" : "turn on"} ${art || "the "}${noun.toLowerCase()}`,
      category: "phrasal_verb",
      fromLabel: "open the light",
      toLabel: "turn on the light",
      explain: "Đèn và thiết bị điện trong tiếng Anh luôn dùng 'turn on' (bật), không dịch sát chữ 'open' (mở).",
      example: "Hey, could you turn on the light? It's getting dark."
    },
    {
      pattern: /\b(close|closed)\s+(the\s+)?(light|lights)\b/gi,
      replace: (m, v, art, noun) => `${/^closed$/i.test(v) ? "turned off" : "turn off"} ${art || "the "}${noun.toLowerCase()}`,
      category: "phrasal_verb",
      fromLabel: "close the light",
      toLabel: "turn off the light",
      explain: "Tắt đèn hay thiết bị điện dùng 'turn off' (hoặc 'shut off'), không dùng 'close'."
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
      explain: "Người Mỹ dùng 'turn on' cho mọi thiết bị điện và gọi máy lạnh ngắn gọn là 'the AC'."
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
      explain: "Dùng 'turn off' thay vì 'close' cho thiết bị điện tử."
    },
    {
      pattern: /\bvery\s+(like|love|want|miss|enjoy|need|hate|appreciate)\b/gi,
      replace: (m, verb) => `really ${verb.toLowerCase()}`,
      category: "grammar",
      fromLabel: "very + động từ",
      toLabel: "really + động từ",
      explain: "'Very' chỉ bổ nghĩa cho tính từ/trạng từ, KHÔNG đứng trước động từ. Người Mỹ luôn nói 'really like / really want'."
    },
    {
      pattern: /\b(i am|i'm)\s+boring\b/gi,
      replace: "I'm bored",
      category: "grammar",
      fromLabel: "I'm boring",
      toLabel: "I'm bored",
      explain: "'Boring' nghĩa là bạn là người nhàm chán; cảm thấy chán phải dùng đuôi -ed: 'I'm bored'."
    },
    {
      pattern: /\b(i am|i'm)\s+interesting\s+in\b/gi,
      replace: "I'm interested in",
      category: "grammar",
      fromLabel: "I'm interesting in",
      toLabel: "I'm interested in",
      explain: "Cảm thấy hứng thú với điều gì phải dùng 'interested in', không phải 'interesting in'."
    },
    {
      pattern: /\b(i am|i'm)\s+agree(\s+with)?\b/gi,
      replace: (m, _, w) => `I agree${w || ""}`,
      category: "grammar",
      fromLabel: "I am agree",
      toLabel: "I agree",
      explain: "'Agree' là động từ thường, không đi kèm 'am/is/are'. Chỉ cần nói 'I agree' hoặc 'I totally agree'."
    },
    {
      pattern: /\bsorry\s+i\s+late\b/gi,
      replace: "sorry I'm running late",
      category: "naturalness",
      fromLabel: "sorry I late",
      toLabel: "sorry I'm running late",
      explain: "Cần có 'I'm' trước tính từ 'late'. Cụm 'running late' là cách người Mỹ hay nói nhất khi báo trễ."
    },
    {
      pattern: /\bwait\s+me\b/gi,
      replace: "wait for me",
      category: "grammar",
      fromLabel: "wait me",
      toLabel: "wait for me",
      explain: "Động từ 'wait' cần giới từ 'for' trước đối tượng được chờ ('wait for me' hoặc 'wait up')."
    },
    {
      pattern: /\bhelp\s+(me|him|her|us|them)\s+to\s+([a-z]+)\b/gi,
      replace: (m, obj, verb) => `help ${obj.toLowerCase()} ${verb.toLowerCase()}`,
      category: "naturalness",
      fromLabel: "help me to [verb]",
      toLabel: "help me [verb]",
      explain: "Trong tiếng Anh Mỹ hiện đại, người bản xứ hầu như luôn bỏ 'to' sau 'help someone' (VD: 'help me check')."
    },
    {
      pattern: /\bhave\s+a\s+question\s+want\s+to\s+ask(\s+you)?\b/gi,
      replace: "have a quick question",
      category: "naturalness",
      fromLabel: "have a question want to ask",
      toLabel: "have a quick question",
      explain: "Tránh ghép 2 động từ 'have ... want' kiểu dịch từ tiếng Việt. Chỉ cần 'have a quick question' là đủ ý và cực tự nhiên."
    },
    {
      pattern: /\bdiscuss\s+about\b/gi,
      replace: "talk about",
      category: "grammar",
      fromLabel: "discuss about",
      toLabel: "talk about / discuss",
      explain: "'Discuss' không đi với 'about'. Trong giao tiếp Mỹ hằng ngày, 'talk about' hoặc 'go over' nghe gần gũi hơn."
    },
    {
      pattern: /\bexplain\s+me\b/gi,
      replace: "explain to me",
      category: "grammar",
      fromLabel: "explain me",
      toLabel: "explain to me",
      explain: "Luôn nói 'explain [something] to me' hoặc 'walk me through [something]', không nói 'explain me'."
    },
    {
      pattern: /\blisten\s+(music|the\s+music|this\s+song|podcast|podcasts)\b/gi,
      replace: (m, obj) => `listen to ${obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "listen music",
      toLabel: "listen to music",
      explain: "'Listen' luôn cần giới từ 'to' khi có tân ngữ đi sau."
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
      explain: "Kết hôn với ai luôn dùng 'married to' (không dùng 'with')."
    },
    {
      pattern: /\b(really\s+)?(like|love|enjoy)\s+(listen|eat|drink|watch|play|read|cook|travel|swim|run|walk|sing|dance|sleep|study|work)\b/gi,
      replace: (m, adv, v1, v2) => {
        const ingMap = {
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
          work: "working"
        };
        return `${adv || ""}${v1.toLowerCase()} ${ingMap[v2.toLowerCase()] || v2 + "ing"}`;
      },
      category: "grammar",
      fromLabel: "like/love + V nguyên mẫu",
      toLabel: "like/love + V-ing",
      explain: "Sau 'like / love / enjoy' khi nói về sở thích, tiếng Anh Mỹ dùng V-ing (like listening, love eating) hoặc 'to + V', không ghép trực tiếp động từ nguyên mẫu.",
      example: "I really like listening to music while I work."
    },
    {
      pattern: /\b(go|went|head|come|get)\s+to\s+home\b/gi,
      replace: (m, v) => `${v.toLowerCase() === "go" ? "head" : v.toLowerCase()} home`,
      category: "grammar",
      fromLabel: "go to home",
      toLabel: "head home / go home",
      explain: "Không dùng 'to' trước 'home'. Người Mỹ rất thích dùng 'head home' hoặc 'go home'.",
      example: "I'm exhausted — I think I'm gonna head home now."
    },
    {
      pattern: /\bforgot\s+(my|the|your|his|her)\s+([a-z]+)\s+(at|in|on)\b/gi,
      replace: (m, det, noun, prep) => `left ${det.toLowerCase()} ${noun.toLowerCase()} ${prep.toLowerCase()}`,
      category: "vocab",
      fromLabel: "forgot [đồ] at [nơi]",
      toLabel: "left [đồ] at [nơi]",
      explain: "Khi nêu rõ địa điểm để quên ('at home', 'in the car'), người bản xứ luôn dùng 'left' thay vì 'forgot'."
    },
    {
      pattern: /\bcall\s+for\s+(you|him|her|me|them)\b/gi,
      replace: (m, obj) => `call ${obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "call for you",
      toLabel: "call you",
      explain: "Gọi điện cho ai là 'call someone' trực tiếp, không thêm 'for'."
    },
    {
      pattern: /\b(go\s+out\s+to\s+play|go\s+play)\b/gi,
      replace: "hang out",
      category: "vocab",
      fromLabel: "go out to play",
      toLabel: "hang out",
      explain: "Người lớn rủ đi chơi không dùng 'play' (từ đó dùng cho trẻ em). Hãy nói 'hang out'."
    },
    {
      pattern: /\bice\s+(coffee|tea|latte|water|matcha)\b/gi,
      replace: (m, drink) => `iced ${drink.toLowerCase()}`,
      category: "vocab",
      fromLabel: "ice coffee / ice tea",
      toLabel: "iced coffee / iced tea",
      explain: "Đồ uống pha đá dùng tính từ 'iced' (có -ed), ví dụ 'iced coffee', 'iced tea'."
    },
    {
      pattern: /\bgive\s+me\s+a\s+cup\s+of\b/gi,
      replace: "can I get a",
      category: "naturalness",
      fromLabel: "give me a cup of",
      toLabel: "can I get a",
      explain: "Khi gọi đồ ở Mỹ, 'Give me...' nghe khá thô. Luôn dùng 'Can I get...' để lịch sự và đúng văn hóa bản xứ."
    },
    {
      pattern: /\bmake\s+a\s+photo\b/gi,
      replace: "take a photo",
      category: "vocab",
      fromLabel: "make a photo",
      toLabel: "take a photo / snap a pic",
      explain: "Chụp ảnh luôn đi với 'take' ('take a photo' hoặc 'take a picture'), không dùng 'make'."
    },
    {
      pattern: /\bdo\s+a\s+mistake\b/gi,
      replace: "make a mistake",
      category: "vocab",
      fromLabel: "do a mistake",
      toLabel: "make a mistake",
      explain: "Cụm từ cố định (collocation) là 'make a mistake' (hoặc khẩu ngữ Mỹ: 'mess up')."
    },
    {
      pattern: /\beat\s+(medicine|pill|pills|soup)\b/gi,
      replace: (m, item) => (/soup/i.test(item) ? "have soup" : `take ${item.toLowerCase()}`),
      category: "vocab",
      fromLabel: "eat medicine / soup",
      toLabel: "take medicine / have soup",
      explain: "Uống thuốc là 'take medicine', ăn súp dùng 'have/eat soup' (nhưng không dùng 'drink soup')."
    },
    {
      pattern: /\bdrink\s+soup\b/gi,
      replace: "have some soup",
      category: "vocab",
      fromLabel: "drink soup",
      toLabel: "have some soup / eat soup",
      explain: "Tiếng Anh không nói 'drink soup' dù súp là chất lỏng; hãy nói 'eat soup' hoặc 'have some soup'."
    },
    {
      pattern: /\btraffic\s+jam\b/gi,
      replace: "heavy traffic",
      category: "vocab",
      fromLabel: "traffic jam",
      toLabel: "heavy traffic / stuck in traffic",
      explain: "Người Mỹ đời thường hiếm nói 'traffic jam', họ nói 'heavy traffic', 'bad traffic' hoặc 'stuck in traffic'."
    },
    {
      pattern: /\b(today\s+weather|the\s+weather\s+today)\s+(is\s+)?very\s+([a-z]+)\b/gi,
      replace: (m, _, __, adj) => `it's so ${adj.toLowerCase()} today`,
      category: "naturalness",
      fromLabel: "today weather very [tính từ]",
      toLabel: "it's so [tính từ] today",
      explain: "Người Mỹ nói thời tiết bằng cấu trúc 'It's so hot/cold/nice today' thay vì bắt đầu bằng 'Today weather...'."
    },
    {
      pattern: /\b(i|we|they|you)\s+not\s+have\b/gi,
      replace: (m, subj) => `${subj} don't have`,
      category: "grammar",
      fromLabel: "I not have",
      toLabel: "I don't have",
      explain: "Phủ định động từ thường ở thì hiện tại phải mượn trợ động từ 'don't / doesn't'."
    },
    {
      pattern: /\b(he|she|it)\s+don't\b/gi,
      replace: (m, subj) => `${subj} doesn't`,
      category: "grammar",
      fromLabel: "he/she don't",
      toLabel: "he/she doesn't",
      explain: "Ngôi thứ ba số ít (he/she/it) luôn đi với 'doesn't'."
    },
    {
      pattern: /\b(he|she)\s+have\b/gi,
      replace: (m, subj) => `${subj} has`,
      category: "grammar",
      fromLabel: "he/she have",
      toLabel: "he/she has",
      explain: "Ngôi thứ ba số ít chia động từ là 'has'."
    },
    {
      pattern: /\b(informations|advices|equipments|furnitures|homeworks)\b/gi,
      replace: (m) => m.slice(0, -1).toLowerCase(),
      category: "grammar",
      fromLabel: "informations / advices...",
      toLabel: "information / advice (không thêm s)",
      explain: "Đây là các danh từ không đếm được trong tiếng Anh nên không bao giờ thêm '-s'."
    },
    {
      pattern: /\bmore\s+better\b/gi,
      replace: "way better",
      category: "grammar",
      fromLabel: "more better",
      toLabel: "way better / much better",
      explain: "'Better' đã là so sánh hơn nên không đi với 'more'. Người Mỹ thích nhấn mạnh bằng 'way better'."
    },
    {
      pattern: /\breturn\s+back\b/gi,
      replace: "get back",
      category: "naturalness",
      fromLabel: "return back",
      toLabel: "get back / come back",
      explain: "'Return' đã có nghĩa là quay lại nên thừa chữ 'back'. Nói 'get back' hoặc 'head back' tự nhiên hơn."
    },
    {
      pattern: /\brepeat\s+again\b/gi,
      replace: "say that again",
      category: "naturalness",
      fromLabel: "repeat again",
      toLabel: "say that again",
      explain: "'Repeat' đã là lặp lại nên không thêm 'again'. Khẩu ngữ Mỹ hay nói 'Could you say that again?' hoặc 'Come again?'."
    },
    {
      pattern: /\baccording\s+to\s+me\b/gi,
      replace: "in my opinion",
      category: "naturalness",
      fromLabel: "according to me",
      toLabel: "in my opinion / honestly, I think",
      explain: "Không dùng 'according to me' cho chính mình; dùng 'In my opinion' hoặc 'Honestly, I think...'."
    },
    {
      pattern: /\bwhat\s+do\s+you\s+mean\s+of\s+(this|that|it)\b/gi,
      replace: (m, ref) => `what do you mean by ${ref.toLowerCase()}`,
      category: "grammar",
      fromLabel: "what do you mean of...",
      toLabel: "what do you mean by...",
      explain: "Cấu trúc đúng là 'What do you mean by [this/that]?'."
    },
    {
      pattern: /\bthank\s+you\s+for\s+your\s+help\s+me\b/gi,
      replace: "thanks so much for helping me",
      category: "grammar",
      fromLabel: "thank you for your help me",
      toLabel: "thanks so much for helping me",
      explain: "Sau 'for' dùng danh từ ('for your help') hoặc V-ing ('for helping me'), không ghép cả hai."
    },
    {
      pattern: /\bmoney\s+enough\b/gi,
      replace: "enough money",
      category: "grammar",
      fromLabel: "money enough",
      toLabel: "enough money",
      explain: "'Enough' luôn đứng TRƯỚC danh từ ('enough money', 'enough time') và SAU tính từ ('good enough')."
    },
    {
      pattern: /\btime\s+enough\b/gi,
      replace: "enough time",
      category: "grammar",
      fromLabel: "time enough",
      toLabel: "enough time",
      explain: "'Enough' đứng trước danh từ ('enough time')."
    },
    {
      pattern: /\bi\s+think\s+it's\s+not\s+([a-z]+)\b/gi,
      replace: (m, adj) => `I don't think it's ${adj.toLowerCase()}`,
      category: "naturalness",
      fromLabel: "I think it's not...",
      toLabel: "I don't think it's...",
      explain: "Trong tiếng Anh, phủ định thường đặt ở mệnh đề đầu ('I don't think it's...') thay vì 'I think it's not...'."
    },
    {
      pattern: /\bi\s+very\s+(busy|tired|happy|hungry|excited|sorry|nervous|stressed|angry|glad)\b/gi,
      replace: (m, adj) => `I'm super ${adj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "I very [tính từ]",
      toLabel: "I'm super / really [tính từ]",
      explain: "Thiếu động từ to-be 'am' ('I'm'). Người Mỹ hay dùng 'super' hoặc 'really' thay cho 'very' trong giao tiếp hàng ngày."
    },
    {
      pattern: /\blong\s+time\s+no\s+see\b/gi,
      replace: "it's been a while",
      category: "naturalness",
      fromLabel: "long time no see",
      toLabel: "it's been a while / long time no see",
      explain: "'Long time no see' vẫn hiểu được nhưng 'It's been a while!' hoặc 'It's been forever!' nghe tự nhiên và chuẩn Mỹ hơn."
    },
    {
      pattern: /\bfinding\s+a\s+job\b/gi,
      replace: "looking for a job",
      category: "vocab",
      fromLabel: "finding a job",
      toLabel: "looking for a job / job hunting",
      explain: "'Look for' = đang đi tìm (quá trình), còn 'find' = đã tìm thấy kết quả."
    },
    {
      pattern: /\b(i am|i'm)\s+finding\b/gi,
      replace: "I'm looking for",
      category: "phrasal_verb",
      fromLabel: "I'm finding...",
      toLabel: "I'm looking for...",
      explain: "Đang tìm kiếm thứ gì luôn dùng 'looking for', không dùng 'finding'."
    },
    {
      pattern: /\btell\s+to\s+(me|him|her|us|them)\b/gi,
      replace: (m, obj) => `tell ${obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "tell to me",
      toLabel: "tell me",
      explain: "'Tell' đi thẳng với người nghe ('tell me'), chỉ có 'say' mới cần 'to' ('say to me')."
    },
    {
      pattern: /\bsuggest\s+(me|him|her|us|them)\s+to\b/gi,
      replace: (m, obj) => `suggest that ${obj.toLowerCase() === "me" ? "I" : obj.toLowerCase()}`,
      category: "grammar",
      fromLabel: "suggest me to [verb]",
      toLabel: "suggest that I [verb] / recommend",
      explain: "Không có cấu trúc 'suggest someone to do something' trong tiếng Anh."
    },
    {
      pattern: /\bcan\s+able\s+to\b/gi,
      replace: "can",
      category: "grammar",
      fromLabel: "can able to",
      toLabel: "can / be able to",
      explain: "Chỉ dùng một trong hai: 'can' hoặc 'am/is/are able to', không ghép cả hai."
    },
    {
      pattern: /\bhow\s+to\s+say\b/gi,
      replace: "how do you say",
      category: "naturalness",
      fromLabel: "how to say...",
      toLabel: "how do you say...",
      explain: "Khi đặt câu hỏi trực tiếp, hãy dùng 'How do you say...?' thay vì rút gọn 'How to say...?'."
    },
    {
      pattern: /\bmy\s+english\s+is\s+(very\s+)?(bad|poor|terrible)\b/gi,
      replace: "my English is still a work in progress",
      category: "naturalness",
      fromLabel: "my English is very bad",
      toLabel: "my English is still a work in progress / a bit rusty",
      explain: "Người Mỹ thích cách nói khiêm tốn nhưng tích cực như 'still working on my English' hoặc 'my English is a work in progress'."
    },
    {
      pattern: /\bdepend\s+(of|in)\b/gi,
      replace: "depend on",
      category: "grammar",
      fromLabel: "depend of / in",
      toLabel: "depend on",
      explain: "'Depend' luôn đi với giới từ 'on' (VD: 'It depends on...')."
    },

    // --- American Contractions & Softening ---
    {
      pattern: /\bI am\b/g,
      replace: "I'm",
      category: "naturalness",
      fromLabel: "I am",
      toLabel: "I'm",
      explain: "Người Mỹ gần như luôn viết tắt (contractions) khi nói chuyện bình thường để câu mượt và đỡ cứng."
    },
    {
      pattern: /\bdo not\b/gi,
      replace: "don't",
      category: "naturalness",
      fromLabel: "do not",
      toLabel: "don't",
      explain: "Dùng dạng rút gọn 'don't' thay vì 'do not' giúp câu nói tự nhiên hơn hẳn."
    },
    {
      pattern: /\bdoes not\b/gi,
      replace: "doesn't",
      category: "naturalness",
      fromLabel: "does not",
      toLabel: "doesn't",
      explain: "Dùng 'doesn't' trong giao tiếp hàng ngày thay cho 'does not'."
    },
    {
      pattern: /\bdid not\b/gi,
      replace: "didn't",
      category: "naturalness",
      fromLabel: "did not",
      toLabel: "didn't",
      explain: "Dùng 'didn't' cho tự nhiên khi nói chuyện đời thường."
    },
    {
      pattern: /\bcannot\b/gi,
      replace: "can't",
      category: "naturalness",
      fromLabel: "cannot",
      toLabel: "can't",
      explain: "'Cannot' nghe khá trang trọng kiểu văn bản; đời sống Mỹ dùng 'can't'."
    },
    {
      pattern: /\bwill not\b/gi,
      replace: "won't",
      category: "naturalness",
      fromLabel: "will not",
      toLabel: "won't",
      explain: "Dùng 'won't' trong khẩu ngữ Mỹ."
    },
    {
      pattern: /\bit is\b/gi,
      replace: "it's",
      category: "naturalness",
      fromLabel: "it is",
      toLabel: "it's",
      explain: "Dùng 'it's' để câu trôi chảy hơn khi nói."
    },
    {
      pattern: /\bvery\s+(good|nice|cool|delicious|tasty)\b/gi,
      replace: (m, adj) => (/delicious|tasty/i.test(adj) ? "so good" : `really ${adj.toLowerCase()}`),
      category: "vocab",
      fromLabel: "very good / very delicious",
      toLabel: "so good / really good",
      explain: "Người Mỹ ít khen đồ ăn là 'very delicious' — họ hay thốt lên 'This is so good!' hoặc 'This is amazing!'."
    },
    {
      pattern: /\bvery\s+(bad|terrible|difficult|hard|tired|hungry|expensive)\b/gi,
      replace: (m, adj) => {
        const upgrades = {
          bad: "pretty bad",
          terrible: "rough",
          difficult: "really tough",
          hard: "super hard",
          tired: "exhausted",
          hungry: "starving",
          expensive: "pretty pricey"
        };
        return upgrades[adj.toLowerCase()] || `really ${adj.toLowerCase()}`;
      },
      category: "vocab",
      fromLabel: "very + tính từ cơ bản",
      toLabel: "từ mạnh tự nhiên hơn (starving, exhausted, pricey...)",
      explain: "Thay vì lặp đi lặp lại 'very + tính từ', người Mỹ hay dùng từ sắc thái rõ hơn như 'exhausted', 'starving', 'pricey', 'tough'."
    },
    {
      pattern: /\bplease\s+tell\s+me\b/gi,
      replace: "let me know",
      category: "naturalness",
      fromLabel: "please tell me",
      toLabel: "let me know",
      explain: "'Let me know' nghe nhẹ nhàng, thân thiện và đúng phong cách giao tiếp Mỹ hơn 'please tell me'."
    },
    {
      pattern: /\bi\s+want\s+to\s+buy\b/gi,
      replace: "I'm looking to get",
      category: "vocab",
      fromLabel: "I want to buy",
      toLabel: "I'm looking to get / pick up",
      explain: "Khi mua sắm ở Mỹ, 'get' hoặc 'pick up' được dùng cực nhiều thay cho 'buy'."
    }
  ];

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
      const isQuestion = /^(can|could|would|will|do|does|did|are|is|am|what|where|when|why|how|who|mind)\b/i.test(out);
      out += isQuestion ? "?" : ".";
    }
    return out;
  }

  function buildVariants(everyday, context) {
    // Everyday baseline
    const base = cleanSentenceCase(everyday);

    // Casual / Spoken US
    let casual = base
      .replace(/\bgoing to\b/gi, "gonna")
      .replace(/\bwant to\b/gi, "wanna")
      .replace(/\bCould you\b/g, "Mind if you")
      .replace(/\bCan I get\b/g, "I'll do")
      .replace(/\bI am\b/g, "I'm")
      .replace(/\bvery\b/gi, "super")
      .replace(/\bApologies\b/g, "My bad")
      .replace(/\bSorry\b/g, "My bad, sorry");
    if (casual === base) {
      if (context === "social") casual = `Honestly, ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
      else if (/\?$/.test(base)) casual = `Hey, ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
      else casual = `Yeah, ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
    }
    casual = cleanSentenceCase(casual);

    // Polite / US Workplace
    let workplace = base
      .replace(/\bMy bad,?\s*/gi, "Apologies — ")
      .replace(/\bsuper\b/gi, "really")
      .replace(/\bwanna\b/gi, "would like to")
      .replace(/\bgonna\b/gi, "going to")
      .replace(/\bCan you\b/g, "Could you please")
      .replace(/\bCan I get\b/g, "Could I please have")
      .replace(/\bHey,?\s*/g, "Hi, ");
    if (workplace === base) {
      if (/\?$/.test(base)) {
        workplace = `Hi, ${base.charAt(0).toLowerCase()}${base.slice(1).replace(/\?$/, " when you get a chance?")}`;
      } else {
        workplace = `Just a quick note — ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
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
      .replace(/\bThank you so much\b/gi, "Tysm")
      .replace(/\bThanks so much\b/gi, "Thanks sm")
      .replace(/\.$/, "");
    if (texting === base.replace(/\.$/, "") && texting.length > 26) {
      texting = texting.replace(/^I'm\s+/, "").replace(/^I\s+/, "");
      texting = texting.charAt(0).toUpperCase() + texting.slice(1);
    }

    return {
      everyday: base,
      casual,
      workplace,
      texting
    };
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
        phrase: "Sound natural with contractions",
        meaning_vi: "Dùng dạng rút gọn (I'm, don't, it's, can't) để câu nói mềm mại như người Mỹ.",
        example: everyday
      });
      picked.push({
        phrase: "Keep it direct & friendly",
        meaning_vi: "Tiếng Anh Mỹ ưu tiên ngắn gọn, trực diện nhưng vẫn giữ thái độ thân thiện.",
        example: "Hey, just checking in — let me know what works for you!"
      });
    }
    return picked;
  }

  function contextTip(context) {
    const tips = {
      everyday: "Người Mỹ ưu tiên câu ngắn, dùng dạng rút gọn (I'm, don't, it's) và cụm động từ (turn on, figure out, hang out) thay vì từ học thuật dài dòng.",
      workplace: "Công sở Mỹ ưa chuộng phong cách rõ ràng, ấm áp và không quá trịnh trọng kiểu sách vở — cụm 'when you get a chance' hay 'quick question' cực kỳ hiệu quả.",
      cafe: "Khi gọi đồ hay mua hàng ở Mỹ, mở đầu bằng 'Can I get...' hoặc 'Could I have...' và kết thúc bằng 'please/thanks' luôn ghi điểm thân thiện.",
      social: "Với bạn bè Mỹ, dùng từ biểu cảm tự nhiên như 'super', 'grab food', 'hang out', 'I'm down' sẽ giúp bạn hòa nhập rất nhanh.",
      texting: "Tin nhắn kiểu Mỹ thường lược bớt chủ ngữ đầu câu ('Running late!', 'Sounds good!') và dùng từ ngắn gọn, không cần dấu chấm cuối câu."
    };
    return tips[context] || tips.everyday;
  }

  function rewriteLocally(inputText, context) {
    const trimmed = (inputText || "").trim();
    const presets = global.SAY_PRESETS || [];

    // 1. Check for strong match against curated presets
    for (const preset of presets) {
      const sim = similarityScore(trimmed, preset.original);
      if (sim >= 0.82) {
        return {
          ...preset,
          original: trimmed,
          engine: "local",
          model: "Local Smart Engine (Curated)"
        };
      }
    }

    // 2. Apply layered Americanization rules
    let working = trimmed;
    const appliedChanges = [];
    const seenKeys = new Set();

    for (const rule of RULE_BANK) {
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(working)) {
        rule.pattern.lastIndex = 0;
        const matchText = working.match(rule.pattern)?.[0] || rule.fromLabel;
        const nextWorking = working.replace(rule.pattern, rule.replace);
        if (nextWorking !== working) {
          working = nextWorking;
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

    const everyday = cleanSentenceCase(working);
    const variants = buildVariants(everyday, context);
    const fixCount = appliedChanges.length;

    let originalScore = 76;
    if (fixCount >= 4) originalScore = 38;
    else if (fixCount === 3) originalScore = 46;
    else if (fixCount === 2) originalScore = 55;
    else if (fixCount === 1) originalScore = 66;
    else if (trimmed !== everyday) originalScore = 74;

    if (fixCount === 0) {
      appliedChanges.push({
        category: "naturalness",
        from: trimmed,
        to: everyday,
        explanation_vi:
          "Câu gốc của bạn khá ổn về mặt ngữ pháp! Mình đã chuẩn hóa dấu câu/viết hoa và tạo thêm 4 sắc thái (Đời sống, Thân mật, Công sở, Nhắn tin). Nếu câu phức tạp hơn, hãy bật Gemini AI trong phần Cài đặt để phân tích sâu ngữ cảnh."
      });
    }

    const issueSummary =
      fixCount >= 2
        ? `Phát hiện ${fixCount} điểm khiến câu nghe chưa tự nhiên với người Mỹ (ngữ pháp, giới từ hoặc cách dịch sát chữ) và đã nâng cấp sang cách nói đời thường.`
        : fixCount === 1
          ? "Đã chỉnh 1 điểm ngữ pháp/cách diễn đạt quan trọng để câu trôi chảy và giống người Mỹ nói hơn."
          : "Câu gốc khá ổn — bạn có thể chuyển qua các tab sắc thái để chọn cách nói hợp hoàn cảnh nhất (hoặc bật Gemini AI để viết lại sâu hơn).";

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
      model: "Local Smart Engine"
    };
  }

  /**
   * Word-level Longest Common Subsequence (LCS) diff
   * Returns array of { type: 'same' | 'del' | 'add', text: string }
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

    // Merge consecutive ops of same type for cleaner visual spans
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
    computeWordDiff
  };
})(window);
