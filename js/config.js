/**
 * 站点配置文件
 * 本文件由配置后台（admin.html）生成与维护，建议直接在后台编辑保存。
 * 注意：后台保存时会重新生成本文件，数据完整保留，但手写的行内注释会丢失。
 * 每次保存前会自动把旧版本备份为 js/config.js.bak。
 */

const THEMES = {
  "campus": {
    "key": "campus",
    "label": "校园",
    "emoji": "🏫",
    "color": "#5b7cfa",
    "glow": "rgba(91, 124, 250, 0.28)",
    "desc": "在上海理工大学的青涩时光"
  },
  "island": {
    "key": "island",
    "label": "海岛",
    "emoji": "🌊",
    "color": "#3ec2d1",
    "glow": "rgba(62, 194, 209, 0.28)",
    "desc": "花鸟岛的海风与日出"
  },
  "disney": {
    "key": "disney",
    "label": "游乐场",
    "emoji": "🏰",
    "color": "#e66ef7",
    "glow": "rgba(230, 110, 247, 0.28)",
    "desc": "迪士尼乐园的童话梦"
  },
  "sakura": {
    "key": "sakura",
    "label": "公园",
    "emoji": "🌸",
    "color": "#ff9ec8",
    "glow": "rgba(255, 158, 200, 0.28)",
    "desc": "樱花园里的春日浪漫"
  },
  "tianzifang": {
    "key": "tianzifang",
    "label": "田子坊",
    "emoji": "🏮",
    "color": "#ff9f5a",
    "glow": "rgba(255, 159, 90, 0.28)",
    "desc": "田子坊的夜色与咖啡香"
  },
  "graduation": {
    "key": "graduation",
    "label": "毕业",
    "emoji": "🎓",
    "color": "#4a6fa5",
    "glow": "rgba(74, 111, 165, 0.28)",
    "desc": "她的大学生涯，也有我的名字"
  },
  "confession": {
    "key": "confession",
    "label": "告白",
    "emoji": "💌",
    "color": "#e74c3c",
    "glow": "rgba(231, 76, 60, 0.28)",
    "desc": "那句酝酿很久的'我喜欢你'"
  },
  "zoo": {
    "key": "zoo",
    "label": "动物园",
    "emoji": "🦒",
    "color": "#70a83b",
    "glow": "rgba(112, 168, 59, 0.28)",
    "desc": "和小动物们一起见证的快乐"
  },
  "aquarium": {
    "key": "aquarium",
    "label": "水族馆",
    "emoji": "🐠",
    "color": "#1e88e5",
    "glow": "rgba(30, 136, 229, 0.28)",
    "desc": "蓝色水里游动的光和影"
  },
  "farmstay": {
    "key": "farmstay",
    "label": "农家乐",
    "emoji": "🌾",
    "color": "#c9a227",
    "glow": "rgba(201, 162, 39, 0.28)",
    "desc": "柴火饭和摘草莓的午后"
  },
  "fireworks": {
    "key": "fireworks",
    "label": "烟花",
    "emoji": "🎆",
    "color": "#9b59b6",
    "glow": "rgba(155, 89, 182, 0.28)",
    "desc": "夜空里炸开的浪漫"
  },
  "talkshow": {
    "key": "talkshow",
    "label": "脱口秀",
    "emoji": "🎤",
    "color": "#c0392b",
    "glow": "rgba(192, 57, 43, 0.28)",
    "desc": "舞台灯光下的放声大笑"
  },
  "disneyGarden": {
    "key": "disneyGarden",
    "label": "迪士尼的花园",
    "emoji": "🌹",
    "color": "#e91e63",
    "glow": "rgba(233, 30, 99, 0.28)",
    "desc": "城堡旁盛开的玫瑰"
  },
  "spring": {
    "key": "spring",
    "label": "春",
    "emoji": "🌱",
    "color": "#d98fa6",
    "glow": "rgba(217, 143, 166, 0.28)",
    "desc": "春天开始的我们"
  },
  "summer": {
    "key": "summer",
    "label": "夏",
    "emoji": "☀️",
    "color": "#4f93a8",
    "glow": "rgba(79, 147, 168, 0.28)",
    "desc": "盛夏的白天与夜晚"
  },
  "autumn": {
    "key": "autumn",
    "label": "秋",
    "emoji": "🍂",
    "color": "#c08a4e",
    "glow": "rgba(192, 138, 78, 0.28)",
    "desc": "秋天一起走过的路"
  },
  "winter": {
    "key": "winter",
    "label": "冬",
    "emoji": "❄️",
    "color": "#8e9aa6",
    "glow": "rgba(142, 154, 166, 0.28)",
    "desc": "第一次一起过冬"
  },
  "firstYear": {
    "key": "firstYear",
    "label": "第一年",
    "emoji": "🎞️",
    "color": "#b4462f",
    "glow": "rgba(180, 70, 47, 0.28)",
    "desc": "第 365 天，我们的一周年"
  }
};

