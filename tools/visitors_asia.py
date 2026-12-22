# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""The guide for first-time visitors in Traditional and Simplified Chinese, Japanese and Korean: /zh-hant/, /zh-hans/, /ja/, /ko/.

Same facts as the English guide (VISITOR_TIPS in tools/places.py and "visitor" per city in tools/places.json): when one
of them changes there, change it here too. Terms follow tools/l10n/glossary.json in the app repository. Written without a
native speaker: have the texts checked before a campaign leans on them.

Run after tools/local.py: python3 tools/visitors_asia.py   (--check: only report pages that are out of date)
"""
import sys

import local
import places
from places import BASE, ROOT, block, esc

UPDATED = "2026-12-22"
ORDER = ["vienna", "prague", "budapest", "munich", "berlin", "paris", "rome", "florence", "venice", "barcelona", "lisbon", "amsterdam", "london", "dublin", "zurich"]

T = {
    "zh-Hant": {
        "og": "zh_TW", "slug": "zh-hant", "label": "繁體中文",
        "title": "歐洲大眾運輸指南：地鐵、火車、機場交通與免費 App | Publit",
        "desc": "第一次到歐洲搭地鐵、路面電車、巴士和火車？車票、打票、感應支付和 15 座城市的機場交通一次看懂，還有免費的路線規劃 App。",
        "h1": "第一次在歐洲搭大眾運輸，看這篇就夠。",
        "sub": "歐洲城市不開車也很好玩，只要先知道幾個當地規則。這裡整理了最容易踩雷的地方，以及 15 座城市從機場進市區的方式。",
        "apps": ("下載 iPhone 版", "Android 版", "網頁版路線規劃（英文）"),
        "tips_h": "上車前先知道",
        "tips": [("一張票通用地鐵、電車和巴士", "多數城市使用同一種計時票，可搭地鐵、路面電車、巴士和市區火車。機場常是例外：巴黎、維也納、柏林、慕尼黑和巴塞隆納往機場需要特別票或加購。"),
                 ("沒有閘門不代表免費", "維也納、柏林、慕尼黑、布拉格和蘇黎世可以直接走上月台。查票員穿便服，當場開罰，所以上車前一定要有有效車票。"),
                 ("紙本車票要打票", "許多紙本車票要在車站入口或車上的小機器打票後才生效。App 車票和感應支付不用打票。"),
                 ("感應支付越來越普及", "倫敦、阿姆斯特丹、里斯本、羅馬地鐵和布達佩斯地鐵，可以直接用感應式信用卡或手機。巴黎和都柏林還不普及，請先買票或交通卡。"),
                 ("該刷出站就要刷", "倫敦、阿姆斯特丹和里斯本地鐵進出站都要用同一張卡感應。同行的人每人要用自己的卡。"),
                 ("城市之間的火車", "長途火車提早訂最便宜，法國、義大利和西班牙的高鐵需要訂位。區域火車買票就能搭。住在歐洲以外的旅客可以使用 Eurail 通票；Interrail 是給歐洲居民的。"),
                 ("週日、深夜與罷工", "週日和國定假日班次較少，許多城市午夜後改由夜間巴士行駛。法國和義大利的罷工會事先公告，出發當天記得查看運行異常。")],
        "cities_h": "從機場進市區：15 座城市", "guide": "城市指南（英文）",
        "cities": {
            "vienna": ("維也納", "機場在市區票價區之外，請買包含機場的車票，搭 S-Bahn 或 ÖBB 火車。City Airport Train 較快，但另外計價。"),
            "prague": ("布拉格", "沒有火車到機場。Airport Express（AE）巴士直達中央車站，另外計價；市區巴士用一般車票即可轉乘地鐵 A 線或 B 線。"),
            "budapest": ("布達佩斯", "100E 巴士直達市中心，另外計價，上車可感應刷卡。200E 巴士接地鐵 M3 線，一般車票即可。"),
            "munich": ("慕尼黑", "S1 和 S8 約每 10 分鐘一班往市區。Airport-City-Day-Ticket 包含機場來回與全市一日交通。"),
            "berlin": ("柏林", "BER 機場在 C 區，需要 ABC 區車票。機場快線 FEX、區域火車和 S-Bahn 都用同一張票。"),
            "paris": ("巴黎", "戴高樂機場搭 RER B 到巴黎北站和 Châtelet；奧利機場搭地鐵 14 號線。兩者都要買機場專用票。"),
            "rome": ("羅馬", "Leonardo Express 從菲烏米奇諾機場直達 Termini 車站；區域火車 FL1 較便宜。兩者都不能用一般市區車票。"),
            "florence": ("佛羅倫斯", "路面電車 T2 線從機場到 Santa Maria Novella 車站約 20 分鐘，一般車票即可。"),
            "venice": ("威尼斯", "從馬可波羅機場搭巴士到羅馬廣場約 25 至 30 分鐘；Alilaguna 船直達本島，但較花時間。"),
            "barcelona": ("巴塞隆納", "地鐵 L9 Sud 需要機場專用票，Hola Barcelona 也可使用，T-casual 不行。第二航廈的 R2 Nord 火車可用 T-casual。"),
            "lisbon": ("里斯本", "地鐵紅線從機場進市區，在 Alameda 或 São Sebastião 轉乘往市中心。"),
            "amsterdam": ("阿姆斯特丹", "從史基浦機場搭火車到中央車站約 15 至 20 分鐘，每小時數班，在閘門感應卡片即可。"),
            "london": ("倫敦", "從希斯洛機場搭 Piccadilly 線或 Elizabeth 線，可感應支付，按一般 TfL 票價。Heathrow Express 較快但較貴。"),
            "dublin": ("都柏林", "沒有火車到機場。Dublin Bus 16 和 41 路可用 Leap Card；機場快速巴士另外計價。"),
            "zurich": ("蘇黎世", "火車每隔幾分鐘一班，約 10 至 15 分鐘到 Zürich HB。機場在不同區段，請買包含機場的車票。")},
        "features_h": "Publit 能幫你什麼",
        "features": [("整個歐洲，一個 App", "地鐵、路面電車、巴士和火車一起規劃，跨國也可以，不必每到一座城市就換 App。"),
                     ("附近的發車時間", "看看下一班車什麼時候來；業者有提供時，會顯示即時時間。"),
                     ("該下車時提醒你", "跟著行程走，下車前收到提醒，轉乘時告訴你去哪裡搭車。"),
                     ("App 有繁體中文", "免費、沒有廣告、不用註冊，也不追蹤你。")],
        "faq_h": "常見問題",
        "faq": [("每座城市都要下載不同的 App 嗎？", "不用。Publit 一個 App 就能規劃歐洲各城市和跨國的行程，免費，也不用註冊。買票時，當地業者的 App 還是很方便。"),
                ("可以用我的信用卡搭車嗎？", "支援感應支付的地方（倫敦、阿姆斯特丹、里斯本、羅馬和布達佩斯地鐵、許多巴士），Visa、Mastercard 感應卡和手機錢包通常都能用。銀行可能收取海外交易手續費。其他地方可在售票機刷卡。"),
                ("該買 Eurail 通票嗎？", "看你搭幾次長途火車。多次或臨時決定的長途旅程，通票較划算；只有兩三段且已排定，提早買票通常更便宜。部分高鐵即使有通票也要訂位。"),
                ("可以在 Publit 買票嗎？", "目前還不行。Publit 會顯示路線，並連到業者的官方售票頁面。")],
    },
    "zh-Hans": {
        "og": "zh_CN", "slug": "zh-hans", "label": "简体中文",
        "title": "欧洲公共交通指南：地铁、火车、机场交通和免费 App | Publit",
        "desc": "第一次在欧洲坐地铁、有轨电车、公交和火车？车票、打票、非接触支付和 15 座城市的机场交通，一页看懂，还有免费的路线规划 App。",
        "h1": "第一次在欧洲坐公共交通，看这一页就够。",
        "sub": "在欧洲城市不开车也很方便，只要先了解几条当地规则。这里整理了游客最容易忽略的地方，以及 15 座城市从机场到市区的方式。",
        "apps": ("下载 iPhone 版", "Android 版", "网页版路线规划（英文）"),
        "tips_h": "上车前先了解",
        "tips": [("一张票通用地铁、电车和公交", "多数城市使用同一种计时票，可乘地铁、有轨电车、公交和市区火车。机场常常例外：去巴黎、维也纳、柏林、慕尼黑和巴塞罗那的机场需要专用票或补票。"),
                 ("没有闸机不等于免费", "在维也纳、柏林、慕尼黑、布拉格和苏黎世可以直接走上站台。查票员穿便衣，当场罚款，所以上车前一定要有有效车票。"),
                 ("纸质车票要打票", "很多纸质车票要在车站入口或车上的小机器上打票后才生效。App 车票和非接触支付不用打票。"),
                 ("非接触支付越来越普及", "在伦敦、阿姆斯特丹、里斯本、罗马地铁和布达佩斯地铁，可以直接用非接触银行卡或手机。巴黎和都柏林还不普及，请先买票或交通卡。"),
                 ("该刷卡出站就要刷", "伦敦、阿姆斯特丹和里斯本地铁进出站都要刷同一张卡。同行的人每人要用自己的卡。"),
                 ("城市之间的火车", "长途火车提前订最便宜，法国、意大利和西班牙的高铁需要订座。区域火车买票就能坐。住在欧洲以外的旅客可以用 Eurail 通票；Interrail 面向欧洲居民。"),
                 ("周日、深夜和罢工", "周日和公共假日班次较少，很多城市午夜后改开夜班公交。法国和意大利的罢工会提前公布，出发当天记得查看运营异常。")],
        "cities_h": "从机场到市区：15 座城市", "guide": "城市指南（英文）",
        "cities": {
            "vienna": ("维也纳", "机场在市区票价区之外，请买包含机场的车票，乘 S-Bahn 或 ÖBB 火车。City Airport Train 更快，但单独计价。"),
            "prague": ("布拉格", "没有火车到机场。Airport Express（AE）巴士直达中央火车站，单独计价；市区公交用普通车票即可换乘地铁 A 线或 B 线。"),
            "budapest": ("布达佩斯", "100E 路公交直达市中心，单独计价，上车可刷卡。200E 路接地铁 M3 线，普通车票即可。"),
            "munich": ("慕尼黑", "S1 和 S8 约每 10 分钟一班开往市区。Airport-City-Day-Ticket 包含机场往返和全市一日交通。"),
            "berlin": ("柏林", "BER 机场在 C 区，需要 ABC 区车票。机场快线 FEX、区域火车和 S-Bahn 都用同一张票。"),
            "paris": ("巴黎", "戴高乐机场乘 RER B 到巴黎北站和 Châtelet；奥利机场乘地铁 14 号线。两者都要买机场专用票。"),
            "rome": ("罗马", "Leonardo Express 从菲乌米奇诺机场直达 Termini 火车站；区域火车 FL1 更便宜。两者都不能用普通市区车票。"),
            "florence": ("佛罗伦萨", "有轨电车 T2 线从机场到 Santa Maria Novella 火车站约 20 分钟，普通车票即可。"),
            "venice": ("威尼斯", "从马可波罗机场乘公交到罗马广场约 25 至 30 分钟；Alilaguna 船直达本岛，但用时更长。"),
            "barcelona": ("巴塞罗那", "地铁 L9 Sud 需要机场专用票，Hola Barcelona 也可使用，T-casual 不行。2 号航站楼的 R2 Nord 火车可用 T-casual。"),
            "lisbon": ("里斯本", "地铁红线从机场进市区，在 Alameda 或 São Sebastião 换乘去市中心。"),
            "amsterdam": ("阿姆斯特丹", "从史基浦机场乘火车到中央火车站约 15 至 20 分钟，每小时数班，在闸机刷卡即可。"),
            "london": ("伦敦", "从希思罗机场乘 Piccadilly 线或 Elizabeth 线，可用非接触支付，按普通 TfL 票价。Heathrow Express 更快但更贵。"),
            "dublin": ("都柏林", "没有火车到机场。Dublin Bus 16 路和 41 路可用 Leap Card；机场快速巴士单独计价。"),
            "zurich": ("苏黎世", "火车每隔几分钟一班，约 10 至 15 分钟到 Zürich HB。机场在另一个票价区，请买包含机场的车票。")},
        "features_h": "Publit 能帮你什么",
        "features": [("整个欧洲，一个 App", "地铁、有轨电车、公交和火车一起规划，跨国也可以，不用每到一座城市就换 App。"),
                     ("附近的发车时间", "看看下一班车什么时候来；运营商提供数据时，会显示实时时间。"),
                     ("该下车时提醒你", "跟着行程走，下车前收到提醒，换乘时告诉你去哪里坐车。"),
                     ("App 有简体中文", "免费、没有广告、无需注册，也不跟踪你。")],
        "faq_h": "常见问题",
        "faq": [("每座城市都要下载不同的 App 吗？", "不用。Publit 一个 App 就能规划欧洲各城市和跨国的行程，免费，也无需注册。买票时，当地运营商的 App 还是很方便。"),
                ("可以用我的银行卡乘车吗？", "支持非接触支付的地方（伦敦、阿姆斯特丹、里斯本、罗马和布达佩斯地铁、很多公交），Visa、Mastercard 非接触卡和手机钱包通常都能用。银行可能收取境外交易手续费。其他地方可在售票机刷卡。"),
                ("该买 Eurail 通票吗？", "看你坐几次长途火车。多次或临时决定的长途旅程，通票更划算；只有两三段且已定好，提前买票通常更便宜。部分高铁即使有通票也要订座。"),
                ("可以在 Publit 买票吗？", "目前还不行。Publit 会显示路线，并链接到运营商的官方售票页面。")],
    },
    "ja": {
        "og": "ja_JP", "slug": "ja", "label": "日本語",
        "title": "ヨーロッパの公共交通ガイド：地下鉄・鉄道・空港アクセスと無料アプリ | Publit",
        "desc": "初めてのヨーロッパで地下鉄、トラム、バス、鉄道に乗る方へ。チケット、刻印、タッチ決済、15 都市の空港アクセスと、無料の経路検索アプリを紹介します。",
        "h1": "初めてのヨーロッパ、公共交通の乗り方。",
        "sub": "ヨーロッパの街は、いくつかのルールを知っておけば車なしで快適に回れます。旅行者が戸惑いやすい点と、15 都市の空港から市内への行き方をまとめました。",
        "apps": ("iPhone 版をダウンロード", "Android 版", "ブラウザで経路検索（英語）"),
        "tips_h": "乗る前に知っておきたいこと",
        "tips": [("地下鉄もトラムもバスも同じチケット", "多くの都市では、時間制のチケット 1 枚で地下鉄、トラム、バス、近郊列車に乗れます。空港は例外が多く、パリ、ウィーン、ベルリン、ミュンヘン、バルセロナでは専用または追加のチケットが必要です。"),
                 ("改札がなくても無料ではありません", "ウィーン、ベルリン、ミュンヘン、プラハ、チューリッヒでは、そのままホームに入れます。私服の検札係がその場で罰金を科すため、乗る前に必ず有効なチケットを用意してください。"),
                 ("紙のチケットは刻印が必要", "紙のチケットの多くは、駅の入口や車内の小さな機械で刻印して初めて有効になります。アプリのチケットとタッチ決済は刻印不要です。"),
                 ("タッチ決済が広がっています", "ロンドン、アムステルダム、リスボン、ローマとブダペストの地下鉄では、タッチ決済対応のカードやスマートフォンで乗れます。パリとダブリンではまだ限られるため、チケットか交通カードを購入してください。"),
                 ("降りるときのタッチも忘れずに", "ロンドン、アムステルダム、リスボンの地下鉄では、乗るときと降りるときに同じカードをタッチします。カードは 1 人 1 枚必要です。"),
                 ("都市間の列車", "長距離列車は早めの予約が最もお得です。フランス、イタリア、スペインの高速列車は座席の予約が必要です。地域列車は予約なしで乗れます。ヨーロッパ以外に住む方は Eurail パスを使えます。Interrail はヨーロッパ在住者向けです。"),
                 ("日曜、深夜、ストライキ", "日曜と祝日は本数が減り、多くの都市では深夜 0 時以降は夜行バスになります。フランスとイタリアのストライキは事前に告知されるので、当日の運行情報を確認してください。")],
        "cities_h": "空港から市内へ：15 都市", "guide": "都市ガイド（英語）",
        "cities": {
            "vienna": ("ウィーン", "空港は市内運賃の区間外です。空港を含むチケットを買い、S-Bahn か ÖBB の列車に乗ります。City Airport Train は速いですが、別料金です。"),
            "prague": ("プラハ", "空港への鉄道はありません。Airport Express（AE）バスは中央駅行きで別料金です。市内バスなら通常のチケットで地下鉄 A 線または B 線に接続します。"),
            "budapest": ("ブダペスト", "100E 番バスは中心部行きで別料金です。乗車口でカードをタッチできます。200E 番バスは通常のチケットで地下鉄 M3 線に接続します。"),
            "munich": ("ミュンヘン", "S1 と S8 が約 10 分間隔で市内へ走ります。Airport-City-Day-Ticket なら、空港への移動と市内全域が 1 日乗り放題です。"),
            "berlin": ("ベルリン", "BER 空港は C ゾーンにあるため、ABC ゾーンのチケットが必要です。空港特急 FEX、地域列車、S-Bahn に同じチケットで乗れます。"),
            "paris": ("パリ", "シャルル・ド・ゴール空港からは RER B で北駅と Châtelet へ、オルリー空港からは地下鉄 14 号線です。どちらも空港専用チケットが必要です。"),
            "rome": ("ローマ", "フィウミチーノ空港からは Leonardo Express がテルミニ駅まで直通です。地域列車 FL1 のほうが安く行けます。どちらも市内用チケットでは乗れません。"),
            "florence": ("フィレンツェ", "トラム T2 線で空港から Santa Maria Novella 駅まで約 20 分です。通常のチケットで乗れます。"),
            "venice": ("ヴェネツィア", "マルコ・ポーロ空港からローマ広場までバスで約 25〜30 分です。Alilaguna の船は本島へ直行しますが、時間がかかります。"),
            "barcelona": ("バルセロナ", "地下鉄 L9 Sud には空港専用チケットが必要です。Hola Barcelona は使えますが、T-casual は使えません。第 2 ターミナルの R2 Nord 線では T-casual が使えます。"),
            "lisbon": ("リスボン", "地下鉄レッドラインで市内へ行けます。中心部へは Alameda か São Sebastião で乗り換えます。"),
            "amsterdam": ("アムステルダム", "スキポール空港から中央駅まで列車で約 15〜20 分、1 時間に数本あります。改札でカードをタッチして乗れます。"),
            "london": ("ロンドン", "ヒースロー空港からは Piccadilly 線と Elizabeth 線にタッチ決済で乗れ、運賃は通常の TfL 運賃です。Heathrow Express は速いですが高めです。"),
            "dublin": ("ダブリン", "空港への鉄道はありません。Dublin Bus の 16 番と 41 番で Leap Card が使えます。急行バスは別料金です。"),
            "zurich": ("チューリッヒ", "Zürich HB まで列車で約 10〜15 分、数分おきに出ています。空港は別のゾーンなので、空港を含むチケットを買ってください。")},
        "features_h": "Publit でできること",
        "features": [("ヨーロッパ全域をひとつのアプリで", "地下鉄、トラム、バス、鉄道をまとめて検索。国境を越える経路にも対応し、都市ごとにアプリを替える必要がありません。"),
                     ("近くの発車時刻", "次の便がいつ来るかすぐわかります。事業者が公開している場合はリアルタイムの時刻を表示します。"),
                     ("降りる前にお知らせ", "乗車中は案内が続き、降りる駅の手前で通知します。乗り換えではどこから乗るかも表示します。"),
                     ("アプリは日本語対応", "無料、広告なし、登録不要。行動の追跡もしません。")],
        "faq_h": "よくある質問",
        "faq": [("都市ごとに別のアプリが必要ですか？", "いいえ。Publit なら、ヨーロッパ各地の市内移動も国をまたぐ移動もひとつのアプリで検索できます。無料で登録も不要です。チケットの購入には、現地の事業者のアプリも便利です。"),
                ("日本のクレジットカードで乗れますか？", "タッチ決済に対応している場所（ロンドン、アムステルダム、リスボン、ローマとブダペストの地下鉄、多くのバス）では、Visa と Mastercard のタッチ決済やスマートフォンのウォレットが通常使えます。カード会社の海外利用手数料がかかる場合があります。そのほかの場所では券売機でカードが使えます。"),
                ("Eurail パスは買うべきですか？", "長距離の移動回数によります。長距離を何度も、または予定を決めずに移動するならパスがお得です。2〜3 回だけで日程が決まっているなら、早めに買うチケットのほうが安いことが多いです。パスがあっても座席予約が必要な高速列車があります。"),
                ("Publit でチケットを買えますか？", "今はまだ買えません。Publit は経路を表示し、事業者の公式販売ページへのリンクを案内します。")],
    },
    "ko": {
        "og": "ko_KR", "slug": "ko", "label": "한국어",
        "title": "유럽 대중교통 가이드: 지하철, 기차, 공항 이동과 무료 앱 | Publit",
        "desc": "유럽에서 지하철, 트램, 버스, 기차를 처음 타시나요? 티켓, 개찰, 비접촉 결제, 15개 도시의 공항 이동 방법과 무료 경로 검색 앱을 한눈에 확인하세요.",
        "h1": "처음 타는 유럽 대중교통, 이것만 알면 됩니다.",
        "sub": "유럽 도시는 몇 가지 규칙만 알면 차 없이도 다니기 쉽습니다. 여행자가 자주 놓치는 점과 15개 도시의 공항에서 시내로 가는 방법을 정리했습니다.",
        "apps": ("iPhone 앱 다운로드", "Android 앱", "웹에서 경로 검색(영어)"),
        "tips_h": "타기 전에 알아 두세요",
        "tips": [("티켓 한 장으로 지하철, 트램, 버스까지", "대부분의 도시는 시간제 티켓 한 장으로 지하철, 트램, 버스, 도시 철도를 모두 탈 수 있습니다. 공항은 예외가 많아 파리, 빈, 베를린, 뮌헨, 바르셀로나에서는 전용 티켓이나 추가 티켓이 필요합니다."),
                 ("개찰구가 없어도 무료가 아닙니다", "빈, 베를린, 뮌헨, 프라하, 취리히에서는 바로 승강장으로 들어갈 수 있습니다. 사복 검표원이 현장에서 벌금을 부과하니 타기 전에 유효한 티켓을 준비하세요."),
                 ("종이 티켓은 개찰기에 찍으세요", "종이 티켓은 역 입구나 차 안의 작은 기계에 찍어야 유효한 경우가 많습니다. 앱 티켓과 비접촉 결제는 찍지 않아도 됩니다."),
                 ("비접촉 결제가 늘고 있습니다", "런던, 암스테르담, 리스본, 로마 지하철, 부다페스트 지하철에서는 비접촉 카드나 휴대전화로 바로 탈 수 있습니다. 파리와 더블린은 아직 제한적이니 티켓이나 교통카드를 구입하세요."),
                 ("내릴 때도 태그하세요", "런던, 암스테르담, 리스본 지하철은 탈 때와 내릴 때 같은 카드를 태그합니다. 일행은 각자 자기 카드를 써야 합니다."),
                 ("도시 간 기차", "장거리 열차는 일찍 예약할수록 저렴하고, 프랑스, 이탈리아, 스페인의 고속열차는 좌석 예약이 필요합니다. 지역 열차는 예약 없이 탈 수 있습니다. 유럽 밖에 거주하는 여행자는 Eurail 패스를 쓸 수 있고, Interrail은 유럽 거주자용입니다."),
                 ("일요일, 심야, 파업", "일요일과 공휴일에는 운행 횟수가 줄고, 많은 도시에서 자정 이후에는 심야 버스가 다닙니다. 프랑스와 이탈리아의 파업은 미리 공지되니 당일 운행 정보를 확인하세요.")],
        "cities_h": "공항에서 시내로: 15개 도시", "guide": "도시 가이드(영어)",
        "cities": {
            "vienna": ("빈", "공항은 시내 요금 구역 밖에 있습니다. 공항이 포함된 티켓을 사서 S-Bahn이나 ÖBB 열차를 타세요. City Airport Train은 더 빠르지만 요금이 별도입니다."),
            "prague": ("프라하", "공항까지 가는 기차는 없습니다. Airport Express(AE) 버스는 중앙역까지 가며 요금이 별도입니다. 시내버스는 일반 티켓으로 지하철 A선이나 B선에 연결됩니다."),
            "budapest": ("부다페스트", "100E 버스는 도심까지 가며 요금이 별도이고, 탈 때 카드를 태그할 수 있습니다. 200E 버스는 일반 티켓으로 지하철 M3선에 연결됩니다."),
            "munich": ("뮌헨", "S1과 S8이 약 10분 간격으로 시내까지 갑니다. Airport-City-Day-Ticket으로 공항 이동과 시내 전역을 하루 동안 이용할 수 있습니다."),
            "berlin": ("베를린", "BER 공항은 C 구역이라 ABC 구역 티켓이 필요합니다. 공항 급행 FEX, 지역 열차, S-Bahn 모두 같은 티켓으로 탑니다."),
            "paris": ("파리", "샤를 드골 공항에서는 RER B를 타고 파리 북역과 Châtelet로, 오를리 공항에서는 지하철 14호선을 타세요. 둘 다 공항 전용 티켓이 필요합니다."),
            "rome": ("로마", "피우미치노 공항에서 Leonardo Express가 테르미니역까지 직행합니다. 지역 열차 FL1은 더 저렴합니다. 둘 다 일반 시내 티켓으로는 탈 수 없습니다."),
            "florence": ("피렌체", "트램 T2 노선이 공항에서 Santa Maria Novella역까지 약 20분 걸리며, 일반 티켓으로 탈 수 있습니다."),
            "venice": ("베네치아", "마르코 폴로 공항에서 로마 광장까지 버스로 약 25~30분 걸립니다. Alilaguna 배는 본섬까지 바로 가지만 더 오래 걸립니다."),
            "barcelona": ("바르셀로나", "지하철 L9 Sud는 공항 전용 티켓이 필요하고, Hola Barcelona는 쓸 수 있지만 T-casual은 안 됩니다. 2터미널의 R2 Nord 열차는 T-casual로 탈 수 있습니다."),
            "lisbon": ("리스본", "지하철 레드 라인이 공항에서 시내로 갑니다. 도심은 Alameda나 São Sebastião에서 환승하세요."),
            "amsterdam": ("암스테르담", "스히폴 공항에서 중앙역까지 기차로 약 15~20분이며 한 시간에 여러 번 다닙니다. 개찰구에서 카드를 태그하면 됩니다."),
            "london": ("런던", "히스로 공항에서 Piccadilly 노선과 Elizabeth 노선은 비접촉 결제가 되고 일반 TfL 요금입니다. Heathrow Express는 더 빠르지만 비쌉니다."),
            "dublin": ("더블린", "공항까지 가는 기차는 없습니다. Dublin Bus 16번과 41번은 Leap Card로 탈 수 있고, 급행 버스는 요금이 별도입니다."),
            "zurich": ("취리히", "Zürich HB까지 기차로 약 10~15분이며 몇 분마다 다닙니다. 공항은 다른 구역이니 공항이 포함된 티켓을 구입하세요.")},
        "features_h": "Publit으로 할 수 있는 일",
        "features": [("유럽 전역을 앱 하나로", "지하철, 트램, 버스, 기차를 한 번에 검색하고 국경을 넘는 경로도 찾습니다. 도시마다 앱을 바꿀 필요가 없습니다."),
                     ("근처 출발 시간", "다음 차가 언제 오는지 바로 확인하세요. 운영사가 제공하는 곳에서는 실시간 시간을 보여 줍니다."),
                     ("내리기 전에 알림", "이동 중에 계속 안내하고, 내릴 곳에 가까워지면 알려 줍니다. 환승할 때는 어디서 타는지도 보여 줍니다."),
                     ("한국어 앱", "무료이고 광고가 없으며 가입도 추적도 없습니다.")],
        "faq_h": "자주 묻는 질문",
        "faq": [("도시마다 다른 앱이 필요한가요?", "아니요. Publit 앱 하나로 유럽 도시 안 이동과 국가 간 이동을 모두 검색할 수 있습니다. 무료이며 가입도 필요 없습니다. 티켓을 살 때는 현지 운영사 앱도 편리합니다."),
                ("한국 신용카드로 탈 수 있나요?", "비접촉 결제가 되는 곳(런던, 암스테르담, 리스본, 로마와 부다페스트 지하철, 많은 버스)에서는 Visa와 Mastercard 비접촉 카드나 휴대전화 지갑을 대체로 쓸 수 있습니다. 카드사의 해외 이용 수수료가 붙을 수 있습니다. 다른 곳에서는 발매기에서 카드를 쓸 수 있습니다."),
                ("Eurail 패스를 사야 하나요?", "장거리 이동 횟수에 따라 다릅니다. 장거리를 여러 번 타거나 즉흥적으로 다닌다면 패스가 유리하고, 정해진 두세 번이라면 미리 사는 티켓이 더 저렴한 경우가 많습니다. 일부 고속열차는 패스가 있어도 좌석 예약이 필요합니다."),
                ("Publit에서 티켓을 살 수 있나요?", "아직은 안 됩니다. Publit은 경로를 보여 주고 운영사의 공식 판매 페이지로 연결합니다.")],
    },
}


def page(lang, cities):
    t = T[lang]
    path, prefix = t["slug"] + "/", "../"
    local.T[lang] = t  # shell() and faq() read the language from there
    assert set(t["cities"]) == set(ORDER)
    rows = [f'      <article class="card"><h3>{esc(t["cities"][s][0])}</h3><p>{esc(t["cities"][s][1])}</p>'
            f'<p><a href="{prefix}{places.city_path(cities[s], "en")}#visitors" hreflang="en">{esc(t["guide"])}</a></p></article>' for s in ORDER]
    faq_html, faq_ld = local.faq(t, t["faq"], BASE + path, lang)
    others = "".join(f'<a class="key" href="{prefix}{o["slug"]}/" hreflang="{k}" lang="{k}">{esc(o["label"])}</a>' for k, o in T.items() if k != lang)
    body = [f'  <h1>{esc(t["h1"])}</h1>', f'  <p class="rp-sub">{esc(t["sub"])}</p>',
            local.buttons(t, prefix, f'{places.HUB["en"]}/{places.VISITORS["en"]}/'),
            f'  <div class="rp-info">\n    <h2>{esc(t["tips_h"])}</h2>\n{local.cards(t["tips"])}\n  </div>',
            f'  <div class="rp-info">\n    <h2>{esc(t["cities_h"])}</h2>\n    <div class="cards">\n' + "\n".join(rows) + "\n    </div>\n  </div>",
            f'  <div class="rp-info">\n    <h2>{esc(t["features_h"])}</h2>\n{local.cards(t["features"])}\n  </div>',
            faq_html,
            f'  <div class="rp-info">\n    <div class="cta">{others}</div>\n  </div>']
    alts = places.visitor_alternates()
    html = local.shell(lang, path, t["title"], t["desc"], [("Publit", ""), (t["label"], None)], "\n".join(body), [faq_ld], alts, prefix)
    # break lines between words, not inside them (Korean everywhere, Japanese where the browser knows phrases)
    wrap = {"ko": "word-break:keep-all", "ja": "word-break:auto-phrase"}.get(lang, "text-wrap:pretty")
    html = html.replace("</head>", f"<style>main{{{wrap};line-break:strict}}</style>\n</head>", 1)
    return path, html.replace(local.MARK + ". Edit tools/places.json or the script, then run it.", "Generated by tools/visitors_asia.py. Edit the script, then run it.")


def main():
    check = "--check" in sys.argv
    cities = {x["slug_en"]: x for c in places.load()[0] for x in c["city_list"] if x.get("visitor")}
    assert set(cities) == set(ORDER), "a city got or lost its visitor facts: update ORDER and the texts"
    files = dict(page(lang, cities) for lang in T)
    out = {ROOT / p / "index.html": html for p, html in files.items()}
    sm = ROOT / "sitemap.xml"
    out[sm] = block(sm.read_text(), "  <!-- visitors-asia:start -->", "  <!-- visitors-asia:end -->",
                    "\n".join(f"  <url><loc>{BASE}{p}</loc><lastmod>{UPDATED}</lastmod><priority>0.7</priority></url>" for p in files))
    stale = [str(f.relative_to(ROOT)) for f, text in out.items() if not f.is_file() or f.read_text() != text]
    if check:
        if stale:
            raise SystemExit("Out of date, run python3 tools/visitors_asia.py: " + ", ".join(stale))
        return
    for f, text in out.items():
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(text)
    print(f"{len(files)} visitor pages in {', '.join(T)}")


if __name__ == "__main__":
    main()
