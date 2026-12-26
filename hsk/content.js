/* Built-in lessons for each level. Material added in the app arrives in the same shapes. */
const Q = (q, options, answer, why, audio) => ({ q, options, answer, why, audio });
const G = (l, t, use, pat, zh, py, en, q, options, answer) => ({ l, t, use, pat, zh, py, en, q: Q(q, options, answer, pat) });
const GRAMMAR = [
  G(1, '是 to say what something is', 'Links two nouns. Do not use it before an adjective.', 'A + 是 + B', '我是学生。', 'Wǒ shì xuésheng.', 'I am a student.', '她____我的老师。', ['是', '很', '有'], 0),
  G(1, '很 with adjectives', 'Chinese adjectives need 很 or another adverb, not 是.', 'Subject + 很 + adjective', '今天很冷。', 'Jīntiān hěn lěng.', 'It is cold today.', '我的手机____贵。', ['是', '很', '有'], 1),
  G(1, '吗 questions', 'Add 吗 to a statement to make a yes or no question.', 'Statement + 吗？', '你是中国人吗？', 'Nǐ shì Zhōngguó rén ma?', 'Are you Chinese?', '你喜欢喝茶____？', ['呢', '吗', '吧'], 1),
  G(1, '呢 to ask back', 'Asks the same question about someone else.', 'Noun + 呢？', '我很好，你呢？', 'Wǒ hěn hǎo, nǐ ne?', 'I am well, and you?', '我去学校，你____？', ['吗', '的', '呢'], 2),
  G(1, '的 for possession', 'Goes between the owner and the thing.', 'Owner + 的 + thing', '这是我的书。', 'Zhè shì wǒ de shū.', 'This is my book.', '这是老师____电脑。', ['的', '了', '是'], 0),
  G(1, '有 and 没有', 'To have. Its negative is always 没有, never 不有.', 'Subject + 有 / 没有 + thing', '我没有弟弟。', 'Wǒ méiyǒu dìdi.', 'I do not have a younger brother.', '他____女儿。', ['不有', '没有', '不是'], 1),
  G(1, '不 and 没', '不 is for habits, wishes and the future. 没 is for things that did not happen.', '不 + verb / 没 + verb', '我不喝牛奶。昨天我没去上班。', 'Wǒ bù hē niúnǎi. Zuótiān wǒ méi qù shàngbān.', 'I do not drink milk. I did not go to work yesterday.', '昨天他____来。', ['不', '没', '很'], 1),
  G(1, '在 for place', 'As a verb, "to be at". Before another verb, it says where the action happens.', 'Subject + 在 + place (+ verb)', '妈妈在医院工作。', 'Māma zài yīyuàn gōngzuò.', 'Mum works at a hospital.', 'Which order is correct?', ['我在学校学习。', '我学习在学校。', '在我学校学习。'], 0),
  G(1, 'Measure words', 'A counting word goes between a number and a noun. 个 is the general one.', 'Number + measure word + noun', '我买三本书。', 'Wǒ mǎi sān běn shū.', 'I am buying three books.', '我家有四____人。', ['本', '口', '件'], 1),
  G(1, '几 and 多少', '几 expects a small number and needs a measure word. 多少 is for any number.', '几 + measure word / 多少 + noun', '这个多少钱？', 'Zhège duōshao qián?', 'How much is this?', '你有____个孩子？', ['几', '多少', '什么'], 0),
  G(1, '想, 要 and 会', '想 is would like. 要 is want or need. 会 is know how to.', '想 / 要 / 会 + verb', '我会说汉语，我想去中国。', 'Wǒ huì shuō Hànyǔ, wǒ xiǎng qù Zhōngguó.', 'I can speak Chinese, and I would like to go to China.', '她很小，还不____写字。', ['会', '要', '想'], 0),
  G(1, '了 for completed actions', 'The action is done. It is not simply a past tense.', 'Verb + 了 + object', '我买了三个苹果。', 'Wǒ mǎi le sān ge píngguǒ.', 'I bought three apples.', '昨天我看____一个电影。', ['的', '了', '吗'], 1),

  G(2, '过 for experience', 'You have done it at least once before.', 'Verb + 过', '我去过中国。', 'Wǒ qù guo Zhōngguó.', 'I have been to China.', '你吃____饺子吗？', ['着', '过', '得'], 1),
  G(2, '正在 and 着', '正在 is an action in progress. 着 is a state that continues.', '正在 + verb / verb + 着', '他正在打电话，门开着。', 'Tā zhèngzài dǎ diànhuà, mén kāi zhe.', 'He is on the phone, and the door is open.', '她穿____红色的衣服。', ['着', '正在', '过'], 0),
  G(2, '比 to compare', 'Never put 很 before the adjective.', 'A + 比 + B + adjective', '今天比昨天冷。', 'Jīntiān bǐ zuótiān lěng.', 'Today is colder than yesterday.', 'Which sentence is correct?', ['我比他很高。', '我比他高。', '我高比他。'], 1),
  G(2, '得 to say how well', 'Describes how an action is done.', 'Verb + 得 + adjective', '她说得很快。', 'Tā shuō de hěn kuài.', 'She speaks fast.', '他跑____很快。', ['的', '地', '得'], 2),
  G(2, '有点儿 and 一点儿', '有点儿 goes before an adjective and sounds unhappy. 一点儿 goes after it.', '有点儿 + adjective / adjective + 一点儿', '这件有点儿贵，便宜一点儿吧。', 'Zhè jiàn yǒudiǎnr guì, piányi yìdiǎnr ba.', 'This one is a bit expensive. Make it a little cheaper.', '今天我____累。', ['一点儿', '有点儿', '一些'], 1),
  G(2, '还是 in questions', 'Offers a choice. No 吗 at the end.', 'A + 还是 + B？', '你喝茶还是喝咖啡？', 'Nǐ hē chá háishi hē kāfēi?', 'Will you have tea or coffee?', '你今天去____明天去？', ['还是', '但是', '所以'], 0),
  G(2, '别 to say do not', 'A direct request to stop or not do something.', '别 + verb (+ 了)', '别说话了，开始上课了。', 'Bié shuōhuà le, kāishǐ shàngkè le.', 'Stop talking, class has started.', '外面下雨了，____出去。', ['没', '别', '不是'], 1),
  G(2, '因为…所以…', 'Cause, then result. Chinese keeps both words.', '因为 + cause，所以 + result', '因为下雨，所以我没去。', 'Yīnwèi xià yǔ, suǒyǐ wǒ méi qù.', 'I did not go because it rained.', '因为他病了，____没来上课。', ['但是', '所以', '还是'], 1),
  G(2, '虽然…但是…', 'Although A, B. Keep 但是 in the second half.', '虽然 + A，但是 + B', '虽然很累，但是我很高兴。', 'Suīrán hěn lèi, dànshì wǒ hěn gāoxìng.', 'I am tired, but I am happy.', '____很贵，但是很好吃。', ['因为', '所以', '虽然'], 2),
  G(2, '离 and 从…到…', '离 is distance between two places. 从…到… is a range.', 'A + 离 + B + 远/近', '我家离公司很近。', 'Wǒ jiā lí gōngsī hěn jìn.', 'My home is close to the office.', '学校____车站很远。', ['从', '离', '到'], 1),
  G(2, '快要…了', 'Something is about to happen.', '快要 + verb + 了', '电影快要开始了。', 'Diànyǐng kuàiyào kāishǐ le.', 'The film is about to start.', '火车____开了。', ['快要', '已经', '正在'], 0),
  G(2, '是…的', 'Stresses when, where or how a past event happened.', '是 + detail + verb + 的', '我是坐飞机来的。', 'Wǒ shì zuò fēijī lái de.', 'I came by plane.', '你是什么时候来____？', ['了', '的', '过'], 1),

  G(3, 'Result complements', 'A second word shows the result: 完 finished, 见 perceived, 好 ready, 懂 understood.', 'Verb + 完 / 见 / 好 / 懂', '作业我写完了。', 'Zuòyè wǒ xiě wán le.', 'I have finished my homework.', '老师说的话，我都听____了。', ['懂', '完', '到处'], 0),
  G(3, 'Direction complements', '来 moves towards the speaker, 去 moves away.', 'Verb + 上/下/进/出/回 + 来/去', '他跑进来了。', 'Tā pǎo jìnlái le.', 'He ran in (towards me).', 'You are upstairs. Ask a friend below to join you:', ['你上去吧。', '你上来吧。', '你下来吧。'], 1),
  G(3, '把 sentences', 'What you did to a specific thing. The verb needs something after it.', 'Subject + 把 + object + verb + result', '请把门关上。', 'Qǐng bǎ mén guānshàng.', 'Please close the door.', 'Which order is correct?', ['请把窗户打开。', '请窗户把打开。', '把请打开窗户。'], 0),
  G(3, '被 passive', 'The subject receives the action, often something unwelcome.', 'Subject + 被 + (doer) + verb + result', '蛋糕被弟弟吃了。', 'Dàngāo bèi dìdi chī le.', 'The cake was eaten by my younger brother.', '我的手机____妹妹拿走了。', ['把', '被', '给我'], 1),
  G(3, '越来越… and 越…越…', 'More and more; the more A, the more B.', '越来越 + adjective / 越 A 越 B', '天气越来越热了。', 'Tiānqì yuèláiyuè rè le.', 'The weather is getting hotter and hotter.', '雨____下____大。', ['又 / 又', '越 / 越', '一边 / 一边'], 1),
  G(3, '一边…一边…', 'Two actions by the same person at the same time.', '一边 + verb，一边 + verb', '她一边听音乐，一边做饭。', 'Tā yìbiān tīng yīnyuè, yìbiān zuò fàn.', 'She listens to music while cooking.', '他____走路，____打电话。', ['一边 / 一边', '越 / 越', '虽然 / 但是'], 0),
  G(3, '一…就…', 'As soon as A, B.', '一 + verb，就 + verb', '我一下班就回家。', 'Wǒ yí xià bān jiù huí jiā.', 'I go home as soon as I finish work.', '他一到家____睡觉了。', ['才', '就', '再'], 1),
  G(3, '除了…以外', 'With 都 it means "except". With 也 or 还 it means "besides".', '除了 A 以外，都 / 也 / 还 …', '除了汉语以外，她还会说英语。', 'Chúle Hànyǔ yǐwài, tā hái huì shuō Yīngyǔ.', 'Besides Chinese, she also speaks English.', '除了小明以外，大家____来了。 (Only Xiaoming is missing.)', ['还', '也', '都'], 2),
  G(3, '如果…就…', 'If A, then B. 就 goes after the subject.', '如果 + condition，(subject) 就 + result', '如果明天下雨，我就不去了。', 'Rúguǒ míngtiān xià yǔ, wǒ jiù bú qù le.', 'If it rains tomorrow, I will not go.', '____你来，我就去接你。', ['如果', '虽然', '除了'], 0),
  G(3, '又 and 再', '又 is again in the past. 再 is again in the future.', '又 + verb + 了 / 再 + verb', '他又迟到了。请明天再来。', 'Tā yòu chídào le. Qǐng míngtiān zài lái.', 'He was late again. Please come again tomorrow.', '他昨天____来了。', ['再', '又', '就要'], 1),
  G(3, '才 and 就', '才 is later than expected. 就 is earlier. 才 usually takes no 了.', 'Time + 才 / 就 + verb', '他十点才起床，我六点就起床了。', 'Tā shí diǎn cái qǐchuáng, wǒ liù diǎn jiù qǐchuáng le.', 'He did not get up until ten. I was up by six.', '他昨天十二点____睡觉。 (That is late.)', ['就', '才', '再'], 1),
  G(3, '只要…就… and 只有…才…', '只要 is enough on its own. 只有 is the only way.', '只要 A 就 B / 只有 A 才 B', '只要努力，就能学好。', 'Zhǐyào nǔlì, jiù néng xué hǎo.', 'As long as you work hard, you can learn it well.', '只有努力，____能学好。', ['就', '才', '都'], 1)
];

