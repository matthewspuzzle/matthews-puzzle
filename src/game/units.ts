// The Standard Units Book: every quantity it knows, and exact conversion between
// any two units of one quantity. Factors are kept as fractions of whole numbers,
// so a quettametre and a quectometre both come out right.
import { ONE } from "./num";
import type { Lang } from "./i18n";

type Frac = [bigint, bigint];
type Pair = [string, string];

type Prefix = { sym: string; en: string; zh: string; base: 10 | 2; exp: number };
const si = (sym: string, en: string, zh: string, exp: number): Prefix => ({ sym, en, zh, base: 10, exp });
const bin = (sym: string, en: string, zh: string, exp: number): Prefix => ({ sym, en, zh, base: 2, exp });

const SI: Prefix[] = [
  si("Q", "quetta", "昆", 30), si("R", "ronna", "羅", 27), si("Y", "yotta", "佑", 24), si("Z", "zetta", "皆", 21),
  si("E", "exa", "艾", 18), si("P", "peta", "拍", 15), si("T", "tera", "兆", 12), si("G", "giga", "吉", 9),
  si("M", "mega", "百萬", 6), si("k", "kilo", "千", 3), si("h", "hecto", "百", 2), si("da", "deca", "十", 1),
  si("d", "deci", "分", -1), si("c", "centi", "厘", -2), si("m", "milli", "毫", -3), si("µ", "micro", "微", -6),
  si("n", "nano", "奈", -9), si("p", "pico", "皮", -12), si("f", "femto", "飛", -15), si("a", "atto", "阿", -18),
  si("z", "zepto", "介", -21), si("y", "yocto", "攸", -24), si("r", "ronto", "絨", -27), si("q", "quecto", "匱", -30),
];
const BINARY: Prefix[] = [
  bin("Ki", "kibi", "二進千", 10), bin("Mi", "mebi", "二進百萬", 20), bin("Gi", "gibi", "二進吉", 30), bin("Ti", "tebi", "二進兆", 40),
  bin("Pi", "pebi", "二進拍", 50), bin("Ei", "exbi", "二進艾", 60), bin("Zi", "zebi", "二進皆", 70), bin("Yi", "yobi", "二進佑", 80),
];
// a bit cannot be split, so information takes only the multiples
const INFO = [...SI.filter((p) => p.exp >= 3), ...BINARY];

type Opts = {
  /** Which prefixes the unit takes. */
  p?: Prefix[];
  /** 2 for areas and 3 for volumes: a square kilometre is a million square metres. */
  pow?: number;
  /** Added before scaling (temperatures). */
  off?: string;
  /** The unit runs backwards: base = factor ÷ value. */
  inv?: boolean;
  /** A historical or rounded value. */
  approx?: boolean;
  /** Prefix symbols left out because the result is listed on its own. */
  skip?: string;
};
type Unit = { id: string; sym: string; name: Pair; factor: string } & Opts;

/** `{}` in a name marks where a prefix goes; without it, the prefix goes first. */
const u = (sym: string, en: string, zh: string, factor: string, opts: Opts = {}, id = sym): Unit => ({ id, sym, name: [en, zh], factor, ...opts });
const P: Opts = { p: SI };
const A: Opts = { approx: true };

export type Category = { id: string; name: Pair; units: Unit[] };
const cat = (id: string, en: string, zh: string, units: Unit[]): Category => ({ id, name: [en, zh], units });

const TIME: Unit[] = [
  u("s", "second", "秒", "1", P),
  u("shake", "shake", "瞬（shake）", "1e-8"),
  u("min", "minute", "分鐘", "60"),
  u("h", "hour", "小時", "3600"),
  u("shichen", "shichen", "時辰", "7200"),
  u("d", "day", "日", "86400"),
  u("wk", "week", "週", "604800"),
  u("fn", "fortnight", "兩週", "1209600"),
  u("mo", "average Gregorian month", "平均月", "2629746"),
  u("yr", "common year", "平年", "31536000"),
  u("a", "Julian year", "儒略年", "31557600", P),
  u("a (Greg)", "Gregorian year", "格里年", "31556952"),
  u("dec", "decade", "年代（十年）", "315576000"),
  u("c.", "century", "世紀", "3155760000"),
];

/** Matthew's Standard Time: week, day, hour, minute, second, millisecond. */
export const MST = "mst";
export const MST_FORMAT = ["WK", "DD", "HH", "MM", "SS", "mmm"];

