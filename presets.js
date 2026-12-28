/**
 * SayItLikeUS — Curated awkward English examples with 4 US tones & Saigon Vietnamese meanings
 */

window.SAY_PRESETS = [
  {
    id: "traffic-late",
    original: "Sorry I late because traffic jam very terrible today, please wait me 5 minutes.",
    original_score: 34,
    rewritten_score: 97,
    detected_issue_summary_vi:
      "Thiếu 'I'm', dùng 'traffic jam' hơi sách vở và thiếu 'for' sau 'wait'.",
    variants: {
      everyday: "Sorry I'm running late — traffic is crazy today. Give me about five minutes!",
      casual: "My bad, I'm stuck in crazy traffic. Hang tight, I'll be there in 5!",
      workplace: "Apologies for the delay — I got caught in heavy traffic. I should be there in about 5 minutes.",
      texting: "So sorry, stuck in bad traffic! Be there in 5 mins."
    },
    saigon_vi: {
      everyday: "Xin lỗi nha, nay kẹt xe dữ quá nên mình tới trễ xíu. Đợi mình cỡ 5 phút nghen!",
      casual: "Ê xin lỗi nha, kẹt xe cứng ngắc luôn á. Đợi xíu nha, 5 phút nữa mình tới liền!",
      workplace: "Xin lỗi vì để mọi người đợi, nay đường kẹt xe quá. Tầm 5 phút nữa mình có mặt nha.",
      texting: "Sr nha kẹt xe quá trời! 5p nữa tới liền á"
    }
  },
  {
    id: "order-coffee",
    original: "Give me a cup of ice coffee less sugar and more milk please.",
    original_score: 42,
    rewritten_score: 98,
    detected_issue_summary_vi:
      "'Give me' nghe hơi cộc; dùng 'Can I get...' và 'iced coffee' mới chuẩn quán Mỹ.",
    variants: {
      everyday: "Can I get an iced coffee, light on the sugar with extra milk, please?",
      casual: "I'll do an iced coffee — easy on the sugar and extra milk, thanks!",
      workplace: "Hi, could I please get an iced coffee with less sugar and a little extra milk?",
      texting: "Can you grab me an iced coffee? Light sugar, extra milk pls!"
    },
    saigon_vi: {
      everyday: "Cho mình ly cà phê sữa đá, ít đường nhiều sữa nha bạn!",
      casual: "Lấy mình ly cà phê đá đi, bớt đường thêm sữa giùm mình nha, cảm ơn nhiều!",
      workplace: "Chào bạn, cho mình gọi một ly cà phê đá ít đường và thêm xíu sữa nha.",
      texting: "Mua giùm mình ly cà phê đá nha, ít đường nhiều sữa á!"
    }
  },
  {
    id: "work-question",
    original: "Excuse me, I have a question want to ask you. Can you help me to check this file?",
    original_score: 48,
    rewritten_score: 96,
    detected_issue_summary_vi:
      "Không nối trực tiếp 'have a question want to ask'; bỏ 'to' sau 'help me'.",
    variants: {
      everyday: "Hey, quick question — could you help me check this file?",
      casual: "Hey, got a quick question. Mind taking a look at this file for me?",
      workplace: "Hi, I have a quick question. Would you mind taking a look at this file when you get a chance?",
      texting: "Hey! Quick question — could you take a quick look at this file?"
    },
    saigon_vi: {
      everyday: "Ê cho mình hỏi xíu nha — bạn coi giùm mình cái file này được hông?",
      casual: "Ê hỏi nhanh cái nè, bạn liếc sơ giùm mình file này xíu nha?",
      workplace: "Chào bạn, mình có câu hỏi nhỏ. Lúc nào rảnh tay bạn xem qua giùm mình file này nha.",
      texting: "Ê hỏi xíu, coi giùm mình file này nha!"
    }
  },
  {
    id: "open-ac",
    original: "Today weather very hot, can you open the air conditioner?",
    original_score: 36,
    rewritten_score: 97,
    detected_issue_summary_vi:
      "Thiết bị điện dùng 'turn on' (không dùng 'open'), máy lạnh gọi gọn là 'the AC'.",
    variants: {
      everyday: "It's so hot today — could you turn on the AC?",
      casual: "Man, it's boiling today. Mind kicking on the AC?",
      workplace: "It's pretty warm in here today — would you mind turning the AC on?",
      texting: "It's crazy hot today, can we turn the AC on?"
    },
    saigon_vi: {
      everyday: "Trời nay nóng quá trời luôn — bật máy lạnh giùm mình nha?",
      casual: "Trời ơi nay nóng muốn xỉu luôn á. Mở máy lạnh lên giùm đi bạn ơi!",
      workplace: "Nay trong phòng hơi hầm ha — phiền bạn bật máy lạnh lên xíu được hông?",
      texting: "Nay nóng chịu hông nổi, mở máy lạnh lên nha?"
    }
  },
  {
    id: "social-hangout",
    original: "I'm boring today, let's go out to play and eat dinner together!",
    original_score: 40,
    rewritten_score: 97,
    detected_issue_summary_vi:
      "Cảm thấy chán là 'bored' (không phải 'boring'); rủ đi chơi dùng 'hang out'.",
    variants: {
      everyday: "I'm so bored today — wanna go hang out and grab dinner?",
      casual: "I'm super bored today. Down to hang out and grab some food?",
      workplace: "I have a free evening today — would you like to get dinner together?",
      texting: "So bored today lol. Wanna hang out & grab dinner?"
    },
    saigon_vi: {
      everyday: "Nay ở nhà chán quá trời — đi chơi rồi kiếm gì ăn tối chung hông?",
      casual: "Nay chán muốn xỉu luôn á. Đi lượn lờ kiếm gì ăn tối hông nè?",
      workplace: "Tối nay mình rảnh nè — bạn có muốn đi ăn tối chung hông?",
      texting: "Nay chán quá trời kkk. Đi chơi với ăn tối chung hông?"
    }
  },
  {
    id: "forgot-phone",
    original: "Oh no, I forgot my phone at home so I cannot call for you.",
    original_score: 54,
    rewritten_score: 96,
    detected_issue_summary_vi:
      "Có nơi chốn ('at home') phải dùng 'left'; gọi ai dùng 'call you' (bỏ 'for').",
    variants: {
      everyday: "Oh no, I left my phone at home, so I couldn't call you.",
      casual: "Shoot, I left my phone at home so I couldn't reach you.",
      workplace: "I accidentally left my phone at home, so I wasn't able to give you a call.",
      texting: "Ugh I left my phone at home so I couldn't call u!"
    },
    saigon_vi: {
      everyday: "Chết rồi, mình bỏ quên điện thoại ở nhà nên hông gọi cho bạn được.",
      casual: "Trời ơi, nãy bỏ quên điện thoại ở nhà mất tiêu nên hông liên lạc với bạn được luôn á.",
      workplace: "Mình lỡ để quên điện thoại ở nhà nên nãy hông gọi lại cho bạn được, thông cảm nha.",
      texting: "Trời ơi để quên đt ở nhà nên nãy gọi bạn hông đc!"
    }
  },
  {
    id: "very-like",
    original: "I very like this song! Also I don't know how to say this word in English.",
    original_score: 46,
    rewritten_score: 97,
    detected_issue_summary_vi:
      "'Very' không đứng trước động từ ('really like / love'); dùng 'how do you say'.",
    variants: {
      everyday: "I really like this song! Also, I'm not sure how to say this word in English.",
      casual: "I love this song! Oh, and how do you say this word in English?",
      workplace: "I really enjoy this song. By the way, I'm not sure how to pronounce this word in English.",
      texting: "I love this song!! Btw how do u say this word in English?"
    },
    saigon_vi: {
      everyday: "Mình khoái bài này ghê luôn á! Với lại từ này tiếng Anh nói sao mình hông rành lắm.",
      casual: "Mê bài này xỉu luôn! À mà từ này tiếng Anh kêu bằng gì vậy bạn?",
      workplace: "Bài này nghe hay quá ha. Tiện cho mình hỏi từ này đọc tiếng Anh sao cho đúng vậy bạn?",
      texting: "Mê bài này ghê!! Mà từ này tiếng Anh nói sao vậy?"
    }
  },
  {
    id: "texting-busy",
    original: "Today I very busy, I think it's not good to meet now, tomorrow we talk again.",
    original_score: 39,
    rewritten_score: 96,
    detected_issue_summary_vi:
      "Thiếu 'I'm', trật tự câu kiểu Việt; dùng 'swamped', 'rain check' và 'catch up'.",
    variants: {
      everyday: "I'm swamped today, so now isn't a great time to meet. Let's talk tomorrow!",
      casual: "I'm super busy today — can we take a rain check and catch up tomorrow?",
      workplace: "My schedule is packed today, so I won't be able to meet. Could we reconnect tomorrow instead?",
      texting: "Super swamped today! Can we catch up tomorrow instead?"
    },
    saigon_vi: {
      everyday: "Nay mình bận túi bụi luôn, giờ gặp hơi kẹt á. Để mai mình nói chuyện tiếp nha!",
      casual: "Nay bận sấp mặt luôn á — cho mình khất lại mai tám tiếp nha!",
      workplace: "Hôm nay lịch mình kín mít rồi nên hông gặp được. Mai mình trao đổi lại nha bạn.",
      texting: "Nay bận ngập đầu luôn! Mai nói chuyện tiếp nha"
    }
  }
];
