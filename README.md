# Sub-Store Scripts

在 Sub-Store 对应的订阅、组合订阅或文件中添加「脚本操作」，选择「链接」，粘贴地址后预览结果。

| 脚本 | 使用位置 | 用途 |
| --- | --- | --- |
| [rename.js](./rename.js) | 订阅、组合订阅 | 按节点名识别地区并编号 |
| [entrance.js](./entrance.js) | 订阅、组合订阅 | 查询节点入口的地区和运营商 |
| [mihomo.js](./mihomo.js) | Mihomo 配置文件 | 生成 DNS、策略组和分流规则 |

## [节点重命名 · rename.js](./rename.js)

按节点名称识别地区，给同名节点分组编号。脚本在本地处理名称，不请求外部服务，也不探测节点的实际出口。

### 快速使用

推荐从这条链接开始。它会加上地区旗帜和两字母代码，隐藏单个节点的序号，保留未识别的名称。

```text
https://raw.githubusercontent.com/KiritoXDone/Sub-Store-Scripts/main/rename.js#flag&out=en&one&nm
```

| 输入 | 输出 |
| --- | --- |
| 香港专线 | 🇭🇰 HK 01 |
| HK02 | 🇭🇰 HK 02 |
| Tokyo 03 | 🇯🇵 JP |
| 未知线路 | 未知线路 |

只需要中文地区名和编号时，使用下面的地址。**不加 `nm` 会过滤未识别的节点**。建议先预览并核对节点数量。

```text
https://raw.githubusercontent.com/KiritoXDone/Sub-Store-Scripts/main/rename.js
```

### 自定义

在地址后加 `#`，多个参数用 `&` 连接。已有脚本链接时，可以替换 `#` 前的地址，保留下表支持的参数。

| 参数 | 用法 |
| --- | --- |
| `in` | 限定识别方式。默认依次尝试中文地名、旗帜、英文地名、地区代码。 |
| `out` | 输出格式。与 `in` 共用取值，默认中文。 |
| `flag` | 添加旗帜。使用 `out=flag` 时只显示一次。 |
| `one` | 同名组只有一个节点时省略 `01`。 |
| `nm` | 将未识别的节点按原名保留在末尾。 |
| `name`、`nf` | `name=线路A` 添加前缀。加上 `nf` 可将前缀放在旗帜前。 |
| `fgf`、`sn` | 分别设置字段间、序号前的分隔符。默认空格，`sn=` 表示紧贴名称。 |
| `blkey` | 保留指定关键词，区分大小写。用 `+` 分隔，`>` 指定替换文本，如 `blkey=IPLC+GPT>AI`。 |
| `blgd` | 保留 IPLC、IEPL、家宽、原生、专线、直连、中转、游戏、PRO 标签。 |
| `bl`、`blpx` | `bl` 显示非 1 倍倍率，识别 `x2`、`0.5x`、`3倍`、`ˣ²` 等。`blpx` 把带标签或倍率的组排到普通组之后。 |
| `nx`、`blnx` | `nx` 仅保留 1 倍或未标倍率的节点。`blnx` 仅保留大于 1 倍的节点。两者互斥。 |
| `clear` | 过滤名称中含流量、到期、官网等提示的条目，先于 `nm` 生效。 |
| `blockquic` | 用 `on` 或 `off` 设置节点的 `block-quic`，省略则保留原值。 |

`in` 和 `out` 支持 `zh` / `cn`（香港）、`en` / `us`（HK）、`flag` / `gq`（🇭🇰）、`quan`（Hong Kong）。自动识别会跳过常用作线路标签的 SS、CF、NF、AI、TV 缩写，需要按地区代码读取时用 `in=en`。

例如，以下链接会将 `东京 IPLC GPT 2x` 改为 `🇯🇵 日本 IPLC AI 2× 01`。

```text
https://raw.githubusercontent.com/KiritoXDone/Sub-Store-Scripts/main/rename.js#flag&blkey=IPLC+GPT%3EAI&bl&nm
```

### 地区数据与测试

脚本内置 249 个 ISO 3166-1 地区代码，中文和英文名称参考 Node.js 的 `Intl.DisplayNames`，并补充常见城市和别名。可在 `regions` 表的对应行末尾添加别名。

使用 Node.js 24 运行 `node --test`，无需安装依赖。

## [入口检测 · entrance.js](./entrance.js)

```text
https://raw.githubusercontent.com/KiritoXDone/Sub-Store-Scripts/main/entrance.js
```

默认使用 HTTP 将节点服务器地址发送给 `ip-api.com` 查询。若只希望本地查询，可在已配置 GeoIP 和 ASN 数据库的环境中添加 `#internal`，并确保节点服务器地址为 IP。脚本不主动解析域名。

原样收录自 [xream/scripts 的 ed9d99b](https://github.com/xream/scripts/blob/ed9d99b10865aaf175cb58d3a5f9dfcf2bf3231b/surge/modules/sub-store-scripts/check/entrance.js)，该文件使用 [GPL-3.0](./LICENSES/entrance-GPL-3.0.txt)。完整参数见脚本开头。

## [Mihomo 分流 · mihomo.js](./mihomo.js)

```text
https://raw.githubusercontent.com/KiritoXDone/Sub-Store-Scripts/main/mihomo.js
```

输入配置需要包含节点或代理提供者。脚本会覆盖 `dns`、`proxy-groups`、`rule-providers` 和 `rules`，并为已有节点开启 UDP。Mihomo 客户端仍会按配置从外部下载规则集和图标。
