<!-- SPDX-License-Identifier: LicenseRef-AllRightsReserved -->
<!-- SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich -->
# International search and app-store rollout

## Website

The website has a single editorial source for the tourism guides:
`tools/travel_content.py`. Regenerate with `python3 tools/tourism.py`,
`python3 tools/places.py`, `python3 tools/landing.py`, then run
`python3 tools/check_site.py`. Keep language alternates reciprocal. Only
list destinations and modes supported by documented sources; never promise
complete live or offline coverage.

The new pages target people planning **travel in Europe**, not domestic
journeys in Taiwan or mainland China. Review wording with native speakers
and validate real routes from each destination before paid promotion.

## App Store Connect: suggested locale metadata (drafts)

Do not publish without checking the current binary's supported languages,
screenshots and availability for each storefront. Verify field lengths in
App Store Connect, and avoid pricing, coverage or offline claims that are
not true for that specific release.

| Locale | Suggested title | Subtitle | Keyword ideas |
| --- | --- | --- | --- |
| zh-Hant | Publit：歐洲交通路線規劃 | 火車、地鐵、公車自由行 | 歐洲自由行,歐洲火車,瑞士交通,捷克,奧地利,跨國交通,交通規劃 |
| zh-Hans | Publit：欧洲交通路线规划 | 火车、地铁、公交自由行 | 欧洲自由行,欧洲火车,瑞士交通,奥地利,跨国交通,路线规划 |
| ja | Publit：ヨーロッパ交通案内 | 鉄道・地下鉄・バスの経路検索 | 欧州旅行,鉄道,個人旅行,乗換,スイス,オーストリア |
| ko | Publit: 유럽 대중교통 | 기차·지하철·버스 경로 검색 | 유럽여행,자유여행,스위스,기차,환승,교통 |
| hr | Publit: javni prijevoz | Planer putovanja po Europi | vozni red,autobus,vlak,tramvaj,putovanja |
| sl | Publit: javni prevoz | Načrtovanje poti po Evropi | vozni red,vlak,avtobus,potovanje |
| bg | Publit: обществен транспорт | Маршрути и разписания | разписание,влак,автобус,метро,Европа |
| ro | Publit: transport public | Rute și orare în Europa | transport,tren,autobuz,metrou,călătorii |
| sr | Publit: javni prevoz | Planer putovanja po Evropi | red vožnje,autobus,voz,putovanje |
| bs | Publit: javni prijevoz | Planer putovanja po Evropi | red vožnje,autobus,voz,putovanje |

Use matching storefront screenshots with localized UI, local travel
examples, clear free-planner positioning and a coverage caveat. Verify
iOS/Android distribution separately. Do not claim Android is on a mainland
Chinese store until it really is. Taiwan, Hong Kong and mainland China
have distinct storefronts and acquisition channels.

## External acquisition and verification (requires account access)

1. Google Search Console: verify ownership, resubmit sitemap, inspect
   representative zh-Hant/zh-Hans URLs and country/locale clusters. Monitor
   impressions, indexing and clicks by query, page and country.
2. Bing Webmaster Tools: check submitted sitemap and IndexNow results.
3. Taiwan: Google queries in Traditional Chinese, travel communities,
   organic content about train and bus journeys in Austria, Switzerland
   and across the Balkans. Track store product-page conversion.
4. Mainland China: test actual HTML, assets, geocoder, routing, and download
   links from mainland networks. Check local legal and platform
   requirements before operating a mainland storefront or campaign.
   Prepare Simplified Chinese content for Baidu, Xiaohongshu and WeChat
   rather than relying on Google or Google Play; publish only after access
   and reachability are established. No claim that these services work
   from mainland China has been made.
5. Japan, Korea, France, Italy, Spain, Brazil: use locale landing pages
   and localized store assets, then prioritize deeper destination
   localization using actual demand data.
6. Balkan: compare queries involving local stop names and intercity
   timetable phrases; test operator-specific gaps rather than asserting
   coverage of routes absent from open data.

Baseline: record indexed URLs, impressions, non-brand query clicks,
store page visits and installs before rollout; review after 2, 4 and
8 weeks. No ranking or traffic improvement is guaranteed.
