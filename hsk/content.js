/* Starter content: grammar (two points a week), one reading, one dialogue, one short mock.
   Everything else arrives through the Content page as JSON in the same shapes. */
const G = (t, use, pat, zh, py, en) => ({ t, use, pat, zh, py, en });
const GRAMMAR = [
  G('了 for completed actions', 'The action is done. It is not simply a past tense.', 'Verb + 了 + object', '我买了三本书。', 'Wǒ mǎi le sān běn shū.', 'I bought three books.'),
  G('过 for experience', 'You have done it at least once before.', 'Verb + 过', '我去过北京。', 'Wǒ qù guo Běijīng.', 'I have been to Beijing.'),
  G('比 to compare', 'Never put 很 before the adjective.', 'A + 比 + B + adjective', '今天比昨天冷。', 'Jīntiān bǐ zuótiān lěng.', 'Today is colder than yesterday.'),
  G('正在 and 着', '正在 is an action in progress. 着 is a state that continues.', '正在 + verb / verb + 着', '他正在打电话，门开着。', 'Tā zhèngzài dǎ diànhuà, mén kāi zhe.', 'He is on the phone, and the door is open.'),
  G('得 to say how well', 'Describes how an action is done.', 'Verb + 得 + adjective', '她说得很快。', 'Tā shuō de hěn kuài.', 'She speaks fast.'),
  G('因为…所以…', 'Cause, then result. Chinese keeps both words.', '因为 + cause,所以 + result', '因为下雨，所以我没去。', 'Yīnwèi xià yǔ, suǒyǐ wǒ méi qù.', 'I did not go because it rained.'),
  G('虽然…但是…', 'Although A, B. Keep 但是 in the second half.', '虽然 + A,但是 + B', '虽然很累，但是我很高兴。', 'Suīrán hěn lèi, dànshì wǒ hěn gāoxìng.', 'I am tired, but I am happy.'),
  G('离 and 从…到…', '离 is distance between two places. 从…到… is a range.', 'A + 离 + B + 远/近', '我家离公司很近。', 'Wǒ jiā lí gōngsī hěn jìn.', 'My home is close to the office.'),
  G('快要…了', 'Something is about to happen.', '快要 + verb + 了', '电影快要开始了。', 'Diànyǐng kuàiyào kāishǐ le.', 'The film is about to start.'),
  G('是…的', 'Stresses when, where or how a past event happened.', '是 + detail + verb + 的', '我是坐飞机来的。', 'Wǒ shì zuò fēijī lái de.', 'I came by plane.'),
  G('Result complements', 'A second word shows the result: 完 finished, 见 perceived, 好 ready, 懂 understood.', 'Verb + 完 / 见 / 好 / 懂', '作业我写完了。', 'Zuòyè wǒ xiě wán le.', 'I have finished my homework.'),
  G('Direction complements', '来 moves towards the speaker, 去 moves away.', 'Verb + 上/下/进/出/回 + 来/去', '他跑进来了。', 'Tā pǎo jìnlái le.', 'He ran in (towards me).'),
  G('把 sentences', 'What you did to a specific thing. The verb needs something after it.', 'Subject + 把 + object + verb + result', '请把门关上。', 'Qǐng bǎ mén guānshàng.', 'Please close the door.'),
  G('被 passive', 'The subject receives the action, often something unwelcome.', 'Subject + 被 + (doer) + verb + result', '蛋糕被弟弟吃了。', 'Dàngāo bèi dìdi chī le.', 'The cake was eaten by my younger brother.'),
  G('越来越… and 越…越…', 'More and more; the more A, the more B.', '越来越 + adjective / 越 A 越 B', '天气越来越热了。', 'Tiānqì yuèláiyuè rè le.', 'The weather is getting hotter and hotter.'),
  G('一边…一边…', 'Two actions by the same person at the same time.', '一边 + verb,一边 + verb', '她一边听音乐，一边做饭。', 'Tā yìbiān tīng yīnyuè, yìbiān zuò fàn.', 'She listens to music while cooking.'),
  G('一…就…', 'As soon as A, B.', '一 + verb,就 + verb', '我一下班就回家。', 'Wǒ yí xià bān jiù huí jiā.', 'I go home as soon as I finish work.'),
  G('除了…以外', 'With 都 it means "except". With 也 or 还 it means "besides".', '除了 A 以外，都 / 也 / 还 …', '除了汉语以外，她还会说英语。', 'Chúle Hànyǔ yǐwài, tā hái huì shuō Yīngyǔ.', 'Besides Chinese, she also speaks English.'),
  G('如果…就…', 'If A, then B. 就 goes after the subject.', '如果 + condition,(subject) 就 + result', '如果明天下雨，我就不去了。', 'Rúguǒ míngtiān xià yǔ, wǒ jiù bú qù le.', 'If it rains tomorrow, I will not go.'),
  G('又 and 再', '又 is again in the past. 再 is again in the future.', '又 + verb + 了 / 再 + verb', '他又迟到了。请明天再来。', 'Tā yòu chídào le. Qǐng míngtiān zài lái.', 'He was late again. Please come again tomorrow.'),
  G('才 and 就', '才 is later than expected. 就 is earlier. 才 usually takes no 了.', 'Time + 才 / 就 + verb', '他十点才起床，我六点就起床了。', 'Tā shí diǎn cái qǐchuáng, wǒ liù diǎn jiù qǐchuáng le.', 'He did not get up until ten. I was up by six.'),
  G('只要…就… and 只有…才…', '只要 is enough on its own. 只有 is the only way.', '只要 A 就 B / 只有 A 才 B', '只要努力，就能学好。', 'Zhǐyào nǔlì, jiù néng xué hǎo.', 'As long as you work hard, you can learn it well.')
];

