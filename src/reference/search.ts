export const aliases: Record<string, string> = {
  'Monster High': 'монстер хай мх mh',
  'Ever After High': 'эвер афтер хай эах eah',
  'Rainbow High': 'рейнбоу рэйнбоу радуга хай rh',
  'Shadow High': 'шэдоу шедоу хай sh',
  'L.O.L. Surprise!': 'лол сюрприз lol',
  'Littlest Pet Shop': 'литлест пет шоп лпс lps',
  Bratz: 'братц братз братс',
  Bratzillaz: 'братзиллаз братциллаз',
  'Novi Stars': 'нови старс',
  'Winx Club': 'винкс клуб',
  'My Little Pony': 'май литл пони млп mlp',
  'Equestria Girls': 'эквестрия гёрлз герлз eqg',
  'Moxie Girlz': 'мокси герлз',
  Shopkins: 'шопкинс',
  'Magic Mixies Pixlings': 'мэджик миксис пикслингс',
  'Integrity Toys': 'интегрити тойз',
  Pullip: 'пуллип пуллипп',
  Blythe: 'блайз',
  'Frankie Stein': 'Фрэнки Штейн Френки Стейн',
  'Clawdeen Wolf': 'Клодин Вульф Вулф',
  Draculaura: 'Дракулаура',
  'Cleo de Nile': 'Клео де Нил',
  'Lagoona Blue': 'Лагуна Блю',
  'Spectra Vondergeist': 'Спектра Вондергейст',
  'Rochelle Goyle': 'Рошель Гойл',
  'Jinafire Long': 'Джинафайр Лонг',
  'Skelita Calaveras': 'Скелита Калаверас',
  'Deuce Gorgon': 'Дьюс Горгон',
  'Clawd Wolf': 'Клод Вульф Вулф',
  'Ghoulia Yelps': 'Гулия Йелпс Елпс',
  'Lenore Loomington': 'Ленор Лумингтон',
  'Abbey Bominable': 'Эбби Боминейбл Боминэйбл',
  'Nefera de Nile': 'Нефера де Нил',
  'Venus McFlytrap': 'Венера Венус Макфлайтрап',
  'Robecca Steam': 'Робекка Стим',
  'Howleen Wolf': 'Хоулин Вульф Вулф',
  'Clawdia Wolf': 'Клодия Вульф Вулф',
  'Toralei Stripe': 'Торалей Тораляй Страйп',
  'Catty Noir': 'Кэтти Кетти Нуар',
  'Catrine DeMew': 'Катрин Де Мяу ДеМяу',
  'C.A. Cupid': 'Купидон Амур',
  'Cupid Asteria': 'Купидон Астерия',
  'Gigi Grant': 'Джиджи Грант',
  'Honey Swamp': 'Хани Свомп',
  'Heath Burns': 'Хит Бернс',
  'Jackson Jekyll': 'Джексон Джекил',
  'Holt Hyde': 'Холт Хайд',
  'Wednesday Addams': 'Уэнсдей Аддамс',
  'Morticia Addams': 'Мортиша Аддамс',
  'Enid Sinclair': 'Энид Синклер',
  'Scarah Screams': 'Скара Скримс',
  'Ari Hauntington': 'Ари Хантингтон',
  'Viperine Gorgon': 'Вайперин Горгон',
  'River Styxx': 'Ривер Стикс',
  'Wydowna Spider': 'Вайдона Спайдер',
  Twyla: 'Твайла',
  Meowlody: 'Мяулодия Мяулоди',
  Purrsephone: 'Мурсефона Пурсефона',
  Operetta: 'Оперетта',
  Elissabat: 'Элиссабэт Элиссабет',
  'Базовая серия': 'Core Dolls',
  'Buried Secrets · Cozy Creepover': 'Пижамная вечеринка',
  'San Diego Comic Con': 'SDCC',
  'Boo-riginal Creeproduction': 'крипро крипродукция переиздание',
  'I Heart Accessories': 'Scaritage Monster Pride',
  'I Heart Fashion': 'I Love Fashion',
  'I Heart Shoes': 'I Love Shoes',
  'Make a Splash': 'Swim Class',
  'Carina Song': 'Карина Сонг',
  'Claire de Luna': 'Клэр де Луна',
  'Layla Stone': 'Лейла Стоун',
  'Rae Lumina': 'Рэй Люмина',
  'Willow Thorne': 'Уиллоу Торн',
}
export const fold = (text: string) =>
  text
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[’'".-]/g, '')
export const words = (value: string) => fold(value.trim()).split(/\s+/)

export function characters(name: string): string[] {
  return name
    .replace(/^(Ghouluxe|Voltageous|Outta Fright|Deadfast|Rave’N Dance) /, '')
    .split(/, | и /)
    .filter((name) => !name.startsWith('фургон'))
}

export function countText(n: number) {
  const tail = n % 100 > 10 && n % 100 < 15 ? 0 : n % 10
  return n + (tail === 1 ? ' выпуск' : tail >= 2 && tail <= 4 ? ' выпуска' : ' выпусков')
}