export const CATEGORIES: Category[] = [
  cat("prefix", "SI prefixes and counts", "詞頭與數量詞", [
    u("×1", "one", "一", "1"),
    ...SI.map((p) => u(p.sym, `${p.en} (10${sup(p.exp)})`, `${p.zh}（10${sup(p.exp)}）`, `1e${p.exp}`, {}, `x${p.sym}`)),
    u("%", "percent", "百分之一", "1/100"),
    u("‰", "per mille", "千分之一", "1/1000"),
    u("ppm", "part per million", "百萬分之一", "1e-6"),
    u("ppb", "part per billion", "十億分之一", "1e-9"),
    u("doz", "dozen", "打", "12"),
    u("score", "score", "二十", "20"),
    u("gr.", "gross", "籮", "144"),
    u("wan", "wan (ten thousand)", "萬", "1e4"),
    u("yi", "yi (hundred million)", "億", "1e8"),
  ]),
  cat("length", "Length", "長度", [
    u("m", "metre", "公尺", "1", P),
    u("Å", "ångström", "埃", "1e-10"),
    u("fermi", "fermi", "費米", "1e-15"),
    u("au", "astronomical unit", "天文單位", "149597870700"),
    u("ly", "light-year", "光年", "9460730472580800", P),
    u("pc", "parsec", "秒差距", "3.085677581491367e16", { p: SI, approx: true }),
    u("thou", "thou (mil)", "密耳", "0.0000254"),
    u("in", "inch", "英寸", "0.0254"),
    u("hand", "hand", "一手寬", "0.1016"),
    u("lk", "link", "令（測鏈節）", "0.201168"),
    u("ft", "foot", "英尺", "0.3048"),
    u("ft (US survey)", "US survey foot", "美國測量英尺", "1200/3937"),
    u("yd", "yard", "碼", "0.9144"),
    u("fath", "fathom", "英尋", "1.8288"),
    u("rd", "rod", "桿", "5.0292"),
    u("ch", "chain", "測鏈", "20.1168"),
    u("fur", "furlong", "浪（弗隆）", "201.168"),
    u("cable", "cable", "鏈（海事）", "185.2"),
    u("mi", "mile", "英里", "1609.344"),
    u("nmi", "nautical mile", "海里", "1852"),
    u("lea", "league", "里格", "4828.032"),
    u("pt", "typographic point", "點（排版）", "0.0254/72"),
    u("pica", "pica", "派卡", "0.0254/6"),
    u("cubit", "Egyptian royal cubit", "埃及皇家肘尺", "0.524", A),
    u("pes", "Roman foot", "羅馬尺", "0.296", A),
    u("stadion", "stadion", "斯塔迪翁", "185", A),
    u("mille", "Roman mile", "羅馬里", "1480", A),
    u("pied", "French pied", "法尺", "0.3248", A),
    u("toise", "toise", "圖瓦茲", "1.949", A),
    u("arshin", "arshin", "阿爾申", "0.7112"),
    u("verst", "verst", "俄里", "1066.8"),
    u("cun", "Chinese cun", "市寸", "1/30"),
    u("chi", "Chinese chi", "市尺", "1/3"),
    u("zhang", "Chinese zhang", "市丈", "10/3"),
    u("li", "Chinese li", "市里", "500"),
    u("sun", "Japanese sun", "日寸", "1/33"),
    u("shaku", "Japanese shaku", "日尺（台尺）", "10/33"),
    u("ken", "Japanese ken", "間", "20/11"),
    u("cho", "Japanese cho", "町", "1200/11"),
    u("ri", "Japanese ri", "日里", "43200/11"),
  ]),
  cat("area", "Area", "面積", [
    u("m²", "square {}metre", "平方{}公尺", "1", { p: SI, pow: 2 }),
    u("b", "barn", "靶恩", "1e-28", P),
    u("D", "darcy", "達西", "9.869233e-13", P),
    u("a", "are", "公畝", "100"),
    u("ha", "hectare", "公頃", "1e4"),
    u("in²", "square inch", "平方英寸", "0.00064516"),
    u("ft²", "square foot", "平方英尺", "0.09290304"),
    u("yd²", "square yard", "平方碼", "0.83612736"),
    u("rood", "rood", "路得", "1011.7141056"),
    u("ac", "acre", "英畝", "4046.8564224"),
    u("mi²", "square mile", "平方英里", "2589988.110336"),
    u("ping", "ping", "坪", "400/121"),
    u("fen", "fen (Taiwan)", "分（台灣）", "117360/121"),
    u("jia", "jia (Taiwan)", "甲", "1173600/121"),
    u("mu", "mu", "市畝", "2000/3"),
    u("arpent", "Paris arpent", "巴黎阿邦", "3419", A),
  ]),
  cat("volume", "Volume", "體積與容量", [
    u("m³", "cubic {}metre", "立方{}公尺", "1", { p: SI, pow: 3 }),
    u("L", "litre", "公升", "0.001", P),
    u("st", "stere", "立方公尺（斯特爾）", "1"),
    u("in³", "cubic inch", "立方英寸", "0.000016387064"),
    u("ft³", "cubic foot", "立方英尺", "0.028316846592"),
    u("yd³", "cubic yard", "立方碼", "0.764554857984"),
    u("tsp", "US teaspoon", "美制茶匙", "0.00000492892159375"),
    u("tbsp", "US tablespoon", "美制湯匙", "0.00001478676478125"),
    u("US fl oz", "US fluid ounce", "美制液量盎司", "0.0000295735295625"),
    u("cup", "US cup", "美制杯", "0.0002365882365"),
    u("US pt", "US pint", "美制品脫", "0.000473176473"),
    u("US qt", "US quart", "美制夸脫", "0.000946352946"),
    u("US gal", "US gallon", "美制加侖", "0.003785411784"),
    u("bu", "US bushel", "美制蒲式耳", "0.03523907016688"),
    u("bbl", "oil barrel", "石油桶", "0.158987294928"),
    u("cord", "cord", "考得（木材）", "3.624556363776"),
    u("imp fl oz", "imperial fluid ounce", "英制液量盎司", "0.0000284130625"),
    u("imp pt", "imperial pint", "英制品脫", "0.00056826125"),
    u("imp qt", "imperial quart", "英制夸脫", "0.0011365225"),
    u("imp gal", "imperial gallon", "英制加侖", "0.00454609"),
    u("amphora", "Roman amphora", "羅馬雙耳罐", "0.026", A),
    u("shō", "shō", "日升（台升）", "2401/1331000"),
    u("koku", "koku", "日石", "240100/1331000"),
  ]),
  cat("mass", "Mass", "質量", [
    u("kg", "kilogram", "公斤", "1"),
    u("g", "gram", "公克", "0.001", { p: SI, skip: "k" }),
    u("Da", "dalton", "道爾頓", "1.66053906660e-27", { p: SI, approx: true }),
    u("gr", "grain", "格令", "0.00006479891"),
    u("ct", "carat", "克拉", "0.0002"),
    u("oz", "ounce", "盎司", "0.028349523125"),
    u("oz t", "troy ounce", "金衡盎司", "0.0311034768"),
    u("lb", "pound", "磅", "0.45359237"),
    u("st", "stone", "英石", "6.35029318"),
    u("slug", "slug", "斯勒格", "14.59390293720636"),
    u("cwt (US)", "short hundredweight", "短擔", "45.359237"),
    u("cwt (UK)", "long hundredweight", "長擔", "50.80234544"),
    u("q", "quintal", "公擔", "100"),
    u("ton (US)", "short ton", "短噸", "907.18474"),
    u("t", "tonne", "公噸", "1000", P),
    u("ton (UK)", "long ton", "長噸", "1016.0469088"),
    u("shekel", "shekel", "舍客勒", "0.011", A),
    u("libra", "Roman libra", "羅馬磅", "0.327", A),
    u("talent", "talent", "塔蘭同", "26", A),
    u("livre", "French livre", "法磅", "0.4895"),
    u("pood", "pood", "普特", "16.3804964"),
    u("liang (TW)", "liang (Taiwan)", "台兩", "0.0375"),
    u("jin (TW)", "jin (Taiwan)", "台斤", "0.6"),
    u("liang (CN)", "liang (China)", "市兩", "0.05"),
    u("jin (CN)", "jin (China)", "市斤", "0.5"),
    u("jin (HK)", "catty (Hong Kong)", "司馬斤（香港）", "0.60478982"),
    u("momme", "momme", "匁", "0.00375"),
    u("kan", "kan", "貫", "3.75"),
  ]),
  cat("time", "Time", "時間", TIME),
  // the same units as Time, all turned into the one written form below
  cat(MST, "Matthew's Standard Time", "馬修標準時間", TIME),
  cat("frequency", "Frequency", "頻率", [
    u("Hz", "hertz", "赫茲", "1", P),
    u("rpm", "revolution per minute", "每分鐘轉數", "1/60"),
    u("bpm", "beat per minute", "每分鐘拍數", "1/60"),
  ]),
  cat("speed", "Speed", "速率", [
    u("m/s", "{}metre per second", "{}公尺每秒", "1", P),
    u("km/h", "kilometre per hour", "公里每小時", "5/18"),
    u("ft/s", "foot per second", "英尺每秒", "0.3048"),
    u("mph", "mile per hour", "英里每小時", "0.44704"),
    u("kn", "knot", "節", "1852/3600"),
    u("Ma", "Mach (sea level, 15 °C)", "馬赫（海平面 15 °C）", "340.29", A),
    u("c", "speed of light", "光速", "299792458"),
  ]),
  cat("accel", "Acceleration", "加速度", [
    u("m/s²", "{}metre per second squared", "{}公尺每二次方秒", "1", P),
    u("Gal", "gal", "伽", "0.01", P),
    u("ft/s²", "foot per second squared", "英尺每二次方秒", "0.3048"),
    u("g₀", "standard gravity", "標準重力", "9.80665"),
  ]),
  cat("force", "Force", "力", [
    u("N", "newton", "牛頓", "1", P),
    u("dyn", "dyne", "達因", "1e-5"),
    u("pdl", "poundal", "磅達", "0.138254954376"),
    u("lbf", "pound-force", "磅力", "4.4482216152605"),
    u("ozf", "ounce-force", "盎司力", "0.27801385095378125"),
    u("kgf", "kilogram-force", "公斤力", "9.80665"),
    u("kip", "kip", "千磅力", "4448.2216152605"),
  ]),
  cat("torque", "Torque", "力矩", [
    u("N·m", "{}newton metre", "{}牛頓公尺", "1", P),
    u("lbf·ft", "pound-force foot", "磅力英尺", "1.3558179483314004"),
    u("lbf·in", "pound-force inch", "磅力英寸", "0.1129848290276167"),
    u("kgf·m", "kilogram-force metre", "公斤力公尺", "9.80665"),
  ]),
  cat("pressure", "Pressure", "壓力", [
    u("Pa", "pascal", "帕斯卡", "1", P),
    u("Ba", "barye", "巴列", "0.1"),
    u("cmH₂O", "centimetre of water", "公分水柱", "98.0665"),
    u("mmHg", "millimetre of mercury", "毫米汞柱", "133.322387415"),
    u("Torr", "torr", "托", "101325/760"),
    u("inHg", "inch of mercury", "英寸汞柱", "3386.389"),
    u("psi", "pound per square inch", "磅每平方英寸", "8896443230521/1290320000"),
    u("at", "technical atmosphere", "工程大氣壓", "98066.5"),
    u("bar", "bar", "巴", "1e5", P),
    u("atm", "standard atmosphere", "標準大氣壓", "101325"),
  ]),
  cat("energy", "Energy", "能量", [
    u("J", "joule", "焦耳", "1", P),
    u("eV", "electronvolt", "電子伏特", "1.602176634e-19", P),
    u("erg", "erg", "爾格", "1e-7"),
    u("ft·lbf", "foot-pound", "英尺磅", "1.3558179483314004"),
    u("cal", "calorie", "卡路里", "4.184", P),
    u("BTU", "British thermal unit", "英熱單位", "1055.05585262"),
    u("Wh", "watt-hour", "瓦時", "3600", P),
    u("thm", "therm", "撒姆", "105505585.262"),
    u("tTNT", "ton of TNT", "噸黃色炸藥當量", "4.184e9", P),
  ]),
  cat("power", "Power", "功率", [
    u("W", "watt", "瓦特", "1", P),
    u("erg/s", "erg per second", "爾格每秒", "1e-7"),
    u("PS", "metric horsepower", "公制馬力", "735.49875"),
    u("hp", "mechanical horsepower", "英制馬力", "745.69987158227022"),
    u("TR", "ton of refrigeration", "冷凍噸", "3516.8528420667"),
    u("BTU/h", "BTU per hour", "英熱單位每小時", "1055.05585262/3600"),
  ]),
  cat("temp", "Temperature", "溫度", [
    u("K", "kelvin", "克耳文", "1", P),
    u("°C", "{}degree Celsius", "{}攝氏度", "1", { p: SI, off: "273.15" }),
    u("°F", "degree Fahrenheit", "華氏度", "5/9", { off: "459.67" }),
    u("°R", "degree Rankine", "蘭氏度", "5/9"),
    u("°Ré", "degree Réaumur", "列氏度", "5/4", { off: "218.52" }),
    u("°Rø", "degree Rømer", "羅氏度", "40/21", { off: "135.90375" }),
    u("°N", "degree Newton", "牛頓度", "100/33", { off: "90.1395" }),
    u("°De", "degree Delisle", "德利爾度", "-2/3", { off: "-559.725" }),
  ]),
  cat("angle", "Angle", "平面角", [
    u("rad", "radian", "弧度", "1", P),
    u("″", "arcsecond", "角秒", "pi/648000"),
    u("′", "arcminute", "角分", "pi/10800"),
    u("gon", "gradian", "百分度", "pi/200"),
    u("°", "degree", "度", "pi/180"),
    u("mil", "NATO mil", "密位（北約）", "pi/3200"),
    u("tr", "turn", "圈", "2pi"),
  ]),
  cat("solid", "Solid angle", "立體角", [
    u("sr", "steradian", "球面度", "1", P),
    u("deg²", "square degree", "平方度", "pipi/32400"),
    u("spat", "spat", "全球面（spat）", "4pi"),
  ]),
  cat("dynvisc", "Dynamic viscosity", "動力黏度", [
    u("Pa·s", "{}pascal second", "{}帕斯卡秒", "1", P),
    u("P", "poise", "泊", "0.1", P),
    u("reyn", "reyn", "雷恩", "8896443230521/1290320000"),
  ]),
  cat("kinvisc", "Kinematic viscosity", "運動黏度", [
    u("m²/s", "square metre per second", "平方公尺每秒", "1"),
    u("St", "stokes", "斯托克斯", "1e-4", P),
  ]),
  cat("density", "Density", "密度", [
    u("kg/m³", "kilogram per cubic metre", "公斤每立方公尺", "1"),
    u("g/cm³", "gram per cubic centimetre", "公克每立方公分", "1000"),
    u("kg/L", "kilogram per litre", "公斤每公升", "1000"),
    u("lb/ft³", "pound per cubic foot", "磅每立方英尺", "45359237/2831684.6592"),
    u("lb/gal", "pound per US gallon", "磅每美制加侖", "45359237/378541.1784"),
  ]),
  cat("flow", "Volume flow", "體積流率", [
    u("m³/s", "cubic metre per second", "立方公尺每秒", "1"),
    u("L/s", "{}litre per second", "{}公升每秒", "0.001", P),
    u("L/min", "litre per minute", "公升每分鐘", "0.001/60"),
    u("gpm", "US gallon per minute", "美制加侖每分鐘", "0.003785411784/60"),
    u("cfm", "cubic foot per minute", "立方英尺每分鐘", "0.028316846592/60"),
  ]),
  cat("fuel", "Fuel economy", "燃料經濟性", [
    u("km/L", "kilometre per litre", "公里每公升", "1"),
    u("L/100km", "litre per 100 km", "公升每百公里", "100", { inv: true }),
    u("mpg (US)", "mile per US gallon", "英里每美制加侖", "1.609344/3.785411784"),
    u("mpg (UK)", "mile per imperial gallon", "英里每英制加侖", "1.609344/4.54609"),
  ]),
  cat("current", "Electric current", "電流", [
    u("A", "ampere", "安培", "1", P),
    u("Bi", "biot (abampere)", "畢奧（絕對安培）", "10"),
    u("statA", "statampere", "靜安培", "1/2997924580"),
  ]),
  cat("charge", "Electric charge", "電荷", [
    u("C", "coulomb", "庫侖", "1", P),
    u("statC", "statcoulomb", "靜庫侖", "1/2997924580"),
    u("abC", "abcoulomb", "絕對庫侖", "10"),
    u("Ah", "ampere-hour", "安培小時", "3600", P, "Ah"),
    u("F", "faraday", "法拉第", "96485.33212", A, "faraday"),
    u("e", "elementary charge", "基本電荷", "1.602176634e-19"),
  ]),
  cat("voltage", "Voltage", "電壓", [
    u("V", "volt", "伏特", "1", P),
    u("abV", "abvolt", "絕對伏特", "1e-8"),
    u("statV", "statvolt", "靜伏特", "299.792458"),
  ]),
  cat("resistance", "Resistance", "電阻", [
    u("Ω", "ohm", "歐姆", "1", P),
    u("abΩ", "abohm", "絕對歐姆", "1e-9"),
    u("statΩ", "statohm", "靜歐姆", "898755178736.81764"),
  ]),
  cat("conductance", "Conductance", "電導", [
    u("S", "siemens", "西門子", "1", P),
    u("℧", "mho", "姆歐", "1"),
    u("ab℧", "abmho", "絕對姆歐", "1e9"),
  ]),
  cat("capacitance", "Capacitance", "電容", [
    u("F", "farad", "法拉", "1", P),
    u("abF", "abfarad", "絕對法拉", "1e9"),
    u("statF", "statfarad", "靜法拉", "1/898755178736.81764"),
  ]),
  cat("inductance", "Inductance", "電感", [
    u("H", "henry", "亨利", "1", P),
    u("abH", "abhenry", "絕對亨利", "1e-9"),
    u("statH", "stathenry", "靜亨利", "898755178736.81764"),
  ]),
  cat("fluxdensity", "Magnetic flux density", "磁通量密度", [
    u("T", "tesla", "特斯拉", "1", P),
    u("γ", "gamma", "伽瑪", "1e-9"),
    u("G", "gauss", "高斯", "1e-4", P),
  ]),
  cat("flux", "Magnetic flux", "磁通量", [
    u("Wb", "weber", "韋伯", "1", P),
    u("Mx", "maxwell", "馬克士威", "1e-8", P),
  ]),
  cat("hfield", "Magnetic field strength", "磁場強度", [
    u("A/m", "{}ampere per metre", "{}安培每公尺", "1", P),
    u("Oe", "oersted", "奧斯特", "250/pi"),
  ]),
  cat("mmf", "Magnetomotive force", "磁動勢", [
    u("A·t", "{}ampere-turn", "{}安培匝", "1", P),
    u("Gb", "gilbert", "吉伯", "10/4pi"),
  ]),
  cat("dipole", "Electric dipole moment", "電偶極矩", [
    u("C·m", "{}coulomb metre", "{}庫侖公尺", "1", P),
    u("D", "debye", "德拜", "1e-21/299792458", P),
  ]),
  cat("intensity", "Luminous intensity", "發光強度", [
    u("cd", "candela", "燭光", "1", P),
    u("cp", "candlepower", "燭力", "0.981", A),
    u("HK", "hefnerkerze", "亥夫納燭光", "0.903", A),
  ]),
  cat("lumflux", "Luminous flux", "光通量", [u("lm", "lumen", "流明", "1", P)]),
  cat("luminance", "Luminance", "輝度", [
    u("cd/m²", "{}candela per square metre", "{}燭光每平方公尺", "1", P),
    u("nt", "nit", "尼特", "1"),
    u("fL", "foot-lambert", "英尺朗伯", "1/0.09290304pi"),
    u("La", "lambert", "朗伯", "1e4/pi"),
    u("sb", "stilb", "熙提", "1e4"),
  ]),
  cat("illuminance", "Illuminance", "照度", [
    u("lx", "lux", "勒克斯", "1", P),
    u("fc", "foot-candle", "英尺燭光", "1/0.09290304"),
    u("ph", "phot", "輻透", "1e4"),
  ]),
  cat("activity", "Radioactivity", "放射性活度", [
    u("Bq", "becquerel", "貝克勒", "1", P),
    u("Ci", "curie", "居里", "3.7e10", P),
    u("Rd", "rutherford", "拉塞福", "1e6"),
  ]),
  cat("dose", "Absorbed dose", "吸收劑量", [
    u("Gy", "gray", "戈雷", "1", P),
    u("rad", "rad", "雷得", "0.01", P),
  ]),
  cat("equivalent", "Dose equivalent", "等效劑量", [
    u("Sv", "sievert", "西弗", "1", P),
    u("rem", "rem", "侖目", "0.01", P),
  ]),
  cat("exposure", "Radiation exposure", "照射量", [
    u("C/kg", "{}coulomb per kilogram", "{}庫侖每公斤", "1", P),
    u("R", "roentgen", "侖琴", "0.000258", P),
  ]),
  cat("amount", "Amount of substance", "物質的量", [
    u("mol", "mole", "莫耳", "1", P),
    u("lbmol", "pound-mole", "磅莫耳", "453.59237"),
    u("particle", "particle", "粒子", "1/602214076000000000000000"),
  ]),
  cat("concentration", "Concentration", "濃度", [
    u("mol/m³", "{}mole per cubic metre", "{}莫耳每立方公尺", "1", P),
    u("M", "molar", "體積莫耳濃度", "1000", P),
  ]),
  cat("catalysis", "Catalytic activity", "催化活性", [
    u("kat", "katal", "開特", "1", P),
    u("U", "enzyme unit", "酵素單位", "1e-6/60"),
  ]),
  cat("info", "Information (not SI)", "資訊量（非 SI）", [
    u("bit", "bit", "位元", "1", { p: INFO }),
    u("B", "byte", "位元組", "8", { p: INFO }),
    u("nibble", "nibble", "半位元組", "4"),
    u("nat", "nat", "奈特", "1.4426950408889634", A),
    u("Hart", "hartley", "哈特利", "3.321928094887362", A),
  ]),
  cat("datarate", "Data rate (not SI)", "資料傳輸率（非 SI）", [
    u("bit/s", "{}bit per second", "{}位元每秒", "1", { p: INFO }),
    u("B/s", "{}byte per second", "{}位元組每秒", "8", { p: INFO }),
  ]),
];

