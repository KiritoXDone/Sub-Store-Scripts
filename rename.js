// Sub-Store 脚本操作 · https://github.com/KiritoXDone/Sub-Store-Scripts
// 例：rename.js#flag&out=en&one&nm

function operator(proxies) {
    const args = $arguments;
    const input = formatOf(args.in);
    const output = formatOf(args.out) || 'zh';
    // Sub-Store 将 URL 中留空的参数传为 true。
    const prefix = typeof args.name === 'string' ? args.name : '';
    const separator = args.fgf === true ? '' : args.fgf ?? ' ';
    const numberSeparator = args.sn === true ? '' : args.sn ?? ' ';
    const keywords = typeof args.blkey === 'string' ? args.blkey.split('+').map(item => item.split('>')) : [];
    const groups = new Map();
    const unmatched = [];

    for (const proxy of proxies) {
        const name = proxy.name;
        if (args.clear && /流量|到期|过期|套餐|重置|官网|订阅地址|客服|traffic|expires?/i.test(name)) continue;

        const rate = args.bl || args.nx || args.blnx ? multiplier(name) : 1;
        if ((args.nx && rate !== 1) || (args.blnx && rate <= 1)) continue;

        const region = identify(name, input);
        if (!region && !args.nm) continue;
        if (args.blockquic === 'on' || args.blockquic === 'off') proxy['block-quic'] = args.blockquic;
        if (!region) {
            unmatched.push(proxy);
            continue;
        }

        const tags = new Set();
        for (const [key, label = key] of keywords) {
            if (key && label && name.includes(key)) tags.add(label);
        }
        if (args.blgd) {
            for (const tag of name.match(/IPLC|IEPL|家宽|原生|专线|直连|中转|游戏|Pro\b/gi) || []) {
                tags.add(tag.toUpperCase());
            }
        }
        if (args.bl && rate !== 1) tags.add(rate + '×');

        const flag = args.flag && output !== 'flag' ? region.flag : '';
        const parts = args.nf ? [prefix, flag] : [flag, prefix];
        const base = [...parts, region[output], ...tags].filter(Boolean).join(separator);
        if (!groups.has(base)) groups.set(base, { nodes: [], tagged: tags.size > 0 });
        groups.get(base).nodes.push(proxy);
    }

    // 同名节点连续编号。组与组之间保留首次出现的顺序。
    const normal = [];
    const tagged = [];
    for (const [base, group] of groups) {
        const target = args.blpx && group.tagged ? tagged : normal;
        group.nodes.forEach((node, i) => {
            node.name = args.one && group.nodes.length === 1
                ? base
                : base + numberSeparator + String(i + 1).padStart(2, '0');
            target.push(node);
        });
    }
    return normal.concat(tagged, unmatched);
}

