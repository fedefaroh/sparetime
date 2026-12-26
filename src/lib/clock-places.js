// Cities to keep the time of, and what the time is there. A city is kept by its key,
// "Tokyo, Japan"; the browser's own time zone rules do the rest, clock changes included. No React.
import { dayPart } from "./day-part.js";

// zone: City, Region (other names it may be looked for by); …
const LIST = `
Pacific/Honolulu: Honolulu, Hawaii (Oahu)
America/Anchorage: Anchorage, Alaska
America/Los_Angeles: Los Angeles, California (LA Hollywood); San Francisco, California (SF Bay Area); San Diego, California; San Jose, California (Silicon Valley); Sacramento, California; Oakland, California; Seattle, Washington; Portland, Oregon; Las Vegas, Nevada
America/Phoenix: Phoenix, Arizona; Tucson, Arizona
America/Denver: Denver, Colorado; Salt Lake City, Utah; Albuquerque, New Mexico; Santa Fe, New Mexico
America/Boise: Boise, Idaho
America/Chicago: Chicago, Illinois; Houston, Texas; Dallas, Texas; Austin, Texas; San Antonio, Texas; Minneapolis, Minnesota; St. Louis, Missouri (Saint); Kansas City, Missouri; Milwaukee, Wisconsin; Nashville, Tennessee; Memphis, Tennessee; New Orleans, Louisiana; Oklahoma City, Oklahoma; Omaha, Nebraska; Birmingham, Alabama
America/Indiana/Indianapolis: Indianapolis, Indiana
America/Detroit: Detroit, Michigan
America/New_York: New York, New York (NYC Manhattan Brooklyn); Boston, Massachusetts; Philadelphia, Pennsylvania; Pittsburgh, Pennsylvania; Washington, D.C. (DC); Baltimore, Maryland; Atlanta, Georgia; Miami, Florida; Orlando, Florida; Tampa, Florida; Charlotte, North Carolina; Raleigh, North Carolina; Cleveland, Ohio; Columbus, Ohio; Cincinnati, Ohio; Buffalo, New York; Newark, New Jersey
America/Kentucky/Louisville: Louisville, Kentucky
America/Puerto_Rico: San Juan, Puerto Rico
America/Vancouver: Vancouver, Canada; Victoria, Canada
America/Edmonton: Calgary, Canada; Edmonton, Canada
America/Regina: Regina, Canada
America/Winnipeg: Winnipeg, Canada
America/Toronto: Toronto, Canada; Ottawa, Canada; Montreal, Canada (Montréal); Quebec City, Canada (Québec)
America/Halifax: Halifax, Canada
America/St_Johns: St. John’s, Canada (Newfoundland Saint Johns)
America/Tijuana: Tijuana, Mexico
America/Mexico_City: Mexico City, Mexico (CDMX); Guadalajara, Mexico
America/Monterrey: Monterrey, Mexico
America/Cancun: Cancún, Mexico
America/Guatemala: Guatemala City, Guatemala
America/El_Salvador: San Salvador, El Salvador
America/Tegucigalpa: Tegucigalpa, Honduras
America/Managua: Managua, Nicaragua
America/Costa_Rica: San José, Costa Rica
America/Panama: Panama City, Panama
America/Havana: Havana, Cuba
America/Jamaica: Kingston, Jamaica
America/Port-au-Prince: Port-au-Prince, Haiti
America/Santo_Domingo: Santo Domingo, Dominican Republic
America/Nassau: Nassau, Bahamas
America/Barbados: Bridgetown, Barbados
America/Port_of_Spain: Port of Spain, Trinidad and Tobago
America/Bogota: Bogotá, Colombia; Medellín, Colombia
America/Caracas: Caracas, Venezuela
America/Guayaquil: Quito, Ecuador; Guayaquil, Ecuador
America/Lima: Lima, Peru
America/La_Paz: La Paz, Bolivia
America/Asuncion: Asunción, Paraguay
America/Santiago: Santiago, Chile
America/Argentina/Buenos_Aires: Buenos Aires, Argentina
America/Montevideo: Montevideo, Uruguay
America/Sao_Paulo: São Paulo, Brazil; Rio de Janeiro, Brazil; Brasília, Brazil
America/Bahia: Salvador, Brazil
America/Manaus: Manaus, Brazil
America/Nuuk: Nuuk, Greenland
Atlantic/Reykjavik: Reykjavík, Iceland
Atlantic/Azores: Ponta Delgada, Azores
Europe/London: London, United Kingdom (England UK); Manchester, United Kingdom (England UK); Birmingham, United Kingdom (England UK); Liverpool, United Kingdom (England UK); Edinburgh, United Kingdom (Scotland UK); Glasgow, United Kingdom (Scotland UK); Cardiff, United Kingdom (Wales UK); Belfast, United Kingdom (Northern Ireland UK)
Europe/Dublin: Dublin, Ireland
Europe/Lisbon: Lisbon, Portugal; Porto, Portugal
Europe/Madrid: Madrid, Spain; Barcelona, Spain; Valencia, Spain; Seville, Spain (Sevilla)
Europe/Paris: Paris, France; Lyon, France; Marseille, France; Nice, France
Europe/Monaco: Monaco, Monaco
Europe/Brussels: Brussels, Belgium
Europe/Luxembourg: Luxembourg, Luxembourg
Europe/Amsterdam: Amsterdam, Netherlands (Holland); Rotterdam, Netherlands (Holland)
Europe/Berlin: Berlin, Germany; Hamburg, Germany; Munich, Germany (München); Cologne, Germany (Köln); Frankfurt, Germany
Europe/Zurich: Zurich, Switzerland (Zürich); Geneva, Switzerland
Europe/Vienna: Vienna, Austria (Wien)
Europe/Rome: Rome, Italy (Roma); Milan, Italy (Milano); Naples, Italy (Napoli); Florence, Italy (Firenze); Venice, Italy (Venezia)
Europe/Malta: Valletta, Malta
Europe/Copenhagen: Copenhagen, Denmark
Europe/Oslo: Oslo, Norway; Bergen, Norway
Europe/Stockholm: Stockholm, Sweden; Gothenburg, Sweden
Europe/Helsinki: Helsinki, Finland
Europe/Tallinn: Tallinn, Estonia
Europe/Riga: Riga, Latvia
Europe/Vilnius: Vilnius, Lithuania
Europe/Warsaw: Warsaw, Poland; Kraków, Poland
Europe/Prague: Prague, Czechia (Czech Republic)
Europe/Bratislava: Bratislava, Slovakia
Europe/Budapest: Budapest, Hungary
Europe/Ljubljana: Ljubljana, Slovenia
Europe/Zagreb: Zagreb, Croatia
Europe/Sarajevo: Sarajevo, Bosnia and Herzegovina
Europe/Belgrade: Belgrade, Serbia
Europe/Tirane: Tirana, Albania
Europe/Skopje: Skopje, North Macedonia
Europe/Sofia: Sofia, Bulgaria
Europe/Bucharest: Bucharest, Romania
Europe/Chisinau: Chișinău, Moldova
Europe/Athens: Athens, Greece
Europe/Istanbul: Istanbul, Türkiye (Turkey); Ankara, Türkiye (Turkey)
Europe/Kiev: Kyiv, Ukraine (Kiev); Lviv, Ukraine
Europe/Minsk: Minsk, Belarus
Europe/Moscow: Moscow, Russia; Saint Petersburg, Russia (St.)
Asia/Yekaterinburg: Yekaterinburg, Russia
Asia/Novosibirsk: Novosibirsk, Russia
Asia/Vladivostok: Vladivostok, Russia
Asia/Nicosia: Nicosia, Cyprus
Asia/Beirut: Beirut, Lebanon
Asia/Damascus: Damascus, Syria
Asia/Jerusalem: Jerusalem; Tel Aviv, Israel
Asia/Gaza: Gaza, Palestine
Asia/Hebron: Ramallah, Palestine
Asia/Amman: Amman, Jordan
Asia/Baghdad: Baghdad, Iraq
Asia/Kuwait: Kuwait City, Kuwait
Asia/Riyadh: Riyadh, Saudi Arabia; Jeddah, Saudi Arabia; Mecca, Saudi Arabia (Makkah)
Asia/Bahrain: Manama, Bahrain
Asia/Qatar: Doha, Qatar
Asia/Dubai: Dubai, United Arab Emirates (UAE); Abu Dhabi, United Arab Emirates (UAE)
Asia/Muscat: Muscat, Oman
Asia/Aden: Sana’a, Yemen
Asia/Tehran: Tehran, Iran
Asia/Tbilisi: Tbilisi, Georgia
Asia/Yerevan: Yerevan, Armenia
Asia/Baku: Baku, Azerbaijan
Asia/Kabul: Kabul, Afghanistan
Asia/Tashkent: Tashkent, Uzbekistan
Asia/Almaty: Almaty, Kazakhstan
Asia/Bishkek: Bishkek, Kyrgyzstan
Asia/Dushanbe: Dushanbe, Tajikistan
Asia/Ashgabat: Ashgabat, Turkmenistan
Asia/Karachi: Karachi, Pakistan; Lahore, Pakistan; Islamabad, Pakistan
Asia/Calcutta: Delhi, India (New Delhi); Mumbai, India (Bombay); Bengaluru, India (Bangalore); Chennai, India (Madras); Hyderabad, India; Kolkata, India (Calcutta)
Asia/Colombo: Colombo, Sri Lanka
Indian/Maldives: Malé, Maldives
Asia/Katmandu: Kathmandu, Nepal
Asia/Thimphu: Thimphu, Bhutan
Asia/Dhaka: Dhaka, Bangladesh
Asia/Rangoon: Yangon, Myanmar (Burma Rangoon)
Asia/Bangkok: Bangkok, Thailand; Chiang Mai, Thailand
Asia/Vientiane: Vientiane, Laos
Asia/Phnom_Penh: Phnom Penh, Cambodia
Asia/Saigon: Ho Chi Minh City, Vietnam (Saigon)
Asia/Bangkok: Hanoi, Vietnam
Asia/Kuala_Lumpur: Kuala Lumpur, Malaysia
Asia/Singapore: Singapore
Asia/Jakarta: Jakarta, Indonesia
Asia/Makassar: Bali, Indonesia (Denpasar)
Asia/Manila: Manila, Philippines; Cebu, Philippines
Asia/Shanghai: Beijing, China (Peking); Shanghai, China; Guangzhou, China; Shenzhen, China; Chengdu, China
Asia/Hong_Kong: Hong Kong
Asia/Macau: Macau
Asia/Taipei: Taipei, Taiwan
Asia/Seoul: Seoul, South Korea; Busan, South Korea
Asia/Pyongyang: Pyongyang, North Korea
Asia/Tokyo: Tokyo, Japan; Osaka, Japan; Kyoto, Japan; Sapporo, Japan
Asia/Ulaanbaatar: Ulaanbaatar, Mongolia
Africa/Casablanca: Casablanca, Morocco; Marrakesh, Morocco
Africa/Algiers: Algiers, Algeria
Africa/Tunis: Tunis, Tunisia
Africa/Tripoli: Tripoli, Libya
Africa/Cairo: Cairo, Egypt; Alexandria, Egypt
Africa/Khartoum: Khartoum, Sudan
Africa/Juba: Juba, South Sudan
Africa/Addis_Ababa: Addis Ababa, Ethiopia
Africa/Mogadishu: Mogadishu, Somalia
Africa/Nairobi: Nairobi, Kenya
Africa/Kampala: Kampala, Uganda
Africa/Kigali: Kigali, Rwanda
Africa/Dar_es_Salaam: Dar es Salaam, Tanzania
Africa/Dakar: Dakar, Senegal
Africa/Bamako: Bamako, Mali
Africa/Freetown: Freetown, Sierra Leone
Africa/Monrovia: Monrovia, Liberia
Africa/Abidjan: Abidjan, Ivory Coast (Côte d’Ivoire)
Africa/Accra: Accra, Ghana
Africa/Lagos: Lagos, Nigeria; Abuja, Nigeria
Africa/Douala: Douala, Cameroon
Africa/Kinshasa: Kinshasa, DR Congo
Africa/Luanda: Luanda, Angola
Africa/Lusaka: Lusaka, Zambia
Africa/Harare: Harare, Zimbabwe
Africa/Maputo: Maputo, Mozambique
Africa/Gaborone: Gaborone, Botswana
Africa/Windhoek: Windhoek, Namibia
Africa/Johannesburg: Johannesburg, South Africa; Cape Town, South Africa; Durban, South Africa
Indian/Antananarivo: Antananarivo, Madagascar
Indian/Mauritius: Port Louis, Mauritius
Australia/Perth: Perth, Australia
Australia/Darwin: Darwin, Australia
Australia/Adelaide: Adelaide, Australia
Australia/Brisbane: Brisbane, Australia
Australia/Sydney: Sydney, Australia; Canberra, Australia
Australia/Melbourne: Melbourne, Australia
Australia/Hobart: Hobart, Australia (Tasmania)
Pacific/Guam: Hagåtña, Guam
Pacific/Port_Moresby: Port Moresby, Papua New Guinea
Pacific/Noumea: Nouméa, New Caledonia
Pacific/Fiji: Suva, Fiji
Pacific/Auckland: Auckland, New Zealand; Wellington, New Zealand; Christchurch, New Zealand
Pacific/Apia: Apia, Samoa
Pacific/Tongatapu: Nukuʻalofa, Tonga
Pacific/Tahiti: Papeete, Tahiti
`;

