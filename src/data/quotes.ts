export interface Quote {
  id: string
  text: string
  author: string
  category?: string
  /** Human-readable reference, displayed beside the attribution. */
  source?: string
  /** Where the wording can be verified. */
  sourceUrl?: string
  /**
   * Optional licensed signature image (e.g. '/signatures/jordan.svg' in /public).
   * When absent, the author's name is set as a typographic signature.
   * Only add images you have permission to use.
   */
  signature?: string
}

// Original Traditional Chinese renderings. Numbers follow the anthology, not the display order.
function waka(volume: string, number: number, author: string, text: string): Quote {
  return {
    id: `manyo-${number}`,
    text,
    author,
    category: '和歌',
    source: `《萬葉集》卷${volume}・第 ${number} 首`,
    sourceUrl: number === 2513 || number === 2514
      ? 'https://bonjin5963.hatenablog.com/entry/2022/06/20/000000'
      : `https://manyo-hyakka.pref.nara.jp/db/detailLink?cls=db_manyo&pkey=${number}`,
  }
}

function ogura(number: number, author: string, text: string): Quote {
  return {
    id: `ogura-${number}`, author, text, category: '和歌',
    source: `《小倉百人一首》第 ${number} 首`,
    sourceUrl: 'https://www.waka-chokusen.org/hyaku/index_hyaku.php',
  }
}

export const quotes: Quote[] = [
  waka('一', 20, '額田王', '行過紫草原，行過禁野。你向我揮袖，守野人可曾看見？'),
  waka('一', 21, '大海人皇子', '你如紫草般明豔。若不愛你，明知你已嫁人，我怎還會相思？'),
  waka('一', 28, '持統天皇', '春已過，夏天想必來了。天之香具山上，晾著雪白的衣裳。'),
  waka('一', 48, '柿本人麻呂', '東野初見曙光，回首時，月已西斜。'),
  waka('三', 318, '山部赤人', '走出田子浦，抬眼一望，富士山巔正落著一片白雪。'),
  waka('十一', 2513, '《柿本人麻呂歌集》', '雷聲隱隱，願天色暗下來，落一場雨，好留你片刻。'),
  waka('十一', 2514, '《柿本人麻呂歌集》', '雷聲隱隱，縱然無雨，只要你開口相留，我便留下。'),
  waka('十九', 4139, '大伴家持', '春園桃花映紅了花下的小徑，一位少女走來，佇立花間。'),
  waka('二十', 4516, '大伴家持', '新春伊始，願好事如今日的雪，一層又一層。'),
  ogura(5, '猿丸大夫', '深山裡，鹿踏開紅葉，呦呦而鳴。聽見這聲音，才覺秋悲。'),
  ogura(7, '阿倍仲麻呂', '仰望長天，這不正是故鄉春日的三笠山上，升起的那輪月嗎？'),
  ogura(9, '小野小町', '長雨裡，望著望著，花色淡了。我的年華也這樣過去了。'),
  ogura(16, '中納言行平', '此去因幡，稻羽山巔有松。若聽說你在等我，我便立刻歸來。'),
  ogura(17, '在原業平', '縱在神代也未曾聽聞，龍田川竟把一川流水，絞染成深紅。'),
  ogura(24, '菅原道真', '此行匆忙，未備幣帛。手向山的紅葉錦，任憑神明揀選吧。'),
  ogura(33, '紀友則', '這般和煦的春光裡，花兒為何如此心急，紛紛飄落？'),
  ogura(40, '平兼盛', '藏了又藏，愛意還是浮上眉間。竟有人問我，在想些什麼？'),
  ogura(77, '崇德院', '急流撞上岩石，分作兩道。縱然此刻分離，終有一日重逢。'),
  ogura(100, '順德院', '故宮舊簷下，忍草叢生。望著它，越發懷念往昔的歲月。'),
]