/** One unit as it can be chosen: plain, or with a prefix on it. */
export type Variant = { key: string; unit: Unit; prefix?: Prefix };

const variant = (unit: Unit, prefix?: Prefix): Variant => ({ key: prefix ? `${unit.id}|${prefix.sym}` : unit.id, unit, prefix });
export const prefixed = (unit: Unit): Variant[] => (unit.p ?? []).filter((p) => p.sym !== unit.skip).map((p) => variant(unit, p));
export const plain = (unit: Unit) => variant(unit);

const lists = new Map<Category, Variant[]>();
/** Every form of every unit of a quantity: the plain ones first, then the prefixed. */
export function variants(c: Category): Variant[] {
  let list = lists.get(c);
  if (!list) lists.set(c, (list = [...c.units.map(plain), ...c.units.flatMap(prefixed)]));
  return list;
}

export function sup(n: number) {
  return [...String(n)].map((c) => (c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)])).join("");
}

// units with no international symbol are written in Chinese for Chinese readers
const ZH_SYM: Record<string, string> = {
  wan: "萬", yi: "億", cun: "市寸", chi: "市尺", zhang: "市丈", li: "市里", sun: "日寸", shaku: "台尺", ken: "間", cho: "町", ri: "日里",
  ping: "坪", fen: "分", jia: "甲", mu: "市畝", "shō": "升", koku: "石", "liang (TW)": "台兩", "jin (TW)": "台斤", "liang (CN)": "市兩",
  "jin (CN)": "市斤", "jin (HK)": "港斤", momme: "匁", kan: "貫", shichen: "時辰",
  "ft (US survey)": "ft（美測）", hand: "掌", cable: "鏈", cup: "杯", cord: "考得", rood: "路得", doz: "打", score: "廿", particle: "個",
};
export const symbol = (v: Variant, lang: Lang) => (v.prefix?.sym ?? "") + ((lang === "zh" && ZH_SYM[v.unit.sym]) || v.unit.sym);
export function unitName(v: Variant, lang: Lang) {
  const i = lang === "zh" ? 1 : 0;
  const name = v.unit.name[i];
  const pre = v.prefix ? [v.prefix.en, v.prefix.zh][i] : "";
  return name.includes("{}") ? name.replace("{}", pre) : pre + name;
}
export const power = (v: Variant) => (v.prefix ? `${v.prefix.base}${sup(v.prefix.exp * (v.unit.pow ?? 1))}` : "");

