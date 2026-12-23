import type { Edition } from '../data/archive.ts'

export const legacy: (Edition & { photos: string[] })[] = [
  {
    id: 'BBC41',
    name: 'Draculaura',
    line: 'Original Favorites',
    year: 2013,
    generation: 'G1',
    set: false,
    description: 'Дракулаура в розовом жилете, белой юбке со складками и высоких сапогах на шнуровке.',
    history:
      'В 2013 году Mattel вернула Дракулауру в её первом наряде 2010 года. Вместе с ней переиздали Клодин и Фрэнки.',
    detail: 'К зонтику и дневнику прилагается летучая мышь Граф Великолепный с розовым бантом.',
    url: 'https://service.mattel.com/us/productDetail.aspx?prodno=BBC41&siteid=27',
    photos: [
      'https://static.fnac-static.com/multimedia/Images/FR/NR/c4/c4/50/5293252/1505-1/tsp20131017170155/Poupee-Monster-High-Draculaura-Mattel.jpg',
    ],
  },
  {
    id: 'BBC42',
    name: 'Clawdeen Wolf',
    line: 'Original Favorites',
    year: 2013,
    generation: 'G1',
    set: false,
    description: 'Клодин в короткой куртке с меховым воротником, полосатом топе и фиолетовой юбке.',
    history:
      'Для переиздания 2013 года сохранили комплект из первой волны Monster High. У новой коробки прозрачное окно заходит на боковую грань.',
    detail: 'Клодин носит по две золотистые серьги в каждом ухе. Рядом с ней сидит котёнок Кресент.',
    url: 'https://service.mattel.com/us/productDetail.aspx?prodno=BBC42&siteid=27',
    photos: [
      'https://cdn.auchan.fr/media/57df5a29-d0b4-45e2-be74-f7f457105c8f_2048x2048/B2CD/?height=1200&width=1200',
    ],
  },
  {
    id: 'BBC43',
    name: 'Frankie Stein',
    line: 'Original Favorites',
    year: 2013,
    generation: 'G1',
    set: false,
    description: 'Фрэнки в клетчатом платье с белым воротником, узким галстуком и широким поясом.',
    history:
      'В Original Favorites Фрэнки снова появилась в школьной форме, в которой дебютировала в 2010 году. В набор вернулись её дневник и пёс Ватзит.',
    detail: 'На галстуке виден череп с бантом, а на поясе блестит серебристая цепочка.',
    url: 'https://service.mattel.com/us/productDetail.aspx?prodno=BBC43&siteid=27',
    photos: [
      'https://cdn11.bigcommerce.com/s-cy4lua1xoh/images/stencil/1280x1280/products/16376/330079/ef82e828-3870-5f0d-9003-ab6cf2725afb__00857.1703617586.jpg?c=1%3Fimbypass%3Don',
      'https://service.mattel.com/us/img/prod/243/bbc43_c_13_501.jpg',
    ],
  },
]
