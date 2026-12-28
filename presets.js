/**
 * SayItLikeUS — Curated real-life awkward English examples & phrase templates
 * Focused on realistic mistakes Vietnamese & ESL speakers make in everyday US life.
 */

window.SAY_PRESETS = [
  {
    id: "traffic-late",
    context: "everyday",
    chipLabel: "Sorry I late because traffic jam...",
    original: "Sorry I late because traffic jam very terrible today, please wait me 5 minutes.",
    original_score: 34,
    rewritten_score: 97,
    detected_issue_summary_vi:
      "Thiếu động từ to-be (I'm late), dùng cụm 'traffic jam' hơi sách vở và thiếu giới từ 'for' sau 'wait'.",
    variants: {
      everyday: "Sorry I'm running late — traffic is crazy today. Give me about five minutes!",
      casual: "My bad, I'm stuck in crazy traffic. Hang tight, I'll be there in 5!",
      workplace: "Apologies for the delay — I got caught in heavy traffic. I should be there in about 5 minutes.",
      texting: "So sorry, stuck in bad traffic! Be there in 5 mins."
    },
    changes: [
      {
        category: "grammar",
        from: "Sorry I late",
        to: "Sorry I'm running late",
        explanation_vi: "Phải có động từ to-be 'I'm'. Người Mỹ cực kỳ hay nói 'running late' (đang bị trễ) thay vì chỉ nói 'late'."
      },
      {
        category: "vocab",
        from: "traffic jam very terrible",
        to: "traffic is crazy / stuck in heavy traffic",
        explanation_vi: "Trong đời sống Mỹ ít ai nói 'traffic jam very terrible'. Họ nói 'traffic is crazy/brutal' hoặc 'I'm stuck in traffic'."
      },
      {
        category: "grammar",
        from: "please wait me 5 minutes",
        to: "Give me about five minutes / wait for me",
        explanation_vi: "'Wait' luôn đi với 'for' (wait for me), nhưng tự nhiên nhất khi hẹn gặp ở Mỹ là nói 'Give me five minutes' hoặc 'I'll be there in 5'."
      }
    ],
    takeaways: [
      {
        phrase: "running late",
        meaning_vi: "đang bị trễ giờ",
        example: "Hey, I'm running a few minutes late."
      },
      {
        phrase: "stuck in traffic",
        meaning_vi: "bị kẹt xe",
        example: "I've been stuck in traffic for half an hour."
      },
      {
        phrase: "Hang tight",
        meaning_vi: "chờ chút xíu nhé (thân mật)",
        example: "Hang tight, I'm almost there!"
      }
    ],
    cultural_tip_vi:
      "Ở Mỹ, báo trước ngay khi biết mình sẽ trễ vài phút ('running late') được đánh giá rất cao và lịch sự hơn là đợi đến nơi mới giải thích dài dòng."
  },
  {
    id: "order-coffee",
    context: "cafe",
    chipLabel: "Give me a cup of ice coffee less sugar",
    original: "Give me a cup of ice coffee less sugar and more milk please.",
    original_score: 42,
    rewritten_score: 98,
    detected_issue_summary_vi:
      "'Give me' nghe hơi cộc lốc ở quán Mỹ; phải dùng 'iced coffee' (có -ed) và cách gọi ít đường chuẩn barista.",
    variants: {
      everyday: "Can I get an iced coffee, light on the sugar with extra milk, please?",
      casual: "I'll do an iced coffee — easy on the sugar and extra milk, thanks!",
      workplace: "Hi, could I please get an iced coffee with less sugar and a little extra milk?",
      texting: "Can you grab me an iced coffee? Light sugar, extra milk pls!"
    },
    changes: [
      {
        category: "naturalness",
        from: "Give me a cup of...",
        to: "Can I get... / I'll do...",
        explanation_vi: "Ở Mỹ, nói 'Give me...' với nhân viên phục vụ nghe như ra lệnh. Hãy luôn mở đầu bằng 'Can I get...' hoặc 'Could I have...'."
      },
      {
        category: "vocab",
        from: "ice coffee",
        to: "iced coffee",
        explanation_vi: "Cà phê đá tiếng Anh chuẩn là 'iced coffee' (tính từ phân từ), không phải 'ice coffee'."
      },
      {
        category: "vocab",
        from: "less sugar and more milk",
        to: "light on the sugar with extra milk",
        explanation_vi: "Khi gọi đồ ở quán Mỹ, 'light on...' / 'easy on...' (ít thôi) và 'extra...' (thêm) nghe cực kỳ tự nhiên."
      }
    ],
    takeaways: [
      {
        phrase: "Can I get...?",
        meaning_vi: "Cho tôi gọi... (câu cửa miệng ở mọi quán Mỹ)",
        example: "Hi, can I get a medium iced latte?"
      },
      {
        phrase: "light on the [X] / easy on the [X]",
        meaning_vi: "cho ít [đường/đá/sốt] thôi",
        example: "Can you go light on the ice?"
      }
    ],
    cultural_tip_vi:
      "Tại Starbucks hay quán ăn Mỹ, bạn hiếm khi cần nói 'a cup of' — cứ nói thẳng kích cỡ hoặc 'an iced coffee' là đủ tự nhiên."
  },
  {
    id: "work-question",
    context: "workplace",
    chipLabel: "I have a question want to ask you...",
    original: "Excuse me, I have a question want to ask you. Can you help me to check this file?",
    original_score: 48,
    rewritten_score: 96,
    detected_issue_summary_vi:
      "Lỗi nối 2 động từ trực tiếp ('have a question want to ask') theo kiểu tiếng Việt và thừa 'to' trong 'help me to check'.",
    variants: {
      everyday: "Hey, quick question — could you help me check this file?",
      casual: "Hey, got a quick question. Mind taking a look at this file for me?",
      workplace: "Hi, I have a quick question. Would you mind taking a look at this file when you get a chance?",
      texting: "Hey! Quick question — could you take a quick look at this file?"
    },
    changes: [
      {
        category: "grammar",
        from: "I have a question want to ask you",
        to: "Quick question / I have a quick question",
        explanation_vi: "Tiếng Anh không ghép 'have + danh từ + động từ nguyên mẫu' như tiếng Việt. Người Mỹ ở công sở mở đầu siêu gọn bằng 'Quick question...'."
      },
      {
        category: "phrasal_verb",
        from: "help me to check this file",
        to: "take a look at this file / help me check this file",
        explanation_vi: "Tiếng Anh Mỹ thường bỏ 'to' sau 'help me' (help me check), và cụm 'take a look at' nghe mềm mại, hợp công sở Mỹ hơn 'check'."
      }
    ],
    takeaways: [
      {
        phrase: "Quick question...",
        meaning_vi: "Cho mình hỏi nhanh một câu...",
        example: "Hey Sarah, quick question about tomorrow's meeting."
      },
      {
        phrase: "take a look at",
        meaning_vi: "xem qua giúp / kiểm tra qua",
        example: "Could you take a look at my slides before 3?"
      },
      {
        phrase: "when you get a chance",
        meaning_vi: "khi nào bạn rảnh tay nhé (rất lịch sự ở công sở Mỹ)",
        example: "Let me know what you think when you get a chance."
      }
    ],
    cultural_tip_vi:
      "Thêm 'when you get a chance' ở cuối tin nhắn Slack hoặc email công sở giúp đồng nghiệp Mỹ thấy bạn tôn trọng thời gian của họ."
  },
  {
    id: "open-ac",
    context: "everyday",
    chipLabel: "Today weather very hot, can you open AC?",
    original: "Today weather very hot, can you open the air conditioner?",
    original_score: 36,
    rewritten_score: 97,
    detected_issue_summary_vi:
      "Dịch sát chữ tiếng Việt 'mở máy lạnh' (open) thay vì 'turn on', và người Mỹ gọi ngắn gọn là 'the AC'.",
    variants: {
      everyday: "It's so hot today — could you turn on the AC?",
      casual: "Man, it's boiling today. Mind kicking on the AC?",
      workplace: "It's pretty warm in here today — would you mind turning the AC on?",
      texting: "It's crazy hot today, can we turn the AC on?"
    },
    changes: [
      {
        category: "grammar",
        from: "Today weather very hot",
        to: "It's so hot today",
        explanation_vi: "Khi nói về thời tiết, tiếng Anh luôn dùng chủ ngữ giả 'It's...' thay vì ghép 'Today weather...'."
      },
      {
        category: "phrasal_verb",
        from: "open the air conditioner",
        to: "turn on the AC",
        explanation_vi: "Thiết bị điện luôn dùng 'turn on / turn off' (không dùng open/close). Người Mỹ 99% gọi máy lạnh là 'the AC'."
      }
    ],
    takeaways: [
      {
        phrase: "turn on / turn off the AC",
        meaning_vi: "bật / tắt máy lạnh",
        example: "Can you turn down the AC? It's freezing in here."
      },
      {
        phrase: "kick on the AC",
        meaning_vi: "mở máy lạnh chạy lên (khẩu ngữ Mỹ)",
        example: "Let's kick on the AC for a bit."
      }
    ],
    cultural_tip_vi:
      "Tương tự cho đèn và TV: luôn dùng 'turn on/off the lights' và 'turn on/off the TV', tuyệt đối tránh 'open/close the light'."
  },
  {
    id: "social-hangout",
    context: "social",
    chipLabel: "I'm boring today, let's go out to play!",
    original: "I'm boring today, let's go out to play and eat dinner together!",
    original_score: 40,
    rewritten_score: 97,
    detected_issue_summary_vi:
      "'I'm boring' nghĩa là 'tôi là người nhàm chán' (phải là 'bored'), còn người lớn đi chơi không nói 'go out to play'.",
    variants: {
      everyday: "I'm so bored today — wanna go hang out and grab dinner?",
      casual: "I'm super bored today. Down to hang out and grab some food?",
      workplace: "I have a free evening today — would you like to get dinner together?",
      texting: "So bored today lol. Wanna hang out & grab dinner?"
    },
    changes: [
      {
        category: "grammar",
        from: "I'm boring",
        to: "I'm bored",
        explanation_vi: "'Boring' = gây chán; 'Bored' = cảm thấy chán. Đây là lỗi dễ gây hiểu nhầm nhất cho người học tiếng Anh."
      },
      {
        category: "vocab",
        from: "go out to play",
        to: "hang out / go out",
        explanation_vi: "'Play' chỉ dùng cho trẻ con chơi đùa hoặc chơi thể thao/game. Người lớn đi chơi với bạn bè luôn nói 'hang out'."
      },
      {
        category: "vocab",
        from: "eat dinner",
        to: "grab dinner",
        explanation_vi: "'Grab dinner / grab coffee / grab a bite' là cách rủ đi ăn cực kỳ đặc trưng trong đời sống Mỹ."
      }
    ],
    takeaways: [
      {
        phrase: "hang out",
        meaning_vi: "đi chơi, tụ tập với bạn bè",
        example: "We should hang out this weekend."
      },
      {
        phrase: "grab dinner / grab a bite",
        meaning_vi: "đi ăn tối / kiếm gì ăn",
        example: "Want to grab a bite after work?"
      },
      {
        phrase: "Down to...?",
        meaning_vi: "Có hứng / chịu đi... không? (rất Mỹ)",
        example: "Are you down to get ramen tonight?"
      }
    ],
    cultural_tip_vi:
      "Trong văn hóa Mỹ, 'I'm down' có nghĩa là 'Mình đồng ý / Mình đi luôn!' — đừng nhầm với 'feeling down' (buồn)."
  },
  {
    id: "forgot-phone",
    context: "everyday",
    chipLabel: "Oh no I forgot my phone at home",
    original: "Oh no, I forgot my phone at home so I cannot call for you.",
    original_score: 54,
    rewritten_score: 96,
    detected_issue_summary_vi:
      "Khi có địa điểm cụ thể ('at home'), tiếng Anh dùng 'left' thay vì 'forgot', và 'call' không đi với giới từ 'for'.",
    variants: {
      everyday: "Oh no, I left my phone at home, so I couldn't call you.",
      casual: "Shoot, I left my phone at home so I couldn't reach you.",
      workplace: "I accidentally left my phone at home, so I wasn't able to give you a call.",
      texting: "Ugh I left my phone at home so I couldn't call u!"
    },
    changes: [
      {
        category: "vocab",
        from: "forgot my phone at home",
        to: "left my phone at home",
        explanation_vi: "Có thể nói 'I forgot my phone' (không có nơi chốn), nhưng hễ nhắc tới địa điểm ('at home', 'in the car') thì người Mỹ luôn dùng 'left'."
      },
      {
        category: "grammar",
        from: "call for you",
        to: "call you",
        explanation_vi: "'Call' đi trực tiếp với tân ngữ ('call you'), không dùng 'call for you' (cụm đó nghĩa là gọi ai hộ bạn)."
      }
    ],
    takeaways: [
      {
        phrase: "left [something] at home",
        meaning_vi: "bỏ quên [cái gì] ở nhà",
        example: "I left my wallet in the car."
      },
      {
        phrase: "couldn't reach you",
        meaning_vi: "không liên lạc được với bạn",
        example: "Sorry I couldn't reach you earlier."
      }
    ],
    cultural_tip_vi:
      "Khi lỡ quên đồ hay gặp trục trặc nhỏ, người Mỹ hay thốt lên 'Shoot!' hoặc 'Oh man!' thay cho 'Oh no!' nghe tự nhiên hơn hẳn."
  },
  {
    id: "very-like",
    context: "social",
    chipLabel: "I very like this song, how to say...",
    original: "I very like this song! Also I don't know how to say this word in English.",
    original_score: 46,
    rewritten_score: 97,
    detected_issue_summary_vi:
      "'Very' không đứng trực tiếp trước động từ thường như 'like'; và dùng 'how do you say...' thay cho 'how to say...'.",
    variants: {
      everyday: "I really like this song! Also, I'm not sure how to say this word in English.",
      casual: "I love this song! Oh, and how do you say this word in English?",
      workplace: "I really enjoy this song. By the way, I'm not sure how to pronounce this word in English.",
      texting: "I love this song!! Btw how do u say this word in English?"
    },
    changes: [
      {
        category: "grammar",
        from: "I very like",
        to: "I really like / I love",
        explanation_vi: "Không bao giờ dùng 'very + động từ' (very like, very want). Hãy thay bằng 'really like', 'really want', hoặc 'love'."
      },
      {
        category: "naturalness",
        from: "I don't know how to say",
        to: "I'm not sure how to say / how do you say",
        explanation_vi: "'I'm not sure...' nghe mềm mại hơn 'I don't know...', còn khi hỏi thẳng người đối diện hãy nói 'How do you say...?'."
      }
    ],
    takeaways: [
      {
        phrase: "I really like / I love...",
        meaning_vi: "Tôi rất thích...",
        example: "I really like the vibe of this coffee shop."
      },
      {
        phrase: "How do you say...?",
        meaning_vi: "Cái này nói tiếng Anh sao nhỉ?",
        example: "How do you say that in English?"
      }
    ],
    cultural_tip_vi:
      "Người Mỹ dùng 'love' rất thoải mái cho đồ ăn, bài hát, bộ phim ('I love tacos!', 'I love this song!') — không chỉ dành cho tình yêu."
  },
  {
    id: "texting-busy",
    context: "texting",
    chipLabel: "Today I very busy, tomorrow we talk",
    original: "Today I very busy, I think it's not good to meet now, tomorrow we talk again.",
    original_score: 39,
    rewritten_score: 96,
    detected_issue_summary_vi:
      "Thiếu động từ to-be, trật tự câu mang cấu trúc tiếng Việt ('tomorrow we talk') và 'not good to meet' nghe hơi nặng nề.",
    variants: {
      everyday: "I'm swamped today, so now isn't a great time to meet. Let's talk tomorrow!",
      casual: "I'm super busy today — can we take a rain check and catch up tomorrow?",
      workplace: "My schedule is packed today, so I won't be able to meet. Could we reconnect tomorrow instead?",
      texting: "Super swamped today! Can we catch up tomorrow instead?"
    },
    changes: [
      {
        category: "vocab",
        from: "Today I very busy",
        to: "I'm swamped / super busy today",
        explanation_vi: "Khi bận túi bụi, người Mỹ hay nói 'I'm swamped' hoặc 'I'm super busy today' (đặt 'today' ở cuối câu tự nhiên hơn)."
      },
      {
        category: "naturalness",
        from: "it's not good to meet now",
        to: "now isn't a great time / can we take a rain check",
        explanation_vi: "'Not good' nghe hơi cụt. Người Mỹ thường nói 'now isn't a great time' hoặc 'take a rain check' (hẹn dịp khác nhé)."
      },
      {
        category: "phrasal_verb",
        from: "tomorrow we talk again",
        to: "let's catch up tomorrow / let's talk tomorrow",
        explanation_vi: "'Catch up' là cụm từ cực thông dụng khi hẹn trò chuyện lại với ai đó."
      }
    ],
    takeaways: [
      {
        phrase: "I'm swamped",
        meaning_vi: "Tôi đang bận ngập đầu",
        example: "Sorry for the late reply, I've been swamped all week."
      },
      {
        phrase: "take a rain check",
        meaning_vi: "khất lại dịp khác nhé (cực kỳ Mỹ)",
        example: "Can I take a rain check on lunch today?"
      }
    ],
    cultural_tip_vi:
      "Cụm 'take a rain check' bắt nguồn từ vé xem bóng chày Mỹ (nếu trời mưa sẽ được đổi vé trận sau), nay dùng hằng ngày để từ chối hẹn một cách khéo léo."
  }
];