// ---------------------------------------------------------- exact arithmetic
const PI: Frac = [31415926535897932384626433832795028841971n, 10n ** 40n];
const mul = (a: Frac, b: Frac): Frac => [a[0] * b[0], a[1] * b[1]];
const div = (a: Frac, b: Frac): Frac => [a[0] * b[1], a[1] * b[0]];
const add = (a: Frac, b: Frac): Frac => [a[0] * b[1] + b[0] * a[1], a[1] * b[1]];

function decimal(s: string): Frac {
  const m = /^(-?)(\d+)(?:\.(\d+))?(?:e(-?\d+))?$/.exec(s)!;
  const frac = m[3] ?? "";
  const shift = Number(m[4] ?? 0) - frac.length;
  const n = BigInt(m[1] + m[2] + frac);
  return shift >= 0 ? [n * 10n ** BigInt(shift), 1n] : [n, 10n ** BigInt(-shift)];
}
// "a", "a/b", with any number of "pi" trailing either side: "10/4pi" is 10 ÷ (4π)
function ratio(s: string): Frac {
  const [top, bottom = "1"] = s.split("/");
  const side = (t: string) => {
    const bare = t.replace(/pi/g, "");
    let v = decimal(bare || "1");
    for (let i = (t.length - bare.length) / 2; i > 0; i--) v = mul(v, PI);
    return v;
  };
  return div(side(top), side(bottom));
}