export const PLACES = LIST.trim().split("\n").flatMap((line) => {
  const [zone, cities] = line.split(": ");
  return cities.split("; ").map((text) => {
    const [, key, also = ""] = text.match(/^(.*?)(?: \((.*)\))?$/);
    const [name, ...region] = key.split(", ");
    return { key, name, region: region.join(", "), zone, also };
  });
});
const BY_KEY = new Map(PLACES.map((place) => [place.key, place]));
export const findPlace = (key) => BY_KEY.get(key) ?? null;

const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’'ʻ.]/g, "").trim();
/** Places whose name, region or other names hold every word typed, the closest names first. */
export function searchPlaces(text, except = [], limit = 6) {
  const words = plain(text).split(/[\s,]+/).filter(Boolean);
  if (!words.length) return [];
  const rank = ({ name, also }) => (plain(name).startsWith(words.join(" ")) ? 0 : plain(also).split(" ").includes(words[0]) ? 1 : 2);
  return PLACES.filter((place) => {
    const all = plain(`${place.key} ${place.also}`).split(/[\s,]+/);
    return !except.includes(place.key) && words.every((word) => all.some((one) => one.startsWith(word)));
  })
    .map((place) => [rank(place), place])
    .sort((a, b) => a[0] - b[0])
    .slice(0, limit)
    .map(([, place]) => place);
}