function multiplier(name) {
    // JP 01 x2 中，01 是节点序号。
    const match = name.match(/(?:倍率[:：]?|(?:^|[^a-z])[x×])\s*(\d+(?:\.\d+)?)/i)
        || name.match(/(\d+(?:\.\d+)?)\s*(?:倍|[x×](?![a-z]))/i);
    if (match) return Number(match[1]);
    const superscript = name.match(/ˣ([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/);
    return superscript ? Number(superscript[1].replace(/./g, digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(digit))) : 1;
}

function formatOf(value) {
    switch (value) {
        case 'zh': case 'cn': return 'zh';
        case 'en': case 'us': return 'en';
        case 'flag': case 'gq': return 'flag';
        case 'quan': return 'quan';
    }
}

function identify(name, input) {
    if (!input || input === 'zh') {
        const region = matchChinese(name);
        if (region) return region;
    }
    if (!input || input === 'flag') {
        const flag = name.match(/[\u{1f1e6}-\u{1f1ff}]{2}/u);
        if (flag && byFlag.has(flag[0])) return byFlag.get(flag[0]);
    }
    if (!input || input === 'quan') {
        const region = matchEnglish(name.toLowerCase());
        if (region) return region;
    }
    if (!input || input === 'en') {
        // HK01 可识别，但不要把 RUSH、CN2 或流量单位 100GB 当作地区。
        const text = name.replace(/CN2(?:GIA)?|\d+\s*GB\b/gi, ' ');
        for (const word of text.match(/[a-z]+/gi) || []) {
            const code = word.toUpperCase();
            if (!input && /^(SS|CF|NF|AI|TV)$/.test(code)) continue;
            if (byCode.has(code)) return byCode.get(code);
        }
    }
}

function nameMatcher(index, english) {
    // 更长的地名优先匹配，例如“印度尼西亚”和“印度”。
    const alternatives = [...index.keys()]
        .sort((a, b) => b.length - a.length)
        .map(label => label.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'))
        .join('|');
    const pattern = new RegExp(english ? '(?:^|[^a-z])(' + alternatives + ')(?![a-z])' : '(' + alternatives + ')');
    return text => {
        const match = pattern.exec(text);
        return match && index.get(match[1]);
    };
}

// 每行依次为地区代码、中文名、英文名以及可选别名。QuickJS 无需提供 Intl。
const regions = [
    ["AD", "安道尔", "Andorra"],
    ["AE", "阿联酋", "United Arab Emirates", "阿拉伯联合酋长国", "迪拜", "Dubai", "UAE"],
    ["AF", "阿富汗", "Afghanistan"],
    ["AG", "安提瓜和巴布达", "Antigua & Barbuda"],
    ["AI", "安圭拉", "Anguilla"],
    ["AL", "阿尔巴尼亚", "Albania"],
    ["AM", "亚美尼亚", "Armenia"],
    ["AO", "安哥拉", "Angola"],
    ["AQ", "南极洲", "Antarctica"],
    ["AR", "阿根廷", "Argentina", "布宜诺斯艾利斯", "Buenos Aires"],
    ["AS", "美属萨摩亚", "American Samoa"],
    ["AT", "奥地利", "Austria", "维也纳", "Vienna"],
    ["AU", "澳大利亚", "Australia", "澳洲", "悉尼", "墨尔本", "Sydney", "Melbourne", "Brisbane", "Perth"],
    ["AW", "阿鲁巴", "Aruba"],
    ["AX", "奥兰群岛", "Åland Islands"],
    ["AZ", "阿塞拜疆", "Azerbaijan"],
    ["BA", "波斯尼亚和黑塞哥维那", "Bosnia & Herzegovina"],
    ["BB", "巴巴多斯", "Barbados"],
    ["BD", "孟加拉国", "Bangladesh", "孟加拉"],
    ["BE", "比利时", "Belgium", "布鲁塞尔", "Brussels"],
    ["BF", "布基纳法索", "Burkina Faso"],
    ["BG", "保加利亚", "Bulgaria"],
    ["BH", "巴林", "Bahrain"],
    ["BI", "布隆迪", "Burundi"],
    ["BJ", "贝宁", "Benin"],
    ["BL", "圣巴泰勒米", "St. Barthélemy"],
    ["BM", "百慕大", "Bermuda"],
    ["BN", "文莱", "Brunei"],
    ["BO", "玻利维亚", "Bolivia"],
    ["BQ", "荷属加勒比区", "Caribbean Netherlands"],
    ["BR", "巴西", "Brazil", "圣保罗", "Sao Paulo", "São Paulo"],
    ["BS", "巴哈马", "Bahamas"],
    ["BT", "不丹", "Bhutan"],
    ["BV", "布韦岛", "Bouvet Island"],
    ["BW", "博茨瓦纳", "Botswana"],
    ["BY", "白俄罗斯", "Belarus"],
    ["BZ", "伯利兹", "Belize"],
    ["CA", "加拿大", "Canada", "温哥华", "多伦多", "蒙特利尔", "Vancouver", "Toronto", "Montreal"],
    ["CC", "科科斯（基林）群岛", "Cocos (Keeling) Islands"],
    ["CD", "刚果（金）", "Congo - Kinshasa"],
    ["CF", "中非共和国", "Central African Republic"],
    ["CG", "刚果（布）", "Congo - Brazzaville"],
    ["CH", "瑞士", "Switzerland", "苏黎世", "Zurich"],
    ["CI", "科特迪瓦", "Côte d’Ivoire"],
    ["CK", "库克群岛", "Cook Islands"],
    ["CL", "智利", "Chile"],
    ["CM", "喀麦隆", "Cameroon"],
    ["CN", "中国", "China", "中国大陆", "中國", "大陆", "回国", "回國", "北京", "上海", "广州", "深圳", "杭州", "Beijing", "Shanghai"],
    ["CO", "哥伦比亚", "Colombia"],
    ["CR", "哥斯达黎加", "Costa Rica"],
    ["CU", "古巴", "Cuba"],
    ["CV", "佛得角", "Cape Verde"],
    ["CW", "库拉索", "Curaçao"],
    ["CX", "圣诞岛", "Christmas Island"],
    ["CY", "塞浦路斯", "Cyprus"],
    ["CZ", "捷克", "Czechia", "布拉格", "Prague", "Czech Republic"],
    ["DE", "德国", "Germany", "德國", "法兰克福", "法蘭克福", "柏林", "慕尼黑", "Frankfurt", "Berlin", "Munich"],
    ["DJ", "吉布提", "Djibouti"],
    ["DK", "丹麦", "Denmark", "哥本哈根", "Copenhagen"],
    ["DM", "多米尼克", "Dominica"],
    ["DO", "多米尼加共和国", "Dominican Republic"],
    ["DZ", "阿尔及利亚", "Algeria"],
    ["EC", "厄瓜多尔", "Ecuador"],
    ["EE", "爱沙尼亚", "Estonia"],
    ["EG", "埃及", "Egypt"],
    ["EH", "西撒哈拉", "Western Sahara"],
    ["ER", "厄立特里亚", "Eritrea"],
    ["ES", "西班牙", "Spain", "马德里", "巴塞罗那", "Madrid", "Barcelona"],
    ["ET", "埃塞俄比亚", "Ethiopia"],
    ["FI", "芬兰", "Finland", "赫尔辛基", "Helsinki"],
    ["FJ", "斐济", "Fiji"],
    ["FK", "福克兰群岛", "Falkland Islands"],
    ["FM", "密克罗尼西亚", "Micronesia"],
    ["FO", "法罗群岛", "Faroe Islands"],
    ["FR", "法国", "France", "法國", "巴黎", "Paris", "Marseille"],
    ["GA", "加蓬", "Gabon"],
    ["GB", "英国", "United Kingdom", "英國", "伦敦", "倫敦", "曼彻斯特", "London", "Manchester", "Great Britain", "Britain", "UK"],
    ["GD", "格林纳达", "Grenada"],
    ["GE", "格鲁吉亚", "Georgia"],
    ["GF", "法属圭亚那", "French Guiana"],
    ["GG", "根西岛", "Guernsey"],
    ["GH", "加纳", "Ghana"],
    ["GI", "直布罗陀", "Gibraltar"],
    ["GL", "格陵兰", "Greenland"],
    ["GM", "冈比亚", "Gambia"],
    ["GN", "几内亚", "Guinea"],
    ["GP", "瓜德罗普", "Guadeloupe"],
    ["GQ", "赤道几内亚", "Equatorial Guinea"],
    ["GR", "希腊", "Greece"],
    ["GS", "南乔治亚和南桑威奇群岛", "South Georgia & South Sandwich Islands"],
    ["GT", "危地马拉", "Guatemala"],
    ["GU", "关岛", "Guam"],
    ["GW", "几内亚比绍", "Guinea-Bissau"],
    ["GY", "圭亚那", "Guyana"],
    ["HK", "香港", "Hong Kong", "中国香港", "中國香港", "香港岛", "港岛", "深港", "沪港", "广港", "香港特区", "Hongkong", "Hong-Kong"],
    ["HM", "赫德岛和麦克唐纳群岛", "Heard Island & McDonald Islands"],
    ["HN", "洪都拉斯", "Honduras"],
    ["HR", "克罗地亚", "Croatia"],
    ["HT", "海地", "Haiti"],
    ["HU", "匈牙利", "Hungary", "布达佩斯", "Budapest"],
    ["ID", "印度尼西亚", "Indonesia", "印尼", "雅加达", "Jakarta"],
    ["IE", "爱尔兰", "Ireland", "都柏林", "Dublin"],
    ["IL", "以色列", "Israel", "特拉维夫", "Tel Aviv"],
    ["IM", "马恩岛", "Isle of Man"],
    ["IN", "印度", "India", "孟买", "新德里", "班加罗尔", "Mumbai", "New Delhi", "Bangalore"],
    ["IO", "英属印度洋领地", "British Indian Ocean Territory"],
    ["IQ", "伊拉克", "Iraq"],
    ["IR", "伊朗", "Iran"],
    ["IS", "冰岛", "Iceland"],
    ["IT", "意大利", "Italy", "米兰", "罗马", "Milan", "Rome"],
    ["JE", "泽西岛", "Jersey"],
    ["JM", "牙买加", "Jamaica"],
    ["JO", "约旦", "Jordan"],
    ["JP", "日本", "Japan", "东京", "東京", "大阪", "京都", "名古屋", "福冈", "深日", "沪日", "广日", "Tokyo", "Osaka", "Nagoya", "Fukuoka"],
    ["KE", "肯尼亚", "Kenya"],
    ["KG", "吉尔吉斯斯坦", "Kyrgyzstan"],
    ["KH", "柬埔寨", "Cambodia"],
    ["KI", "基里巴斯", "Kiribati"],
    ["KM", "科摩罗", "Comoros"],
    ["KN", "圣基茨和尼维斯", "St. Kitts & Nevis"],
    ["KP", "朝鲜", "North Korea"],
    ["KR", "韩国", "South Korea", "韓國", "首尔", "首爾", "仁川", "釜山", "春川", "Korea", "Seoul", "Incheon", "Busan", "Chuncheon"],
    ["KW", "科威特", "Kuwait"],
    ["KY", "开曼群岛", "Cayman Islands"],
    ["KZ", "哈萨克斯坦", "Kazakhstan"],
    ["LA", "老挝", "Laos"],
    ["LB", "黎巴嫩", "Lebanon"],
    ["LC", "圣卢西亚", "St. Lucia"],
    ["LI", "列支敦士登", "Liechtenstein"],
    ["LK", "斯里兰卡", "Sri Lanka"],
    ["LR", "利比里亚", "Liberia"],
    ["LS", "莱索托", "Lesotho"],
    ["LT", "立陶宛", "Lithuania", "维尔纽斯", "Vilnius"],
    ["LU", "卢森堡", "Luxembourg"],
    ["LV", "拉脱维亚", "Latvia"],
    ["LY", "利比亚", "Libya"],
    ["MA", "摩洛哥", "Morocco"],
    ["MC", "摩纳哥", "Monaco"],
    ["MD", "摩尔多瓦", "Moldova"],
    ["ME", "黑山", "Montenegro"],
    ["MF", "法属圣马丁", "St. Martin"],
    ["MG", "马达加斯加", "Madagascar"],
    ["MH", "马绍尔群岛", "Marshall Islands"],
    ["MK", "北马其顿", "North Macedonia"],
    ["ML", "马里", "Mali"],
    ["MM", "缅甸", "Myanmar"],
    ["MN", "蒙古", "Mongolia"],
    ["MO", "澳门", "Macao", "中国澳门", "中國澳門", "澳門", "Macau"],
    ["MP", "北马里亚纳群岛", "Northern Mariana Islands"],
    ["MQ", "马提尼克", "Martinique"],
    ["MR", "毛里塔尼亚", "Mauritania"],
    ["MS", "蒙特塞拉特", "Montserrat"],
    ["MT", "马耳他", "Malta"],
    ["MU", "毛里求斯", "Mauritius"],
    ["MV", "马尔代夫", "Maldives"],
    ["MW", "马拉维", "Malawi"],
    ["MX", "墨西哥", "Mexico", "墨西哥城", "Mexico City"],
    ["MY", "马来西亚", "Malaysia", "大马", "馬來西亞", "吉隆坡", "Kuala Lumpur"],
    ["MZ", "莫桑比克", "Mozambique"],
    ["NA", "纳米比亚", "Namibia"],
    ["NC", "新喀里多尼亚", "New Caledonia"],
    ["NE", "尼日尔", "Niger"],
    ["NF", "诺福克岛", "Norfolk Island"],
    ["NG", "尼日利亚", "Nigeria"],
    ["NI", "尼加拉瓜", "Nicaragua"],
    ["NL", "荷兰", "Netherlands", "荷蘭", "阿姆斯特丹", "Amsterdam"],
    ["NO", "挪威", "Norway", "奥斯陆", "Oslo"],
    ["NP", "尼泊尔", "Nepal"],
    ["NR", "瑙鲁", "Nauru"],
    ["NU", "纽埃", "Niue"],
    ["NZ", "新西兰", "New Zealand", "新西蘭", "奥克兰", "Auckland"],
    ["OM", "阿曼", "Oman"],
    ["PA", "巴拿马", "Panama"],
    ["PE", "秘鲁", "Peru"],
    ["PF", "法属波利尼西亚", "French Polynesia"],
    ["PG", "巴布亚新几内亚", "Papua New Guinea"],
    ["PH", "菲律宾", "Philippines", "菲律賓", "马尼拉", "Manila"],
    ["PK", "巴基斯坦", "Pakistan"],
    ["PL", "波兰", "Poland", "华沙", "Warsaw"],
    ["PM", "圣皮埃尔和密克隆群岛", "St. Pierre & Miquelon"],
    ["PN", "皮特凯恩群岛", "Pitcairn Islands"],
    ["PR", "波多黎各", "Puerto Rico"],
    ["PS", "巴勒斯坦领土", "Palestinian Territories"],
    ["PT", "葡萄牙", "Portugal", "里斯本", "Lisbon"],
    ["PW", "帕劳", "Palau"],
    ["PY", "巴拉圭", "Paraguay"],
    ["QA", "卡塔尔", "Qatar"],
    ["RE", "留尼汪", "Réunion"],
    ["RO", "罗马尼亚", "Romania", "布加勒斯特", "Bucharest"],
    ["RS", "塞尔维亚", "Serbia"],
    ["RU", "俄罗斯", "Russia", "俄羅斯", "莫斯科", "圣彼得堡", "Moscow", "Saint Petersburg"],
    ["RW", "卢旺达", "Rwanda"],
    ["SA", "沙特阿拉伯", "Saudi Arabia", "沙特", "利雅得", "Riyadh"],
    ["SB", "所罗门群岛", "Solomon Islands"],
    ["SC", "塞舌尔", "Seychelles"],
    ["SD", "苏丹", "Sudan"],
    ["SE", "瑞典", "Sweden", "斯德哥尔摩", "Stockholm"],
    ["SG", "新加坡", "Singapore", "狮城", "獅城", "新嘉坡", "深新", "沪新", "广新"],
    ["SH", "圣赫勒拿", "St. Helena, Ascension & Tristan da Cunha"],
    ["SI", "斯洛文尼亚", "Slovenia"],
    ["SJ", "斯瓦尔巴和扬马延", "Svalbard & Jan Mayen"],
    ["SK", "斯洛伐克", "Slovakia"],
    ["SL", "塞拉利昂", "Sierra Leone"],
    ["SM", "圣马力诺", "San Marino"],
    ["SN", "塞内加尔", "Senegal"],
    ["SO", "索马里", "Somalia"],
    ["SR", "苏里南", "Suriname"],
    ["SS", "南苏丹", "South Sudan"],
    ["ST", "圣多美和普林西比", "São Tomé & Príncipe"],
    ["SV", "萨尔瓦多", "El Salvador"],
    ["SX", "荷属圣马丁", "Sint Maarten"],
    ["SY", "叙利亚", "Syria"],
    ["SZ", "斯威士兰", "Eswatini"],
    ["TC", "特克斯和凯科斯群岛", "Turks & Caicos Islands"],
    ["TD", "乍得", "Chad"],
    ["TF", "法属南部领地", "French Southern and Antarctic Lands"],
    ["TG", "多哥", "Togo"],
    ["TH", "泰国", "Thailand", "泰國", "曼谷", "Bangkok"],
    ["TJ", "塔吉克斯坦", "Tajikistan"],
    ["TK", "托克劳", "Tokelau"],
    ["TL", "东帝汶", "Timor-Leste"],
    ["TM", "土库曼斯坦", "Turkmenistan"],
    ["TN", "突尼斯", "Tunisia"],
    ["TO", "汤加", "Tonga"],
    ["TR", "土耳其", "Turkey", "伊斯坦布尔", "Türkiye", "Istanbul"],
    ["TT", "特立尼达和多巴哥", "Trinidad & Tobago"],
    ["TV", "图瓦卢", "Tuvalu"],
    ["TW", "台湾", "Taiwan", "中国台湾", "中國台灣", "中國臺灣", "台灣", "臺灣", "台北", "臺北", "新北", "高雄", "台中", "台南", "Taipei", "Kaohsiung"],
    ["TZ", "坦桑尼亚", "Tanzania"],
    ["UA", "乌克兰", "Ukraine", "基辅", "Kyiv", "Kiev"],
    ["UG", "乌干达", "Uganda"],
    ["UM", "美国本土外小岛屿", "U.S. Outlying Islands"],
    ["US", "美国", "United States", "美國", "洛杉矶", "洛杉磯", "硅谷", "矽谷", "圣何塞", "旧金山", "纽约", "紐約", "西雅图", "芝加哥", "达拉斯", "迈阿密", "波特兰", "华盛顿", "拉斯维加斯", "深美", "沪美", "广美", "USA", "America", "Los Angeles", "Silicon Valley", "San Jose", "San Francisco", "New York", "Seattle", "Chicago", "Dallas", "Miami", "Portland", "Washington", "Las Vegas"],
    ["UY", "乌拉圭", "Uruguay"],
    ["UZ", "乌兹别克斯坦", "Uzbekistan"],
    ["VA", "梵蒂冈", "Vatican City"],
    ["VC", "圣文森特和格林纳丁斯", "St. Vincent & Grenadines"],
    ["VE", "委内瑞拉", "Venezuela"],
    ["VG", "英属维尔京群岛", "British Virgin Islands"],
    ["VI", "美属维尔京群岛", "U.S. Virgin Islands"],
    ["VN", "越南", "Vietnam", "河内", "胡志明", "Hanoi", "Ho Chi Minh"],
    ["VU", "瓦努阿图", "Vanuatu"],
    ["WF", "瓦利斯和富图纳", "Wallis & Futuna"],
    ["WS", "萨摩亚", "Samoa"],
    ["YE", "也门", "Yemen"],
    ["YT", "马约特", "Mayotte"],
    ["ZA", "南非", "South Africa", "约翰内斯堡", "Johannesburg"],
    ["ZM", "赞比亚", "Zambia"],
    ["ZW", "津巴布韦", "Zimbabwe"],
];

const byCode = new Map();
const byFlag = new Map();
const chinese = new Map();
const english = new Map();
for (const [en, zh, quan, ...aliases] of regions) {
    const flag = String.fromCodePoint(...[...en].map(letter => 0x1f1e6 + letter.charCodeAt(0) - 65));
    const region = { en, zh, quan, flag };
    byCode.set(en, region);
    byFlag.set(flag, region);
    for (const label of [zh, quan, ...aliases]) {
        if (/[\u4e00-\u9fff]/.test(label)) chinese.set(label, region);
        else if (/^[A-Z]{2,3}$/.test(label)) byCode.set(label, region);
        else english.set(label.toLowerCase(), region);
    }
}
const matchChinese = nameMatcher(chinese, false);
const matchEnglish = nameMatcher(english, true);