const scale = (p?: Prefix, pow = 1): Frac => {
  if (!p) return [1n, 1n];
  const e = p.exp * pow;
  const b = BigInt(p.base);
  return e >= 0 ? [b ** BigInt(e), 1n] : [1n, b ** BigInt(-e)];
};

/** `a` is in the game's fixed point. Null where there is no answer (0 L/100km). */
export function convert(a: bigint, from: Variant, to: Variant): { value: string; exact: boolean } | null {
  const f = ratio(from.unit.factor);
  const g = ratio(to.unit.factor);
  let base = mul([a, ONE], scale(from.prefix, from.unit.pow));
  if (from.unit.inv) {
    if (base[0] === 0n) return null;
    base = div(f, base);
  } else base = mul(add(base, decimal(from.unit.off ?? "0")), f);

  let out: Frac;
  if (to.unit.inv) {
    if (base[0] === 0n) return null;
    out = div(g, base);
  } else out = add(div(base, g), mul([-1n, 1n], decimal(to.unit.off ?? "0")));
  const res = show(div(out, scale(to.prefix, to.unit.pow)));
  const rounded = from.unit.approx || to.unit.approx || /pi/.test(from.unit.factor) !== /pi/.test(to.unit.factor);
  return { value: res.value, exact: res.exact && !rounded };
}

