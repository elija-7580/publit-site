// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
// Traditional and simplified Chinese editions for the visitor planner.
(() => {
  const traditional = document.documentElement.lang === 'zh-Hant';
  const tr = (a,b) => traditional ? a : b;
  const modes = {
    HIGHSPEED_RAIL: tr('高速列車','高速列车'), LONG_DISTANCE: tr('長途列車','长途列车'), NIGHT_RAIL: tr('夜間列車','夜间列车'),
    REGIONAL_RAIL: tr('區域列車','区域列车'), REGIONAL_FAST_RAIL: tr('區域快車','区域快车'), RAIL: tr('火車','火车'),
    SUBURBAN: tr('近郊火車','市郊火车'), METRO: tr('近郊火車','市郊火车'), SUBWAY: tr('捷運／地鐵','地铁'),
    TRAM: tr('路面電車','有轨电车'), BUS: tr('公車','公交'), COACH: tr('長途客運','长途客车'),
    FLEX: tr('預約巴士','预约巴士'), FERRY: tr('渡輪','轮渡'), AIRPLANE: tr('航班','航班'),
    FUNICULAR: tr('登山纜車','缆索铁路'), AERIAL_LIFT: tr('空中纜車','空中缆车'), CABLE_CAR: tr('纜車','缆车'), ODM: tr('需求式交通','预约交通')
  };
  const stop = tr('站點、地點或地址','站点、地点或地址');
  window.PUBLIT_LANG = {
    code: traditional ? 'zh-Hant' : 'zh-Hans', locale: traditional ? 'zh-TW' : 'zh-CN', modes,
    txt: {
      from: tr('出發地','出发地'), to: '目的地', fromPh: stop, toPh: stop,
      here: tr('我的位置','我的位置'), swap: tr('交換出發地與目的地','交换出发地与目的地'),
      now: tr('現在','现在'), dep: tr('出發','出发'), arr: tr('抵達','到达'), go: tr('搜尋路線','搜索路线'),
      note: tr('搜尋直接由瀏覽器送至 Transitous。Publit 不會儲存搜尋。','搜索直接由浏览器提交给 Transitous。Publit 不保存搜索。') + ' <a href="https://transitous.org/sources/">' + tr('資料來源','数据来源') + '</a> · <a href="../privacy/">' + tr('隱私權（英文）','隐私政策（英文）') + '</a>',
      emptyT: tr('想去哪裡？','想去哪里？'), emptyX: tr('輸入出發地和目的地，或試試以下範例：','输入出发地和目的地，或试试以下示例：'),
      results: tr('路線','路线'), earlier: '更早', later: '更晚',
      transfers: n => n === 0 ? tr('直達','直达') : tr('轉乘 ','换乘 ') + n + ' 次',
      walk: '步行', min: tr('分鐘','分钟'), h: tr('小時','小时'), plat: tr('月台','站台'), dir: '方向',
      stops: n => n + ' 站', ontime: tr('準點','准点'), live: tr('即時','实时'), cancelled: tr('已取消','已取消'),
      noneT: tr('找不到路線','未找到路线'), noneX: tr('請試試不同時間或附近較大的站點。並非所有地區都有開放時刻表。','请尝试其他时间或附近较大的车站。并非所有地区都有开放时刻表。'),
      errT: tr('搜尋失敗','搜索失败'), errX: tr('路線服務暫時無法使用。請稍後再試。','路线服务暂时无法使用，请稍后再试。'),
      pickT: tr('找不到地點','未找到地点'), pickX: s => tr('找不到「','找不到“') + s + tr('」，請選擇清單中的建議。','”，请选择列表中的建议。'),
      geoT: tr('無法取得位置','无法获取位置'), geoErr: tr('請重試或手動輸入出發地。','请重试或手动输入出发地。'),
      geoDenied: tr('瀏覽器沒有定位權限。請在設定中開啟定位，或輸入出發地。','浏览器没有定位权限。请在设置中开启定位，或输入出发地。'),
      sameT: tr('出發地和目的地相同','出发地和目的地相同'), sameX: tr('請選擇其他目的地。','请选择其他目的地。'),
      dateT: tr('這個日期沒有時刻表','该日期没有时刻表'), dateX: tr('請選擇較近的日期。','请选择较近的日期。'),
      offT: tr('沒有網路連線','没有网络连接'), offX: tr('重新連線後再搜尋。','重新连接后再搜索。'), retry: tr('重試','重试'),
      open: tr('在 Publit 中開啟','在 Publit 中打开'), buy: p => tr('購票','购票') + ' · ' + p,
      buyN: (n,p) => tr('購票：','购票：') + n + (p ? ' · '+p : ''), share: tr('分享連結','分享链接'), copied: tr('已複製連結','已复制链接'),
      arrive: tr('抵達','到达'), mapA: tr('所選路線地圖','所选路线地图'), noMap: tr('地圖需要 WebGL。即使無法顯示地圖，仍可瀏覽路線。','地图需要 WebGL。即使无法显示地图，仍可查看路线。'),
      wait: tr('轉乘時間','换乘时间'), fastest: '最快', fewest: tr('最少轉乘','最少换乘'),
      appT: tr('Publit 陪你旅行','Publit 陪你旅行'), appX: tr('顯示即時資訊、下車提醒，並在轉乘失敗時搜尋替代路線（視資料可用性而定）。','显示实时信息、下车提醒，并在换乘失败时搜索替代路线（视数据可用性而定）。'),
      appB: tr('下載 App','下载 App'), changeAt: tr('轉乘','换乘'),
      spare: d => tr('有 ','有 ') + d + tr(' 轉乘時間',' 换乘时间'), tight: tr('轉乘時間很短','换乘时间很短'), missed: tr('無法趕上','无法赶上'),
      station: n => tr('需更換車站：從 ','需更换车站：从 ') + n + tr(' 繼續',' 继续'),
      samePlat: p => tr('同一月台 ','同一站台 ') + p, platTo: (a,b) => tr('從月台 ','从站台 ')+a+tr(' 到月台 ',' 到站台 ')+b,
      toPlat: p => tr('從月台 ','从站台 ')+p+tr(' 出發',' 出发'), fromPlat: p => tr('抵達月台 ','到达站台 ')+p,
      gleis: tr('月台','站台'), platWas: p => tr('原月台 ','原站台 ')+p, planned: tr('預定時刻','计划时刻'),
      access: tr('無障礙','无障碍'), reserve: tr('需要訂位','需要订座'), bikes: tr('可攜帶自行車','可携带自行车'), more: tr('業者資訊','运营商信息'), stopX: tr('取消停靠','取消停靠'),
      inter: n => tr('中途停靠 ','中途停靠 ')+n+' 站', tix: tr('車票','车票'), tixX: tr('請向營運商確認。','请向运营商确认。'),
      types: { STOP: tr('車站','车站'), ADDRESS: '地址', PLACE: tr('地點','地点') }
    }
  };
})();
