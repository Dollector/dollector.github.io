export interface Edition {
  id: string
  name: string
  line: string
  year: number
  reissues?: number[]
  generation: string
  set: boolean
  designer?: string
  description: string
  history: string
  detail: string
  url: string
  sources?: string[]
}

export const editions: Edition[] = [
  {
    id: 'HGK12',
    name: 'Frankie Stein',
    line: 'Haunt Couture',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'Синяя клетка, галстук в горошек и многоярусная юбка. В волосах Фрэнки чёрные пряди чередуются с белыми.',
    history:
      'Фрэнки открыла первую пятёрку Haunt Couture. Для неё дизайнеры взяли знакомую школьную форму и представили, как она выглядела бы на подиуме.',
    detail: 'У туфель каблуки в форме выключателей с цепочкой. Рюкзак украшен молнией.',
    url: 'https://creations.mattel.com/products/monster-high-haunt-couture-frankie-stein-doll-hgk12',
    sources: ['https://creations.mattel.com/pages/monster-high-collectors-haunt-couture-dolls'],
  },
  {
    id: 'HGK11',
    name: 'Clawdeen Wolf',
    line: 'Haunt Couture',
    year: 2022,
    generation: 'G1',
    set: false,
    designer: 'Гленда Чиу',
    description:
      'Клодин носит золотистый топ, фиолетовую юбку в складку и объёмную шубу из искусственного меха.',
    history:
      'Гленда Чиу сохранила заклёпки и плиссировку из первого выпуска Клодин. Меховой воротник старой куртки подсказал ей идею целой шубы.',
    detail:
      'Сама куртка тоже осталась в образе. Если присмотреться, в сумочке на цепочке можно узнать её крой.',
    url: 'https://creations.mattel.com/products/monster-high-clawdeen-haunt-couture-doll-hgk11',
    sources: ['https://creations.mattel.com/pages/monster-high-collectors-haunt-couture-dolls'],
  },
  {
    id: 'HGK10',
    name: 'Draculaura',
    line: 'Haunt Couture',
    year: 2022,
    generation: 'G1',
    set: false,
    description: 'Чёрные кружевные оборки, розовая юбка с блестящей паутиной и накидка до самых пят.',
    history:
      'Для третьего выпуска серии Дракулауру одели в стиле романтической готики. Над коробкой работали Диана Лето и Ольга Теслер. За основу они взяли ромбовидный гроб из старых фильмов ужасов.',
    detail: 'Форму коробки повторяет крошечный рюкзак. Берет и серьги украшены силуэтами летучих мышей.',
    url: 'https://creations.mattel.com/products/monster-high-haunt-couture-draculaura-doll-hgk10',
    sources: ['https://creations.mattel.com/pages/monster-high-collectors-haunt-couture-dolls'],
  },
  {
    id: 'HGY90',
    name: 'Cleo de Nile',
    line: 'Haunt Couture',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'Золотистый топ и джоггеры словно обмотаны лентами. Поверх них Клео носит прозрачное болеро с бирюзовым блеском и бахромой.',
    history:
      'Клео вышла четвёртой в первой серии Haunt Couture. Для её подиумного костюма дизайнеры перенесли мотивы Древнего Египта на современный спортивный силуэт.',
    detail:
      'Мотив скарабея повторяется на золотом рюкзаке и на туфлях. К поясу крепятся египетские подвески.',
    url: 'https://creations.mattel.com/products/monster-high-haunt-couture-cleo-de-nile-doll-hgy90',
    sources: ['https://creations.mattel.com/pages/monster-high-collectors-haunt-couture-dolls'],
  },
  {
    id: 'HGY91',
    name: 'Lagoona Blue',
    line: 'Haunt Couture',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'Под прозрачной бирюзовой курткой видны розовая чешуя на платье, воланы и тонкая сетка.',
    history:
      'Лагуна завершила первый показ Haunt Couture. Для капитана команды по плаванию дизайнеры соединили силуэт русалки с короткой мотоциклетной курткой.',
    detail:
      'Внутри сумки-аквариума плавают скелеты крылаток. На танкетках обвились щупальца, а над ними видны носочки с морскими звёздами.',
    url: 'https://creations.mattel.com/products/monster-high-haunt-couture-lagoona-blue-doll-hgy91',
    sources: ['https://creations.mattel.com/pages/monster-high-collectors-haunt-couture-dolls'],
  },
  {
    id: 'HKY81',
    name: 'Frankie Stein',
    line: 'Haunt Couture Midnight Runway',
    year: 2023,
    generation: 'G1',
    set: false,
    description:
      'Зелёные пряди собраны в высокий хвост. Из-под фактурного жакета видны полупрозрачное боди и длинные ленты.',
    history:
      'В 2023 году Haunt Couture превратилась в маскарад. Фрэнки открыла новую тройку, а для каждой участницы придумали свою маску.',
    detail:
      'Неоновые молнии тянутся от сапог до маски. Серебристые украшения подобрали под блеск болтов на шее.',
    url: 'https://creations.mattel.com/products/monster-high-haunt-couture-midnight-runway-frankie-stein-doll-hky81',
    sources: ['https://creations.mattel.com/pages/mh-drop-haunt-couture-midnight-runway'],
  },
  {
    id: 'HKY82',
    name: 'Cleo de Nile',
    line: 'Haunt Couture Midnight Runway',
    year: 2023,
    generation: 'G1',
    set: false,
    description:
      'Маска Анубиса, золотое боди и прозрачная накидка с рисунком перевязей. Вокруг фигуры закручиваются белые ленты с блёстками.',
    history:
      'Второй маскарадный выпуск сначала показали участникам Fang Club. Они могли заказать Клео с 14 июня, за два дня до общей продажи.',
    detail:
      'В профиль лучше всего видны каблуки в форме пирамид. Золотые акценты костюма повторяются в оформлении коробки.',
    url: 'https://creations.mattel.com/products/monster-high-haunt-couture-midnight-runway-cleo-de-nile-doll-hky82',
    sources: ['https://creations.mattel.com/pages/mh-drop-haunt-couture-midnight-runway'],
  },
  {
    id: 'HKY83',
    name: 'Spectra Vondergeist',
    line: 'Haunt Couture Midnight Runway',
    year: 2023,
    generation: 'G1',
    set: false,
    description:
      'Сиреневые локоны спускаются на чёрное сетчатое платье с пышными рукавами. На талии и плечах лежат серебристые цепочки.',
    history:
      'Спектра закрыла маскарад Midnight Runway. В ноябрьском выпуске дизайнеры соединили почти невесомую сетку с плотными кожаными вставками.',
    detail:
      'Эффект исчезновения заметен сразу в трёх местах. Полупрозрачными сделали руки, ноги и края фигурной маски.',
    url: 'https://creations.mattel.com/products/monster-high-midnight-runway-spectra-vondergeist-doll-hky83',
    sources: ['https://creations.mattel.com/pages/mh-drop-haunt-couture-midnight-runway'],
  },
  {
    id: 'HKN27',
    name: 'Draculaura',
    line: 'Reel Drama',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'Две низкие косички с розовыми прядями, жилет, юбка в складку и высокие ботинки на шнуровке. Рядом летучая мышь Count Fabulous.',
    history:
      'В 2022 году дизайнеры представили, как выглядели бы первые героини Monster High в чёрно-белом кино ужасов. Для каждой из четырёх кукол нарисовали собственную афишу.',
    detail:
      'В комплекте две версии постера Дракулауры. Миниатюрную можно повесить в кукольной комнате, а большую оставить себе.',
    url: 'https://creations.mattel.com/products/monster-high-reel-drama-draculaura-doll-hkn27',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HKN27&siteid=27'],
  },
  {
    id: 'HKN28',
    name: 'Clawdeen Wolf',
    line: 'Reel Drama',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'На чёрно-белых локонах Клодин остались фиолетовые блики. Наряд дополняют короткая меховая куртка и расклешённая юбка.',
    history:
      'В серии Reel Drama художники ограничили цветовую палитру. От фиолетовой юбки классической Клодин остался цветовой акцент в волосах.',
    detail:
      'Вместе с Клодин в кадр попала её кошка Crescent. У пары есть собственная афиша в стиле старого триллера.',
    url: 'https://creations.mattel.com/products/monster-high-reel-drama-clawdeen-wolf-doll-hkn28',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HKN28&siteid=27'],
  },
  {
    id: 'HKN29',
    name: 'Frankie Stein',
    line: 'Reel Drama',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'Платье в клетку и туфли с ремешками выдержаны в оттенках серого. Длинные волосы Фрэнки пересекают ярко-синие пряди.',
    history:
      'Фрэнки уже появлялась в монохромном образе на Comic-Con в 2010 году. Для Reel Drama к чёрно-белой палитре добавили синий и придумали киноафишу.',
    detail:
      'С Фрэнки идёт её маленький пёс. Афишу вымышленного фильма о Фрэнки напечатали в двух размерах.',
    url: 'https://creations.mattel.com/products/monster-high-reel-drama-frankie-stein-doll-hkn29',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HKN29&siteid=27'],
  },
  {
    id: 'HKN30',
    name: 'Lagoona Blue',
    line: 'Reel Drama',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'Спортивные шорты, сетчатые колготки и топ с чешуйчатым узором. На общем сером фоне выделяются пряди цвета морской волны.',
    history:
      'Для серии о старом кино дизайнеры сохранили узнаваемый спортивный силуэт Лагуны. Вместе с ней в четвёрку Reel Drama вошли Дракулаура, Клодин и Фрэнки.',
    detail:
      'В этой версии с Лагуной осталась пиранья Нептуна. В Haunt Couture дизайнеры положили в сумку-аквариум совсем других рыбок.',
    url: 'https://creations.mattel.com/products/monster-high-reel-drama-lagoona-blue-doll-hkn30',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HKN30&siteid=27'],
  },
  {
    id: 'HKY89',
    name: 'Rochelle Goyle',
    line: 'Fang Vote',
    year: 2024,
    generation: 'G1',
    set: false,
    description: 'Пастельные оборки соседствуют с ажурным корсетом, похожим на кованую решётку.',
    history:
      'Рошель победила в первом Fang Vote в 2022 году. Поклонники выбрали причёску, макияж и аксессуары. Заказы принимали в апреле 2023 года, а сама кукла вышла в 2024-м.',
    detail:
      'Для каблуков дизайнеры позаимствовали рисунок витражей. Это ещё одна архитектурная деталь в костюме горгульи.',
    url: 'https://creations.mattel.com/products/monster-high-fang-vote-rochelle-goyle-doll-hky89',
    sources: [
      'https://creations.mattel.com/pages/monster-high-fang-vote',
      'https://service.mattel.com/us/productDetail.aspx?prodno=HKY89&siteid=27',
    ],
  },
  {
    id: 'HXJ07',
    name: 'Jinafire Long',
    line: 'Fang Vote',
    year: 2024,
    generation: 'G1',
    set: false,
    description:
      'Платье с длинным шлейфом и сложный головной убор создают впечатление, будто Джинафаер поднимается из морских волн.',
    history:
      'В год Дракона участники Fang Club голосовали за детали нового выпуска вплоть до маникюра и подставки. Mattel принимала заказы на изготовление куклы с 9 по 23 февраля 2024 года.',
    detail:
      'На иллюстрации для коробки видно, как разворачивается шлейф во всю длину. Золотой узор на упаковке можно ощутить пальцами.',
    url: 'https://creations.mattel.com/products/monster-high-2024-fang-vote-jinafire-long-doll-hxj07',
  },
  {
    id: 'HNF96',
    name: 'Skelita Calaveras',
    line: 'Howliday',
    year: 2023,
    generation: 'G1',
    set: false,
    description: 'Тёмные волосы с бирюзовыми прядями, венец из бархатцев и розовый тюль по краю платья.',
    history:
      'Специальный выпуск Howliday посвятили мексиканскому Дню мёртвых. В макияже Скелиты художники повторили роспись традиционных сахарных черепов.',
    detail:
      'Между узорами кружева на ткани можно найти бабочек-монархов и крошечные черепа. Бархатцы с головного убора повторяются на босоножках.',
    url: 'https://creations.mattel.com/products/monster-high-howliday-dia-de-muertos-skelita-calaveras-doll-hnf96',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HNF96&siteid=27'],
  },
  {
    id: 'HKX67',
    name: 'Draculaura',
    line: 'Howliday',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'Над коротким атласным платьем с рисунком паутины спускается длинная прозрачная накидка со снежинками.',
    history:
      'Для первого зимнего выпуска Howliday Дракулауру собрали на бал. Короткий передний край наряда открывает блестящие сапоги, а со спины накидка выглядит как шлейф платья.',
    detail:
      'Полосатые перчатки напоминают рождественские леденцы, а серьги похожи на ёлочные украшения.',
    url: 'https://creations.mattel.com/products/monster-high-howliday-winter-edition-draculaura-doll-hkx67',
  },
  {
    id: 'HNF97',
    name: 'Clawdeen Wolf',
    line: 'Howliday',
    year: 2023,
    generation: 'G1',
    set: false,
    description:
      'Лавандовое платье с золотыми полумесяцами и паутиной дополняет широкий палантин из искусственного меха.',
    history:
      'Темой второй зимней куклы Howliday стала луна в ночь зимнего солнцестояния. Годом раньше серию открыла Дракулаура в накидке со снежинками.',
    detail: 'Лунный узор можно проследить от ткани платья до золотистого венца на волосах.',
    url: 'https://creations.mattel.com/products/monster-high-howliday-winter-edition-clawdeen-wolf-doll-hnf97',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HNF97&siteid=27'],
  },
  {
    id: 'HKY85',
    name: 'Cleo de Nile и Deuce Gorgon',
    line: 'Howliday',
    year: 2023,
    generation: 'G1',
    set: true,
    description:
      'У Клео короткое платье со змейками в форме сердец. У Дьюса пиджак с переплетёнными змеями и брюки с узором из чешуек.',
    history:
      'В феврале 2023 года Mattel выпустила пару к Дню влюблённых. Дизайнеры придумали подарки, которыми куклы могли бы обменяться на свидании.',
    detail: 'В наборе есть миниатюрные валентинки и воздушный шар в виде сердца, затянутого паутиной.',
    url: 'https://creations.mattel.com/products/monster-high-cleo-and-deuce-howliday-love-edition-2-pack-hky85',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HKY85&siteid=27'],
  },
  {
    id: 'HRP83',
    name: 'Draculaura и Clawd Wolf',
    line: 'Howliday',
    year: 2024,
    generation: 'G1',
    set: true,
    description:
      'Дракулаура взяла на прогулку сумочку-сердечко и зонтик от солнца. Клод выбрал сетчатую футболку и расклешённые вельветовые брюки.',
    history:
      'В 2024 году в серии Love Edition отметили сразу два праздника. На День влюблённых приходится и день рождения Дракулауры.',
    detail:
      'У Клода в руках коробка с розами. Цветочный узор повторяется на готическом платье Дракулауры.',
    url: 'https://creations.mattel.com/products/monster-high-draculaura-and-clawd-wolf-howliday-love-2-pack-hrp83',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HRP83&siteid=27'],
  },
  {
    id: 'HRP84',
    name: 'Ghoulia Yelps',
    line: 'Boo-riginal Creeproduction',
    year: 2024,
    generation: 'G1',
    set: false,
    description:
      'Синие волосы двух оттенков, очки с приподнятыми уголками и высокие кеды. Под укороченной майкой видна полосатая футболка.',
    history:
      'В 2024 году для Гулии вернули оформление первой волны. Команда Mattel добавила в рисунок коробки несколько новых пасхалок и оставила их поиск коллекционерам.',
    detail:
      'В комплекте с Гулией идут дневник и сова Sir Hoots A Lot. У куклы одиннадцать точек артикуляции.',
    url: 'https://creations.mattel.com/products/monster-high-boo-riginal-creeproduction-g1-ghoulia-yelps-doll-hrp84',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HRP84&siteid=27'],
  },
  {
    id: 'HGC30',
    name: 'Clawdeen Wolf',
    line: 'Boo-riginal Creeproduction',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'У короткой куртки Клодин пушистый воротник. Под ней виден топ со звериным принтом, а пояс юбки украшен заклёпками.',
    history:
      'В 2022 году Клодин вышла и в первоначальном школьном образе, и в подиумной версии Haunt Couture. Их удобно сравнивать по куртке, которая в подиумной версии превратилась в сумочку.',
    detail:
      'Костюм собран из пяти частей. С Клодин вернулись её кошка Crescent, дневник и расчёска в форме черепа.',
    url: 'https://creations.mattel.com/products/monster-high-clawdeen-wolf-reproduction-doll-hgc30',
  },
  {
    id: 'HMX25',
    name: 'Ghouluxe Ghoulia Yelps',
    line: 'Fang Club',
    year: 2023,
    generation: 'G1',
    set: false,
    description:
      'Прозрачные рукава-фонарики, блестящий комбинезон и высокие сапоги. Сквозь корсет видны детали костюма.',
    history:
      '31 марта 2023 года в серии для участников Fang Club вышла Гулия. Для Ghouluxe дизайнеры превратили анатомические рисунки в детали кроя и даже в застёжку.',
    detail:
      'Спереди корсет повторяет рёбра, а сзади застёгивается вдоль позвоночника. На водолазке и сапогах совпадает узор из извилин.',
    url: 'https://creations.mattel.com/products/monster-high-2023-membership-doll-ghoulia-hmx25',
  },
  {
    id: 'HLP90',
    name: 'Draculaura',
    line: 'Freak du Chic',
    year: 2023,
    generation: 'G1',
    set: false,
    description:
      'У воздушной гимнастки крылья в ромбик, полосатые оборки и розовая шапочка с ушами летучей мыши.',
    history:
      'На Comic-Con в Сан-Диего в 2023 году Дракулаура впервые присоединилась к цирковой серии Freak du Chic. Даже коробка рассчитана на то, что куклу будут показывать вверх ногами.',
    detail:
      'У каблуков есть маленькие лапки, которыми можно зацепиться за трапецию. Count Fabulous выступает в костюме клоуна.',
    url: 'https://creations.mattel.com/products/monster-high-freak-du-chic-draculaura-figure-hlp90',
  },
  {
    id: 'HRP94',
    name: 'Lenore Loomington',
    line: 'Designer Series',
    year: 2024,
    generation: 'G1',
    set: false,
    designer: 'Ребекка Шипман',
    description:
      'У хранительницы тайного сада синее викторианское платье с рукавами-колоколами, фонарь и маленький спутник-паук.',
    history:
      'Ленор открыла Designer Series, для которой штатные дизайнеры Mattel придумывают собственных героинь. Ребекка Шипман создала образ садового призрака и написала для упаковки стихотворение.',
    detail: 'Полупрозрачные ботильоны выглядят как завитки тумана. По ним вверх тянутся садовые лианы.',
    url: 'https://creations.mattel.com/products/monster-high-designer-series-lenore-loomington-hrp94',
  },
  {
    id: 'HHR59',
    name: 'Voltageous Frankie Stein',
    line: 'Power Ghouls',
    year: 2022,
    generation: 'G1',
    set: false,
    description:
      'Серебристый комбинезон, куртка с металлическим блеском и сапоги. Даже коробка выдержана в чёрно-белой гамме.',
    history:
      'В 2010 году на Comic-Con в Сан-Диего показали монохромную Фрэнки. Через двенадцать лет на том же фестивале у неё появилось супергеройское альтер эго Voltageous.',
    detail: 'В комплекте лежит маленький выпуск комикса Power Ghouls, посвящённый самой Voltageous.',
    url: 'https://creations.mattel.com/products/monster-high-voltageous-frankie-stein-reproduction-doll-hhr59',
  },
  {
    id: 'HXH79',
    name: 'Frankie Stein',
    line: 'Monster Fest',
    year: 2024,
    generation: 'G3',
    set: false,
    description:
      'На серебристых брюках асимметричная бахрома, а над сетчатым топом видны серьги в форме электрических проводов.',
    history:
      'Для фестивальной серии 2024 года каждой участнице придумали свой вариант привычного цветочного венка. У Фрэнки место лепестков заняли молнии.',
    detail:
      'На ботинках сверкают грани диско-шара. Отдельно к Фрэнки положили камеру моментальной печати, входной билет и браслеты.',
    url: 'https://shop.mattel.com/en-ca/products/monster-high-monster-fest-frankie-stein-doll-hxh79-en-ca',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HXH79&siteid=27'],
  },
  {
    id: 'HXH80',
    name: 'Clawdeen Wolf',
    line: 'Monster Fest',
    year: 2024,
    generation: 'G3',
    set: false,
    description:
      'На топе и юбке Клодин сияют созвездия. К костюму подобрали золотистый пояс, кристаллы и меховую отделку.',
    history:
      'Для похода Клодин на музыкальный фестиваль художники развили тему ночного неба. Лунные кристаллы появились в головном уборе, а россыпь звёзд перешла на ткань.',
    detail:
      'Тема добралась даже до фестивального меню. У Клодин с собой лунные начос и молочный коктейль.',
    url: 'https://shop.mattel.com/en-ca/products/monster-high-monster-fest-clawdeen-wolf-doll-hxh80-en-ca',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HXH80&siteid=27'],
  },
  {
    id: 'HXH81',
    name: 'Cleo de Nile',
    line: 'Monster Fest',
    year: 2024,
    generation: 'G3',
    set: false,
    description:
      'Золотая бахрома на топе, яркие брюки и поясная сумка. В синих волосах Клео виднеются змеи и цветок лотоса.',
    history:
      'В фестивальном выпуске дизайнеры сохранили египетские мотивы Клео даже в повседневных мелочах. На концерт она взяла очки с тонированными стёклами, камеру и плакат.',
    detail:
      'По бокам от короны висят серьги-скарабеи. А перекус на шпажке сложен из крошечных пирамидок.',
    url: 'https://shop.mattel.com/en-ca/products/monster-high-monster-fest-cleo-de-nile-doll-hxh81-en-ca',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HXH81&siteid=27'],
  },
  {
    id: 'HXH82',
    name: 'Lagoona Blue',
    line: 'Monster Fest',
    year: 2024,
    generation: 'G3',
    set: false,
    description:
      'В волосах Лагуны закреплён гребень с ракушкой. Блестящая юбка, прозрачные чулки и нити жемчуга дополняют купальник.',
    history:
      'Идею для концертного наряда Лагуны подсказал коралловый риф. Для Monster Fest морские мотивы перенесли и на аксессуары, вплоть до стаканчика со щупальцами.',
    detail:
      'Каблуки похожи на воздушные пузырьки. Среди фестивальных сувениров можно найти билет, браслеты и кукольный плакат.',
    url: 'https://shop.mattel.com/en-ca/products/monster-high-monster-fest-lagoona-blue-doll-hxh82-en-ca',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HXH82&siteid=27'],
  },
  {
    id: 'HXH83',
    name: 'Draculaura и фургон Fangtastic Rockin’ Food Truck',
    line: 'Monster Fest',
    year: 2024,
    generation: 'G3',
    set: true,
    description:
      'Дракулаура в розовом платье с цветочным венком выходит на сцену прямо из фургона с закусками.',
    history:
      'Для Monster Fest придумали площадку с двумя сценариями. Днём у фургона можно заказать еду, а вечером из боковой стенки выдвигается сцена с микрофоном и электрогитарой.',
    detail:
      'Стоит перевернуть обеденный стол, и получается диджейский пульт. За сценой есть отдельное место для хранения инструментов.',
    url: 'https://shop.mattel.com/en-ca/products/monster-high-fangtastic-food-truck-playset-hxh83-en-ca',
    sources: ['https://service.mattel.com/us/productDetail.aspx?prodno=HXH83&siteid=27'],
  },
  {
    id: 'GWF82',
    name: 'Beetlejuice и Lydia Deetz',
    line: 'Skullector',
    year: 2021,
    generation: 'Коллекционные',
    set: true,
    description:
      'У Битлджуса полосатый костюм с рваным шлейфом, у Лидии чёрное платье и широкополая шляпа.',
    history:
      'Для набора по комедии Тима Бёртона 1988 года знаменитый аттракцион Битлджуса превратили в миниатюрную шляпку-карусель.',
    detail:
      'Лидия прихватила фотоаппарат и «Справочник для недавно умерших». Книжка помещается у неё в ладони.',
    url: 'https://creations.mattel.com/products/beetlejuice-lydia-deetz-monster-high-collector-dolls-gwf82',
  },
  {
    id: 'GRW96',
    name: 'Greta Gremlin',
    line: 'Skullector',
    year: 2021,
    generation: 'Коллекционные',
    set: false,
    description: 'Грета в леопардовом платье, красном жакете и туфлях в тон длинным зелёным волосам.',
    history:
      'Прообраз куклы появился в фильме «Гремлины 2» в 1990 году. В набор попали ещё два героя фильма.',
    detail:
      'Гизмо можно поставить рядом с Гретой. Чтобы найти Полосатика, приглядись к сумочке в форме сердца.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-greta-gremlin-doll-grw96',
  },
  {
    id: 'HDW24',
    name: 'Dracula',
    line: 'Skullector',
    year: 2022,
    generation: 'Коллекционные',
    set: false,
    description:
      'Чёрный смокинг, плащ с красной подкладкой и подсвечник с ручкой для прогулок по замку.',
    history:
      'В основу образа легла экранизация «Дракулы» 1931 года. В наборе есть и сам граф в облике летучей мыши.',
    detail: 'У туфель открываются каблуки. В каждом спрятан миниатюрный спящий вампир.',
    url: 'https://creations.mattel.com/products/dracula-monster-high-skullector-doll-hdw24',
  },
  {
    id: 'HDW25',
    name: 'Frankenstein и Bride of Frankenstein',
    line: 'Skullector',
    year: 2022,
    generation: 'Коллекционные',
    set: true,
    description:
      'На чёрном костюме монстра мелькают молнии. Белая прядь в причёске Невесты повторяет их изгибы.',
    history:
      'Выпуск по фильму «Невеста Франкенштейна» объединил обоих героев. Крепления из лаборатории подсказали дизайнерам форму пояса на белом платье.',
    detail: 'В прозрачных голубых каблуках Невесты можно разглядеть лабораторные колбы и пробирки.',
    url: 'https://creations.mattel.com/products/frankenstein-bride-of-frankenstein-monster-high-skullector-doll-set-hdw25',
  },
  {
    id: 'HLP89',
    name: 'Elvira',
    line: 'Skullector',
    year: 2023,
    generation: 'Коллекционные',
    set: false,
    description: 'Высокий начёс, чёрное платье с длинным шлейфом и кинжал на поясе.',
    history:
      'Первый выпуск Эльвиры в серии Skullector посвятили её карьере ведущей фильмов ужасов. Для куклы воссоздали даже волшебное кольцо её тётушки.',
    detail: 'Паутинку с ткани платья художники повторили на шпильках и в рисунке глаз.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-elvira-doll-hlp89',
  },
  {
    id: 'HKY84',
    name: 'Chucky и Tiffany',
    line: 'Skullector',
    year: 2023,
    generation: 'Коллекционные',
    set: true,
    description:
      'На Чаки комбинезон Good Guys поверх полосатого свитера. Тиффани накинула чёрную куртку поверх платья с сердечками.',
    history:
      'Пару выпустили к 35-летию первого появления Чаки на экране. Для каждого лица скульпторы взяли за образец героя из фильма.',
    detail: 'В рыжих волосах Чаки прячется миниатюрный нож. У него есть и практическая роль заколки.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-chucky-and-tiffany-doll-2-pack-hky84',
  },
  {
    id: 'HND85',
    name: 'Annabelle',
    line: 'Skullector',
    year: 2023,
    generation: 'Коллекционные',
    set: false,
    description:
      'Рыжие косы с красными бантами и кремовое платье с розой на талии. По низу юбки идёт неровный край алого фатина.',
    history:
      'Поклонники попросили Mattel перенести в Skullector куклу из «Заклятия». К моменту выхода фигурки у Аннабель уже была собственная трилогия.',
    detail:
      'На прозрачных туфлях видны красные печати. На самой коробке оставили предупреждение не открывать её.',
    url: 'https://creations.mattel.com/products/annabelle-monster-high-skullector-doll-hnd85',
  },
  {
    id: 'HNF99',
    name: 'Jack Skellington и Sally',
    line: 'Skullector',
    year: 2023,
    generation: 'Коллекционные',
    set: true,
    description: 'Джек в полосатом фраке на целую голову выше Салли в лоскутном платье.',
    history:
      'В паре из «Кошмара перед Рождеством» сохранили разницу в росте. Высота Джека около 30,5 см, а Салли чуть меньше 27 см.',
    detail: 'У галстука Джека настоящие крылья летучей мыши. Сумочка Салли похожа на катушку ниток.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-the-nightmare-before-christmas-dolls-hnf99',
  },
  {
    id: 'HNV17',
    name: 'Electra Melody',
    line: 'Off-White',
    year: 2023,
    generation: 'Коллекционные',
    set: false,
    description:
      'Оранжево-чёрный ирокез поднимается над тёмными очками. Складки чёрного фатина напоминают волны.',
    history:
      'Для четырёх кукол команда Off-White сама отобрала образы из архивов модных показов. Открыла серию Электра, морское чудовище.',
    detail:
      'На перчатках можно разглядеть перепонки. Сумку Burrow 22 воспроизвели вместе с фирменными прорезями.',
    url: 'https://creations.mattel.com/products/off-white-co-monster-high-electra-melody-doll-hnv17',
  },
  {
    id: 'HNV20',
    name: 'Harmonie Ghoul',
    line: 'Off-White',
    year: 2023,
    generation: 'Коллекционные',
    set: false,
    description:
      'Чёрно-белый узор расходится волнами по платью со шлейфом. Под оборками прячутся алые сапоги до колен.',
    history: 'Второй образ совместной серии к десятилетию Off-White восходит к показу 2017 года.',
    detail:
      'На сапогах две разные надписи. В переводе они складываются в фразу «Не для ходьбы, только для танцев».',
    url: 'https://creations.mattel.com/products/off-white-c-o-monster-high-harmonie-ghoul-doll-hnv20',
  },
  {
    id: 'HNV19',
    name: 'Raven Rhapsody',
    line: 'Off-White',
    year: 2024,
    generation: 'Коллекционные',
    set: false,
    description:
      'У Рейвен кожистые крылья, короткое худи из цветных блоков и чёрная плиссированная юбка с неровным краем.',
    history:
      'Третью участницу коллаборации одели по мотивам весенне-летнего показа Off-White 2017 года.',
    detail:
      'На кепке с рожками написано «MONSTER». На снимке со спины видно, как крылья меняют цвет от мятного к чёрному.',
    url: 'https://creations.mattel.com/products/off-white-c-o-monster-high-raven-rhapsody-doll-hnv19',
  },
  {
    id: 'HNV18',
    name: 'Symphanee Midnight',
    line: 'Off-White',
    year: 2024,
    generation: 'Коллекционные',
    set: false,
    description: 'Чёрное бальное платье с пышной оборкой на плече, зелёные пряди и полупрозрачная кожа.',
    history:
      'Кукла завершила четвёрку Off-White. Для финала выбрали сочетание платья в пол и спортивной ветровки из осенней коллекции 2020 года.',
    detail:
      'У сумки Jitney 1.4 прозрачные зелёные стенки. Если посмотреть на неё сбоку, через них видна рука куклы.',
    url: 'https://creations.mattel.com/products/off-white-co-monster-high-symphanee-midnight-doll-hnv18',
  },
  {
    id: 'HTT20',
    name: 'Spectra Vondergeist',
    line: 'Boo-riginal Creeproduction',
    year: 2024,
    generation: 'G1',
    set: false,
    description:
      'Фиолетовые волосы с лиловыми прядями, чёрный топ на шнуровке и малиновая юбка с прозрачным верхним слоем.',
    history:
      'В этом переиздании вернулись классический образ Спектры первого поколения, её дневник и призрачный хорёк Rhuen.',
    detail:
      'На ботильонах висит по тяжёлому шару, как на кандалах. Чуть выше ноги Спектры становятся почти прозрачными.',
    url: 'https://creations.mattel.com/products/monster-high-boo-riginal-creeproduction-g1-spectra-vondergeist-doll-htt20',
  },
  {
    id: 'HRP93',
    name: 'Outta Fright Operetta',
    line: 'Fang Club',
    year: 2024,
    generation: 'G1',
    set: false,
    description: 'Рыжие волосы уложены высокой волной, а на плечо перекинута сумка в виде гитары.',
    history:
      'Первой клубной куклой 2024 года стала Оперетта. Для её выступления в катакомбах придумали костюм в духе рокабилли 1950-х годов.',
    detail:
      'На верхней юбке видны виниловые пластинки, а на туфлях клавиши пианино. В причёске сидит паук Memphis Longlegs.',
    url: 'https://creations.mattel.com/products/monster-high-outta-fright-operetta-doll-hrp93',
  },
  {
    id: 'HWV26',
    name: 'Creature from the Black Lagoon',
    line: 'Skullector',
    year: 2024,
    generation: 'Коллекционные',
    set: false,
    description:
      'Зелёные переливчатые чешуйки, жабры, плавники и перламутровая броня для подводного плавания.',
    history:
      'К 70-летию фильма «Тварь из Чёрной лагуны» скульпторы создали для куклы новое лицо. Для тела взяли уже существующую форму с чешуёй.',
    detail: 'Каблуки сапог напоминают гарпуны. Подставка выглядит как всплеск воды у самых ног.',
    url: 'https://creations.mattel.com/products/monster-high-creature-from-the-black-lagoon-doll-hwv26',
  },
  {
    id: 'HRP87',
    name: 'Morticia Addams и Wednesday Addams',
    line: 'Skullector',
    year: 2024,
    generation: 'Коллекционные',
    set: true,
    description:
      'У Мортиши длинное платье с прозрачными рукавами, а у Уэнсдэй короткое, с рукавами-фонариками и рисунком из крошечных черепов.',
    history:
      'Мать и дочь из этого набора созданы по мотивам анимационной «Семейки Аддамс». В том же году у Monster High появилась отдельная серия по игровому сериалу.',
    detail: 'На каблуках Уэнсдэй прячется Вещь. В руках у Мортиши роза, а на поясе висят ножницы.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-addams-family-doll-two-pack-hrp87',
  },
  {
    id: 'HRP95',
    name: 'Deadfast Ghoulia Yelps',
    line: 'Deadfast',
    year: 2024,
    generation: 'G1',
    set: false,
    description:
      'Гулия в маске и чёрном комбинезоне с яркими красными линиями. Волосы за её спиной рассыпаются синим гофре.',
    history:
      'В 2011 году Гулия пришла на Comic-Con в костюме любимого героя комиксов. Для возвращения Deadfast в 2024 году дизайнеры изобразили её на бегу.',
    detail:
      'Кроме комикса и миниатюрной фигурки героя, Гулия получила собственный пропуск на Comic-Con.',
    url: 'https://creations.mattel.com/products/monster-high-deadfast-ghoulia-yelps-doll-hrp95',
  },
  {
    id: 'HRL66',
    name: 'Frankie Stein',
    line: 'Stitched in Style',
    year: 2023,
    generation: 'G1',
    set: false,
    description:
      'Клетчатые оборки собраны на одном бедре. В просветах между ними заметны слои синего и чёрного фатина.',
    history:
      'Выпуск посвятили портновскому ремеслу. Дизайнеры вывели наружу строчки и швы, которые обычно прячутся с изнанки платья.',
    detail:
      'На голове у Фрэнки корона из иголок. Если рассмотреть шпильки крупным планом, на них можно увидеть лоскутный узор.',
    url: 'https://creations.mattel.com/products/monster-high-stitched-in-style-frankie-stein-doll-hrl66',
  },
  {
    id: 'HXJ00',
    name: 'Cleo de Nile',
    line: 'Howliday',
    year: 2024,
    generation: 'G1',
    set: false,
    description: 'Золотое атласное платье с плиссировкой из органзы и длинная шаль с бахромой.',
    history:
      'В зимней серии 2024 года дизайнеры превратили знакомые по нарядам Клео ленты мумии в золотистую обёртку праздничного подарка.',
    detail: 'На шали мерцают снежинки. Форму пояса подсказала змея, а на каблуках можно узнать Анубиса.',
    url: 'https://creations.mattel.com/products/monster-high-howliday-cleo-de-nile-doll-hxj00',
  },
  {
    id: 'HXJ03',
    name: 'Rave’N Dance Wednesday Addams',
    line: 'Wednesday',
    year: 2024,
    generation: 'Коллекционные',
    set: false,
    description: 'Чёрное платье с ярусами тонких оборок, ремень с пряжкой и аккуратно уложенные косы.',
    history:
      'Основой для куклы стала сцена танца Уэнсдэй на школьном балу Rave’N в сериале о семье Аддамс.',
    detail: 'Каблуки у туфель разные. Сосулька и йети отсылают к теме бала о климате и вымирании видов.',
    url: 'https://creations.mattel.com/products/monster-high-raven-wednesday-doll-hxj03',
  },
  {
    id: 'HXJ04',
    name: 'Wednesday Addams',
    line: 'Wednesday',
    year: 2024,
    generation: 'Коллекционные',
    set: false,
    description:
      'Чёрно-серая форма академии «Невермор», две косы и блестящий рюкзак. На плече устроился Вещь.',
    history:
      'Для Уэнсдэй и Энид воссоздали по половине комнаты в общежитии. Если поставить коробки рядом, две половины интерьера соединятся.',
    detail:
      'У ботинок на высокой платформе спрятаны отсылки к любимым вещам Уэнсдэй. На одном видна виолончель, на другом её скорпион Неро.',
    url: 'https://creations.mattel.com/products/monster-high-wednesday-addams-doll-hxj04',
  },
  {
    id: 'HXJ05',
    name: 'Enid Sinclair',
    line: 'Wednesday',
    year: 2024,
    generation: 'Коллекционные',
    set: false,
    description:
      'Розовый берет, полосатый свитер с сердцами и ярко-жёлтые кеды. На плече висит рюкзак с ушками.',
    history:
      'Соседке Уэнсдэй по общежитию досталась цветная половина комнаты. Оформление двух выпусков продолжает этот контраст за пределами экрана.',
    detail: 'Вместо обычных каблуков у кед две маленькие фигурки. Одна розовая, другая бирюзовая.',
    url: 'https://creations.mattel.com/products/monster-high-wednesday-enid-sinclair-doll-hxj05',
  },
  {
    id: 'HXH99',
    name: 'Skelita Calaveras',
    line: 'Howliday',
    year: 2024,
    generation: 'G1',
    set: false,
    description:
      'Скелита надела широкополую шляпу с перьями и тёмное платье с яркими ажурными оборками.',
    history:
      'В 2024 году основой праздничного наряда стали мексиканские гирлянды papel picado. Их вырезают из тонкой бумаги и развешивают ко Дню мёртвых.',
    detail: 'Форма шляпы отсылает к образу Катрины. А каблуки напоминают тающие свечи.',
    url: 'https://creations.mattel.com/products/monster-high-skelita-calaveras-dia-de-muertos-2024-doll-hxh99',
  },
  {
    id: 'HXJ02',
    name: 'Winifred Sanderson и Mary Sanderson и Sarah Sanderson',
    line: 'Skullector',
    year: 2024,
    generation: 'Коллекционные',
    set: true,
    description:
      'У каждой из трёх сестёр своя причёска и собственная палитра, от зелёного с золотом до огненно-рыжего и малинового.',
    history:
      'В набор по фильму «Фокус-покус» 1993 года вошли все три ведьмы Сандерсон. Высота каждой около 27 см.',
    detail:
      'На лифах платьев притаились золотые пауки. Даже по одним каблукам можно отличить пару каждой сестры.',
    url: 'https://creations.mattel.com/products/monster-high-disney-hocus-pocus-skullector-dolls-hxj02',
  },
  {
    id: 'HXJ01',
    name: 'Cleo de Nile и Nefera de Nile',
    line: 'Mummy Majesties',
    year: 2024,
    generation: 'G1',
    set: true,
    description: 'Сёстры в бирюзовых платьях, с длинной бахромой на плечах и золотыми украшениями.',
    history:
      'В Mummy Majesties Клео и Неферу впервые выпустили в одном наборе. Для каждой сделали сумочку в форме пирамиды.',
    detail:
      'Корону Клео украшает кобра. У Неферы на голове скарабей, зато кобр можно найти под каблуками.',
    url: 'https://creations.mattel.com/products/monster-high-mummy-majesties-doll-two-pack-hxj01',
  },
  {
    id: 'HYV95',
    name: 'Young-hee',
    line: 'Skullector',
    year: 2024,
    generation: 'Коллекционные',
    set: false,
    description:
      'Оранжевый сарафан поверх жёлтой блузки, высокие гольфы и короткие хвостики с сиреневыми резинками.',
    history:
      'За основу взяли куклу-робота из первой серии «Игры в кальмара». Как и у экранного прототипа, голова поворачивается на 360 градусов.',
    detail: 'На платье напечатаны лестницы. Сумочка-копилка открывается, и внутри неё спрятан приз.',
    url: 'https://creations.mattel.com/products/monster-high-squid-game-skullector-hyv95',
  },
  {
    id: 'HRP92',
    name: 'Witch Weaver',
    line: 'Harris Reed',
    year: 2024,
    generation: 'Коллекционные',
    set: false,
    designer: 'Харрис Рид',
    description:
      'Длинные рыжие волосы, полупрозрачная блузка в ромбик и чёрные брюки, сильно расклешённые от колен.',
    history:
      'Харрис Рид перенёс в мир Monster High один из своих любимых подиумных приёмов, огромный круглый головной убор. Здесь его сплели из сверкающей паутины.',
    detail: 'Вместе со шляпой и платформами высота куклы достигает 38 см.',
    url: 'https://creations.mattel.com/products/monster-high-witch-weaver-harris-reed-doll-hrp92',
  },
  {
    id: 'HYV93',
    name: 'Venus McFlytrap',
    line: 'Fang Club',
    year: 2025,
    generation: 'G1',
    set: false,
    description:
      'Зелёные и розовые пряди собраны в высокий хвост, а за спиной распускается ажурный веер из побегов.',
    history:
      'В клубном выпуске 2025 года Венера словно вырвалась из оранжереи. Выбивающиеся из туфель лианы проходят через весь костюм.',
    detail:
      'Дизайнеры сделали каблуки в форме миниатюрных теплиц. Мох на колготках имитирует узор из бархата.',
    url: 'https://creations.mattel.com/products/monster-high-venus-mcflytrap-doll-hyv93',
  },
  {
    id: 'HYV96',
    name: 'Betelgeuse и Lydia Deetz',
    line: 'Skullector',
    year: 2025,
    generation: 'Коллекционные',
    set: true,
    description:
      'У Лидии красная фата и многослойная юбка из фатина. Битлджус в бордовом костюме держит в руках сердце.',
    history:
      'Пара вернулась в Skullector спустя четыре года после первого набора. На этот раз отправной точкой стала свадьба из фильма «Битлджус Битлджус».',
    detail:
      'Свадебный букет Лидии одновременно служит сумочкой. Из-под фаты выглядывает короткая чёлка с острыми прядями.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-betelgeuse-and-lydia-hyv96',
  },
  {
    id: 'HXJ09',
    name: 'Corazon Marikit',
    line: 'Designer Series',
    year: 2025,
    generation: 'G1',
    set: false,
    description:
      'Золотые крылья с вышивкой, длинная красная бахрома и складной веер. Сумка повторяет очертания солнца.',
    history:
      'Вторую куклу Designer Series создали по мотивам филиппинских легенд о мананангал. По ночам верхняя половина тела этого существа отделяется и улетает.',
    detail:
      'Подставка позволяет поднять туловище над юбкой. Нижнюю часть можно раскачивать и поворачивать отдельно.',
    url: 'https://creations.mattel.com/products/monster-high-corazon-marikit-doll-hxj09',
  },
  {
    id: 'HYV91',
    name: 'Toralei Stripe',
    line: 'Boo-riginal Creeproduction',
    year: 2025,
    generation: 'G1',
    set: false,
    description:
      'Рыжее каре с тёмными полосами, полосатая блузка и короткая куртка из искусственной кожи.',
    history:
      'К началу апреля 2025 года в серию репродукций вернулась Торалей первого поколения. Вместе с ней переиздали сестёр-близнецов Мяулодию и Пурсефону.',
    detail: 'На капри видны следы когтей. У ног Торалей устроился её питомец Sweet Fangs.',
    url: 'https://creations.mattel.com/products/monster-high-boo-riginal-creeproduction-g1-toralei-doll-hyv91',
  },
  {
    id: 'HYV90',
    name: 'Operetta',
    line: 'Boo-riginal Creeproduction',
    year: 2025,
    generation: 'G1',
    set: false,
    description: 'Оперетта в коротких джинсах и куртке с пышными рукавами держит красную гитару.',
    history:
      'К первому апреля 2025 года поклонникам рокабилли вернули исходный наряд Оперетты. Годом раньше у её клубной версии гитара была стилизована под сумку.',
    detail:
      'Под пятками туфель изогнулись скрипичные ключи. Рядом с Опереттой можно поставить паука Мемфиса.',
    url: 'https://creations.mattel.com/products/monster-high-boo-riginal-creeproduction-g1-operetta-doll-hyv90',
  },
  {
    id: 'HYV88',
    name: 'Meowlody и Purrsephone',
    line: 'Boo-riginal Creeproduction',
    year: 2025,
    generation: 'G1',
    set: true,
    description:
      'Близнецы в красных мини-юбках и укороченных жилетах. На топах видны косые следы когтей.',
    history:
      'Для весеннего переиздания 2025 года сохранили парный формат. У каждой из сестёр есть своя расчёска и собственный дневник.',
    detail:
      'Сумочки сделаны в виде красных клубков пряжи. Пряди у лица окрашены зеркально относительно друг друга.',
    url: 'https://creations.mattel.com/products/monster-high-g1-meowlody-and-purrsephone-dolls-hyv88',
  },
  {
    id: 'HRP88',
    name: 'David',
    line: 'Skullector',
    year: 2025,
    generation: 'Коллекционные',
    set: false,
    description: 'Платиновый маллет, перчатки и длинное чёрное пальто с поднятым воротником.',
    history:
      'За основу взяли Дэвида, главаря банды вампиров из фильма «Пропащие ребята». Сумка куклы похожа на коробочку с лапшой. Если присмотреться, внутри можно разглядеть червей.',
    detail: 'Один каблук сделан в форме саксофона, второй в виде бутылки с вампирской кровью.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-lost-boys-hrp88',
  },
  {
    id: 'HYV94',
    name: 'M3GAN',
    line: 'Skullector',
    year: 2025,
    generation: 'Коллекционные',
    set: false,
    description:
      'Платье с узором печатной платы, сетчатые рукава и большой полосатый бант. На колготках напечатан код.',
    history:
      'Для героини фильма «М3ГАН» скульпторы создали два лица. Если снять внешнюю накладку, под ней обнаружится механизм андроида.',
    detail: 'К туфлям с ремешками подобрали крошечную сумочку в виде летучей мыши с розовыми глазами.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-m3gan-doll-hyv94',
  },
  {
    id: 'HYW02',
    name: 'Twyla',
    line: 'Sweet Screams',
    year: 2025,
    generation: 'G1',
    set: false,
    description: 'Мятные кудри, пышная фатиновая юбка и перевёрнутый рожок мороженого на голове.',
    history:
      'К фестивалю Comic-Con 2025 года Твайла вернула серию Sweet Screams. Дизайнеры представили, будто кукла целиком соткана из сахарных нитей.',
    detail:
      'У её питомца Дастина есть особенность, которую не передать на фотографии. Он пахнет сахарной ватой.',
    url: 'https://creations.mattel.com/products/monster-high-sweet-screams-twyla-doll-hyw02',
  },
  {
    id: 'JDR65',
    name: 'Cleo de Nile',
    line: 'Reel Drama',
    year: 2025,
    generation: 'G1',
    set: false,
    description:
      'Монохромный наряд Клео собран из полос разной ширины. На фоне чёрных волос сверкают золотые пряди.',
    history:
      'В 2025 году Клео присоединилась к четвёрке Reel Drama 2022 года. Как и у первых участниц серии, у неё появилась собственная киноафиша в двух масштабах.',
    detail:
      'Рядом с Клео можно поставить её змею Хиссетту. Ленты с костюма мумии продолжаются на обуви.',
    url: 'https://creations.mattel.com/products/monster-high-reel-drama-cleo-de-nile-doll-jdr65',
  },
  {
    id: 'HYV99',
    name: 'Elvira',
    line: 'Skullector',
    year: 2025,
    generation: 'Коллекционные',
    set: false,
    description:
      'Когда Эльвира поднимает руки, серебристая накидка расправляется в крылья летучей мыши.',
    history:
      'Наряд второго выпуска повторяет финальный выход героини в фильме «Эльвира, повелительница тьмы». На этот раз акцент сделали на сценическом плаще.',
    detail:
      'Цепочки на поясе сходятся у кинжала. За куклой можно развернуть картонную декорацию сцены из фильма.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-elvira-mistress-of-the-dark-doll-hyv99',
  },
  {
    id: 'JDR67',
    name: 'Emily',
    line: 'Skullector',
    year: 2025,
    generation: 'Коллекционные',
    set: false,
    description:
      'Голубая фата и многослойное платье из сетки с рисунком паутины. Под тканью видны рёбра.',
    history:
      'К двадцатилетию «Трупа невесты» для Эмили разработали новую форму тела. Скульпторы открыли часть грудной клетки, руку и ногу до костей.',
    detail:
      'Бабочки в причёске напоминают о финальном прощании Эмили. Из-под синих волос выглядывает её спутник Червячок.',
    url: 'https://creations.mattel.com/products/monster-high-tim-burtons-corpse-bride-doll-jdr67',
  },
  {
    id: 'JDR63',
    name: 'Skelita Calaveras',
    line: 'Howliday',
    year: 2025,
    generation: 'G1',
    set: false,
    description:
      'Над чёрным атласным платьем возвышается веер из разноцветных перьев. Вместе с ним рост Скелиты около 33 см.',
    history:
      'Для наряда ко Дню мёртвых 2025 года дизайнеры обратились к ацтекской мифологии. На головном уборе изобразили Кетцалькоатля, Пернатого змея.',
    detail: 'У самого основания венца среди бирюзовых и малиновых перьев можно рассмотреть голову змея.',
    url: 'https://creations.mattel.com/products/monster-high-skelita-calaveras-2025-dia-de-muertos-doll-jdr63',
  },
  {
    id: 'HYV97',
    name: 'Adelaide Wilson и Red',
    line: 'Skullector',
    year: 2025,
    generation: 'Коллекционные',
    set: true,
    description:
      'На Аделаиде светлый комбинезон с силуэтами кроликов. Её двойник Рэд одета в алое и держит золотые ножницы.',
    history:
      'В наборе по фильму Джордана Пила «Мы» два силуэта почти совпадают. Отличия видны в мелочах, от формы причёски до рисунка каблуков.',
    detail:
      'Серьги Аделаиды напоминают наручники, а серьги Рэд повторяют гирлянду из бумажных человечков.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-us-dolls-adelaide-and-red-2-pack-hyv97',
  },
  {
    id: 'JDR66',
    name: 'Clawdeen Wolf',
    line: 'House of Wolf',
    year: 2025,
    generation: 'G1',
    set: false,
    description:
      'Жаккардовое пальто с объёмным воротником, фиолетовое платье-пиджак и сапоги, слитые с брюками.',
    history:
      'По сюжету House of Wolf Клодин устраивает собственный показ на неделе моды в Скариже. Заключительный образ из своей коллекции она примеряет сама.',
    detail:
      'В подол пальто вставлен каркас. Края можно развести в стороны и оставить в таком положении.',
    url: 'https://creations.mattel.com/products/monster-high-clawdeen-wolf-house-of-wolf-doll-jdr66',
  },
  {
    id: 'JDR71',
    name: 'Bianca Barclay',
    line: 'Wednesday',
    year: 2025,
    generation: 'Коллекционные',
    set: false,
    description: 'Фиолетовый жакет в полоску, пояс с гербом академии и сумка-портфель.',
    history:
      'В серию по «Уэнсдэй» Бьянка пришла в форме «Невермора». О происхождении героини напоминают серьги-ракушки и амулет сирены.',
    detail: 'Даже у пары чёрных ботинок есть морская деталь. Один каблук выглядит как бирюзовая волна.',
    url: 'https://creations.mattel.com/products/monster-high-x-wednesday-bianca-barclay-doll-jdr71',
  },
  {
    id: 'JDR69',
    name: 'Xenomorph',
    line: 'Skullector',
    year: 2025,
    generation: 'Коллекционные',
    set: false,
    description:
      'Из-под полупрозрачной юбки с переливчатым рисунком виден чёрный комбинезон. Длинный хвост можно согнуть.',
    history:
      'Выпуск приурочили к выходу сериала «Чужой: Земля». Для скульптуры головы и тела художники взяли за образец ксеноморфа из оригинальной киносерии.',
    detail: 'На туфлях притаились лицехваты. Их лапы обвивают лодыжки, а хвосты уходят под пятки.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-alien-doll-jdr69',
  },
  {
    id: 'JDR70',
    name: 'Edward Scissorhands',
    line: 'Skullector',
    year: 2025,
    generation: 'Коллекционные',
    set: false,
    description: 'Чёрные ремни с пряжками, прозрачная юбка и два веера лезвий вместо пальцев.',
    history:
      'К 35-летию фильма «Эдвард Руки-ножницы» дизайнеры сохранили взъерошенную причёску героя Тима Бёртона и добавили к костюму высокие сапоги.',
    detail:
      'Над лбом на ободке закреплено маленькое механическое сердце. У сапог два разных фигурных каблука.',
    url: 'https://creations.mattel.com/products/monster-high-edward-scissorhands-doll-jdr70',
  },
  {
    id: 'JHK54',
    name: 'Scarah Screams',
    line: 'Fang Club',
    year: 2026,
    generation: 'G1',
    set: false,
    description:
      'Изумрудное мини-платье с вышивкой и прозрачными рукавами-колоколами скрыто под длинной вуалью.',
    history:
      'В образе банши для Fang Club объединили силуэты 1960-х и кельтские орнаменты. На ткани вуали виден ирландский лес.',
    detail:
      'Одну и ту же пару обуви можно носить двумя способами. Туфли на каблуках превращаются в балетки.',
    url: 'https://creations.mattel.com/products/monster-high-scarah-screams-doll-jhk54',
  },
  {
    id: 'JKM44',
    name: 'Abbey Bominable',
    line: 'Fang Vote',
    year: 2026,
    generation: 'G1',
    set: false,
    description: 'У Эбби высокая меховая шапка, широкий воротник и длинное пальто с синим орнаментом.',
    history:
      'Фанаты участвовали в разработке версии 2026 года. Члены Fang Club выбрали в том числе маникюр, обувь и подставку, а саму куклу производили под заказ.',
    detail:
      'Прозрачное основание подставки выглядит как застывшая вода. С таким же ледяным эффектом сделаны платформы сапог.',
    url: 'https://creations.mattel.com/products/monster-high-2026-fang-vote-abbey-bominable-doll-jkm44',
  },
  {
    id: 'JLK99',
    name: 'Morticia Addams',
    line: 'Wednesday',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description:
      'Чёрные волосы спускаются на длинное платье с расширенными рукавами. Через высокий разрез виден алый атлас.',
    history:
      'Для отдельного выпуска Мортиши выбрали наряд из второго сезона «Уэнсдэй». От версии из парного набора по мультфильму он отличается сборками и контрастной подкладкой.',
    detail: 'У чёрных туфель цветные каблуки, один красный в форме сердца, другой зелёный с листьями.',
    url: 'https://creations.mattel.com/products/wednesday-morticia-addams-skullector-doll-jlk99',
  },
  {
    id: 'JHK65',
    name: 'Coraline',
    line: 'Skullector',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description:
      'Синие волосы, жёлтый дождевик и высокие сапоги на пуговицах. Рядом с Коралиной чёрный кот.',
    history:
      'Куклу создали вместе со студией LAIKA по мотивам кукольного мультфильма «Коралина в Стране Кошмаров». Под плащом есть второй наряд, красное платье.',
    detail:
      'У самой Коралины обычные глаза. Пуговицы вместо глаз достались её маленькой тряпичной копии.',
    url: 'https://creations.mattel.com/products/monster-high-coraline-collectible-doll-jhk65',
  },
  {
    id: 'JHK56',
    name: 'Skeletor',
    line: 'Skullector',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description:
      'Фиолетовый капюшон и полупрозрачный плащ поверх синих металлических доспехов. На руках наручи.',
    history:
      'Противника Хи-Мена из «Властелинов вселенной» перенесли в Skullector с его знаменитым посохом. В костюме виниловые вставки соединили с сеткой ультразвуковой сваркой.',
    detail:
      'На посохе видна баранья голова с крупными рогами. Вокруг одной из ног обвилась ярко-зелёная змея.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-skeletor-doll-jhk56',
  },
  {
    id: 'JHK55',
    name: 'River Styxx',
    line: 'Skullector',
    year: 2026,
    generation: 'G1',
    set: false,
    description:
      'Ривер в ажурной мантии с капюшоном и фатиновой юбке. Сквозь полупрозрачную фиолетовую кожу видны кости.',
    history:
      'Для нового образа дочери Жнеца вспомнили о плате за переправу в загробный мир. Монеты украсили подвеску, серьги и ободок.',
    detail: 'Коса перевязана бантиком, а маленькие песочные часы в комплекте действительно работают.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-river-styxx-doll-jhk55',
  },
  {
    id: 'JMG88',
    name: 'Shorty',
    line: 'Skullector',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description: 'Жёлтый комбинезон с пышными рукавами, кислотно-зелёные хвостики и серьги-вишенки.',
    history:
      'Прообраз куклы Шорти появился в комедии ужасов «Клоуны-убийцы из космоса» 1988 года. В набор вошли боксёрские перчатки и стаканчик с розовой сладкой ватой.',
    detail:
      'Если развернуть куклу боком, видно, что под каждой туфлей сидит собачка из воздушного шарика.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-killer-klowns-doll-jmg88',
  },
  {
    id: 'JKM54',
    name: 'Gozer',
    line: 'Skullector',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description: 'У Гозер красные глаза и белый кружевной комбинезон с рельефным узором из пузырьков.',
    history:
      'В День охотников за привидениями Mattel выпустила героиню фильма 1984 года в том обличье, в котором она появилась на крыше небоскрёба.',
    detail:
      'Фиолетовые молнии крепятся к запястьям и снимаются. На каблуках нашлось место храму Гозер и Зефирному человеку.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-ghostbusters-gozer-doll-jkm54',
  },
  {
    id: 'JKM43',
    name: 'Lagoona Blue',
    line: 'Ghouls Rule',
    year: 2026,
    generation: 'G1',
    set: false,
    description: 'Рукава-плавники, переливчатые ботфорты и чёрная полумаска с жемчужиной над лбом.',
    history:
      'Для Comic-Con 2026 года Лагуну добавили в линейку Ghouls Rule. По сюжету она возглавляет комитет школьного праздника и устраивает маскарад в аквариуме.',
    detail:
      'Ободок и пояс собраны из скелетов угрей. От основания подставки к ногам тянутся щупальца кракена.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-ghouls-rule-lagoona-blue-doll-jkm43',
  },
  {
    id: 'JMG90',
    name: 'Draculaura',
    line: 'Halloween Edition',
    year: 2026,
    generation: 'G1',
    set: false,
    description:
      'Викторианский воротник, вуаль и жаккардовая юбка, которая расходится в стороны, словно крылья.',
    history:
      'Для хэллоуинского выпуска 2026 года сделали двойную юбку. Из-под жёсткого верхнего слоя видна короткая юбка с блестящим принтом и кружевом.',
    detail:
      'Розовые ленты на высоких сапогах атласные. В основании каблуков спрятаны силуэты домов с привидениями.',
    url: 'https://creations.mattel.com/products/monster-high-draculaura-halloween-edition-doll-jmg90',
  },
  {
    id: 'JKM52',
    name: 'Krampus',
    line: 'Skullector',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description:
      'Из мехового капюшона вырастают тёмные рога. По краям красного пальто свисают длинные цепи.',
    history:
      'Кукла основана на образе Крампуса из одноимённого фильма 2015 года. Проклятый колокольчик из фильма превратили в сумку.',
    detail: 'Подол скрывает чёрные сапоги в форме раздвоенных копыт. Даже длинный язык можно снять.',
    url: 'https://creations.mattel.com/products/monster-high-skullector-krampus-doll-jkm52',
  },
  {
    id: 'JKM56',
    name: 'Oogie Boogie',
    line: 'Skullector',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description:
      'Неоновое платье прошито крупными чёрными стежками, а острые рукава повторяют форму рук Уги-Буги.',
    history:
      'Для второго выпуска по «Кошмару перед Рождеством» выбрали зелёный оттенок мешковины из сцены в подземном логове.',
    detail:
      'Юбка раскрывается. Внутри видна подкладка с яркими насекомыми, а снаружи жуков можно переставлять.',
    url: 'https://creations.mattel.com/products/monster-high-the-nightmare-before-christmas-oogie-boogie-doll-jkm56',
  },
  {
    id: 'JKM51',
    name: 'The Mummy',
    line: 'Universal Monsters',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description:
      'Пепельные волосы, золотые глаза и тонкое платье из множества слоёв полупрозрачной ткани.',
    history:
      'Мумия вошла в тройку Universal Monsters по мотивам фильмов ужасов 1930-х годов. Рисунок повязок на платье повторяется на обуви.',
    detail:
      'Сумочку и каблуки сделали в форме саркофага. На пальце можно разглядеть кольцо со скарабеем.',
    url: 'https://creations.mattel.com/products/monster-high-x-universal-monsters-the-mummy-doll-jkm51',
  },
  {
    id: 'JKM49',
    name: 'Frankenstein',
    line: 'Universal Monsters',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description: 'Зелёная кожа, короткая куртка с острыми плечами и тяжёлые ботинки на платформе.',
    history:
      'Для серии Universal Monsters образ чудовища из фильма 1930-х годов перенесли в брючный костюм. Контрастные швы и молнии подчёркивают линии рукавов.',
    detail:
      'Самая маленькая отсылка к финалу фильма висит на руке. Это зелёная сумочка в форме мельницы.',
    url: 'https://creations.mattel.com/products/monster-high-x-universal-monsters-frankenstein-doll-jkm49',
  },
  {
    id: 'JKM50',
    name: 'Dracula',
    line: 'Universal Monsters',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description: 'Высокий воротник, красная строчка и короткий жакет с прикреплённой к нему накидкой.',
    history:
      'В версии Universal Monsters от костюма графа из классического фильма сохранили медальон. Гроб, который в выпуске 2022 года прятался в обуви, превратился в сумочку.',
    detail: 'Каблуки сделаны в форме летучих мышей, а красные серьги напоминают капли крови.',
    url: 'https://creations.mattel.com/products/monster-high-x-universal-monsters-dracula-doll-jkm50',
  },
  {
    id: 'JDR68',
    name: 'Michael Myers',
    line: 'Skullector',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description: 'Тёмно-синий комбинезон с брызгами красных блёсток и оранжевая сумка в виде тыквы.',
    history:
      'За основу взяли сцену в больнице из фильма «Хэллоуин 2» 1981 года. Сумку сделали по мотивам киноафиши.',
    detail: 'В одном ботинке спрятана видеокассета, в другом футляр. Их можно вынуть и сложить вместе.',
    url: 'https://creations.mattel.com/products/monster-high-michael-myers-doll-jdr68',
  },
  {
    id: 'JNJ91',
    name: 'Wednesday Addams',
    line: 'Wednesday',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description: 'Чёрное платье-рубашка с белым воротником и маленькая сумочка в виде самой Уэнсдэй.',
    history:
      'Выпуск воссоздаёт повседневный костюм из второго сезона сериала. На плече Уэнсдэй сидит Вещь с кольцом в форме шахматного коня.',
    detail:
      'Вместо виолончели и скорпиона из выпуска 2024 года на обуви теперь надгробие Розалин Ротвуд и пишущая машинка.',
    url: 'https://creations.mattel.com/products/monster-high-wednesday-addams-doll-jnj91',
  },
  {
    id: 'JNJ92',
    name: 'Agnes DeMille',
    line: 'Wednesday',
    year: 2026,
    generation: 'Коллекционные',
    set: false,
    description:
      'Огненно-рыжие косы, фиолетовая форма академии и тёмные колготки с рисунком из крошечных черепов.',
    history:
      'Костюм Агнес взяли из второго сезона «Уэнсдэй». Помощнице в расследованиях дали ручку и сумку в виде записной книжки.',
    detail: 'На одном каблуке виден глаз, на другом маска из эпизода о дне розыгрышей.',
    url: 'https://creations.mattel.com/products/monster-high-wednesday-series-agnes-demille-doll-jnj92',
  },
  {
    id: 'JLL00',
    name: 'Buffy и Angel',
    line: 'Skullector',
    year: 2026,
    generation: 'Коллекционные',
    set: true,
    description:
      'Баффи в красных брюках и короткой куртке, Ангел в длинном плаще поверх рубашки с кельтским узором.',
    history:
      'Для набора по сериалу «Баффи, истребительница вампиров» выбрали костюмы в духе 1990-х. На шее Ангела висит меч, напоминающий об одной из их схваток.',
    detail:
      'Сумка Баффи выглядит как справочник истребительницы. К деревянному колу и арбалету добавили крошечное оружие на каблуках.',
    url: 'https://creations.mattel.com/products/monster-high-buffy-and-angel-doll-2-pack-jll00',
  },
  {
    id: 'JKM45',
    name: 'Clawdeen Wolf',
    line: 'Dawn of the Dance',
    year: 2026,
    generation: 'G1',
    set: false,
    description: 'Лаймовое каре сочетается с колготками в сетку и зелёным поясом на фиолетовом платье.',
    history:
      'В переиздании Dawn of the Dance для Клодин вернули короткую стрижку. К приглашению на танцы приложили два миниатюрных снимка.',
    detail: 'На ткани платья виден узор из чешуек. Воротник и застёжку подчёркивают детали молнии.',
    url: 'https://creations.mattel.com/products/monster-high-dawn-of-the-dance-clawdeen-wolf-reproduction-doll-jkm45',
  },
  {
    id: 'JKM47',
    name: 'Cleo de Nile',
    line: 'Dawn of the Dance',
    year: 2026,
    generation: 'G1',
    set: false,
    description: 'Бирюзовое платье со спущенным плечом, золотые полосы и блестящее чёрное каре.',
    history:
      'В танцевальном выпуске дизайнеры довели асимметрию костюма Клео до аксессуаров. У неё одна перчатка и всего один чулок с рисунком из лент.',
    detail:
      'В руке у Клео мерцающая сумочка-пирамида. Цепочки на каблуках заканчиваются маленькими подвесками.',
    url: 'https://creations.mattel.com/products/monster-high-dawn-of-the-dance-cleo-de-nile-reproduction-doll-jkm47',
  },
  {
    id: 'JMG89',
    name: 'Draculaura',
    line: 'Dawn of the Dance',
    year: 2026,
    generation: 'G1',
    set: false,
    description: 'Полосатое розовое платье с оборками, белая шляпка и длинные серьги.',
    history:
      'Для переиздания вернули образ с танцевальной вечеринки. Длинная лента на плечах Дракулауры собрана в большой бант за спиной.',
    detail: 'Розовые каблуки образуют контуры сердец. Лучше всего их видно, если поставить куклу боком.',
    url: 'https://creations.mattel.com/products/monster-high-dawn-of-the-dance-draculaura-reproduction-doll-jmg89',
  },
  {
    id: 'JKM46',
    name: 'Frankie Stein',
    line: 'Dawn of the Dance',
    year: 2026,
    generation: 'G1',
    set: false,
    description:
      'Чёрно-белые полоски на мини-платье ломаются зигзагами. Ярко-розовое болеро подобрано в тон колготкам.',
    history:
      'В версии для танцевального вечера клетку из повседневного наряда Фрэнки заменили рисунком молний. Эту же форму повторяют длинные серьги.',
    detail: 'Туфли изначально задуманы разными. У одной подошва и каблук чёрные, у другой розовые.',
    url: 'https://creations.mattel.com/products/monster-high-dawn-of-the-dance-frankie-stein-reproduction-doll-jkm46',
  },
  {
    id: 'JKM48',
    name: 'Lagoona Blue',
    line: 'Dawn of the Dance',
    year: 2026,
    generation: 'G1',
    set: false,
    description: 'Голубое платье с розовым прозрачным шлейфом, сетчатая накидка и украшения под жемчуг.',
    history:
      'Для возвращения Dawn of the Dance воспроизвели скульптурную укладку Лагуны. Над лбом пряди поднимаются плавником и закручиваются в завитки.',
    detail:
      'На руке браслет в форме водорослей. В прозрачных каблуках розовый цвет переходит в голубой.',
    url: 'https://creations.mattel.com/products/monster-high-dawn-of-the-dance-lagoona-blue-reproduction-doll-jkm48',
  },
  {
    id: 'JDR77',
    name: 'Catty Noir',
    line: 'Fang Vote',
    year: 2025,
    generation: 'G1',
    set: false,
    description:
      'На чёрном фоне выделяются ярко-розовые волосы, объёмные рукава и высокие сапоги на прозрачных платформах.',
    history:
      'Во время Fang Vote 2025 поклонники составили сценический образ Кэтти из разных вариантов. Причёску взяли из Popstar Purrformer, а макияж из Star Power.',
    detail:
      'Голосовали даже за оформление упаковки. Победили звёздное небо и рисунок трещин, расходящихся паутиной.',
    url: 'https://creations.mattel.com/products/2025-fang-vote-catty-noir-doll-jdr77',
  },
  {
    id: 'GNP21',
    name: 'Grady Twins',
    line: 'Skullector',
    year: 2020,
    reissues: [2025],
    generation: 'Коллекционные',
    set: true,
    description:
      'Две сестры в голубых платьях с мелким горошком, розовыми поясами и кружевными воротниками.',
    history:
      'Набор по «Сиянию» впервые вышел в 2020 году. В 2025 году Mattel вернула его под тем же артикулом. Вторую партию можно узнать по специальной наклейке.',
    detail:
      'В комплекте ключ от номера 237, жёлтый мячик и листок рукописи Джека. Заколки в волосах напоминают топорики.',
    url: 'https://creations.mattel.com/products/the-shining-grady-twins-collector-doll-2-pack-gnp21',
  },
  {
    id: 'JHK59',
    name: 'Robecca Steam',
    line: 'Boo-riginal Creeproduction',
    year: 2026,
    generation: 'G1',
    set: false,
    description: 'Лётные очки медного цвета, синие локоны и жёсткая верхняя юбка, имитирующая металл.',
    history:
      'В 2026 году вернули стимпанковский костюм Робекки из выпуска 2012 года. Вместе с ней переиздали механического пингвина Капитана Пенни.',
    detail:
      'На платье видны зубчатые колёса. В профиль хорошо заметны сопла на каблуках реактивных сапог.',
    url: 'https://creations.mattel.com/products/boo-riginal-creeproduction-robecca-steam-doll-jhk59',
  },
  {
    id: 'JHK58',
    name: 'Venus McFlytrap',
    line: 'Boo-riginal Creeproduction',
    year: 2026,
    generation: 'G1',
    set: false,
    description: 'Ярко-зелёные волосы с розовой прядью, короткий жилет и браслеты из вьющихся побегов.',
    history:
      'В этом переиздании воспроизвели облик Венеры 2012 года. От клубного выпуска 2025 года её легко отличить по короткой стрижке на одном виске.',
    detail:
      'На ногах лозы тянутся от самых туфель. В отдельном горшке сидит её питомец, хищное растение Chewlian.',
    url: 'https://creations.mattel.com/products/boo-riginal-creeproduction-venus-mcflytrap-doll-jhk58',
  },
  {
    id: 'JHK57',
    name: 'Rochelle Goyle',
    line: 'Boo-riginal Creeproduction',
    year: 2026,
    generation: 'G1',
    set: false,
    description:
      'У Рошель длинные розовые волосы, чёрно-белый топ в полоску и серебристая юбка с узором решётки.',
    history:
      'В 2026 году кукла вернулась в костюме из своего первого выпуска 2012 года. Вместе с ней вернулся и маленький грифон Ру.',
    detail:
      'За спиной из-под волос выглядывают каменные крылья. У туфель на платформе заметен мелкий рельефный орнамент.',
    url: 'https://creations.mattel.com/products/boo-riginal-creeproduction-rochelle-goyle-doll-jhk57',
  },
]