/** How long each place of Matthew's Standard Time runs, in milliseconds, with its symbol and width. */
const MST_PLACES: [bigint, string, number][] = [
  [604800000n, "wk", 2], [86400000n, "d", 2], [3600000n, "h", 2], [60000n, "min", 2], [1000n, "s", 2], [1n, "ms", 3],
];

/** `a` of any unit of time, to the nearest millisecond. Weeks take whatever is left over. */
export function toStandardTime(a: bigint, from: Variant): { places: [string, string][]; exact: boolean } {
  const [n, d] = mul(mul(mul([a, ONE], scale(from.prefix, from.unit.pow)), ratio(from.unit.factor)), [1000n, 1n]);
  let left = (n * 2n + d) / (d * 2n);
  const places = MST_PLACES.map(([size, sym, width]): [string, string] => {
    const count = left / size;
    left %= size;
    return [String(count).padStart(width, "0"), sym];
  });
  return { places, exact: n % d === 0n && !from.unit.approx };
}

const pow10 = (n: number) => 10n ** BigInt(n);
/** Plain digits while they stay readable, powers of ten beyond that. */
function show([n, d]: Frac): { value: string; exact: boolean } {
  if (d < 0n) [n, d] = [-n, -d];
  if (n === 0n) return { value: "0", exact: true };
  const sign = n < 0n ? "-" : "";
  if (n < 0n) n = -n;
  const at = (k: number) => {
    const top = k >= 0 ? n * pow10(k) : n;
    const bottom = k >= 0 ? d : d * pow10(-k);
    return { q: (top * 2n + bottom) / (bottom * 2n), exact: top % bottom === 0n };
  };
  // the power of ten of the leading digit
  let e = String(n).length - String(d).length;
  if (e >= 0 ? n < d * pow10(e) : n * pow10(-e) < d) e--;

  const places = Math.max(0, Math.min(10, 15 - e));
  const fixed = at(places);
  // small values go to powers of ten before rounding costs them their digits
  if (e < 21 && e >= -10 && (e >= -3 || fixed.exact)) {
    const digits = String(fixed.q).padStart(places + 1, "0");
    const whole = digits.slice(0, digits.length - places);
    const frac = digits.slice(digits.length - places).replace(/0+$/, "");
    return { value: sign + whole + (frac ? `.${frac}` : ""), exact: fixed.exact };
  }
  const sig = at(9 - e);
  let digits = String(sig.q);
  if (digits.length > 10) e++;
  digits = digits.slice(0, 10).replace(/0+$/, "");
  const mantissa = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
  return { value: `${sign}${mantissa}×10${sup(e)}`, exact: sig.exact };
}