const L = (s, zh, py, en) => ({ s, zh, py, en });
/* kind: use = a situation, read = a text, order = build the sentence, test = questions only */
const EXERCISES = [
  { l: 1, id: 'u11', kind: 'use', title: 'Meeting someone', goal: 'Say who you are and what you do', lines: [
      L('小月', '你好！你叫什么名字？', 'Nǐ hǎo! Nǐ jiào shénme míngzi?', 'Hello! What is your name?'),
      L('大明', '我叫大明。你呢？', 'Wǒ jiào Dàmíng. Nǐ ne?', 'My name is Daming. And you?'),
      L('小月', '我叫小月。你是学生吗？', 'Wǒ jiào Xiǎoyuè. Nǐ shì xuésheng ma?', 'I am Xiaoyue. Are you a student?'),
      L('大明', '不是，我在医院工作，我是医生。', 'Bú shì, wǒ zài yīyuàn gōngzuò, wǒ shì yīshēng.', 'No, I work at a hospital. I am a doctor.'),
      L('小月', '认识你很高兴！', 'Rènshi nǐ hěn gāoxìng!', 'Nice to meet you!') ],
    qs: [ Q('大明在哪儿工作？', ['学校', '医院', '商店'], 1, '我在医院工作。'), Q('大明是什么人？', ['学生', '老师', '医生'], 2, '我是医生。') ] },
  { l: 1, id: 'u12', kind: 'use', title: 'Buying fruit', goal: 'Ask the price and buy something', lines: [
      L('小月', '请问，苹果多少钱？', 'Qǐngwèn, píngguǒ duōshao qián?', 'Excuse me, how much are the apples?'),
      L('先生', '五块钱三个。', 'Wǔ kuài qián sān ge.', 'Five yuan for three.'),
      L('小月', '好吃吗？', 'Hǎochī ma?', 'Are they good?'),
      L('先生', '非常好吃。你要几个？', 'Fēicháng hǎochī. Nǐ yào jǐ ge?', 'Very good. How many would you like?'),
      L('小月', '我要六个。谢谢！', 'Wǒ yào liù ge. Xièxie!', 'I will take six. Thank you!') ],
    qs: [ Q('小月买什么？', ['苹果', '面包', '鸡蛋'], 0, '苹果多少钱？'), Q('六个苹果多少钱？', ['五块', '六块', '十块'], 2, '五块钱三个，六个是十块钱。') ] },
  { l: 1, id: 'u13', kind: 'use', title: 'Ordering food', goal: 'Order a simple meal', lines: [
      L('女士', '您好，您想吃什么？', 'Nín hǎo, nín xiǎng chī shénme?', 'Hello, what would you like to eat?'),
      L('大明', '有饺子吗？', 'Yǒu jiǎozi ma?', 'Do you have dumplings?'),
      L('女士', '对不起，今天没有饺子，有面条儿。', 'Duìbuqǐ, jīntiān méiyǒu jiǎozi, yǒu miàntiáor.', 'Sorry, no dumplings today. We have noodles.'),
      L('大明', '好，我要面条儿，再要一杯茶。', 'Hǎo, wǒ yào miàntiáor, zài yào yì bēi chá.', 'OK, I will have noodles and a cup of tea.'),
      L('女士', '好的，请坐。', 'Hǎo de, qǐng zuò.', 'Sure, please have a seat.') ],
    qs: [ Q('大明吃什么？', ['饺子', '面条儿', '米饭'], 1, '我要面条儿。'), Q('大明喝什么？', ['水', '牛奶', '茶'], 2, '再要一杯茶。') ] },
  { l: 1, id: 'u14', kind: 'use', title: 'Taking a taxi', goal: 'Say where you are going', lines: [
      L('先生', '你好，去哪儿？', 'Nǐ hǎo, qù nǎr?', 'Hello, where to?'),
      L('小月', '去医院。', 'Qù yīyuàn.', 'To the hospital.'),
      L('先生', '你生病了吗？', 'Nǐ shēngbìng le ma?', 'Are you ill?'),
      L('小月', '没有，我去看一个朋友。多少分钟能到？', 'Méiyǒu, wǒ qù kàn yí ge péngyou. Duōshao fēnzhōng néng dào?', 'No, I am visiting a friend. How many minutes will it take?'),
      L('先生', '二十分钟。', 'Èrshí fēnzhōng.', 'Twenty minutes.') ],
    qs: [ Q('小月去哪儿？', ['医院', '学校', '饭店'], 0, '去医院。'), Q('她去做什么？', ['看病', '工作', '看朋友'], 2, '我去看一个朋友。') ] },
  { l: 1, id: 'r1', kind: 'read', title: '我的一天 (My day)', lines: [
      L('', '我是大学生，我很忙。', 'Wǒ shì dàxuéshēng, wǒ hěn máng.', 'I am a university student, and I am busy.'),
      L('', '早上七点我起床，七点半吃早饭。', 'Zǎoshang qī diǎn wǒ qǐchuáng, qī diǎn bàn chī zǎofàn.', 'I get up at seven and have breakfast at half past.'),
      L('', '上午我去学校上课。', 'Shàngwǔ wǒ qù xuéxiào shàngkè.', 'In the morning I go to school for class.'),
      L('', '下午我在书店工作三个小时。', 'Xiàwǔ wǒ zài shūdiàn gōngzuò sān ge xiǎoshí.', 'In the afternoon I work three hours in a bookshop.'),
      L('', '晚上我在家看书、听歌，十一点睡觉。', 'Wǎnshang wǒ zài jiā kàn shū, tīng gē, shíyī diǎn shuìjiào.', 'In the evening I read and listen to songs at home, and sleep at eleven.') ],
    qs: [ Q('他几点吃早饭？', ['七点', '七点半', '十一点'], 1, '七点半吃早饭。'), Q('下午他在哪儿？', ['书店', '学校', '家'], 0, '下午我在书店工作三个小时。') ] },
  { l: 1, id: 'o1', kind: 'order', title: 'Build five sentences', qs: ['你 叫 什么 名字|What is your name?', '我 妈妈 在 医院 工作|My mum works at a hospital.', '这 本 书 多少 钱|How much is this book?', '他 不 喜欢 喝 牛奶|He does not like drinking milk.', '我 想 买 三 个 苹果|I would like to buy three apples.'] },

  { l: 2, id: 'u21', kind: 'use', title: 'Asking the way', goal: 'Find a place and ask how far it is', lines: [
      L('大明', '请问，地铁站怎么走？', 'Qǐngwèn, dìtiě zhàn zěnme zǒu?', 'Excuse me, how do I get to the subway station?'),
      L('小月', '往前走，到路口往左走。', 'Wǎng qián zǒu, dào lùkǒu wǎng zuǒ zǒu.', 'Go straight on, then turn left at the junction.'),
      L('大明', '离这里远吗？', 'Lí zhèlǐ yuǎn ma?', 'Is it far from here?'),
      L('小月', '不远，走路十分钟就到了。', 'Bù yuǎn, zǒulù shí fēnzhōng jiù dào le.', 'Not far, ten minutes on foot.'),
      L('大明', '谢谢你的帮忙！', 'Xièxie nǐ de bāngmáng!', 'Thank you for your help!') ],
    qs: [ Q('大明要去哪儿？', ['机场', '地铁站', '公司'], 1, '地铁站怎么走？'), Q('到路口怎么走？', ['往左', '往右', '往前'], 0, '到路口往左走。') ] },
  { l: 2, id: 'u22', kind: 'use', title: 'Seeing a doctor', goal: 'Say what hurts and since when', lines: [
      L('医生', '你哪里不舒服？', 'Nǐ nǎlǐ bù shūfu?', 'What is wrong?'),
      L('小月', '我头疼，还有点儿累。', 'Wǒ tóu téng, hái yǒudiǎnr lèi.', 'I have a headache, and I am a bit tired.'),
      L('医生', '从什么时候开始的？', 'Cóng shénme shíhou kāishǐ de?', 'Since when?'),
      L('小月', '从昨天晚上开始的。', 'Cóng zuótiān wǎnshang kāishǐ de.', 'Since last night.'),
      L('医生', '没关系，吃点儿药，多喝水，早点儿睡。', 'Méi guānxi, chī diǎnr yào, duō hē shuǐ, zǎo diǎnr shuì.', 'It is nothing serious. Take some medicine, drink more water and sleep early.') ],
    qs: [ Q('小月怎么了？', ['头疼', '眼睛疼', '手疼'], 0, '我头疼。'), Q('她是什么时候开始不舒服的？', ['今天早上', '昨天晚上', '上个星期'], 1, '从昨天晚上开始的。') ] },
  { l: 2, id: 'u23', kind: 'use', title: 'Making plans', goal: 'Invite a friend and agree on a time', lines: [
      L('大明', '星期六你有时间吗？一起去看电影吧。', 'Xīngqīliù nǐ yǒu shíjiān ma? Yìqǐ qù kàn diànyǐng ba.', 'Are you free on Saturday? Let us go to a film.'),
      L('小月', '上午我要准备考试，下午可以。', 'Shàngwǔ wǒ yào zhǔnbèi kǎoshì, xiàwǔ kěyǐ.', 'I have to prepare for an exam in the morning. The afternoon is fine.'),
      L('大明', '三点还是四点？', 'Sān diǎn háishi sì diǎn?', 'Three or four?'),
      L('小月', '四点吧。我们在哪儿见？', 'Sì diǎn ba. Wǒmen zài nǎr jiàn?', 'Four. Where shall we meet?'),
      L('大明', '在电影院门口等你。', 'Zài diànyǐngyuàn ménkǒu děng nǐ.', 'I will wait for you at the cinema entrance.') ],
    qs: [ Q('小月上午做什么？', ['看电影', '准备考试', '打篮球'], 1, '上午我要准备考试。'), Q('他们几点见？', ['三点', '四点', '五点'], 1, '四点吧。') ] },
  { l: 2, id: 'u24', kind: 'use', title: 'Buying clothes', goal: 'Compare two things and choose', lines: [
      L('小月', '这条裤子有别的颜色吗？', 'Zhè tiáo kùzi yǒu bié de yánsè ma?', 'Do these trousers come in other colors?'),
      L('先生', '有黑色和白色的。', 'Yǒu hēisè hé báisè de.', 'Yes, black and white.'),
      L('小月', '黑色的比白色的好看。多少钱？', 'Hēisè de bǐ báisè de hǎokàn. Duōshao qián?', 'Black looks better than white. How much?'),
      L('先生', '两百块。', 'Liǎng bǎi kuài.', 'Two hundred yuan.'),
      L('小月', '有点儿贵，能便宜一点儿吗？', 'Yǒudiǎnr guì, néng piányi yìdiǎnr ma?', 'That is a bit expensive. Can you make it cheaper?') ],
    qs: [ Q('小月喜欢什么颜色的？', ['黑色', '白色', '红色'], 0, '黑色的比白色的好看。'), Q('她觉得裤子怎么样？', ['太长', '有点儿贵', '很便宜'], 1, '有点儿贵。') ] },
  { l: 2, id: 'r2', kind: 'read', title: '朋友的生日 (A friend’s birthday)', lines: [
      L('', '昨天是我朋友的生日。', 'Zuótiān shì wǒ péngyou de shēngrì.', 'Yesterday was my friend’s birthday.'),
      L('', '她家离我家很远，所以我是坐地铁去的。', 'Tā jiā lí wǒ jiā hěn yuǎn, suǒyǐ wǒ shì zuò dìtiě qù de.', 'Her home is far from mine, so I went by subway.'),
      L('', '我送她一本书，她非常高兴。', 'Wǒ sòng tā yì běn shū, tā fēicháng gāoxìng.', 'I gave her a book, and she was very happy.'),
      L('', '我们一起做饭、唱歌、跳舞。', 'Wǒmen yìqǐ zuò fàn, chàng gē, tiàowǔ.', 'We cooked, sang and danced together.'),
      L('', '虽然回家很晚，但是我觉得很快乐。', 'Suīrán huí jiā hěn wǎn, dànshì wǒ juéde hěn kuàilè.', 'I got home late, but I felt very happy.') ],
    qs: [ Q('“我”是怎么去朋友家的？', ['坐地铁', '走路', '开车'], 0, '我是坐地铁去的。'), Q('“我”送朋友什么？', ['一件衣服', '一本书', '花'], 1, '我送她一本书。') ] },
  { l: 2, id: 'o2', kind: 'order', title: 'Build five sentences', qs: ['我 比 弟弟 高|I am taller than my younger brother.', '她 跑 得 很 快|She runs fast.', '电影 快要 开始 了|The film is about to start.', '我 家 离 学校 很 近|My home is close to school.', '我 是 坐 飞机 来 的|I came by plane.'] },

  { l: 3, id: 'd0', kind: 'use', title: 'At a restaurant', goal: 'Ask about dishes and order', lines: [
      L('服务员', '您好，几位？', 'Nín hǎo, jǐ wèi?', 'Hello, how many people?'),
      L('小月', '两位。请给我们菜单。', 'Liǎng wèi. Qǐng gěi wǒmen càidān.', 'Two. Please give us the menu.'),
      L('服务员', '好的。你们想喝什么？', 'Hǎo de. Nǐmen xiǎng hē shénme?', 'Sure. What would you like to drink?'),
      L('小月', '一杯绿茶，一瓶啤酒。鱼新鲜吗？', 'Yì bēi lǜchá, yì píng píjiǔ. Yú xīnxiān ma?', 'One green tea and one beer. Is the fish fresh?'),
      L('服务员', '很新鲜，今天早上才送来的。', 'Hěn xīnxiān, jīntiān zǎoshang cái sòng lái de.', 'Very fresh, it only came in this morning.') ],
    qs: [ Q('他们一共几个人？', ['一个人', '两个人', '三个人'], 1, '两位。'), Q('鱼怎么样？', ['很新鲜', '很贵', '没有了'], 0, '很新鲜，今天早上才送来的。') ] },
  { l: 3, id: 'u32', kind: 'use', title: 'At a hotel', goal: 'Check in and fix a problem', lines: [
      L('大明', '你好，我的房间空调坏了。', 'Nǐ hǎo, wǒ de fángjiān kōngtiáo huài le.', 'Hello, the air conditioner in my room is broken.'),
      L('经理', '真不好意思。您住几层？', 'Zhēn bù hǎoyìsi. Nín zhù jǐ céng?', 'I am so sorry. Which floor are you on?'),
      L('大明', '五层，502。能帮我换一个房间吗？', 'Wǔ céng, wǔ líng èr. Néng bāng wǒ huàn yí ge fángjiān ma?', 'The fifth, room 502. Could you change my room?'),
      L('经理', '当然可以，我马上给您换到六层。', 'Dāngrán kěyǐ, wǒ mǎshàng gěi nín huàn dào liù céng.', 'Of course, I will move you to the sixth floor right away.'),
      L('大明', '太好了。请帮我把行李拿上去。', 'Tài hǎo le. Qǐng bāng wǒ bǎ xíngli ná shàngqù.', 'Great. Please help me take the luggage up.') ],
    qs: [ Q('大明的房间有什么问题？', ['太小了', '空调坏了', '不干净'], 1, '我的房间空调坏了。'), Q('他要换到几层？', ['五层', '六层', '二层'], 1, '换到六层。') ] },
  { l: 3, id: 'u33', kind: 'use', title: 'At the bank', goal: 'Report a lost card and follow the steps', lines: [
      L('小月', '你好，我的银行卡丢了，怎么办？', 'Nǐ hǎo, wǒ de yínháng kǎ diū le, zěnme bàn?', 'Hello, I have lost my bank card. What should I do?'),
      L('经理', '别着急。您带护照了吗？', 'Bié zháojí. Nín dài hùzhào le ma?', 'Do not worry. Did you bring your passport?'),
      L('小月', '带了。需要多长时间？', 'Dài le. Xūyào duō cháng shíjiān?', 'I did. How long will it take?'),
      L('经理', '先把名字和电话写在这儿，大概半个小时。', 'Xiān bǎ míngzi hé diànhuà xiě zài zhèr, dàgài bàn ge xiǎoshí.', 'First write your name and phone number here. It takes about half an hour.'),
      L('小月', '好的，那我在这儿等。', 'Hǎo de, nà wǒ zài zhèr děng.', 'OK, I will wait here then.') ],
    qs: [ Q('小月丢了什么？', ['护照', '手机', '银行卡'], 2, '我的银行卡丢了。'), Q('要等多久？', ['半个小时', '一个小时', '半天'], 0, '大概半个小时。') ] },
  { l: 3, id: 'u34', kind: 'use', title: 'Health and sport', goal: 'Talk about habits and give advice', lines: [
      L('大明', '你最近好像瘦了。', 'Nǐ zuìjìn hǎoxiàng shòu le.', 'You seem to have lost weight lately.'),
      L('小月', '是啊，我每天下班以后都去跑步。', 'Shì a, wǒ měi tiān xiàbān yǐhòu dōu qù pǎobù.', 'Yes, I go running every day after work.'),
      L('大明', '我也想锻炼，但是总是觉得累。', 'Wǒ yě xiǎng duànliàn, dànshì zǒngshì juéde lèi.', 'I want to exercise too, but I always feel tired.'),
      L('小月', '你越不运动，就越累。先从走路开始吧。', 'Nǐ yuè bú yùndòng, jiù yuè lèi. Xiān cóng zǒulù kāishǐ ba.', 'The less you exercise, the more tired you get. Start with walking.'),
      L('大明', '好，周末我们一起去爬山！', 'Hǎo, zhōumò wǒmen yìqǐ qù pá shān!', 'OK, let us go hiking together at the weekend!') ],
    qs: [ Q('小月每天什么时候跑步？', ['上班以前', '下班以后', '中午'], 1, '下班以后都去跑步。'), Q('周末他们打算做什么？', ['爬山', '跑步', '休息'], 0, '一起去爬山。') ] },
  { l: 3, id: 'r0', kind: 'read', title: '我的周末 (My weekend)', lines: [
      L('', '这个周末天气很好。', 'Zhège zhōumò tiānqì hěn hǎo.', 'The weather was nice this weekend.'),
      L('', '星期六上午，我和朋友去爬山。', 'Xīngqīliù shàngwǔ, wǒ hé péngyou qù pá shān.', 'On Saturday morning I went hiking with a friend.'),
      L('', '山很高，我们走了三个小时。', 'Shān hěn gāo, wǒmen zǒu le sān ge xiǎoshí.', 'The mountain was high, and we walked for three hours.'),
      L('', '虽然很累，但是我们都很高兴。', 'Suīrán hěn lèi, dànshì wǒmen dōu hěn gāoxìng.', 'We were tired, but we were both happy.'),
      L('', '星期天晚上下雨了，所以我在家看书。', 'Xīngqītiān wǎnshang xià yǔ le, suǒyǐ wǒ zài jiā kàn shū.', 'On Sunday evening it rained, so I read at home.') ],
    qs: [ Q('他们走了多长时间？', ['两个小时', '三个小时', '一天'], 1, '我们走了三个小时。'), Q('星期天晚上他为什么在家？', ['因为他很累', '因为他要工作', '因为下雨了'], 2, '下雨了，所以我在家看书。') ] },
  { l: 3, id: 'o3', kind: 'order', title: 'Build five sentences', qs: ['请 把 门 关上|Please close the door.', '手机 被 妹妹 拿走 了|The phone was taken by my younger sister.', '他 一 下班 就 回家|He goes home as soon as he finishes work.', '天气 越来越 热 了|The weather is getting hotter.', '如果 下雨 我们 就 不 去|If it rains, we will not go.'] },
  { l: 3, id: 'm0', kind: 'test', title: 'Listening and grammar check', qs: [
      Q('What does the speaker want to do?', ['Go shopping', 'See a doctor', 'Take a taxi'], 1, '我身体不舒服，想去医院。', '我身体不舒服，想去医院。'),
      Q('What time does the train leave?', ['7:30', '8:15', '8:30'], 2, '火车八点半开。', '火车八点半开。'),
      Q('Where are they?', ['In a library', 'In a supermarket', 'In a classroom'], 0, '这里是图书馆，请不要大声说话。', '这里是图书馆，请不要大声说话。'),
      Q('他汉语说____很好。', ['的', '地', '得'], 2, '得 links a verb to how well it is done.'),
      Q('他昨天____来了，今天没来。', ['再', '又', '越'], 1, '又 is again in the past.'),
      Q('____努力，才能学好。', ['只要', '只有', '虽然'], 1, '只有…才… means only if.'),
      Q('他____听音乐一边做作业。', ['一边', '一起', '一直'], 0, '一边…一边… is two actions at once.'),
      Q('衣服已经洗____了。', ['干净', '清楚', '明白'], 0, '洗干净 is the result of washing.') ] }
];

/* words.json column 6 points here. */
const THEMES = { 1: 'People and daily life', 2: 'Getting around', 3: 'Shopping, class and plans', 4: 'Body and health', 5: 'Food and shops', 6: 'Study', 7: 'Work and news', 8: 'Travel', 9: 'Seasons and nature', 10: 'Home and neighborhood', 11: 'People and feelings', 12: 'People and greetings', 13: 'Numbers and time', 14: 'Food and shopping', 15: 'Places and weather', 16: 'Study and free time' };
const UNITS = { 1: [12, 13, 14, 15, 16], 2: [1, 2, 3], 3: [4, 5, 6, 7, 8, 9, 10, 11] };