const formats = new Map();
function formatIn(zone) {
  if (!formats.has(zone)) {
    formats.set(zone, new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }));
  }
  return formats.get(zone);
}
/** What a clock on the wall there shows, as a date read with its local getters. Null if this browser doesn't know the zone. */
export function wallTime(zone, moment) {
  try {
    const part = Object.fromEntries(formatIn(zone).formatToParts(moment).map(({ type, value }) => [type, Number(value)]));
    return { year: part.year, month: part.month - 1, day: part.day, hour: part.hour, minute: part.minute, second: part.second };
  } catch {
    return null;
  }
}
const asMinutes = ({ year, month, day, hour, minute }) => Date.UTC(year, month, day, hour, minute) / 60_000;
const wallHere = (moment) => {
  const date = new Date(moment);
  return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate(), hour: date.getHours(), minute: date.getMinutes() };
};

const QUARTERS = { 0.25: "¼", 0.5: "½", 0.75: "¾" };
function apart(minutes) {
  if (minutes === 0) return "Same time as you";
  const hours = Math.abs(minutes) / 60;
  const whole = Math.floor(hours);
  const part = QUARTERS[hours - whole] ?? "";
  return `${whole || (part ? "" : 0)}${part} ${hours <= 1 ? "hour" : "hours"} ${minutes > 0 ? "ahead" : "behind"}`;
}
const DAYS = { "-1": "Yesterday", 0: "", 1: "Tomorrow" };
const WORDS = { morning: "Morning", day: "Afternoon", evening: "Evening", night: "Night" };

/** { hour, minute, minutes, apart, day, part, partWord } for one place at one moment, or null. */
export function timeThere(place, moment, here = wallHere(moment)) {
  const there = wallTime(place.zone, moment);
  if (!there) return null;
  const minutes = asMinutes(there) - asMinutes(here);
  const days = Math.round((Date.UTC(there.year, there.month, there.day) - Date.UTC(here.year, here.month, here.day)) / 86_400_000);
  const part = dayPart({ getHours: () => there.hour });
  return { hour: there.hour, minute: there.minute, minutes, apart: apart(minutes), day: DAYS[days] ?? "", part, partWord: WORDS[part] };
}
/** The name of the zone this device is in: "Chicago". */
export function hereName() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  return zone.includes("/") && !zone.startsWith("Etc/") ? zone.split("/").at(-1).replaceAll("_", " ") : "";
}