const L = (zh, py, en, s) => ({ zh, py, en, s });
const Q = (q, options, answer, why, audio) => ({ q, options, answer, why, audio });
const EXERCISES = [
  { id: 'r0', kind: 'reading', title: '我的周末 (My weekend)', lines: [
      L('这个周末天气很好。', 'Zhège zhōumò tiānqì hěn hǎo.', 'The weather was nice this weekend.'),
      L('星期六上午，我和朋友去爬山。', 'Xīngqīliù shàngwǔ, wǒ hé péngyou qù pá shān.', 'On Saturday morning I went hiking with a friend.'),
      L('山很高，我们走了三个小时。', 'Shān hěn gāo, wǒmen zǒu le sān gè xiǎoshí.', 'The mountain was high, and we walked for three hours.'),
      L('虽然很累，但是我们都很高兴。', 'Suīrán hěn lèi, dànshì wǒmen dōu hěn gāoxìng.', 'We were tired, but we were both happy.'),
      L('星期天下雨了，所以我在家看书。', 'Xīngqītiān xià yǔ le, suǒyǐ wǒ zài jiā kàn shū.', 'On Sunday it rained, so I read at home.') ],
    qs: [
      Q('他们走了多长时间？', ['两个小时', '三个小时', '一天'], 1, '我们走了三个小时。'),
      Q('星期天他为什么在家？', ['因为他很累', '因为他要工作', '因为下雨了'], 2, '星期天下雨了，所以我在家看书。') ] },
  { id: 'd0', kind: 'dialogue', title: '在饭馆 (At a restaurant)', lines: [
      L('您好，几位？', 'Nín hǎo, jǐ wèi?', 'Hello, how many people?', '服务员'),
      L('两位。请给我们菜单。', 'Liǎng wèi. Qǐng gěi wǒmen càidān.', 'Two. Please give us the menu.', '小月'),
      L('好的。你们想喝什么？', 'Hǎo de. Nǐmen xiǎng hē shénme?', 'Sure. What would you like to drink?', '服务员'),
      L('一杯绿茶，一瓶啤酒。鱼新鲜吗？', 'Yì bēi lǜchá, yì píng píjiǔ. Yú xīnxiān ma?', 'One green tea and one beer. Is the fish fresh?', '小月'),
      L('很新鲜，今天早上才送来的。', 'Hěn xīnxiān, jīntiān zǎoshang cái sòng lái de.', 'Very fresh, it only came in this morning.', '服务员') ],
    qs: [
      Q('他们一共几个人？', ['一个人', '两个人', '三个人'], 1, '两位。'),
      Q('鱼怎么样？', ['很新鲜', '很贵', '没有了'], 0, '很新鲜，今天早上才送来的。') ] },
  { id: 'm0', kind: 'mock', title: 'Starter check, 8 questions', lines: [], qs: [
      Q('Listen. What does the speaker want to do?', ['Go shopping', 'See a doctor', 'Take a taxi'], 1, '我身体不舒服，想去医院。 I do not feel well and want to go to the hospital.', '我身体不舒服，想去医院。'),
      Q('Listen. What time does the train leave?', ['7:30', '8:15', '8:30'], 2, '火车八点半开。 The train leaves at half past eight.', '火车八点半开。'),
      Q('Listen. Where are they?', ['In a library', 'In a supermarket', 'In a classroom'], 0, '这里是图书馆，请不要大声说话。 This is a library, please do not talk loudly.', '这里是图书馆，请不要大声说话。'),
      Q('我的手机____妹妹拿走了。', ['把', '被', '给我'], 1, '被 marks the doer in a passive sentence.'),
      Q('他汉语说____很好。', ['的', '地', '得'], 2, '得 links a verb to how well it is done.'),
      Q('____你来，我就去接你。', ['如果', '虽然', '除了'], 0, '如果…就… means if… then….'),
      Q('Which order is correct?', ['请把窗户打开。', '请窗户把打开。', '把请打开窗户。'], 0, 'Subject + 把 + object + verb + result.'),
      Q('他昨天十二点____睡觉。', ['就', '才', '再'], 1, '才 shows it happened later than expected.') ] }
];

/* One situation per week, as the leading course apps do: three HSK 2 units, then eight HSK 3 units.
   words.json column 6 says which unit a word belongs to; 0 means a general word that fills any unit. */
const THEMES = [
  ['People and daily life', 'Describe your family and your day'],
  ['Getting around', 'Ask the way and buy a ticket'],
  ['Shopping, class and plans', 'Compare prices and make a plan'],
  ['Body and health', 'Tell a doctor what is wrong'],
  ['Food and shops', 'Order a meal and choose clothes'],
  ['Study', 'Talk about classes and progress'],
  ['Work and news', 'Explain a problem and a decision'],
  ['Travel', 'Handle a trip from hotel to station'],
  ['Seasons and nature', 'Compare places and weather'],
  ['Home and neighborhood', 'Describe a home and moving in'],
  ['People, feelings and festivals', 'Give an opinion and tell a story']
];