const CONFIG = {
  "siteTheme": "journal",
  "album": {
    "year": 2026,
    "title": "蕊蕊，和你一起的",
    "dedication": "给蕊蕊",
    "signature": "周蕊蕊头号粉丝",
    "coverPhoto": "images/facd0beed3c5e932762b41337a7d3131.jpg",
    "photoCaption": "最喜欢你啦！",
    "letterTo": "蕊蕊亲启",
    "letter": "宝宝：\n\n想起这一年，我先想到大学路的那家面包店。给你挑第二天的早饭，也值得我单独留一页。\n\n二月底在顾村，我们本来是去赏花的。回来翻照片，我惦记的却是躺在野餐垫上，和你有一搭没一搭说话的那个下午。后来我把准备好的告白忘了一半。第二天在辰山看樱花，我想了一路该怎么牵你的手。那晚在松江大学城，刚走出饭馆，你就先牵住了我。\n\n你写的第一张卡片，还在我书桌上最显眼的地方。毕业论文的致谢我也读过好多遍。读到「最后，要特别感谢我的男朋友」，还是会停一下。原来有一天，我也能被你这样认真地写进人生里。\n\n明年也一起散步吧。走到面包店，顺便把你明天的早饭买好。"
  },
  "startDate": "2026-03-13",
  "photos": [
    {
      "src": "images/IMG_20260228_150029.jpg",
      "thumb": "images/thumbs/IMG_20260228_150029.jpg"
    },
    {
      "src": "images/IMG_20260307_165005.jpg",
      "thumb": "images/thumbs/IMG_20260307_165005.jpg"
    },
    {
      "src": "images/IMG_20260314_151609.jpg",
      "thumb": "images/thumbs/IMG_20260314_151609.jpg"
    },
    {
      "src": "images/IMG_20260314_153548.jpg",
      "thumb": "images/thumbs/IMG_20260314_153548.jpg"
    },
    {
      "src": "images/IMG_20260314_154756.jpg",
      "thumb": "images/thumbs/IMG_20260314_154756.jpg"
    },
    {
      "src": "images/IMG_20260314_160030.jpg",
      "thumb": "images/thumbs/IMG_20260314_160030.jpg"
    },
    {
      "src": "images/IMG_20260314_182751.jpg",
      "thumb": "images/thumbs/IMG_20260314_182751.jpg"
    },
    {
      "src": "images/IMG_20260328_142819.jpg",
      "thumb": "images/thumbs/IMG_20260328_142819.jpg"
    },
    {
      "src": "images/IMG_20260328_143034.jpg",
      "thumb": "images/thumbs/IMG_20260328_143034.jpg"
    },
    {
      "src": "images/IMG_20260328_143040.jpg",
      "thumb": "images/thumbs/IMG_20260328_143040.jpg"
    },
    {
      "src": "images/IMG_20260328_211151.jpg",
      "thumb": "images/thumbs/IMG_20260328_211151.jpg"
    },
    {
      "src": "images/IMG_20260328_213159.jpg",
      "thumb": "images/thumbs/IMG_20260328_213159.jpg"
    },
    {
      "src": "images/IMG_20260328_213458.jpg",
      "thumb": "images/thumbs/IMG_20260328_213458.jpg"
    },
    {
      "src": "images/IMG_20260401_150906.jpg",
      "thumb": "images/thumbs/IMG_20260401_150906.jpg"
    },
    {
      "src": "images/IMG_20260401_150907.jpg",
      "thumb": "images/thumbs/IMG_20260401_150907.jpg"
    },
    {
      "src": "images/IMG_20260401_152116.jpg",
      "thumb": "images/thumbs/IMG_20260401_152116.jpg"
    },
    {
      "src": "images/IMG_20260401_152131.jpg",
      "thumb": "images/thumbs/IMG_20260401_152131.jpg"
    },
    {
      "src": "images/IMG_20260401_152305.jpg",
      "thumb": "images/thumbs/IMG_20260401_152305.jpg"
    },
    {
      "src": "images/IMG_20260401_152315.jpg",
      "thumb": "images/thumbs/IMG_20260401_152315.jpg"
    },
    {
      "src": "images/IMG_20260401_154136.jpg",
      "thumb": "images/thumbs/IMG_20260401_154136.jpg"
    },
    {
      "src": "images/IMG_20260401_154457.jpg",
      "thumb": "images/thumbs/IMG_20260401_154457.jpg"
    },
    {
      "src": "images/IMG_20260401_155024.jpg",
      "thumb": "images/thumbs/IMG_20260401_155024.jpg"
    },
    {
      "src": "images/IMG_20260401_170337.jpg",
      "thumb": "images/thumbs/IMG_20260401_170337.jpg"
    },
    {
      "src": "images/IMG_20260401_172642.jpg",
      "thumb": "images/thumbs/IMG_20260401_172642.jpg"
    },
    {
      "src": "images/IMG_20260401_172814.jpg",
      "thumb": "images/thumbs/IMG_20260401_172814.jpg"
    },
    {
      "src": "images/IMG_20260411_130728.jpg",
      "thumb": "images/thumbs/IMG_20260411_130728.jpg"
    },
    {
      "src": "images/IMG_20260418_153214.jpg",
      "thumb": "images/thumbs/IMG_20260418_153214.jpg"
    },
    {
      "src": "images/IMG_20260418_172059.jpg",
      "thumb": "images/thumbs/IMG_20260418_172059.jpg"
    },
    {
      "src": "images/IMG_20260425_150600.jpg",
      "thumb": "images/thumbs/IMG_20260425_150600.jpg"
    },
    {
      "src": "images/IMG_20260425_151211.jpg",
      "thumb": "images/thumbs/IMG_20260425_151211.jpg"
    },
    {
      "src": "images/IMG_20260425_151642.jpg",
      "thumb": "images/thumbs/IMG_20260425_151642.jpg"
    },
    {
      "src": "images/IMG_20260425_152640.jpg",
      "thumb": "images/thumbs/IMG_20260425_152640.jpg"
    },
    {
      "src": "images/IMG_20260425_155441.jpg",
      "thumb": "images/thumbs/IMG_20260425_155441.jpg"
    },
    {
      "src": "images/IMG_20260425_155926.jpg",
      "thumb": "images/thumbs/IMG_20260425_155926.jpg"
    },
    {
      "src": "images/IMG_20260425_162109.jpg",
      "thumb": "images/thumbs/IMG_20260425_162109.jpg"
    },
    {
      "src": "images/IMG_20260425_183654.jpg",
      "thumb": "images/thumbs/IMG_20260425_183654.jpg"
    },
    {
      "src": "images/IMG_20260501_162444.jpg",
      "thumb": "images/thumbs/IMG_20260501_162444.jpg"
    },
    {
      "src": "images/IMG_20260501_211441.jpg",
      "thumb": "images/thumbs/IMG_20260501_211441.jpg"
    },
    {
      "src": "images/IMG_20260505_162002.jpg",
      "thumb": "images/thumbs/IMG_20260505_162002.jpg"
    }
  ],
  "music": {
    "main": "audio/beauty_and_the_beast.mp3",
    "birthday": "audio/blessing_world_edition.mp3",
    "celebration": ""
  },
  "loveLetters": [
    {
      "title": "写给你的小情书",
      "date": "2026-05-20",
      "from": "我",
      "to": "宝宝",
      "content": "和你在一起的每个普通日子，都成了好日子。\n谢谢你愿意和我一起过。",
      "signature": "周蕊蕊头号粉丝",
      "seal": "💌"
    },
    {
      "title": "你写给我的话",
      "date": "2026-05-20",
      "from": "宝宝",
      "to": "我",
      "content": "散步，吹风，看日落。\n这些在遇上你之前。\n叫做\n走路，刮风，和天要黑了。",
      "signature": "周蕊蕊",
      "seal": "💕"
    },
    {
      "title": "写在我们一周年",
      "date": "2027-03-13",
      "from": "我",
      "to": "宝宝",
      "content": "一年前的今天，我在樱花树下把话说得磕磕绊绊，手心全是汗。\n今天我想把这一年的账，一笔一笔念给你听：\n\n顾村公园的樱花、上理的红砖、辰山的草坪；动物园里被我们讨论出的一百种鸭子做法；水族馆里你说想变成长生不老的水母；田子坊的夜、无锡的花、迪士尼的城堡与烟花；还有花鸟岛的海风，把你草帽吹得晃来晃去。\n\n这一年我们把别人的好几年，过成了自己的一个四季。\n\n第二年，我想继续和你做这些普通的事：一起吃饭，一起散步，一起为鸡毛蒜皮吵架，再一起和好。\n\n周年快乐，我的宝宝。\n谢谢你愿意和我一起，把日子过成纪念日。",
      "signature": "爱你的我",
      "seal": "❤"
    }
  ],
  "story": [
    {
      "date": "2026-02-28",
      "title": "老板，我们一起出去玩吧！",
      "desc": "那天是2月的最后一天，天气还很冷，但是春天的感觉已经很近了，我们说着要去赏花，其实也只是对着几株樱花树拍了几张简单的照片，回去翻看，照片其实算不上多惊艳，但那天躺在野餐垫上、和你有一搭没一搭聊着天的我，心里好像被种下了什么似的。</br>后来才明白，那种下的，是所有故事的开始。",
      "callbackNote": "那天樱花才开了几枝，摩天轮倒是一早就把车厢都换成了粉色。蕊蕊，明年二月底，还约我出去玩好不好？",
      "img": "images/IMG_20260228_150029.jpg",
      "theme": "sakura",
      "featured": true
    },
    {
      "date": "2026-03-07",
      "title": "-关公的脸为什么是红的？</br>-他急眼了！",
      "desc": "那是我第一次来上理，红砖构造的教会风格建筑可真漂亮。彼时正值初春，你我所拍照的那片草坪还是一片枯黄，你和我说，等到了夏天我们要再来一趟，届时肯定会有一抹迷人的绿色风景。听你这样讲着，忽然觉得一股暖意涌上心头</br>p.s. 宝宝你的小电驴驾驶技术真不错，好几个颠簸的路段你都给我拉住了，后面我要重点学习",
      "callbackNote": "上理的草还黄着，你就约我夏天再来。我当时偷偷高兴了好一会儿。原来你想的那个夏天里，已经有我了。",
      "img": "images/IMG_20260307_165005.jpg",
      "theme": "campus"
    },
    {
      "date": "2026-03-13",
      "title": "其实有一句话我想对你说...",
      "desc": "那天我告白得磕磕绊绊，准备好的话讲了一半就忘了，手心全是汗。但你说愿意试试的那一刻，我就暗自下决心：绝对不会让你后悔。",
      "callbackNote": "真想对着你举起的那块小屏幕，偷偷告诉三月那个忘词的我，「别紧张，她会说愿意的。」",
      "img": "images/4c3b5dfdb6d8f5b158061e509831c605.jpg",
      "theme": "confession",
      "featured": true
    },
    {
      "date": "2026-03-14",
      "title": "我想紧握你的手",
      "desc": "至于为什么提前告白，是因为我想在樱花树下，以你男朋友的身份，和你一起欣赏这美丽的春色。白天在辰山，我偷偷排练了一路，还是没敢牵你的手，怕自己太着急。晚上在松江大学城吃完饭，刚走出饭馆，你就先牵住了我。那一刻，我心里欢喜得不得了。",
      "callbackNote": "谢谢你先伸手，解救了那个在心里排练了半天的男朋友。蕊蕊，咱俩这一牵，就牵到冬天了。",
      "img": [
        "images/IMG_20260314_153548.jpg",
        "images/IMG_20260314_182751.jpg"
      ],
      "theme": "sakura",
      "featured": true
    },
    {
      "date": "2026-03-21",
      "title": "谁会在逛动物园时讨论鸭子的一百种做法啊",
      "desc": "正常人逛动物园：好美丽/可爱的动物宝宝呀</br>我们：湖里游的鸭子怎么做才好吃，感谢你的认可by李斌",
      "callbackNote": "鸭子到底怎么做，先不讨论了。请看第二张，周蕊蕊同学捂得住嘴，没捂住那双笑弯了的眼睛。",
      "img": [
        "images/zoo1.jpg",
        "images/zoo2.jpg",
        "images/zoo3.jpg",
        "images/zoo4.jpg"
      ],
      "theme": "zoo"
    },
    {
      "date": "2026-03-28",
      "title": "想成为长生不老的水母",
      "desc": "永远和你在一起！",
      "callbackNote": "说好一起当长生不老的水母。可看你两只手捧着杯子，我又有点舍不得了。变成水母以后，还怎么牵你的手呀？",
      "img": [
        "images/IMG_20260328_142819.jpg",
        "images/IMG_20260328_143034.jpg",
        "images/IMG_20260328_143040.jpg"
      ],
      "theme": "aquarium"
    },
    {
      "date": "2026-03-28",
      "title": "循此苦旅，终抵群星",
      "desc": "希望我们去看更广阔的世界，而不是困在鸡毛蒜皮的小事里</br>愿我们的血脉永远鼓动，旅途永远坦荡",
      "callbackNote": "三月在田子坊写下那八个字的时候，哪会想到，给这两张小卡片写回信的，会是十一月那两张新工牌。",
      "img": [
        "images/tz1.jpg",
        "images/tz2.jpg"
      ],
      "theme": "tianzifang"
    },
    {
      "date": "2026-04-01",
      "title": "樱花飞舞时",
      "desc": "那是最棒的一次赏樱。漫天的樱花树下，我们拍出了好多好看的照片，风一吹，花瓣落了你满身。",
      "callbackNote": "你抬头那一下，我好像又坐回了你旁边。风一吹，想替你把头发上的花瓣摘下来，又舍不得。",
      "img": "images/IMG_20260401_172642.jpg",
      "theme": "sakura"
    },
    {
      "date": "2026-04-05",
      "title": "韭菜不是这样割的！",
      "desc": "可是我们都花了钱啊为什么不让我们快乐割韭菜呜呜呜",
      "callbackNote": "看你一手拎着菜，一手举着莴笋，我想好了。明年咱自己种盆韭菜，周蕊蕊想怎么割就怎么割。",
      "img": [
        "images/farming1.jpg",
        "images/farming2.jpg"
      ],
      "theme": "farmstay"
    },
    {
      "date": "2026-04-11",
      "title": "红红火火恍恍惚惚",
      "desc": "在南京路甩一碗米线，看一场脱口秀，太chill啦",
      "callbackNote": "两张绿票上写着「生活不止，大笑不停」。南京路那场脱口秀早散场了，回家还有咱俩的双人专场。",
      "img": [
        "images/talkshow1.jpg",
        "images/talkshow2.jpg"
      ],
      "theme": "talkshow"
    },
    {
      "date": "2026-05-01",
      "title": "我有一顶小帽子",
      "desc": "戴着麦秸帽子的你，仿若摇曳的金盏花般",
      "callbackNote": "帽檐一圈白纱，你两只手轻轻一捏，真像朵花。那天的帽子店里，只有这一朵会冲我眨眼睛。",
      "img": "images/hat.jpg",
      "theme": "disney"
    },
    {
      "date": "2026-05-06",
      "title": "每个人都想成为公主，那为什么不能是我呢",
      "desc": "周蕊蕊陛下抵达了她忠实的迪士尼城堡",
      "callbackNote": "陛下抬抬手，整座城堡就到了掌心里。御用摄影师想申请明年继续留任，拍完照给牵个手就行。",
      "img": [
        "images/disney.jpg",
        "images/thumbs/IMG_20260506_150445.jpg",
        "images/thumbs/IMG_20260505_180710.jpg",
        "images/thumbs/IMG_20260505_172925.jpg"
      ],
      "theme": "disney",
      "featured": true
    },
    {
      "date": "2026-05-06",
      "title": "朝向一朵花的盛开",
      "desc": "向着光的方向，我们自由且茁壮地成长着",
      "callbackNote": "这张有点糊，挑照片的时候还是舍不得删。太阳晒得你眯起眼睛，隔了大半年，我看着也跟着笑了。",
      "img": "images/thumbs/IMG_20260505_162529.jpg",
      "theme": "disneyGarden"
    },
    {
      "date": "2026-05-06",
      "title": "烟花易逝，人情长存",
      "desc": "对我来说，真正的烟花是你眼瞳中的光亮",
      "callbackNote": "烟花在第二张。可我总爱先看一遍你扶着栏杆回头的样子，再往后翻，看看你那晚看见了什么。",
      "img": [
        "images/thumbs/IMG_20260505_213656.jpg",
        "images/firework2.jpg",
        "images/firework3.jpg"
      ],
      "theme": "fireworks",
      "featured": true
    },
    {
      "date": "2026-05-29",
      "title": "让我们前往山海之间",
      "desc": "那边太美了，蓝天白云，海风吹着你的草帽。你站在海边，我觉得画面就该停在那里。",
      "callbackNote": "从五月初的帽子店翻到月底的花鸟岛，草帽已经吹上了海风。我最喜欢最后一张，那朵黄花也凑过来跟你合影。",
      "img": [
        "images/island1.jpg",
        "images/island2.jpg",
        "images/island3.jpg",
        "images/island4.jpg"
      ],
      "theme": "island",
      "featured": true
    },
    {
      "date": "2026-06-09",
      "title": "新家的第一顿饭！",
      "desc": "我们一起在小摊上美美享用了云南大锅米线和小串！",
      "callbackNote": "新家的第一顿饭，桌子是路边摊的蓝桌子，碗里是云南的米线。后来再说起「回家吃饭」，我总会先想起这一桌。",
      "img": "images/f3216d0047b0171598a56bd7cecdcc06.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-06-14",
      "title": "我们家蕊蕊是模特！",
      "desc": "在新家附近的大草坪上诞生了未来的模特新星！",
      "callbackNote": "第一张用一只手托脸，第二张换成两只。周老师，您是不是早就知道，这个摄影师最吃这一套？",
      "img": [
        "images/mmexport1781863937125.jpg",
        "images/fc5adf6711bcd4377eb2dbdb0874ee08.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-07-19",
      "title": "我们的第一次漫展！",
      "desc": "我们一起看了大大机器人！",
      "callbackNote": "本来想翻给你看那个大大机器人，结果停在了最后一张。逛累了，咱俩把脚往前一伸，鞋子也拍了张合照。",
      "img": [
        "images/8c255254d10e461018601b42aec0b4b4.jpg",
        "images/29fe20acdaa91973ef096eb5ad7a1eae.jpg",
        "images/e12a7a4ac976b06eb87f078cc972665a.jpg",
        "images/45febd3d254d735586e5f37c13660728.jpg"
      ],
      "theme": "summer",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-07-25",
      "title": "是成熟风的蕊蕊！",
      "desc": "那天我们穿着这一身去拍了噜噜大头贴！",
      "callbackNote": "窗边这张看着好端庄。谁能猜到，这身衣服接下来的正经事，是和我一起去拍噜噜大头贴。",
      "img": "images/6e65fa6ec7b0732ed99480c4aba294c1.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-07-20",
      "title": "你的 23 岁生日",
      "desc": "蕊蕊真棒！苏州真棒",
      "callbackNote": "二十三岁的寿星抱着一捧粉花，转过头来亲了我一口。第二张里我看着挺镇定吧？装的。",
      "img": [
        "images/08bbc4c35261c116602569ac309a4072.jpg",
        "images/11392ceb452849a39f78664b39617d79.jpg",
        "images/8c7044f4ac8bd3cb8509d840ab0f0924.jpg",
        "images/919c9bd2ab158db433f283526bc13856.jpg"
      ],
      "theme": "summer",
      "draft": false
    },
    {
      "date": "2026-08-01",
      "title": "盛世天下，启动！",
      "desc": "我记得那一天，我们在家一起做了饭，美美刷剧！",
      "callbackNote": "桌子挤得给平板找块地方都难，两只小绿杯倒是端端正正挨在一起。这一集演了什么我忘了，这顿饭我还记得。",
      "img": "images/e0bff54db6808a1b01d0c2d4de14bd2e.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-08-10",
      "title": "一颗考研的心",
      "desc": "蕊蕊的草稿和笔记写了一版又一版，看起来既熟悉又陌生",
      "callbackNote": "红笔圈过，蓝笔又写满一页。蕊蕊，哪天你觉得自己不够努力，就把这几页借给我，我要拿来反驳你。",
      "img": "images/a29c23b746a5262e8b641bc7cc95b2da.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-08-15",
      "title": "蕊蕊の洛丽塔初体验",
      "desc": "去愚园路好好体验了一下citywalk！",
      "callbackNote": "愚园路的红砖墙那么长，你伸手往旁边一摊，好像在说「这边请」。好呀，下个路口你来选，我跟着你走。",
      "img": [
        "images/cc3b97f6ab80546d646eb03645d1311e.jpg",
        "images/a11aa9bd4d1379ed5bd6af819dca3dd9.jpg",
        "images/69629058a6c8730805ff2239c9a8e5c9.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-08-19",
      "title": "我们的第一个七夕！",
      "desc": "拍照还是得找女服务员！",
      "callbackNote": "得谢谢那位帮忙拍照的小姐姐。她一按快门，我也从镜头后面跑进了相纸里，坐在你身边过第一个七夕。",
      "img": [
        "images/fa99a23306ab535bfe7a1c968ba10c43.jpg",
        "images/2ee5ff83d086cf5e9f4710b40a29bdcb.jpg",
        "images/8f809a0b9cbdb2573fdb6a79dc082730.jpg"
      ],
      "theme": "summer",
      "draft": false
    },
    {
      "date": "2026-08-28",
      "title": "我的28岁生日",
      "desc": "那是我第一次在浦东过生日，东方明珠真繁华啊，一如蕊蕊正是我的掌上明珠！",
      "callbackNote": "七月你抱着粉花，八月轮到我抱着白玫瑰。二十八岁收到的花，和送花的人，我都忍不住想多看几眼。",
      "img": [
        "images/72f4796b37e98441fa3a1d5cbc09957f_1797745616708.jpg",
        "images/facd0beed3c5e932762b41337a7d3131.jpg",
        "images/7afb7c209b8c4a9f295f1ec2612070d7.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-09-12",
      "title": "爱在日落黄昏时",
      "desc": "那天是一个说走就走的旅行！",
      "callbackNote": "说走就走也有说走就走的好处。再多犹豫一会儿，云缝里漏下来的这点金光，说不定就被山收回去了。",
      "img": "images/05200a396b8e0824e2f2f7f01bb3326c.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-09-12",
      "title": "石壁旁的白衣小仙女",
      "desc": "落日为我们蕊蕊加冕！",
      "callbackNote": "刚到水边时，我在等太阳从云里出来。等你穿着白裙子在石头上坐好，我就只等你回头了。",
      "img": [
        "images/201a0d9697b95b4fc51c05bbbdc6b069.jpg",
        "images/bd850f267d6238116ddedafdf696af12.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-09-19",
      "title": "周蕊蕊乡村版",
      "desc": "那天我们一起去了外婆家，蕊蕊还跟我讲解了福寿螺的外观",
      "callbackNote": "周老师，福寿螺那堂课能再讲一遍吗？上回在外婆家的稻田边，我光顾着看穿白裙子的老师了。",
      "img": "images/1e5eb0e1fa500bfd39f4b66da1d56ba2.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-09-19",
      "title": "中秋月圆，玉兔呈祥",
      "desc": "我们乘着小舟漫游于河流之上",
      "callbackNote": "岸上的灯一落进河里，就被小船揉得碎碎的。蕊蕊你看，咱俩坐船，月亮也坐船，它还带了两位小乘客。",
      "img": [
        "images/3be9554448db53e8596eecd0b43e026b.jpg",
        "images/5a88355e1053b30140ea198597536755.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-10-04",
      "title": "大厨周蕊蕊！",
      "desc": "那天我们一起烹饪了大餐，还去了国家地理展和海边烟花节！",
      "callbackNote": "那天又看展又看烟花，回头挑照片，我把咱俩做的菜放在了第一张。就想明年也常有这样的两副碗筷。",
      "img": [
        "images/5793bbc1f0192d4b4016bdbe00b26913.jpg",
        "images/6d13b55fd1c09593a524e7365f4e734b.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-10-04",
      "title": "比烟花更亮的是我们手里的光！",
      "desc": "我们就是彼此的光",
      "callbackNote": "三月，想牵你的手还得在心里排练。十月，两只手已经戴着戒指，大大方方伸到烟花前面去了。",
      "img": "images/c0684ae6f781b3e6b025779791d9410e.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-10-05",
      "title": "剧本杀难难难！",
      "desc": "剧本杀我们玩的抓耳挠腮，但下次还想再来",
      "callbackNote": "一只手挠头，一只手还不忘跟我比耶。案子怎么破我忘了，倒是有件事很确定，下次还想跟你坐一桌。",
      "img": [
        "images/09052d82a52cdb9c0f5b8afde3b50dbc.jpg",
        "images/bf5ae4ca01cb432519a1f0d64ac78e24.jpg"
      ],
      "theme": "autumn",
      "draft": false
    },
    {
      "date": "2026-10-07",
      "title": "莫干山的清风和温泉",
      "desc": "与其窝在家里，不如前往远方！",
      "callbackNote": "认出第二张里的野餐垫了吗？三月在上理，垫子边上是咱俩的影子。十月到了莫干山，多了个烤炉和几串肉。",
      "img": [
        "images/7c37a52b1df9d1d02a7d97d288cce121.jpg",
        "images/92b1452672857cddc66dc4b26b6be39e_1797746584731.jpg",
        "images/3a6ee63d763843899e9e8a7f2c313d2c.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-10-24",
      "title": "蕊蕊最亲爱的爸爸来到了上海！",
      "desc": "是一位一直听蕊蕊念叨的一位有趣可爱的小老头！",
      "callbackNote": "从前总听你念叨爸爸。那晚在东方明珠下，看你挽着他的胳膊，我把他嘱咐我好好照顾你的那句话，又在心里过了一遍。",
      "img": [
        "images/4c74e7108fdebb39b7ddc7262f4c49c9_1797777223099.jpg",
        "images/c0a3e3f1964be505fd54032ce1d434ac.jpg",
        "images/d0376256102dbb095d95e71e98576687.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-11-02",
      "title": "我们都上岸啦！",
      "desc": "顺利入职了新公司！",
      "callbackNote": "那天在地铁站挥挥手，各自去报到。把你的橙色工牌和我搁在绿本子上的名牌拼一拼，咱俩就有了张入职合照。",
      "img": [
        "images/91bdec926b07a5d3e8c7e8288555ab78.jpg",
        "images/082adea42bc46db945380a18e6c3d165.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": true
    },
    {
      "date": "2026-11-07",
      "title": "苏州博物馆一日游",
      "desc": "“我要那个玉镯子”可爱的蕊蕊如是说道",
      "callbackNote": "扇子拍了，瓷碗也拍了，偏偏记得最清楚的是没入镜的那只玉镯。你说「我要那个」的语气，我现在还学得来。",
      "img": [
        "images/5862898b43d329407bcd5f8e71244fac.jpg",
        "images/09007ea493b2f7200b5a62c71ec4b925.jpg",
        "images/f0e7574079bc415380c183c0c9cdfaf0.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-11-12",
      "title": "天冷添新鞋",
      "desc": "“咦？你为什么要和我穿一样的鞋子”",
      "callbackNote": "蕊蕊，我想好怎么回答你了。这样以后咱俩拍合照，连脸都不用露，光看挨在一起的鞋尖就知道是一对。",
      "img": "images/e6e2fa2c9d7abf6c975544f25e0649fb.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-11-21",
      "title": "这是什么菜呀？",
      "desc": "“我不知道”笨笨的源源如是说道",
      "callbackNote": "年底补考，后面两张源源还是不会。第一张我知道，穿白外套的这位，刚好是我的菜。",
      "img": [
        "images/8ffc1220cc448c27bef6437f0b1b19b1.jpg",
        "images/0d4927d2da1364ff5d10aa424004bb4e.jpg",
        "images/63d5708ab823332ad6846ffdc4ed430c.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-11-22",
      "title": "淀山湖旁的格桑花",
      "desc": "“格桑”在藏语中表示“美好时光”或“幸福”，这正是我们的幸福时光！",
      "callbackNote": "淀山湖边开了那么多格桑花，我最喜欢的却是第二张。你从袖口里伸出两根手指，给落日比了个耶。",
      "img": [
        "images/36d35193ba8b4d6c19c875e3580483e9.jpg",
        "images/6e3c43e98d6174c59f5e27a531b34efa.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-11-30",
      "title": "二郎系拉面天下第一！",
      "desc": "蕊蕊还说吃出了家乡的味道，看来云南天生适合我们这两个吃货！",
      "callbackNote": "隔着两碗拉面，听你说吃出了家乡的味道。蕊蕊，等到了云南，你带我去吃你小时候最喜欢的那家，好不好？",
      "img": "images/d3886649102718da138b7eb238d5f8a7.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-11-28",
      "title": "“超市就是山姆，吃席就要农村”",
      "desc": "是不是山姆其实不重要，重要的是和你一起逛超市，但吃席确实就要农村大席！",
      "callbackNote": "那天在山姆买了什么，还得想一想。往后几十年，想跟谁推着购物车慢慢逛，倒是一秒都不用想。",
      "img": "images/ce108122b29959ef2b0f579417ba804f_1797779814034.jpg",
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-12-05",
      "title": "那一天的晚霞，我还记得",
      "desc": "比晚霞令人印象更深刻的是蕊蕊甜甜的微笑！",
      "callbackNote": "一张是柳梢下的晚霞，一张是红透的树叶。奇怪，两张都没拍到你，怎么一看就想起你笑起来的样子？",
      "img": [
        "images/4e3e18cef38bf73f2d519fd283a3bcfb.jpg",
        "images/53111c7a7b276c3570ae09f948f2bd43.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    },
    {
      "date": "2026-12-19",
      "title": "先玩再说！",
      "desc": "别人在考研，我们在泡汤打游戏吃大餐！",
      "callbackNote": "二月那句「老板，我们一起出去玩吧」，一玩就玩到了十二月。明年第一场换我约你，泡汤、打游戏、吃大餐，一样都不能少。",
      "img": [
        "images/d77d0a6881f6f6f2ecb0af2d6a4aba9a.jpg",
        "images/7c09d49b6c231a40c2878efa1c715a0d.jpg"
      ],
      "theme": "campus",
      "draft": false,
      "featured": false
    }
  ],
  "footprints": [
    {
      "city": "宝山区 · 顾村公园",
      "shortName": "顾村公园",
      "date": "2026-02",
      "lat": 31.32,
      "lng": 121.38,
      "icon": "🌸",
      "photos": [
        "images/IMG_20260228_150029.jpg"
      ]
    },
    {
      "city": "杨浦区 · 上海理工大学",
      "shortName": "上海理工",
      "date": "2026-03",
      "lat": 31.27,
      "lng": 121.52,
      "icon": "📚",
      "photos": [
        "images/IMG_20260307_165005.jpg"
      ]
    },
    {
      "city": "松江区 · 辰山植物园",
      "shortName": "辰山植物园",
      "date": "2026-03",
      "lat": 31.03,
      "lng": 121.23,
      "icon": "🌿",
      "photos": [
        "images/IMG_20260314_154756.jpg"
      ]
    },
    {
      "city": "长宁区 · 上海动物园",
      "shortName": "上海动物园",
      "date": "2026-03",
      "lat": 31.19,
      "lng": 121.36,
      "icon": "🦁",
      "photos": [
        "images/zoo3.jpg"
      ]
    },
    {
      "city": "浦东新区 · 上海海洋水族馆",
      "shortName": "水族馆",
      "date": "2026-03",
      "lat": 31.24,
      "lng": 121.5,
      "icon": "🐠",
      "photos": [
        "images/IMG_20260328_143034.jpg"
      ]
    },
    {
      "city": "黄浦区 · 田子坊",
      "shortName": "田子坊",
      "date": "2026-04",
      "lat": 31.21,
      "lng": 121.47,
      "icon": "🏮",
      "photos": [
        "images/thumbs/IMG_20260328_211151.jpg"
      ]
    },
    {
      "city": "无锡市 · 鼋头渚樱花园",
      "shortName": "无锡",
      "date": "2026-04",
      "lat": 31.48,
      "lng": 120.22,
      "icon": "🌸",
      "photos": [
        "images/IMG_20260401_150906.jpg"
      ]
    },
    {
      "city": "浦东新区 · 上海迪士尼乐园",
      "shortName": "迪士尼",
      "date": "2026-05",
      "lat": 31.14,
      "lng": 121.66,
      "icon": "🏰",
      "photos": [
        "images/IMG_20260505_213656.jpg"
      ]
    },
    {
      "city": "嵊泗县 · 花鸟岛",
      "shortName": "花鸟岛",
      "date": "2026-05",
      "lat": 30.85,
      "lng": 122.67,
      "icon": "🌊",
      "photos": [
        "images/IMG_20260529_110646.jpg"
      ]
    }
  ],
  "heartbeatMoments": [
    {
      "img": "images/IMG_20260307_165005.jpg",
      "text": "你骑着小电驴载我穿过校园，风把你的头发吹起来，那一刻我觉得心动有了具体的形状。"
    },
    {
      "img": "images/IMG_20260314_154756.jpg",
      "text": "辰山植物园的樱花刚开，你站在树下抬头看，阳光落在你脸上，我突然就明白了什么叫温柔。"
    },
    {
      "img": "images/IMG_20260401_150906.jpg",
      "text": "无锡鼋头渚漫天樱花，你回头对我笑，我觉得全世界都在给我们让路。"
    },
    {
      "img": "images/IMG_20260505_213656.jpg",
      "text": "迪士尼城堡前的烟花亮起来，你转头看我的眼神，比烟花还亮。"
    },
    {
      "img": "images/IMG_20260529_110646.jpg",
      "text": "花鸟岛的海边，你的草帽被风吹得轻轻晃动，蓝天、白云和你，那一刻我想把时间暂停。"
    }
  ],
  "meaningToMe": [
    {
      "title": "你是我的小朋友",
      "content": "是我在辰山植物园不敢牵手的那一个。是我开车时偷偷捏我手臂、轻轻咬一口的那一个。是答辩前焦虑、搬家后觉得孤单、需要我推着轮椅才能走完迪士尼的那一个。在你面前，我可以是大人；但在我面前，你永远可以做孩子。"
    },
    {
      "title": "你是认定我的人",
      "content": "你把我写进论文致谢，那是我这辈子收到过最重的情书。你在迪士尼那晚流着泪说“我就知道我没选错”。你在我被过去的声音纠缠时，不问缘由地站在我身边。被你认定，是我最大的底气。"
    },
    {
      "title": "你是与我并肩前行的人",
      "content": "从实习生到产品经理，从校园到职场，从两个人各自为战，到一起规划租房、跳槽和未来。我们是恋人，也是职场上彼此最懂的同行。你懂我的纠结，我也懂你的倔强。我们不是在各自的世界里努力，而是在同一个方向上并肩。"
    },
    {
      "title": "你是给我家的温度的人",
      "content": "是在大学路的面包店给你买隔天早饭，是在青浦帮你挑那个70平米的小窝，是花鸟岛的灯塔和海浪，是下班后一起散过的步、吃过的宵夜、吐槽过的奇葩室友。遇见你之后我才明白，家不是一个地方，是有你在的那个空间。"
    }
  ],
  "milestones": [
    {
      "icon": "🎓",
      "title": "毕业论文致谢里，有我的名字",
      "desc": "你把我写进了毕业论文致谢。那段话很长，但我读了很多遍。",
      "quote": "本论文是在导师赵海燕老师的悉心指导下完成的，本文作者在此谨表示衷心的感谢。\n也感谢我的父母以及朋友，在毕业这一年期间遇到的所有帮助过我的人，每一次的失败都是为了筑起更强的自己。\n最后，要特别感谢我的男朋友。缘分让我们从人海中的陌生人，因相似的三观与契合的性格相识、相知，最终走到彼此身边。你见过我的脆弱，理解我的困境，在每一次抉择的路口，都给出我理性的建议。你的偏爱让我有了对抗世界的底气，你的坚守让我相信，好的爱情是彼此成就、共同成长。山水一程，三生有幸，往后岁月，愿与你携手奔赴更辽阔的远方。",
      "img": "images/grauate.jpg"
    },
    {
      "icon": "🌹",
      "title": "幸福是一朵永不凋零的花",
      "desc": "你花了很多时间，为我做了好多手工，写了好多卡片",
      "quote": "你花了很多时间，为我折纸、画画、写卡片。这些看似小小的手工，填满了我生活中所有可能的空隙。如果说程序员的浪漫是写代码，那我的浪漫，就是一遍遍地翻看你留下的这些印记。纸会泛黄，但被你在意过的感觉，永远崭新。",
      "img": "images/flower.jpg"
    },
    {
      "icon": "💌",
      "title": "最初的情书",
      "desc": "我收到的第一份情书，一直在我书桌上最显眼的位置",
      "quote": "你写给我的第一张卡片，我放在书桌上最显眼的位置。后来你又写了很多，每一张我都收着。再后来，你把我的名字写进了毕业论文致谢——那是我这辈子，收到过最重的情书。从一张卡片，到一篇致谢，你一步步，把我写进了你的人生里.",
      "img": "images/lovecard.jpg"
    }
  ],
  "anniversary": {
    "date": "2027-03-13",
    "title": "我们的第一年 · 一周年快乐",
    "bigNumber": "365",
    "cakeNumber": "1",
    "hero": {
      "h1": "致我们的第一年",
      "subtitle": "365 天，把喜欢过成了习惯",
      "note": "我们的开头，是一份简历，一间会议室，和一个认真回答问题的女孩\n从 2026.03.13 到 2027.03.13，我们一起走过了上面的一整个四季。",
      "cards": [
        {
          "src": "images/thumbs/IMG_20260314_154756.jpg",
          "caption": "2026.03.14",
          "note": "风把你的头发吹起来"
        },
        {
          "src": "images/thumbs/IMG_20260401_150906.jpg",
          "caption": "2026.04.01",
          "note": "樱花落了你满身"
        },
        {
          "src": "images/thumbs/IMG_20260328_143034.jpg",
          "caption": "2026.03.28",
          "note": "想成为长生不老的水母"
        },
        {
          "src": "images/thumbs/island2.jpg",
          "caption": "2026.05.06",
          "note": "花开的时候，你正好回头"
        },
        {
          "src": "images/thumbs/IMG_20260505_213656.jpg",
          "caption": "2026.05.05",
          "note": "等烟花亮起来的那个晚上"
        },
        {
          "src": "images/thumbs/together.jpg",
          "caption": "2026.05.29",
          "note": "花鸟岛，海风很大"
        }
      ]
    },
    "sections": {
      "story": "我们的第一年",
      "footprints": "这一年，我们走过的地方",
      "heartbeat": "这一年，让我心动的瞬间",
      "letters": "写在一周年的信",
      "meaning": "这一年，你给我的",
      "milestones": "这一年被记录的证据"
    },
    "transition": {
      "pretitle": "回忆翻完了",
      "headline": "现在，把这一年交给你"
    },
    "celebration": {
      "pretitle": "THE FIRST YEAR · 365 DAYS",
      "title": "周年快乐",
      "subtitle": "愿我们的第二年，比第一年更甜",
      "message": "365 天，从樱花到海浪，从简历到未来。\n谢谢你愿意和我一起，把普通的日子过成纪念日。",
      "letter": "亲爱的宝宝：\n\n周年快乐。\n\n一年前的今天，我在樱花树下把一句话说得磕磕绊绊，手心全是汗。那时候我只知道喜欢你，还不知道我们可以一起走这么远。\n\n这一年，我们去了很多地方：顾村的樱花、上理的红砖、辰山的草坪，动物园里被我们讨论出的一百种鸭子做法，水族馆里你说想变成长生不老的水母，田子坊的夜、无锡的花、迪士尼的城堡和烟花，还有花鸟岛的海风，把你草帽吹得晃来晃去。\n\n这一年，你也把我写进了论文致谢，给我折了很多纸、写了很多卡片。你把人生里最重要的几个时刻，都留了一个位置给我。\n\n我常常觉得，我们好像把别人好几年才能走完的路，浓缩进了这短短的一年。不是因为我们在赶时间，是因为每一步，都走得特别确定。\n\n第二年，我不想许什么宏大的愿望。\n只想继续和你做那些普通的事：一起吃饭，一起散步，一起为鸡毛蒜皮吵架，再一起和好。\n\n谢谢你愿意和我一起，把日子过成纪念日。\n\n周年快乐，我的宝宝。",
      "letterSignature": "爱你的我",
      "afterBlowHint": "✨ 第一年，圆满 ✨",
      "wishText": "✨ 第一年，已收进档案 ✨",
      "candleLabels": [
        "一起走更远的路",
        "一起把日子过成诗",
        "一起慢慢变老"
      ],
      "certificate": {
        "title": "第一年 · 结业证书",
        "note": "以下数据由这个网站自动统计，永久有效。",
        "signature": "我们的第一年 · 2026.03.13 — 2027.03.13"
      }
    },
    "secondYear": [
      {
        "text": "一起去看一次海上的日出"
      },
      {
        "text": "一起搬进一个有阳光的房子"
      },
      {
        "text": "一起学会一道新菜，做给对方吃"
      },
      {
        "text": "一起去一次没去过的城市"
      },
      {
        "text": "一起拍一组正式的合照"
      },
      {
        "text": "一起把第二年也记录进这个网站"
      },
      {
        "text": "一起熬夜看完一部剧"
      },
      {
        "text": "一起过第二个生日、第二个周年"
      }
    ],
    "footer": "Made with ❤️ · 2026.03.13 — 2027.03.13"
  },
  "birthday": {
    "title": "周蕊蕊天下第一！ 💕",
    "bigNumber": "23",
    "cakeNumber": "23",
    "hero": {
      "h1": "你好呀，我的宝宝！",
      "subtitle": "正如所有伟大的故事，都有一个看似寻常的开头",
      "note": "而我们的开头，是一份简历，一间会议室，和一个认真回答问题的女孩\n从 {startDate} 起，我们一起走过了上面的每一分每一秒。"
    },
    "sections": {
      "story": "我们的恋爱故事",
      "footprints": "我们的足迹地图",
      "heartbeat": "那些让我心动的瞬间",
      "letters": "情书手札",
      "meaning": "你对我来说",
      "milestones": "那些被记录的里程碑"
    },
    "transition": {
      "pretitle": "好了，回忆翻完了",
      "headline": "现在轮到今天的主角了"
    },
    "celebration": {
      "pretitle": "致我 23 岁的女孩",
      "title": "生日快乐",
      "subtitle": "愿你眼里有星河，笑里有清风",
      "message": "23 岁的你，比星光更温柔，比时间更珍贵。\n谢谢你出现在我的生命里，让我的每一天都有了期待。",
      "letter": "亲爱的宝宝：\n\n今天是你的生日，我坐在电脑前想给你写点什么，却发现所有文字都太轻。\n\n我想起迪士尼那晚，你抱着拼图对我说\"我就知道我没选错\"，其实我更想告诉你，我也一样。从顾村公园到辰山植物园，从无锡的樱花到花鸟岛的海风，每一次和你出门，我都偷偷觉得幸运。\n\n你总说自己不够完美，但在我眼里，你认真吃饭的样子、工作学习累了皱眉的样子、懒懒地躺在床上的样子，全都很好。\n\n新的一岁，愿你继续被这个世界温柔以待。如果生活偶尔不够温柔，那就换我来。\n\n生日快乐，我的女孩。\n\n永远爱你的我",
      "letterSignature": "永远爱你的我",
      "afterBlowHint": "✨ May all the good things come to you✨",
      "wishText": "✨ 愿望已送达星空 ✨",
      "candleLabels": []
    },
    "footer": "Made with ❤️ for you · Open source on GitHub"
  },
  "yearbook": {
    "year": 2026,
    "title": "从顾村公园开始的日子",
    "subtitle": "从 02.28 的第一场樱花，到跨年夜的最后一句晚安",
    "openButton": "点一下，开始放映",
    "intro": [
      "2026 年，我们把别人的好几年，过成了自己的一个四季。",
      "以下是我们这一年的全部账目，请查收。"
    ],
    "chapters": [
      {
        "title": "相遇",
        "note": "所有伟大的故事，都有一个看似寻常的开头。",
        "months": [
          1,
          3
        ]
      },
      {
        "title": "春天",
        "note": "樱花落了你满身，我牵到了你的手。",
        "months": [
          4,
          5
        ]
      },
      {
        "title": "夏天",
        "note": "TODO：写下这个夏天发生的事，它就会出现在这里。",
        "months": [
          6,
          8
        ]
      },
      {
        "title": "秋天",
        "note": "TODO：写下这个秋天发生的事。",
        "months": [
          9,
          11
        ]
      },
      {
        "title": "冬天",
        "note": "TODO：写下这个冬天，以及我们的第一个跨年。",
        "months": [
          12,
          12
        ]
      }
    ],
    "photoStrip": [],
    "quotes": [
      {
        "text": "想成为长生不老的水母，永远和你在一起。",
        "from": "2026.03.28 · 水族馆"
      },
      {
        "text": "烟花易逝，人情长存。对我来说，真正的烟花是你眼瞳中的光亮。",
        "from": "2026.05.06 · 迪士尼"
      },
      {
        "text": "循此苦旅，终抵群星。",
        "from": "2026.03.28 · 田子坊"
      },
      {
        "text": "朝着光的方向，我们自由且茁壮地成长着。",
        "from": "2026.05.06 · 迪士尼花园"
      },
      {
        "text": "散步，吹风，看日落。这些在遇上你之前，叫做走路，刮风，和天要黑了。",
        "from": "她写给我的话"
      }
    ],
    "highlights": [
      {
        "label": "最难忘的一晚",
        "title": "迪士尼的烟花",
        "text": "城堡前的烟花亮起来的那一秒，你转头看我，我觉得那一眼比整片夜空都亮。",
        "img": "images/firework2.jpg"
      },
      {
        "label": "最好笑的一句话",
        "title": "鸭子的一百种做法",
        "text": "别人逛动物园是「好可爱的动物宝宝」，我们逛动物园是在讨论湖里那只鸭子怎么做才好吃。",
        "img": "images/zoo2.jpg"
      },
      {
        "label": "最舍不得删的照片",
        "title": "花鸟岛的海风",
        "text": "你的草帽被风吹得晃来晃去，蓝天、白云和你，那一刻我很想让时间停住。",
        "img": "images/island2.jpg"
      }
    ],
    "keywords": [
      {
        "word": "相遇",
        "note": "2 月 28 日，顾村公园的樱花树下，我第一次觉得春天是具体的。"
      },
      {
        "word": "并肩",
        "note": "你毕业、入职、搬进自己的小窝，我们从各自为战，变成同一个方向。"
      },
      {
        "word": "四季",
        "note": "樱花、海风、烟花、草帽——这一年很短，但四季都和你有关。"
      }
    ],
    "wishes": [
      "3.13 · 认认真真过完我们的第一个一周年",
      "牵着手去云南，看看你长大的地方和最爱你的家人",
      "把两张餐桌的烟火气，慢慢酿成我们自己的小家",
      "陪你在新舞台发光，做你永远不用逞强的靠山",
      "无论多少年，在我身边你永远有做小朋友的特权",
      "一起走过更多山海，把 2027 也写进这座星河"
    ],
    "finale": {
      "title": "新年快乐",
      "subtitle": "2027，从两个人到真正的一家人",
      "letter": "2026 年的最后一天，我把从春天走到冬天的这一年，安安静静重走了一遍。\n\n从 2 月底顾村公园那场微凉的樱花，到上理红砖草坪上你骑着小电驴稳稳拉住我驶过颠簸路段；从花鸟岛的海风、迪士尼城堡下你红着眼眶说「我就知道我没选错」，到你把我郑重写进毕业论文致谢——这一年很短，却像把别人好几年才走完的四季，都温柔地装进了我们的日子里。\n\n下半年我们一起经历了职场动荡，在龙华寺焚香祈愿，也在深夜并肩改简历，最后双双凭自己的智慧和勇气迎来了更好的新舞台。9 月 1 日东方明珠下，你送我那本亲手装订的尼泊尔手账本，我至今依然会时常翻看。\n\n但这一年最让我动容的，是我们的爱慢慢长出了「家」的形状：你常来上海家里吃饭，爸妈惦记着替你把第二天带去公司的午饭做好，爷爷奶奶外公外婆也都打心底满心欢喜地认下了你；10 月 24 日，你的父亲专程来上海，郑重地把那句「好好照顾她」交到我手里——那一刻我真切地感到，我们正被两个家庭温柔地托举着。\n\n遇见你之前，我曾是个连吃饭都坚持 AA 的理智原则主义者；遇见你之后，我的所有原则都悄悄变成了「只想把你宠成小朋友」。我知道你偶尔还是会在夜深时有点不安、甚至做些让我心疼的傻梦。所以我想白纸黑字地留在这里告诉你：别怕，梦都是反的，而握紧你手的人是真的。你从来不用小心翼翼，也永远不必怀疑任何事——你早就不是外人，而是我和全家人满心偏爱、想携手走完一生的人。\n\n2027 年，我要陪你认认真真过完第一个一周年，去看看你长大的地方和最爱你的家人，把每一个普通的日常都过成纪念日。新年快乐，我的小朋友。往后余生，请多指教。",
      "signature": "永远偏爱你的我"
    },
    "countdown": {
      "target": "2027-01-01T00:00:00",
      "unlockAt": ""
    },
    "music": "audio/xinniankuaile.mp3",
    "triumphPhotos": {
      "storm": "",
      "grind": "",
      "temple": "",
      "dawn": ""
    },
    "secondHalfAtlas": [
      {
        "id": "suzhou",
        "date": "2026-07-19",
        "shortDate": "07.19",
        "city": "苏州 · 平江路",
        "shortName": "苏州平江路",
        "icon": "🏮",
        "lat": 31.318,
        "lng": 120.635,
        "kind": "suzhou",
        "badge": "#ffe8d6",
        "tagline": "为她庆生 · 姑苏繁华与小桥流水",
        "note": "在盛夏的姑苏晚风里，我们走过平江路的青石板与小桥流水，评弹声和灯笼倒影落进河面——这是陪你过的生日，也是下半年浪漫篇章的序曲。",
        "photos": [
          "images/85d88fd25931a610c6f95603aa55e578.jpg",
          "images/08bbc4c35261c116602569ac309a4072.jpg",
          "images/11392ceb452849a39f78664b39617d79.jpg"
        ],
        "featureKey": ""
      },
      {
        "id": "lingang-qixi",
        "date": "2026-08-19",
        "shortDate": "08.19",
        "city": "上海 · 临港（第一个七夕）",
        "shortName": "临港七夕",
        "icon": "🌌",
        "lat": 30.896,
        "lng": 121.933,
        "kind": "lingang",
        "badge": "#dce9ff",
        "tagline": "人生第一个七夕 · 东海星潮与鹊桥",
        "note": "那晚临港的风带着东海的咸润，抬头是清澈星河，身旁是你。属于我们的第一个七夕，没有喧闹人潮，只有星光、海风，和握紧的手。",
        "photos": [
          "images/2ee5ff83d086cf5e9f4710b40a29bdcb.jpg",
          "images/8f809a0b9cbdb2573fdb6a79dc082730.jpg",
          "images/4ed58037e1be5c62474cd2f2932b136f.jpg"
        ],
        "featureKey": "qixi"
      },
      {
        "id": "pearl-birthday",
        "date": "2026-09-01",
        "shortDate": "09.01",
        "city": "上海 · 东方明珠下（第一个生日）",
        "shortName": "东方明珠生日",
        "icon": "🎂",
        "lat": 31.239,
        "lng": 121.499,
        "kind": "pearl",
        "badge": "#ffe0ee",
        "tagline": "浦江星辉 · 永生难忘的尼泊尔手账本",
        "note": "你在东方明珠璀璨夜色下陪我度过了在一起后的第一个生日，还亲手送了我一本令我永生难忘的尼泊尔手工手账本——直到今天，我依然会时常翻开重温。",
        "photos": [
          "images/72f4796b37e98441fa3a1d5cbc09957f.jpg"
        ],
        "featureKey": "birthday"
      },
      {
        "id": "moganshan",
        "date": "2026-10-07 — 10-08",
        "shortDate": "10.07",
        "city": "湖州 · 莫干山露营",
        "shortName": "莫干山露营",
        "icon": "⛺",
        "lat": 30.606,
        "lng": 119.862,
        "kind": "moganshan",
        "badge": "#dcf5e6",
        "tagline": "两天一夜山野露营 · 竹海星夜与壮美群山",
        "note": "逃离城市的两天一夜，把帐篷支进莫干山的青翠群山与竹海间。白天看云海翻涌、大山壮美，夜里枕着星河与篝火微光，觉得世界辽阔又安宁。",
        "photos": [
          "images/7c37a52b1df9d1d02a7d97d288cce121.jpg",
          "images/92b1452672857cddc66dc4b26b6be39e.jpg"
        ],
        "featureKey": ""
      },
      {
        "id": "father-blessing",
        "date": "2026-10-24",
        "shortDate": "10.24",
        "city": "上海 · 两家人的双向偏爱",
        "shortName": "两家人的祝福",
        "icon": "🕯️",
        "lat": 31.215,
        "lng": 121.428,
        "kind": "blessing",
        "badge": "#ffeed6",
        "tagline": "上海家里的热乎午饭 × 父亲来沪的郑重嘱托",
        "note": "这一年，你走进了我的大家庭，爸妈总惦记着替你做好带去公司的午饭，长辈们都打心底喜欢你；10 月 24 日，你的父亲也专程来上海把你郑重托付给我——爱终于有了「家」的形状。",
        "photos": [
          "images/4c74e7108fdebb39b7ddc7262f4c49c9.jpg"
        ],
        "featureKey": "blessing"
      }
    ],
    "specialFeatures": {
      "qixi": {
        "kicker": "SPECIAL PAVILION I · 2026.08.19 · LINGANG",
        "title": "临港 · 我们的第一个七夕",
        "captions": ["两张拍立得", "海风里的你", "车里的礼物"],
        "subtitle": "当东海的风吹散城市的霓虹，漫天星尘在临港海面上空，为我们架起第一座鹊桥。",
        "story": [
          "2026 年 8 月 19 日，我们来到上海最东南角的临港，把人生里的第一个七夕交给了海风、滴水湖和一整片清澈的夜空。",
          "以前总觉得七夕是日历上热闹又遥远的节日，直到那天和你并肩站在岸边听浪声，才明白原来牛郎织女跨越银河奔赴的，不过是此刻紧握在掌心的温度。",
          "海面映着星光，你眼底映着我。第一个七夕很温柔，而我想和你过完今后所有的七夕。"
        ],
        "quote": "星河滚烫，海风温柔，而我们终于在临港拥有了第一座只属于彼此的鹊桥。",
        "photos": []
      },
      "birthday": {
        "kicker": "SPECIAL PAVILION II · 2026.09.01 · ORIENTAL PEARL",
        "title": "东方明珠下 · 我的第一个生日",
        "subtitle": "陆家嘴的灯火再璀璨，也抵不过你亲手为我一页页做出的尼泊尔押花手账本。",
        "intro": "2026 年 9 月 1 日，在东方明珠闪耀的夜色下，你陪我度过了在一起后的第一个生日。你亲手用天然押花纸、椰壳棉绳、丝带、厚涂油画与手写字句，替我装订出一本独一无二的尼泊尔手工手账本——解开棉绳的那一刻起，书页里的日落、金山、海浪、樱花、星空、玫瑰窗、秋叶与永不熄灭的蜡烛，全都在我心里永远鲜活。",
        "journalTitle": "尼泊尔押花手工手账本",
        "journalSubtitle": "Handmade Pressed-Flower Lokta Journal · 2026.09.01",
        "coverPhoto": "images/journal/0.webp",
        "coverThumb": "images/journal/thumbs/0.webp",
        "journalPages": [
          {
            "pageNo": "PAGE 01",
            "scene": "butterfly",
            "badge": "🦋 序章 · 生日启封",
            "date": "2026.09.01 · 序页",
            "title": "Happy Birthday · 蓝蝶停驻",
            "quote": "Happy Birthday",
            "caption": "古典花纹信封、烤边手工纸与押花小雏菊间，一只浅蓝水彩蝴蝶正扇动翅膀轻轻停驻。",
            "photo": "images/journal/1.webp",
            "thumb": "images/journal/thumbs/1.webp",
            "aspect": "4 / 3"
          },
          {
            "pageNo": "PAGE 02",
            "scene": "sunset",
            "badge": "🌇 印象派 · 暮色花田",
            "date": "2026.09.01 · 第二页",
            "title": "爱在日落黄昏",
            "quote": "爱在日落黄昏",
            "caption": "左页薄荷绿百叶窗里透出暖金 LOVE 暮光，右页厚涂油画般的绯红落日花海随晚风轻颤。",
            "photo": "images/journal/2.webp",
            "thumb": "images/journal/thumbs/2.webp",
            "aspect": "16 / 9"
          },
          {
            "pageNo": "PAGE 03",
            "scene": "goldenPeak",
            "badge": "🏔️ 印象派 · 熔金晚霞",
            "date": "2026.09.01 · 第三页",
            "title": "日落金山",
            "quote": "有人说，看见日落金山，会幸福一辈子",
            "caption": "粉缎丝带蝴蝶结旁，珊瑚紫粉天幕下松林静立，熔金般的霞光正染亮山巅，飞鸟掠过暮空。",
            "photo": "images/journal/3.webp",
            "thumb": "images/journal/thumbs/3.webp",
            "aspect": "4 / 3"
          },
          {
            "pageNo": "PAGE 04",
            "scene": "huaniaoWaves",
            "badge": "🌊 印象派 · 群青碎浪",
            "date": "2026.09.01 · 第四页",
            "title": "花鸟岛的海",
            "quote": "花鸟岛的海，是和你一起 ♥",
            "caption": "碎冰蓝玻璃与小贝壳映着记忆里的海风，三重钴蓝与群青色浪花正沿着金沙一波波轻涌。",
            "photo": "images/journal/4.webp",
            "thumb": "images/journal/thumbs/4.webp",
            "aspect": "4 / 3"
          },
          {
            "pageNo": "PAGE 05",
            "scene": "sakura",
            "badge": "🌸 印象派 · 樱雪漫舞",
            "date": "2026.09.01 · 第五页",
            "title": "樱花树下 · 牵手看日落",
            "quote": "在樱花树下，牵手散步看花开 · Take a walk, enjoy the breeze, and watch the sunset",
            "caption": "左页厚涂粉樱在春风里绽放，片片油画花瓣跨过书脊飘向落日草地，像极了我们相遇的初春。",
            "photo": "images/journal/5.webp",
            "thumb": "images/journal/thumbs/5.webp",
            "aspect": "4 / 3"
          },
          {
            "pageNo": "PAGE 06",
            "scene": "littlePrince",
            "badge": "🌌 梵高星夜 · B612 星球",
            "date": "2026.09.01 · 第六页",
            "title": "小王子与星空",
            "quote": "你是落在我生命里的一束光",
            "caption": "立体深蓝星空盒里，小王子系着红围巾站在金色星球守护红玫瑰，梵高式星云漩涡缓缓流转。",
            "photo": "images/journal/6.webp",
            "thumb": "images/journal/thumbs/6.webp",
            "aspect": "4 / 3"
          },
          {
            "pageNo": "PAGE 07",
            "scene": "roseWindow",
            "badge": "🌹 互动机关 · 推窗看日出",
            "date": "2026.09.01 · 第七页",
            "title": "玫瑰窗里的日出",
            "quote": "也许世界上有五千朵和你一模一样的玫瑰，但只有你，是我独一无二的玫瑰",
            "caption": "轻点右页被红玫瑰簇拥的拱形木窗，亲手推开双扉——莫奈《印象·日出》般的晨光与玫瑰瓣将倾泻而出。",
            "photo": "images/journal/7.webp",
            "thumb": "images/journal/thumbs/7.webp",
            "aspect": "16 / 9",
            "interactive": "roseWindow"
          },
          {
            "pageNo": "PAGE 08",
            "scene": "autumnLeaves",
            "badge": "🍂 印象派 · 金秋漫舞",
            "date": "2026.09.01 · 第八页",
            "title": "金黄的落叶",
            "quote": "或许新的故事会在秋风中慢慢开始",
            "caption": "跨页伸展的秋树在暖金阳光里轻晃，片片油画金叶打着旋儿飘落满地，写下新的季节序章。",
            "photo": "images/journal/8.webp",
            "thumb": "images/journal/thumbs/8.webp",
            "aspect": "4 / 3"
          },
          {
            "pageNo": "PAGE 09",
            "scene": "eternalCandle",
            "badge": "🕯️ 互动机关 · 永不熄灭",
            "date": "2026.09.01 · 终页",
            "title": "永不熄灭的蜡烛",
            "quote": "这是一只永不熄灭的蜡烛，你可以许无数个愿望！",
            "caption": "九月一号被画进红心，星空花丛中央的生日蜡烛永远跳跃——试着吹一口气，它会更明亮地重新燃起。",
            "photo": "images/journal/9.webp",
            "thumb": "images/journal/thumbs/9.webp",
            "aspect": "4 / 3",
            "interactive": "eternalCandle"
          }
        ],
        "stampText": "永生难忘 · 永久珍藏"
      },
      "blessing": {
        "kicker": "SPECIAL PAVILION III · 2026 AUTUMN · SHANGHAI",
        "title": "被两个家庭温柔托举的爱",
        "subtitle": "有些爱，藏在一句叮嘱里。有些爱，藏在每天惦记的小事里。",
        "homeCards": [
          {
            "scene": "ham",
            "tag": "云南宣威火腿",
            "title": "从云南带回来的味道",
            "text": "我们把宣威火腿从云南带回上海，妈妈就认认真真研究起了做法。我说炒青椒，你说也可以炖汤。以前总觉得云南离上海很远，原来两家的烟火气，已经在一张饭桌上相遇了。"
          },
          {
            "scene": "bike",
            "tag": "上班路上的小电驴",
            "title": "给我们家小姑娘挑辆车",
            "text": "那阵子爸妈比我还着急，催着我带你去挑辆好骑的电动车。好不容易买好了，一回家，他们又追着问我，小姑娘喜欢吗？听你说喜欢，我觉得自己办成了一件特别了不起的小事。",
            "message": "还有宝宝我超级喜欢这个电动车"
          },
          {
            "scene": "gift",
            "tag": "妈妈的生日",
            "title": "你偷偷准备的生日礼物",
            "text": "妈妈惦记着给你装好明天带去公司的午饭，你也悄悄记住了她的生日。你用心挑了礼物，还因为发货晚了着急。妈妈收到的时候开心坏了。看着你们彼此惦记，我想，这就是我想要的家的模样。",
            "message": "源源我后天给你阿姨的生日礼物\n他有点发货晚了\n明天才送到"
          },
          {
            "scene": "tea",
            "tag": "2026.10.24　·　上海",
            "title": "你爸爸说的那句话",
            "text": "蕊蕊，你知道吗，听到你爸爸这样评价我的时候，我心里真的特别开心。因为这份认可，来自那个看着你长大、一直保护着你的人。我很珍惜这份信任，也想让他在往后的每一年里，都觉得自己没有看错人。"
          }
        ],
        "paragraphs": [
          "爱情从来不只是花前月下的悸动。当上海家里长辈满心欢喜地惦记着你的三餐、当你的父亲在上海把滚烫的信任郑重交到我手心，我忽然真切地感觉到——我们不再只是两个孤单奔跑的人，而是被两个温暖家庭共同祝福与托举的「我们」。",
          "请你永远放心，也请伯父放心：那些藏在烟火三餐里的偏爱，和 10 月 24 日那句沉甸甸的叮嘱，我都会用往后余生的每一次陪伴、每一次遮风挡雨，安安静静地兑现给你。"
        ],
        "fatherQuote": "“虽然相处的时间不长，但是感觉你是个很真诚、很有礼貌、很懂事的人”",
        "afterSeal": "我们把云南的味道带回上海，把彼此的父母放进心里。\n两个人相爱，是故事的开始。\n两家人彼此惦记，是我这一年收到的另一份幸福。",
        "vowButton": "郑重接下两家人的祝福 · 我答应您",
        "vowSeal": "谨记嘱托\n护她周全",
        "vowSignedNote": "2026.10.24 铭记于心 · 两家人的温暖，余生慢慢兑现",
        "photos": []
      }
    },
    "futurePromiseCard": {
      "icon": "💍",
      "badge": "PROMISE · FUTURE",
      "shortTitle": "写给未来的承诺",
      "title": "致未来 · 我给你的郑重承诺",
      "desc": "前三张信笺记录着你一步步把我写进人生里的温柔；这一张，换我把往后余生的承诺郑重落款。",
      "quote": "这一年，你把我写进了毕业论文致谢，折了永不凋零的花，送了我永生难忘的尼泊尔手账，又和我并肩跨过动荡、赢来更好的舞台；10 月 24 日，我也在上海郑重接下了你父亲的嘱托。\n\n往后岁月，我向你许下四件小事，也是一生的事：\n一、无论外界如何喧嚣变化，在我面前你永远拥有做小朋友的特权，累了不必逞强，难过有我接着；\n二、我们继续做彼此最默契的人生搭档，在职场与生活里互相托举，一起去见更辽阔的群山与星海；\n三、把 2026 没来得及走完的远方、没拍够的合照，连同每一个七夕、生日与跨年，认认真真陪你过完；\n四、牢记你父亲的信任与祝福——用往后日复一日的偏爱、耐心与担当，护你岁岁安暖，一直幸福。",
      "clauses": [
        "永远留给你安心做小朋友的特权",
        "在更辽阔的人生舞台并肩发光",
        "陪你走遍山海，过好每一个纪念日",
        "谨记父亲嘱托，余生护你周全与幸福"
      ],
      "stampLabel": "以爱落款 · 永久生效",
      "photo": ""
    },
    "meaningFutures": [
      {
        "tag": "FUTURE 01 · 偏爱不减",
        "title": "往后，永远给你安心做孩子的底气",
        "content": "无论将来我们在大人世界里走得多远、肩膀扛起多少责任，只要回到我身边，你永远可以卸下防备、撒娇任性。累了有肩膀，走不动有轮椅，所有的不开心我都会第一时间接住——我的小朋友，永远不用被迫长大。"
      },
      {
        "tag": "FUTURE 02 · 绝不辜负",
        "title": "往后，换我用余生回敬你的笃定",
        "content": "这一年你在论文致谢里公开坚定地选择了我，你父亲也在上海把沉甸甸的信任交给了我。往后的每一个春夏秋冬，我会用更踏实的行动、更长久的偏爱，让你在未来的某一天回头看时，依然笑着说一句：「我就知道我没选错。」"
      },
      {
        "tag": "FUTURE 03 · 携手向上",
        "title": "往后，在更辽阔的舞台顶峰相见",
        "content": "2026 下半年我们一起熬过部门动荡、深夜改简历、去龙华寺许愿，又凭借智慧与勇气双双迎来更好的新舞台。新的一年，我们继续做彼此最懂的同行者，把各自的热爱做到耀眼，再牵着手奔赴更辽阔的远方。"
      },
      {
        "tag": "FUTURE 04 · 归处是你",
        "title": "往后，把「有你的空间」建成真正的家",
        "content": "从大学路的面包店与青浦 70 平米的小窝，到临港海风与东方明珠下的烛光，我们在把彼此的日常慢慢织成未来的模样。总有一天，我们要住进一间洒满阳光的房子，玄关永远为你留着暖灯——有你在的地方，就是我最想回去的家。"
      }
    ],
    "christmas": {
      "enabled": true,
      "dateLabel": "2026.12.25 · POST-CREDITS SPECIAL",
      "teaser": "等一下…… 2026.12.25 今晚还有一个只属于此刻的圣诞彩蛋",
      "title": "圣诞夜的鎏金橱窗",
      "subtitle": "在跨年的钟声敲响之前，先亲手拆开今晚留给你的这一份心动。",
      "music": "audio/jingle-bells.mp3",
      "musicTitle": "Jingle Bells",
      "clues": [
        {
          "id": "carriage",
          "roman": "I",
          "tagTitle": "1941 · 鎏金马车",
          "eyebrow": "CLUE 01 · HORSE & CARRIAGE",
          "text": "今晚圣诞老人换了一架从 1941 年驶来的鎏金马车，穿过第五大道的初雪，替我来见你。"
        },
        {
          "id": "clasp",
          "roman": "II",
          "tagTitle": "C · 鎏金旋扣",
          "eyebrow": "CLUE 02 · SIGNATURE CLASP",
          "text": "它的暗号以 C 开头——既是 Christmas，也是 Cherish，更是想一直陪在你身侧的偏爱。"
        },
        {
          "id": "companion",
          "roman": "III",
          "tagTitle": "枫树棕 · 绝配大衣",
          "eyebrow": "CLUE 03 · FOR YOUR NAVY COAT",
          "text": "今年我们并肩闯过风浪、迎来新舞台；我挑了这抹沉稳温柔的枫树棕，正好搭配你最爱的那件藏青色大衣——明年起，让它替我装下你的口红、工牌、小情绪，和每一次昂首向前的底气。"
        }
      ],
      "revealKicker": "MERRY CHRISTMAS · MY DEAREST",
      "revealLead": "网页里的星尘只能勾勒出它的轮廓，真正沉甸甸的那一份，此刻就在你身边。",
      "revealCue": "现在，请把视线从屏幕移开，抬头看向我",
      "revealSub": "圣诞快乐，蕊蕊 · 2026.12.25"
    },
    "cloverGift": {
      "enabled": true,
      "dateLabel": "2026.12.25 · ENCORE POST-CREDITS · MILAN 1975",
      "teaser": "等一下…… 2026.12.25 今晚还为你藏着第二份贴身守护彩蛋",
      "title": "米兰星夜的幸运珠宝匣",
      "subtitle": "包袋陪你去闯更辽阔的世界；这一份玫瑰金与白贝母的微光，只想贴近你的心跳，护你来年平安顺遂。",
      "clues": [
        {
          "id": "milan",
          "roman": "I",
          "tagTitle": "1975 · 米兰飞翼",
          "eyebrow": "CLUE 01 · MILANESE WINGS",
          "text": "它来自 1975 年的米兰星夜，带着一对温柔展翅的飞翼，替我守护你往后每一次自由奔赴。"
        },
        {
          "id": "clover",
          "roman": "II",
          "tagTitle": "四叶 · 白贝母光",
          "eyebrow": "CLUE 02 · MOTHER OF PEARL",
          "text": "十万株三叶草里才藏着一株四叶草——玫瑰金细框嵌着柔润白贝母，四片花瓣写着平安、顺遂、幸运与偏爱。"
        },
        {
          "id": "collarbone",
          "roman": "III",
          "tagTitle": "锁骨 · 贴近心跳",
          "eyebrow": "CLUE 03 · CLOSE TO YOUR HEART",
          "text": "包袋陪你昂首走向新舞台，而这一份，只想静静落在你锁骨与心跳最近的地方，代我日夜陪伴。"
        },
        {
          "id": "blessing",
          "roman": "IV",
          "tagTitle": "2027 · 平安顺遂",
          "eyebrow": "CLUE 04 · PEACE & FORTUNE",
          "text": "新的一年，我不求你时刻光芒万丈，只愿这份贴身幸运护你岁岁平安、事事顺遂、所念皆如愿。"
        }
      ],
      "revealKicker": "PEACE & FORTUNE · MY DEAREST",
      "revealLead": "星尘能画出四叶草与白贝母的微光，却替不了我亲手为你戴在颈间的温度。",
      "revealCue": "现在，把头发轻轻撩开，让我亲手为你戴上",
      "revealSub": "愿我最爱的蕊蕊，来年平安顺遂，岁岁常安 · 2026.12.25"
    },
    "mindSync": {
      "kicker": "MIND SYNC · SAME FREQUENCY · 100%",
      "title": "我们的共脑瞬间 · 永远在同一频道",
      "subtitle": "比起刻意记住的暗号，更让我心动的，是那些毫无预兆却一拍即合的瞬间——转过头，发现我们刚好想到同一件事。",
      "moments": [
        {
          "id": "signboard",
          "short": "同一块招牌",
          "code": "SYNC 01 · 街头视线",
          "scene": "并肩走在街上，或是在路边等红灯的间隙，谁也没有提前开口",
          "his": "「刚路过那块招牌，怎么写得那么有意思，待会指给她看……」",
          "her": "「诶！你快看那边那块招牌！！」",
          "note": "最神奇的从来不是街边招牌有多特别，而是转头发现——你正好也盯上了我刚在看的那一块。"
        },
        {
          "id": "meme",
          "short": "同一个梗",
          "code": "SYNC 02 · 加密笑点",
          "scene": "聊天聊到某个毫不相干的词，空气忽然微妙地安静半秒",
          "his": "「完了，脑子里自动播放起那个冷门梗，她肯定懂……」",
          "her": "「哈哈哈你是不是也突然想到了那个梗！！」",
          "note": "不需要解释前因后果，一个眼神就能接住彼此奇奇怪怪的脑洞——这是只属于我们的加密频道。"
        },
        {
          "id": "memory",
          "short": "同一件旧事",
          "code": "SYNC 03 · 记忆共振",
          "scene": "某个普通的傍晚，一阵风吹过，或是眼前掠过一个熟悉的画面",
          "his": "「突然想起来，那天我们在一起的时候，好像也是这样……」",
          "her": "「我刚刚正想说，这像不像之前我们一起去过的那一次！」",
          "note": "原来我们一起走过的那些日子，不只被存进了这个网站，也同步刻进了两个人的脑海里，随时一起跳出来。"
        },
        {
          "id": "zoo",
          "short": "湖边的鸭子",
          "code": "SYNC 04 · 2026.03.21",
          "scene": "上海动物园的湖边，别的情侣都在感叹小动物有多可爱",
          "his": "「这只鸭子胖乎乎的，拿去做烤鸭还是老鸭煲更香？」",
          "her": "「你说湖里那只鸭子，怎么做才好吃啊？」",
          "note": "全园游客都在夸可爱，只有我们俩在湖边一本正经地同步研究起了晚饭菜单。"
        },
        {
          "id": "future",
          "short": "同一份笃定",
          "code": "SYNC 05 · 心意相通",
          "scene": "哪怕什么话也不说，只是并肩安静走着、或是在副驾牵着手的时候",
          "his": "「有你在身边真安心，好想就这样一直走下去。」",
          "her": "「我就知道，我没选错。」",
          "note": "世界这么吵，能遇见一个连走神、笑点、回忆和未来都永远同频的人，本身就是最浪漫的奇迹。"
        }
      ],
      "livePrompts": [
        "到了云南，我们最想先吃什么？",
        "月薪喵和比格多栋，最喜欢哪一套表情包？",
        "如果现在只能发一个表情包，会发哪一个？",
        "四月重游上理，走着走着，我们最想找什么？",
        "一万八千年前，我们在一起摘什么？",
        "宣威火腿，炒青椒还是炖汤？",
        "周蕊铠甲，下一句是什么？",
        "第一次约会，谁比谁更紧张？",
        "搬进新家，第一顿饭我们吃了什么？",
        "莫干山、花鸟岛、苏州，最想再去哪一次？",
        "如果今天都不用上班，我们会赖床到几点？",
        "如果以后一起养小动物，第一只会养什么？",
        "走进上理，谁还记得关公的脸为什么红？",
        "辰山植物园那天，谁更想先牵手？",
        "顾村公园的樱花和摩天轮，更想把哪一个画下来？",
        "如果抖音又刷到同一条，谁会先转发给对方？",
        "云南大锅米线旁边，还要加一份什么？",
        "明天骑上小电驴，第一站想去哪儿？",
        "说到田子坊，我们一起写下了哪八个字？",
        "如果再去一次漫展，最想和谁合影？",
        "要把哪朵花夹进下一本尼泊尔手账？",
        "生日那天，在浦东抬头看见了哪座塔？",
        "老板、宝宝、源源，今天最想听哪个称呼？",
        "低山臭水，遇见了谁？"
      ]
    },
    "herYear": {
      "kicker": "CHAPTER I · HER 2026",
      "title": "你走过的这一年",
      "subtitle": "2026 对你来说，是把好几段人生压缩进一年里的大变奏。而我站在离你最近的地方，亲眼看见你一路闯关、一路发光。",
      "crownQuote": "幸好这个世界上，有明亮的春天、勇气、自由、浪漫主义咖啡面包，还有小动物和好天气，美得让人晕晕软软。",
      "springReply": "哇这句话\n温暖过头了",
      "springNote": "蕊蕊，幸好这个世界上，还有一个会这样看待世界的你。",
      "crownSign": "TO MY SHINING GIRL · 2026",
      "stars": [
        {
          "id": "love",
          "month": "02–04月",
          "tag": "刚刚恋爱的你",
          "icon": "🌸",
          "art": "love",
          "title": "把一颗温柔又认真的心，交到了我手里",
          "story": "从顾村公园微凉的樱花、上理红砖草坪的晚风，到 3 月 13 日你认真点头的那个瞬间——你勇敢地向我迈出了第一步，让春天有了具体的形状。",
          "myEye": "我站在一旁看见的你：那晚在松江大学城，刚走出饭馆，你就先牵住了我的手。蕊蕊，我好喜欢你这一点。明明也会害羞，却愿意先伸出手，让我知道你也喜欢我。",
          "img": "images/04169d59845325116cc49a061c0b4900.jpg"
        },
        {
          "id": "defense",
          "month": "05 月",
          "tag": "攻克论文的你",
          "icon": "🎓",
          "art": "defense",
          "title": "顶住答辩前的紧绷，也郑重把我写进了致谢",
          "story": "改不完的论文、焦虑到睡不着的前夜、反复推演的答辩稿——你咬着牙把学生时代最后一关漂漂亮亮地拿了下来，还在致谢最后给我留了一整段滚烫的偏爱。",
          "myEye": "我站在一旁看见的你：紧张时像个需要抱抱的小朋友，真正站上答辩台又发光得耀眼。而你写进论文致谢的那段话，我偷偷读了很多很多遍。",
          "img": "images/29e0a6298c5a7b5b4002ab38aa156c2c.jpg"
        },
        {
          "id": "graduation",
          "month": "06 月",
          "tag": "顺利毕业的你",
          "icon": "🌻",
          "art": "graduation",
          "title": "告别象牙塔，在花海里明媚盛放",
          "story": "穿上白裙子站在向日葵和初夏阳光里，和校园生活温柔道别。四年的努力在六月结出果实，你笑得比夏天的太阳还灿烂。",
          "myEye": "我站在一旁看见的你：看着镜头里闪闪发光的你，我满心庆幸——你大学生涯最美的尾声里，也有了我的名字。",
          "img": "images/grauate.jpg"
        },
        {
          "id": "home",
          "month": "06 月",
          "tag": "搬进新家的你",
          "icon": "🏡",
          "art": "home",
          "title": "搬进青浦的小窝，亲手把日子过出温度",
          "story": "六月的风吹过青浦，你第一次独自搬进属于自己的小窝。打包纸箱、置办小物、一点点把空房间装满烟火气，哪怕偶尔夜里觉得孤单，也在认真经营着自己的小世界。",
          "myEye": "我站在一旁看见的你：一边喊着累和有点孤单，一边把屋子收拾得暖洋洋的。那时候我就想，往后这盏灯下，我一定要常在。",
          "img": "images/7541d8cdddaeae87bc144458157a7860.jpg"
        },
        {
          "id": "firstjob",
          "month": "06–07 月",
          "tag": "成功转正的你",
          "icon": "💼",
          "art": "firstjob",
          "title": "从校园走进职场，认真开启人生第一站",
          "story": "从实习生蜕变成独当一面的产品经理，学着面对复杂的需求、节奏很快的会议和全新的大人世界。每一份文档、每一次沟通，你都在飞快地吸收与成长。",
          "myEye": "我站在一旁看见的你：下班路上偶尔皱着眉吐槽，第二天依然元气满满地冲在前面——你骨子里的倔强和上进，真的特别迷人。",
          "img": "images/mmexport1781863937125.jpg"
        },
        {
          "id": "qixi",
          "month": "08 月",
          "tag": "七夕甜甜的你",
          "icon": "🌌",
          "art": "qixi",
          "title": "在临港东海的风与星河下，度过人生第一个七夕",
          "story": "8 月 19 日，逃离市区喧嚣，我们在临港滴水湖畔吹着东海的晚风，迎来了属于你我的人生第一个七夕。海风、星光与镜头前的笑脸，成了盛夏最甜的记忆。",
          "myEye": "我站在一旁看见的你：海风吹乱了头发，你抬头看星空的眼睛亮晶晶的。那天我偷偷许愿，今后每一年七夕都要陪你过。",
          "img": "images/fa99a23306ab535bfe7a1c968ba10c43.jpg"
        },
        {
          "id": "storm",
          "month": "09–10 月",
          "tag": "熬过动荡的你",
          "icon": "⛰️",
          "art": "storm",
          "title": "面对突如其来的职场风波，稳住阵脚杀出重围",
          "story": "下半年职场风云突变，迷茫与压力扑面而来。但你没有被击垮——擦干眼泪、静下心打磨简历、复盘每一次面试，把一次猝不及防的考验，变成了跳向更高处的起跑线。",
          "myEye": "我站在一旁看见的你：我最心疼那段日子你承受的焦虑，也最佩服你骨子里的清醒与韧劲。风浪没把你吹倒，反而让你长出了铠甲。",
          "img": "images/99212f68c9a4687c3acbdd23b9bdef9b.jpg"
        },
        {
          "id": "shine",
          "month": "11–12 月",
          "tag": "大放异彩的你",
          "icon": "✨",
          "art": "shine",
          "title": "踏上更辽阔的新舞台，用能力一路发光",
          "story": "凭着自己的实力与勇气换到更好的舞台，在新职场里迅速站稳脚跟、游刃有余、赢得认可。年末回看，那个六月刚走出校园的女孩，已经耀眼得让人移不开眼。",
          "myEye": "我站在一旁看见的你：看你聊起新工作时眼里重新亮起的光、越来越舒展自信的样子，我比自己拿到任何成就都要骄傲。",
          "img": "images/16b81d7373c0d8b85e1457f3855fb2f0.jpg"
        }
      ]
    },
    "myYear": {
      "kicker": "CHAPTER II · MY 2026",
      "title": "我所经历的这一年",
      "subtitle": "如果说 2026 是你一路蜕变的一年，那我的 2026，就是从遇见你开始，一点点褪去拘谨与棱角、学着成为你最稳固靠山的一年——即便这个世界千变万化，我也坚定地站在你身边。",
      "anchorPromise": "世界可以千变万化，但我永远站在你回头就能看见的地方。",
      "anchorMeta": "CONSTELLATION ANCHOR · ALWAYS BY YOUR SIDE",
      "pillars": [
        {
          "whisper": "初春 · 关于底气",
          "title": "遇见你以后，我终于肯放自己一马",
          "text": "其实遇见你之后，我就有了放自己一马的底气。\n以前拼命工作都是为了得到别人的认可，但遇见你之后，我总有一种预感——\n你在会让我的状态更好，未来更加光明",
          "highlight": "你在会让我的状态更好，未来更加光明",
          "writtenAt": "2026-04-23T22:27",
          "afterwordArt": "april",
          "afterwordAlt": "上海夜色里，一台合上的电脑，两杯热饮",
          "afterword": "后来这一年发生了那么多事，我越来越相信，四月那个晚上的预感是对的。"
        },
        {
          "whisper": "深夜 · 关于忐忑",
          "title": "其实，我也偷偷忐忑过",
          "text": "在你看不见的地方，我也常常有忐忑的瞬间——会偷偷问自己给你的还够不够多，会不会一不小心说错话惹你皱眉。每次看你有一点点不开心，我都会连夜反复琢磨怎么把你哄好、怎么做得更体贴。因为这辈子能遇见你太难得，我不敢有一丁点马虎。",
          "highlight": "因为这辈子能遇见你太难得，我不敢有一丁点马虎。",
          "afterwordArt": "letter",
          "afterwordAlt": "夜深了，灯光落在笔和信纸上",
          "afterword": "谢谢你从来没怪过我偶尔笨笨的。这一年过去，我比春天更笃定了。"
        },
        {
          "whisper": "日常 · 关于照料",
          "title": "爱原来藏在很小的事里",
          "text": "你受委屈时第一时间陪你吃饭开车送你回学校，答辩前默默备好祝福蛋糕，六月帮你在青浦挑下那个 70 平米的小窝，你刚搬进去觉得孤单时常去替你收拾打扫；带你去重配一副轻巧舒服的纯钛眼镜，在迪士尼推着轮椅走完一整天，开车时任由你挽着手臂偷偷捏一捏——原来真正的爱，全都藏在这些琐碎又具体的日常里。",
          "highlight": "原来真正的爱，全都藏在这些琐碎又具体的日常里。",
          "afterwordArt": "hands",
          "afterwordAlt": "车里，你轻轻挽着我的手臂",
          "afterword": "到现在开车时，还是会偷偷等你的手伸过来。原来习惯你，这么甜。"
        },
        {
          "whisper": "并肩 · 关于远方",
          "title": "看你奔赴更辽阔的远方",
          "text": "从一间会议室的初遇，到看着你从实习生蜕变成独当一面的产品经理，我比谁都清楚你的灵气与韧劲。为了让你的脚步更轻盈、走得更远，我认真陪你琢磨过未来的路；后来各自迈向新的舞台，不能再像从前那样天天顺路接送你上下班，可心里那份牵挂反而变得更深、更稳了。",
          "highlight": "可心里那份牵挂反而变得更深、更稳了。",
          "afterwordArt": "metro",
          "afterwordAlt": "十一月的傍晚，在地铁口等你",
          "afterword": "十一月后不能天天顺路了，但下班去地铁口接你，成了我最盼望的事。"
        },
        {
          "whisper": "安稳 · 关于安心",
          "title": "想让你以后不再做傻梦",
          "text": "知道你偶尔会在夜深时做让我心疼的傻梦，我就更想用行动让你彻底放心：真心告诉你「朋友很重要」，在你吐槽时永远和你站在同一阵线，带你走进我的大家庭见遍父母、爷爷奶奶和外公外婆——让你清清楚楚地知道，你从来不必小心翼翼，你早就是我们满心偏爱的自家人。",
          "highlight": "你从来不必小心翼翼，你早就是我们满心偏爱的自家人。",
          "afterwordArt": "supper",
          "afterwordAlt": "家里热气腾腾的晚饭",
          "afterword": "如今爸妈总惦记着你爱吃什么、天冷穿够没有。别怕，梦都是反的。"
        },
        {
          "whisper": "岁末 · 关于余生",
          "title": "这一年的努力，都多了你的名字",
          "text": "七月的深夜，我坐在屏幕前一行一行敲下这座网站的第一个版本，只想把我们的点点滴滴永远留住；这一年我也在自己的舞台上一步步向上精进，底气越来越足。回头看 2026，我所有的努力与改变，都悄悄多了一个共同的名字——叫「你」。",
          "highlight": "我所有的努力与改变，都悄悄多了一个共同的名字——叫「你」。",
          "afterwordArt": "book",
          "afterwordAlt": "电脑里的代码与桌上的手账",
          "afterword": "从七月的第一行代码，到十二月的这本手账，2027 也请你继续署名。"
        }
      ]
    },
    "mergeBridge": {
      "kicker": "CHAPTER III · OUR 2026",
      "leftTag": "HER · 你的勇敢与蜕变",
      "rightTag": "HIM · 我的偏爱与守候",
      "title": "以上种种，汇聚成了我们这一年",
      "subtitle": "当你的勇敢，遇上我的笃定——两束光在 2026 交汇，照亮了山海、两个家庭，和我们一起奔赴的未来。"
    },
    "autoSeconds": 9
  },
  "github": {
    "repoUrl": "https://github.com/ErikaWong-win/ErikaWong-win.github.io.git",
    "authorName": "你",
    "coAuthorName": "她",
    "commitMessage": "feat: invite you to co-maintain our story"
  }
};
