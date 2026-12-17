<#
  ingest.ps1 —— 多源真实数据装配
  1) 上期所/上金所 8 条官方序列：保留 update_data.ps1 的成果（不重抓）
  2) 新浪期货日线：其余国内期货品种，回补约一年历史
  3) 中国有色网：小金属现货日报（当日）
  4) 科矿网：非金属矿/稀土报价（不定期）

  运行：powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\ingest.ps1
        加 -DryRun 只打印不落盘
#>
param(
  [switch]$DryRun,
  [switch]$Quiet,
  [int]$HistoryDays = 380,
  [int]$KekuangIssues = 60,
  [int]$CnmnPages = 2   # 中国有色网历史回扫页数（每页约 5 个交易日；0=只抓当日）
)

# 在 Linux / .NET Core 上启用 GBK 等代码页（GitHub Actions 的 ubuntu 环境需要）
try { [System.Text.Encoding]::RegisterProvider([System.Text.CodePagesEncodingProvider]::Instance) } catch { }

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$Site = Split-Path -Parent $PSScriptRoot
$DataDir = Join-Path $Site 'data'
$UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

function Log($msg) { if (-not $Quiet) { Write-Host $msg } }

function Read-JsonArray($path) {
  if (-not (Test-Path $path)) { return @() }
  $raw = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
  if ([string]::IsNullOrWhiteSpace($raw)) { return @() }
  $obj = $raw | ConvertFrom-Json
  $out = @()
  foreach ($x in $obj) { $out += $x }
  return $out
}

function Write-JsonFile($path, $obj, [switch]$Compress) {
  $json = ConvertTo-Json -InputObject $obj -Depth 12 -Compress:$Compress
  $json = [regex]::Replace($json, '\\u([0-9a-fA-F]{4})', {
    param($m)
    return [string][char][Convert]::ToInt32($m.Groups[1].Value, 16)
  })
  if (-not $DryRun) {
    [System.IO.File]::WriteAllText($path, $json, (New-Object System.Text.UTF8Encoding($false)))
  }
}

function Write-TextFile($path, $text) {
  if (-not $DryRun) {
    [System.IO.File]::WriteAllText($path, $text, (New-Object System.Text.UTF8Encoding($false)))
  }
}

function Get-WebText($url, $encoding = 'UTF8', $referer = $null) {
  $headers = @{ 'User-Agent' = $UA }
  if ($referer) { $headers['Referer'] = $referer }
  $r = Invoke-WebRequest -Uri $url -Headers $headers -UseBasicParsing -TimeoutSec 45
  $bytes = $r.RawContentStream.ToArray()
  if ($encoding -eq 'GBK') { return [System.Text.Encoding]::GetEncoding('GBK').GetString($bytes) }
  return [System.Text.Encoding]::UTF8.GetString($bytes)
}

function Get-PlainText($html) {
  $t = $html -replace '(?is)<script.*?</script>', ' '
  $t = $t -replace '(?is)<style.*?</style>', ' '
  $t = $t -replace '(?is)<[^>]+>', ' '
  $t = $t -replace '&nbsp;', ' '
  $t = $t -replace '&amp;', '&'
  return ($t -replace '\s+', ' ').Trim()
}

function Get-DayList($anchor, $days) {
  # anchor: 'YYYY-MM-DD'；返回截至 anchor 的前 days 天日期字符串集合
  $a = [datetime]::ParseExact($anchor, 'yyyy-MM-dd', $null)
  $set = @{}
  for ($i = 0; $i -lt $days; $i++) {
    $set[$a.AddDays(-$i).ToString('yyyy-MM-dd')] = $true
  }
  return $set
}

# ---------------- 品种注册表 ----------------
# mode: official（沿用官方序列）/ sina（新浪期货日线）/ cnmn（有色网）/ kekuang（科矿）
$Varieties = @(
  # 黑色金属
  @{ id='iron-ore';       name='铁矿石';   cat='ferrous';   unit='元/吨';  mode='sina';    sym='I0';   grade='62% 干基'; region='日照港'; aliases=@('Fe','铁矿','铁粉','铁精粉','iron','iron ore','I0'); desc='进口铁矿石主力合约折算价，元/吨。' }
  @{ id='ferrosilicon';   name='硅铁';     cat='ferrous';   unit='元/吨';  mode='sina';    sym='SF0';  grade='72# 合格块'; region='宁夏'; aliases=@('FeSi','硅铁72','ferrosilicon','SF0'); desc='硅铁期货主力连续收盘价。' }
  @{ id='mn-si';          name='锰硅';     cat='ferrous';   unit='元/吨';  mode='sina';    sym='SM0';  grade='FeMn68Si18'; region='宁夏'; aliases=@('MnSi','硅锰','锰硅合金','silicomanganese','SM0'); desc='锰硅合金期货主力连续收盘价。' }
  # 有色金属
  @{ id='cu';             name='铜';       cat='nonferrous'; unit='元/吨'; mode='official'; seriesId='cu-shfe-cathode'; aliases=@('Cu','沪铜','阴极铜','电解铜','copper','CU0'); desc='上海期货交易所阴极铜主力合约收盘价。' }
  @{ id='al';             name='铝';       cat='nonferrous'; unit='元/吨'; mode='official'; seriesId='al-shfe-a00';     aliases=@('Al','沪铝','电解铝','A00铝','aluminum','aluminium','AL0'); desc='上海期货交易所铝主力合约收盘价。' }
  @{ id='pb';             name='铅';       cat='nonferrous'; unit='元/吨'; mode='official'; seriesId='pb-shfe-1';       aliases=@('Pb','沪铅','精铅','lead','PB0'); desc='上海期货交易所铅主力合约收盘价。' }
  @{ id='zn';             name='锌';       cat='nonferrous'; unit='元/吨'; mode='official'; seriesId='zn-shfe-0';       aliases=@('Zn','沪锌','精锌','zinc','ZN0'); desc='上海期货交易所锌主力合约收盘价。' }
  @{ id='ni';             name='镍';       cat='nonferrous'; unit='元/吨'; mode='official'; seriesId='ni-shfe-1';       aliases=@('Ni','沪镍','电解镍','nickel','NI0'); desc='上海期货交易所镍主力合约收盘价。' }
  @{ id='sn';             name='锡';       cat='nonferrous'; unit='元/吨'; mode='official'; seriesId='sn-shfe-1';       aliases=@('Sn','沪锡','精锡','tin','SN0'); desc='上海期货交易所锡主力合约收盘价。' }
  @{ id='alumina';        name='氧化铝';   cat='nonferrous'; unit='元/吨'; mode='sina';    sym='AO0';  grade='AO-1'; region='全国'; aliases=@('Al2O3','氧化铝','铝氧粉','alumina','AO0'); desc='氧化铝期货主力连续收盘价。' }
  @{ id='intl-copper';    name='国际铜';   cat='nonferrous'; unit='元/吨'; mode='sina';    sym='BC0';  grade='BC-1'; region='保税区'; aliases=@('BC','Cu','保税铜','国际铜','BC0'); desc='国际铜期货主力连续收盘价（不含税）。' }
  @{ id='cobalt';         name='钴';       cat='nonferrous'; unit='元/吨'; mode='cnmn';    match='^钴\('; aliases=@('Co','电解钴','金属钴','cobalt'); desc='上海金属现货报价（小金属），钴 99.8% 中间值。' }
  @{ id='antimony';       name='锑';       cat='nonferrous'; unit='元/吨'; mode='cnmn';    match='^锑\(0#'; aliases=@('Sb','锑锭','0#锑','antimony'); desc='上海金属现货报价（小金属），锑 0# 中间值。' }
  @{ id='magnesium';      name='镁';       cat='nonferrous'; unit='元/吨'; mode='cnmn';    match='^镁\('; aliases=@('Mg','镁锭','1#镁','magnesium'); desc='上海金属现货报价（小金属），镁 1# 中间值。' }
  @{ id='bismuth';        name='铋';       cat='nonferrous'; unit='元/吨'; mode='cnmn';    match='^铋\('; aliases=@('Bi','精铋','金属铋','bismuth'); desc='上海金属现货报价（小金属），铋 99.99% 中间值。' }
  @{ id='indium';         name='铟';       cat='nonferrous'; unit='元/千克'; mode='cnmn';  match='^铟\('; aliases=@('In','精铟','金属铟','indium'); desc='上海金属现货报价（小金属），铟 99.99% 中间值。' }
  @{ id='gallium';        name='镓';       cat='nonferrous'; unit='元/千克'; mode='cnmn';  match='^镓\('; aliases=@('Ga','金属镓','高纯镓','gallium'); desc='上海金属现货报价（小金属），镓 99.99% 中间值。' }
  @{ id='cadmium';        name='镉';       cat='nonferrous'; unit='元/吨'; mode='cnmn';    match='^镉\(1#'; aliases=@('Cd','精镉','1#镉','cadmium'); desc='上海金属现货报价（小金属），镉 99.99% 中间值。' }
  @{ id='tellurium';      name='碲';       cat='nonferrous'; unit='元/千克'; mode='cnmn';  match='^碲\('; aliases=@('Te','金属碲','精碲','tellurium'); desc='上海金属现货报价（小金属），碲中间值。' }
  @{ id='titanium-sponge';name='海绵钛';   cat='nonferrous'; unit='元/吨'; mode='cnmn';    match='^海绵钛'; aliases=@('Ti','钛','海绵钛','titanium'); desc='上海金属现货报价（小金属），海绵钛中间值。' }
  @{ id='electrolytic-mn';name='电解锰';   cat='nonferrous'; unit='元/吨'; mode='cnmn';    match='^电解锰\(1#'; aliases=@('Mn','EMM','电解金属锰','manganese'); desc='上海金属现货报价（小金属），电解锰 1# 中间值。' }
  @{ id='silicon-metal';  name='金属硅';   cat='nonferrous'; unit='元/吨'; mode='cnmn';    match='^金属硅\(553#'; aliases=@('Si','工业硅553','硅553','silicon metal'); desc='上海金属现货报价（小金属），金属硅 553# 中间值。' }
  # LME 官方现货结算价（Westmetall 免费镜像）
  @{ id='lme-cu'; name='LME铜'; cat='nonferrous'; unit='美元/吨'; mode='westmetall'; sym='LME_Cu_cash'; aliases=@('Cu','伦铜','LME Cu','LME铜','copper'); desc='LME 铜现货结算价（美元/吨）。' }
  @{ id='lme-al'; name='LME铝'; cat='nonferrous'; unit='美元/吨'; mode='westmetall'; sym='LME_Al_cash'; aliases=@('Al','伦铝','LME Al','LME铝','aluminum','aluminium'); desc='LME 铝现货结算价（美元/吨）。' }
  @{ id='lme-zn'; name='LME锌'; cat='nonferrous'; unit='美元/吨'; mode='westmetall'; sym='LME_Zn_cash'; aliases=@('Zn','伦锌','LME Zn','LME锌','zinc'); desc='LME 锌现货结算价（美元/吨）。' }
  @{ id='lme-pb'; name='LME铅'; cat='nonferrous'; unit='美元/吨'; mode='westmetall'; sym='LME_Pb_cash'; aliases=@('Pb','伦铅','LME Pb','LME铅','lead'); desc='LME 铅现货结算价（美元/吨）。' }
  @{ id='lme-ni'; name='LME镍'; cat='nonferrous'; unit='美元/吨'; mode='westmetall'; sym='LME_Ni_cash'; aliases=@('Ni','伦镍','LME Ni','LME镍','nickel'); desc='LME 镍现货结算价（美元/吨）。' }
  @{ id='lme-sn'; name='LME锡'; cat='nonferrous'; unit='美元/吨'; mode='westmetall'; sym='LME_Sn_cash'; aliases=@('Sn','伦锡','LME Sn','LME锡','tin'); desc='LME 锡现货结算价（美元/吨）。' }
  # 贵金属
  @{ id='au';             name='黄金';     cat='precious';  unit='元/克'; mode='official'; seriesId='au-sge-9999'; aliases=@('Au','金','沪金','Au99.99','gold','AU0'); desc='上海黄金交易所 Au99.99 收盘价。' }
  @{ id='ag';             name='白银';     cat='precious';  unit='元/千克'; mode='official'; seriesId='ag-sge-td'; aliases=@('Ag','银','沪银','Ag(T+D)','silver','AG0'); desc='上海黄金交易所 Ag(T+D) 收盘价。' }
  # 稀有/新能源
  @{ id='lithium-carbonate'; name='碳酸锂'; cat='rare';     unit='元/吨'; mode='sina';    sym='LC0';  grade='电池级'; region='全国'; aliases=@('Li2CO3','锂','电碳','电池级碳酸锂','lithium carbonate','LC0'); desc='碳酸锂期货主力连续收盘价。' }
  @{ id='lithium-hydroxide'; name='氢氧化锂'; cat='rare';   unit='元/吨'; mode='cnmn';    match='^电池级氢氧化锂'; aliases=@('LiOH','锂','单水氢氧化锂','lithium hydroxide'); desc='上海金属现货报价（小金属），电池级氢氧化锂中间值。' }
  @{ id='industrial-silicon'; name='工业硅'; cat='rare';    unit='元/吨'; mode='sina';    sym='SI0';  grade='553# 通氧'; region='新疆'; aliases=@('Si','硅','通氧553','industrial silicon','SI0'); desc='工业硅期货主力连续收盘价。' }
  @{ id='polysilicon';    name='多晶硅';   cat='rare';      unit='元/吨'; mode='sina';    sym='PS0';  grade='N型复投料'; region='全国'; aliases=@('Si','N型硅料','复投料','polysilicon','PS0'); desc='多晶硅期货主力连续收盘价。' }
  @{ id='tungsten-conc';  name='钨精矿';   cat='rare';      unit='元/吨'; mode='kekuang'; match='黑钨精矿'; aliases=@('W','WO3','黑钨','黑钨精矿','钨矿','tungsten'); desc='黑钨精矿 65% 报价。' }
  @{ id='apt';            name='仲钨酸铵'; cat='rare';      unit='元/吨'; mode='kekuang'; match='仲钨酸铵'; aliases=@('APT','W','钨酸铵','ammonium paratungstate'); desc='仲钨酸铵 APT 报价。' }
  @{ id='moly-conc';      name='钼精矿';   cat='rare';      unit='元/吨度'; mode='kekuang'; match='钼精矿'; aliases=@('Mo','MoS2','钼','钼矿','molybdenum'); desc='钼精矿报价，元/吨度。' }
  # 非金属矿
  @{ id='fluorite';       name='萤石';     cat='nonmetal'; unit='元/吨'; mode='ppi'; ppiId=318; match='萤石'; freq='weekly'; grade='CaF₂ 97% 湿粉'; region='全国'; aliases=@('CaF2','氟石','萤石粉','氢氟酸原料','fluorite'); desc='萤石 97% 湿粉，生意社基准价（全国主流，出厂参考）。生意社公开数据列表缺 2026 年 6–7 月，该段不补点、图上断开。' }
  @{ id='phosphate-rock'; name='磷矿石';   cat='nonmetal'; unit='元/吨'; mode='ppi'; ppiId=925; match='磷矿石'; freq='daily'; grade='综合基准价（品位未细分）'; region='全国'; aliases=@('P','P2O5','磷矿','磷灰石','phosphate'); desc='磷矿石，生意社基准价（全国主流，出厂参考），日频。' }
  @{ id='graphite';       name='石墨';     cat='nonmetal'; unit='元/吨'; mode='kekuang'; match='鳞片石墨'; grade='鳞片石墨 -194 目（山东）'; region='全国'; aliases=@('C','鳞片石墨','天然石墨','graphite'); desc='鳞片石墨 -194 目报价（科矿网每期报价，2026-10 后已停更，仅历史快照）。' }
  @{ id='sulfur';         name='硫磺';     cat='nonmetal'; unit='元/吨'; mode='kekuang'; match='硫磺'; grade='进口颗粒'; region='全国'; aliases=@('S','硫','硫磺颗粒','sulfur'); desc='硫磺进口颗粒成交价。' }
)

$Categories = @(
  @{ id='ferrous';    name='黑色金属'; order=1; icon='▲'; desc='铁矿石、硅铁、锰硅' }
  @{ id='nonferrous'; name='有色金属'; order=2; icon='■'; desc='铜、铝、铅、锌、镍、锡、氧化铝、钴、锑、镁、铋、铟、镓、镉、碲、海绵钛、电解锰、金属硅、LME 六种基本金属' }
  @{ id='precious';   name='贵金属';   order=3; icon='◆'; desc='黄金、白银' }
  @{ id='rare';       name='稀有与新能源'; order=4; icon='●'; desc='碳酸锂、氢氧化锂、工业硅、多晶硅、钨精矿、仲钨酸铵、钼精矿' }
  @{ id='nonmetal';   name='非金属矿'; order=5; icon='○'; desc='萤石、磷矿石（石墨等数据源待接入）' }
)

$Sources = @(
  @{ id='shfe';   name='上海期货交易所'; type='exchange'; trust='A'; freq='daily'; url='https://www.shfe.com.cn/'; note='交易所官方日行情，收盘价/结算价，主力合约按持仓量滚动选取。' }
  @{ id='sge';    name='上海黄金交易所'; type='exchange'; trust='A'; freq='daily'; url='https://www.sge.com.cn/'; note='交易所官方每日行情。' }
  @{ id='sina';   name='新浪财经';       type='media';    trust='B'; freq='daily'; url='https://finance.sina.com.cn/futures/'; note='国内期货主力连续日线，转载自交易所行情，用于无官方接口的品种。' }
  @{ id='cnmn';   name='中国有色网';     type='media';    trust='B'; freq='daily'; url='https://www.cnmn.com.cn/'; note='上海金属现货报价（小金属），每日 10:00/11:30 更新，取区间中间值。' }
  @{ id='kekuang';name='科矿网';         type='media';    trust='B'; freq='irregular'; url='http://www.kekuang.cn/'; note='稀土与非金属矿报价，不定期更新（偏周更）。' }
  @{ id='westmetall'; name='Westmetall（LME 镜像）'; type='media'; trust='B'; freq='daily'; url='https://www.westmetall.com/en/markdaten.php'; note='LME 官方现货结算价与库存的免费镜像，美元/吨，含约一年历史。' }
  @{ id='100ppi'; name='生意社（100ppi）'; type='media'; trust='B'; freq='daily'; url='https://www.100ppi.com/'; note='生意社基准价：基于撮合报价与价格模型生成的交易指导价，非交易所结算价，历史约半年。' }
)

# ---------------- 适配器 ----------------

function Get-SinaHistory($sym) {
  $url = "https://stock2.finance.sina.com.cn/futures/api/jsonp.php/var%20_$sym=/InnerFuturesNewService.getDailyKLine?symbol=$sym"
  $txt = Get-WebText $url 'GBK' 'https://finance.sina.com.cn/'
  $i = $txt.IndexOf('=(')
  $j = $txt.LastIndexOf(')')
  if ($i -lt 0 -or $j -le $i) { throw "sina 返回格式异常: $sym" }
  $json = $txt.Substring($i + 2, $j - $i - 2)
  $arr = $json | ConvertFrom-Json
  $pts = @()
  foreach ($x in $arr) {
    $c = [double]$x.c
    if ($c -gt 0) { $pts += , @([string]$x.d, $c) }
  }
  return $pts
}

function Get-Westmetall($field) {
  # 返回按日期升序的 @($date, $value)；表头首行，日期形如 "23. November 2026"
  $url = "https://www.westmetall.com/en/markdaten.php?action=table&field=$field"
  $txt = Get-WebText $url 'UTF8'
  $rows = [regex]::Matches($txt, '(?s)<tr[^>]*>(.*?)</tr>') | ForEach-Object { $_.Groups[1].Value }
  $pts = @()
  foreach ($r in $rows) {
    $cells = [regex]::Matches($r, '(?s)<t[dh][^>]*>(.*?)</t[dh]>') | ForEach-Object { (($_.Groups[1].Value -replace '<[^>]+>', '') -replace '\s+', ' ').Trim() }
    if ($cells.Count -lt 3) { continue }
    $dm = [regex]::Match($cells[0], '^(\d{1,2})\.\s+([A-Za-z]+)\s+(\d{4})$')
    if (-not $dm.Success) { continue }
    $mon = @{ january=1; february=2; march=3; april=4; may=5; june=6; july=7; august=8; september=9; october=10; november=11; december=12 }[$dm.Groups[2].Value.ToLower()]
    if (-not $mon) { continue }
    $val = $null
    foreach ($c in $cells[1..($cells.Count - 1)]) {
      if ($c -match '^[\d,]+(\.\d+)?$') { $val = [double]($c -replace ',', ''); break }
    }
    if (-not $val -or $val -le 0) { continue }
    $d = ('{0:d4}-{1:d2}-{2:d2}' -f [int]$dm.Groups[3].Value, $mon, [int]$dm.Groups[1].Value)
    $pts += , @($d, $val)
  }
  $pts = @($pts | Sort-Object { $_[0] })
  return $pts
}

function Get-PpiHtml($url) {
  # 生意社(100ppi)有 JS cookie 挑战：首次返回带 HW_CHECK 的壳页，取出 token 带 cookie 重试。
  $cache = Join-Path $PSScriptRoot '.cache\ppi_token.txt'
  $tok = ''
  if (Test-Path $cache) { $tok = (Get-Content $cache -Raw).Trim() }
  $headers = @{ 'User-Agent' = $UA; 'Referer' = 'https://www.100ppi.com/' }
  if ($tok) { $headers['Cookie'] = 'HW_CHECK=' + $tok }
  $r = Invoke-WebRequest -Uri $url -Headers $headers -UseBasicParsing -TimeoutSec 45
  $body = [System.Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())
  $m = [regex]::Match($body, '_0x2\s*=\s*"([0-9a-f]+)"')
  if ($m.Success) {
    $tok = $m.Groups[1].Value
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $cache) | Out-Null
    if (-not $DryRun) { [System.IO.File]::WriteAllText($cache, $tok, (New-Object System.Text.UTF8Encoding($false))) }
    $headers['Cookie'] = 'HW_CHECK=' + $tok
    $r = Invoke-WebRequest -Uri $url -Headers $headers -UseBasicParsing -TimeoutSec 45
    $body = [System.Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())
  }
  return $body
}

function Get-PpiList($id, $name) {
  # 生意社数据列表：dlist-14--<id>-N.html，标题形如「11月13日萤石3693.75元/吨」「10月25日磷矿石643.33元/吨」
  # 标题不含年份，按“不晚于今天”推断：月日 > 今天的月日 → 上一年
  $today = Get-Date
  $pts = @{}
  $seen = 0
  foreach ($p in 1..8) {
    $url = "https://www.100ppi.com/data/dlist-14--$id-$p.html"
    try { $html = Get-PpiHtml $url } catch { Log ("  [100ppi] $name page $p 失败 :: " + $_.Exception.Message); break }
    $rows = [regex]::Matches($html, '(\d{1,2})月(\d{1,2})日' + [regex]::Escape($name) + '([\d\.]+)元/吨')
    if ($rows.Count -eq 0) { break }
    $seen += $rows.Count
    foreach ($x in $rows) {
      $mo = [int]$x.Groups[1].Value; $dy = [int]$x.Groups[2].Value; $val = [double]$x.Groups[3].Value
      $yr = $today.Year
      if ($mo -gt $today.Month -or ($mo -eq $today.Month -and $dy -gt $today.Day)) { $yr = $yr - 1 }
      $d = ('{0:d4}-{1:d2}-{2:d2}' -f $yr, $mo, $dy)
      if (-not $pts.ContainsKey($d)) { $pts[$d] = $val }
    }
    Start-Sleep -Milliseconds 250
  }
  if ($pts.Count -eq 0) { throw "生意社：未解析到$name基准价" }
  $pl = @()
  foreach ($k in ($pts.Keys | Sort-Object)) { $pl += , @($k, [double]$pts[$k]) }
  $newest = $pl[$pl.Count - 1][0]
  return @{ points = $pl; latest = $newest; raw = $seen; url = "https://www.100ppi.com/data/dlist-14--$id-1.html" }
}

function Get-CnmnArticle($id) {
  # 抓单篇「上海金属现货报价（小金属）」：返回日期 + 名称->中间值
  $artUrl = 'https://www.cnmn.com.cn/ShowNews1.aspx?id=' + $id
  $ah = Get-WebText $artUrl 'UTF8'
  $plain = Get-PlainText $ah
  $dm = [regex]::Match($plain, '(20\d{2})[-年/](\d{1,2})[-月/](\d{1,2})')
  $date = if ($dm.Success) { '{0:d4}-{1:d2}-{2:d2}' -f [int]$dm.Groups[1].Value, [int]$dm.Groups[2].Value, [int]$dm.Groups[3].Value } else { $null }
  $rows = @{}
  foreach ($row in [regex]::Matches($ah, '(?is)<tr[^>]*>(.*?)</tr>')) {
    $cells = @([regex]::Matches($row.Groups[1].Value, '(?is)<t[dh][^>]*>(.*?)</t[dh]') | ForEach-Object {
      (Get-PlainText $_.Groups[1].Value)
    })
    if ($cells.Count -lt 3) { continue }
    $name = $cells[0]
    $mid = $cells[2]
    if ($mid -notmatch '^\d+(\.\d+)?$') { continue }
    $rows[$name] = [double]$mid
  }
  return @{ date = $date; rows = $rows; url = $artUrl }
}

function Get-CnmnListPage($pageindex) {
  # 中国有色网「上海金属报价」栏目第 N 页（分页参数是 pageindex，不是 page）
  $u = 'https://www.cnmn.com.cn/ShowNewsList.aspx?id=59&pageindex=' + $pageindex
  $h = Get-WebText $u 'UTF8'
  $out = @()
  foreach ($x in [regex]::Matches($h, '(?is)<a[^>]*href="[^"]*ShowNews1\.aspx\?id=(\d+)"[^>]*>(.*?)</a>')) {
    $title = (($x.Groups[2].Value -replace '<[^>]+>', '') -replace '\s+', ' ').Trim()
    $dm = [regex]::Match($title, '^(20\d{2})年(\d{1,2})月(\d{1,2})日.*小金属')
    if ($dm.Success) {
      $out += @{
        id   = $x.Groups[1].Value
        date = ('{0:d4}-{1:d2}-{2:d2}' -f [int]$dm.Groups[1].Value, [int]$dm.Groups[2].Value, [int]$dm.Groups[3].Value)
      }
    }
  }
  return $out
}

function Get-CnmnHistory($maxPages) {
  # 回扫若干页，得到 名称 -> (日期 -> 中间值)
  $collected = @{}
  $byDay = @{}
  for ($pg = 1; $pg -le $maxPages; $pg++) {
    try { $items = @(Get-CnmnListPage $pg) } catch { Log ("  [cnmn] 列表页 $pg 失败 :: " + $_.Exception.Message); break }
    if ($items.Count -eq 0) { break }
    foreach ($it in $items) { $byDay[$it.date] = $it.id }
    Start-Sleep -Milliseconds 120
  }
  $days = @($byDay.Keys | Sort-Object)
  Log ("  [cnmn] 历史候选 " + $days.Count + " 天（" + ($days | Select-Object -First 1) + " ~ " + ($days | Select-Object -Last 1) + "）")
  foreach ($d in $days) {
    try {
      $a = Get-CnmnArticle $byDay[$d]
      $dd = if ($a.date) { $a.date } else { $d }
      foreach ($k in $a.rows.Keys) {
        if (-not $collected.ContainsKey($k)) { $collected[$k] = @{} }
        $collected[$k][$dd] = $a.rows[$k]
      }
    } catch { Log ("  [cnmn] 文章 " + $byDay[$d] + " 失败 :: " + $_.Exception.Message) }
    Start-Sleep -Milliseconds 100
  }
  return $collected
}
function Get-CnmnSpot() {  # 返回 hashtable: 名称 -> @{value=中间值; low; high; date; raw}
  # 注意：NewsMarket.html 实际是 UTF-8（meta 里写 GBK 是错的）
  $listUrl = 'https://www.cnmn.com.cn/NewsMarket.html'
  $html = Get-WebText $listUrl 'UTF8'
  $m = [regex]::Matches($html, '(?is)<a[^>]*href="([^"]*ShowNews1\.aspx\?id=(\d+))"[^>]*>(.*?)</a>')
  $cand = @()
  foreach ($x in $m) {
    $title = ($x.Groups[3].Value -replace '(?is)<[^>]+>', '').Trim()
    if ($title -match '小金属') { $cand += @{ id = $x.Groups[2].Value; title = $title } }
  }
  if ($cand.Count -eq 0) { throw '中国有色网：列表中没有“小金属”报价文章' }
  if ($cand.Count -eq 0) { throw '中国有色网：未在列表中定位到小金属报价文章' }
  $art = $cand[0]
  $artUrl = 'https://www.cnmn.com.cn/ShowNews1.aspx?id=' + $art.id
  $ah = Get-WebText $artUrl 'UTF8'
  $plain = Get-PlainText $ah
  $dm = [regex]::Match($plain, '(20\d{2})[-年/](\d{1,2})[-月/](\d{1,2})')
  $date = if ($dm.Success) { '{0:d4}-{1:d2}-{2:d2}' -f [int]$dm.Groups[1].Value, [int]$dm.Groups[2].Value, [int]$dm.Groups[3].Value } else { (Get-Date).ToString('yyyy-MM-dd') }
  $rows = [regex]::Matches($ah, '(?is)<tr[^>]*>(.*?)</tr>')
  $result = @{}
  foreach ($row in $rows) {
    $cells = [regex]::Matches($row.Groups[1].Value, '(?is)<t[dh][^>]*>(.*?)</t[dh]') | ForEach-Object {
      (Get-PlainText $_.Groups[1].Value)
    }
    $cells = @($cells)
    if ($cells.Count -lt 3) { continue }
    $name = $cells[0]
    $mid = $cells[2]
    if ($mid -notmatch '^\d+(\.\d+)?$') { continue }
    $range = $cells[1]
    $low = $null; $high = $null
    $rm = [regex]::Match($range, '(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)')
    if ($rm.Success) { $low = [double]$rm.Groups[1].Value; $high = [double]$rm.Groups[2].Value }
    $result[$name] = @{ value = [double]$mid; low = $low; high = $high; date = $date; quote = $range; url = $artUrl; title = $art.title }
  }
  return @{ date = $date; rows = $result; url = $artUrl; title = $art.title }
}

function Get-KekuangIssues($maxIssues = 24) {
  # 从分类列表页收集 itemid（id 递增 ≈ 时间递增），取最新若干期
  $cats = @(4025, 4066, 4022, 4023, 4065)
  $ids = @{}
  foreach ($c in $cats) {
    foreach ($p in 1, 2, 3, 4, 5, 6, 7, 8) {
      try {
        $html = Get-WebText "http://www.kekuang.cn/mobile/quote/list.php?catid=$c&page=$p" 'UTF8'
        foreach ($x in [regex]::Matches($html, 'itemid=(\d+)')) { $ids[[int]$x.Groups[1].Value] = $true }
        Start-Sleep -Milliseconds 150
      } catch { Log ("  [kekuang] 列表失败 catid=$c p=$p :: " + $_.Exception.Message) }
    }
  }
  $sorted = $ids.Keys | Sort-Object -Descending | Select-Object -First $maxIssues
  $items = @()
  foreach ($i in $sorted) { $items += @{ id = [string]$i; title = '' } }
  return $items
}

function Parse-KekuangArticle($itemid) {
  $url = "http://www.kekuang.cn/mobile/quote/show.php?itemid=$itemid"
  $html = Get-WebText $url 'UTF8'
  $tm = [regex]::Match($html, '(?is)<title>(.*?)</title>')
  $title = if ($tm.Success) { ($tm.Groups[1].Value -replace '\s+', ' ').Trim() } else { '' }
  $plain = Get-PlainText $html
  $dm = [regex]::Match($plain, '(20\d{2})[-年/](\d{1,2})[-月/](\d{1,2})')
  $date = if ($dm.Success) { '{0:d4}-{1:d2}-{2:d2}' -f [int]$dm.Groups[1].Value, [int]$dm.Groups[2].Value, [int]$dm.Groups[3].Value } else { (Get-Date).ToString('yyyy-MM-dd') }
  # 优先用标题里的日期；并且不允许未来日期（正文里可能出现预测年份）
  $td = [regex]::Match($title, '(20\d{2})年(\d{1,2})月(\d{1,2})日')
  if ($td.Success) { $date = '{0:d4}-{1:d2}-{2:d2}' -f [int]$td.Groups[1].Value, [int]$td.Groups[2].Value, [int]$td.Groups[3].Value }
  if ($date -gt (Get-Date).ToString('yyyy-MM-dd')) { $date = ([datetime]$date).AddYears(-1).ToString('yyyy-MM-dd') }
  $rows = @()
  # 科矿的表格 HTML 被站点的行内样式破坏（<td style="…!i> mportant;"> 之类），<tr>/<td> 结构不可靠。
  # 改为「文本令牌流 + 以单位结尾切行」：遇到 元/xxx 就收一行，行首是品名，倒数第二个是报价，中间是规格。
  $flat = ($html -replace '(?is)<script.*?</script>', ' ' -replace '(?is)<style.*?</style>', ' ' `
                 -replace '<[^>]+>', '|' -replace '&nbsp;', ' ' -replace '\s+', ' ')
  $flat = $flat -replace 'mportant;[^|]*', '' -replace '\|+', '|'
  $toks = @($flat.Split('|') | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' })
  $buf = @()
  foreach ($tk in $toks) {
    if ($tk -match '^[（(]?元/') {
      if ($buf.Count -ge 2) {
        $pn = $buf[$buf.Count - 1]
        if ($pn -match '^[\d\.,]+\s*[-–~]?\s*[\d\.,]*\s*万?$') {
          $nm = $buf[0]
          $specTxt = if ($buf.Count -gt 2) { (($buf[1..($buf.Count - 2)]) -join ' ') } else { '' }
          $rows += , @($nm, $specTxt, $pn, $tk)
        }
      }
      $buf = @()
    } else { $buf += $tk }
  }
  $out = $rows
  return @{ date = $date; rows = $out; url = $url; title = $title; plain = $plain }
}

function Parse-PriceValue($text) {
  # 从 "32.4" / "1050-1080" / "3,750" / "33.3 万" 里取出一个代表值
  if ([string]::IsNullOrWhiteSpace($text)) { return $null }
  $t = $text -replace ',', ''
  $m = [regex]::Match($t, '(\d+(?:\.\d+)?)\s*[-–~]\s*(\d+(?:\.\d+)?)')
  if ($m.Success) {
    $a = [double]$m.Groups[1].Value; $b = [double]$m.Groups[2].Value
    $v = ($a + $b) / 2
    if ($t -match '万') { $v = $v * 10000 }
    return $v
  }
  $m2 = [regex]::Match($t, '(\d+(?:\.\d+)?)')
  if ($m2.Success) {
    $v = [double]$m2.Groups[1].Value
    if ($t -match '万') { $v = $v * 10000 }
    return $v
  }
  return $null
}

# ---------------- 主流程 ----------------

Log '读取现有数据……'
$seriesOld = Read-JsonArray (Join-Path $DataDir 'series.json')
$officialIds = @('cu-shfe-cathode', 'al-shfe-a00', 'pb-shfe-1', 'zn-shfe-0', 'ni-shfe-1', 'sn-shfe-1', 'au-sge-9999', 'ag-sge-td')
$officialSeries = @{}
foreach ($s in $seriesOld) { if ($officialIds -contains $s.id) { $officialSeries[$s.id] = $s } }
Log ("  官方序列保留 " + $officialSeries.Count + " 条")

$today = (Get-Date).ToString('yyyy-MM-dd')
$seriesNew = @()
$varietyOut = @()
$missing = @()

# 1) 期货类
foreach ($v in $Varieties) {
  if ($v.mode -eq 'sina') {
    try {
      $pts = Get-SinaHistory $v.sym
      if ($pts.Count -eq 0) { throw '历史为空' }
      $cut = (Get-Date).AddDays(-$HistoryDays).ToString('yyyy-MM-dd')
      $pts = @($pts | Where-Object { $_[0] -ge $cut })
      if ($pts.Count -eq 0) { throw '区间内无数据' }
      $sid = $v.id + '-sina-main'
      $label = $v.name + ' 主力连续'
      $seriesNew += @{
        id = $sid; varietyId = $v.id; sourceId = 'sina'; label = $label
        spec = @{ grade = $v.grade; tax = '含税'; region = $v.region; delivery = '交易所交割'; currency = 'CNY' }
        unit = $v.unit; freq = 'daily'; demo = $false; updatedAt = $pts[$pts.Count - 1][0]
        historyStart = $pts[0][0]; points = $pts
      }
      $varietyOut += @{ id = $v.id; name = $v.name; category = $v.cat; unit = $v.unit; hasFutures = $true; defaultSeriesId = $sid; description = $v.desc; aliases = @($v.aliases) }
      Log ("  [sina] " + $v.name + " " + $pts.Count + " 点 " + $pts[0][0] + " ~ " + $pts[$pts.Count - 1][0])
    } catch {
      $missing += @{ variety = $v.name; reason = "新浪: " + $_.Exception.Message }
      Log ("  [sina] 失败 " + $v.name + " :: " + $_.Exception.Message)
    }
  }
}

# 2) LME 现货结算价（Westmetall）
foreach ($v in $Varieties) {
  if ($v.mode -ne 'westmetall') { continue }
  try {
    $pts = Get-Westmetall $v.sym
    if ($pts.Count -eq 0) { throw '无数据' }
    $cut = (Get-Date).AddDays(-$HistoryDays).ToString('yyyy-MM-dd')
    $pts = @($pts | Where-Object { $_[0] -ge $cut })
    if ($pts.Count -eq 0) { throw '区间内无数据' }
    $sid = $v.id + '-westmetall'
    $seriesNew += @{
      id = $sid; varietyId = $v.id; sourceId = 'westmetall'; label = ($v.name + ' 现货结算')
      spec = @{ grade = 'LME 标准'; tax = '不含税'; region = '伦敦'; delivery = '现货结算'; currency = 'USD' }
      unit = $v.unit; freq = 'daily'; demo = $false; updatedAt = $pts[$pts.Count - 1][0]
      historyStart = $pts[0][0]; points = $pts
    }
    $varietyOut += @{ id = $v.id; name = $v.name; category = $v.cat; unit = $v.unit; hasFutures = $true; defaultSeriesId = $sid; description = $v.desc; aliases = @($v.aliases) }
    Log ("  [westmetall] " + $v.name + " " + $pts.Count + " 点 " + $pts[0][0] + " ~ " + $pts[$pts.Count - 1][0])
  } catch {
    $missing += @{ variety = $v.name; reason = "westmetall: " + $_.Exception.Message }
    Log ("  [westmetall] 失败 " + $v.name + " :: " + $_.Exception.Message)
  }
}

# 3) 官方序列
foreach ($v in $Varieties) {
  if ($v.mode -ne 'official') { continue }
  $s = $officialSeries[$v.seriesId]
  if ($null -eq $s) { $missing += @{ variety = $v.name; reason = '官方序列缺失' }; continue }
  $seriesNew += $s
  $varietyOut += @{ id = $v.id; name = $v.name; category = $v.cat; unit = $v.unit; hasFutures = $true; defaultSeriesId = $s.id; description = $v.desc; aliases = @($v.aliases) }
  Log ("  [官方] " + $v.name + " " + $s.points.Count + " 点")
}

# 3) 中国有色网
$cnmnCache = Join-Path $PSScriptRoot '.cache/cnmn-latest.json'
$cnmn = $null
try {
  $cnmn = Get-CnmnSpot
  Log ("  [cnmn] " + $cnmn.title + " 日期=" + $cnmn.date + " 行数=" + $cnmn.rows.Count)
  if (-not $DryRun) {
    $cacheObj = @{ date = $cnmn.date; title = $cnmn.title; rows = $cnmn.rows }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $cnmnCache) | Out-Null
    Write-JsonFile $cnmnCache $cacheObj
  }
} catch {
  Log ("  [cnmn] 失败 :: " + $_.Exception.Message)
  if (Test-Path $cnmnCache) {
    $c = [System.IO.File]::ReadAllText($cnmnCache, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    $rows = @{}
    foreach ($p in $c.rows.PSObject.Properties) { $rows[$p.Name] = $p.Value }
    $cnmn = @{ date = $c.date; rows = $rows; title = $c.title; url = 'https://www.cnmn.com.cn/' }
    Log ("  [cnmn] 使用缓存 " + $c.date)
  }
}

$cnmnHist = @{}
if ($CnmnPages -gt 0) {
  try { $cnmnHist = Get-CnmnHistory $CnmnPages } catch { Log ("  [cnmn] 历史失败 :: " + $_.Exception.Message) }
}

if ($cnmn) {
  foreach ($v in $Varieties) {
    if ($v.mode -ne 'cnmn') { continue }
    $hit = $null
    foreach ($k in $cnmn.rows.Keys) { if ($k -like ('*' + $v.match + '*')) { $hit = $k; break } }
    if (-not $hit) {
      foreach ($k in $cnmn.rows.Keys) { if ($k -match $v.match) { $hit = $k; break } }
    }
    if (-not $hit) { $missing += @{ variety = $v.name; reason = '有色网未找到 ' + $v.match }; continue }
    $row = $cnmn.rows[$hit]
    # 历史（回扫所得）+ 当日，按日期升序
    $dict = @{}
    if ($cnmnHist.ContainsKey($hit)) { foreach ($d in $cnmnHist[$hit].Keys) { $dict[$d] = [double]$cnmnHist[$hit][$d] } }
    $dict[$cnmn.date] = [double]$row.value
    $pts = @()
    foreach ($d in ($dict.Keys | Sort-Object)) { $pts += , @($d, $dict[$d]) }
    $sid = $v.id + '-cnmn'
    $seriesNew += @{
      id = $sid; varietyId = $v.id; sourceId = 'cnmn'; label = ($v.name + ' ' + $hit)
      spec = @{ grade = $hit; tax = '含税'; region = '上海'; delivery = '现货'; currency = 'CNY'; quote = $row.quote }
      unit = $v.unit; freq = 'daily'; demo = $false; updatedAt = $pts[$pts.Count - 1][0]
      historyStart = $pts[0][0]; points = $pts
    }
    $varietyOut += @{ id = $v.id; name = $v.name; category = $v.cat; unit = $v.unit; hasFutures = $false; defaultSeriesId = $sid; description = $v.desc; aliases = @($v.aliases) }
    Log ("  [cnmn] " + $v.name + " " + $row.quote + " -> " + $row.value + " (" + $cnmn.date + ")")
  }
}

# 4) 科矿网
$kk = $null
try {
  $issues = Get-KekuangIssues $KekuangIssues
  Log ("  [kekuang] 候选期次 " + $issues.Count)
  $allRows = @()
  foreach ($it in $issues) {
    try {
      $a = Parse-KekuangArticle $it.id
      Log ("    issue " + $it.id + " " + $a.date + " rows=" + $a.rows.Count + " :: " + $a.title)
      foreach ($r in $a.rows) { $allRows += , @{ cells = $r; date = $a.date; url = $a.url; title = $a.title; issue = $it.id; plain = $a.plain } }
      if ($a.rows.Count -eq 0 -and $a.plain) { $allRows += , @{ cells = @(); date = $a.date; url = $a.url; title = $a.title; issue = $it.id; plain = $a.plain } }
      Start-Sleep -Milliseconds 150
    } catch { Log ("    issue " + $it.id + " 失败 :: " + $_.Exception.Message) }
  }
  $kk = $allRows
} catch { Log ("  [kekuang] 失败 :: " + $_.Exception.Message) }

if ($kk) {
  foreach ($v in $Varieties) {
    if ($v.mode -ne 'kekuang') { continue }
    $points = @{}
    $lastRow = $null
    foreach ($blk in $kk) {
      $cells = @($blk.cells)
      $name = $null
      # 科矿表格列：品名 | 规格 | 报价 | 单位 | 涨跌 | 口径（个别期次列序不同，做兜底扫描）
      $val = $null; $quoteText = $null; $unitCell = $null
      if ($cells.Count -ge 3) {
        $name = $cells[0]
        if ($name -notmatch $v.match) { $name = $null }
        # 同名但不同规格（如鳞片石墨 -190/-194/-195）时，用 spec 进一步筛
        if ($name -and $v.spec -and ($cells.Count -ge 2) -and ($cells[1] -notmatch $v.spec)) { $name = $null }
      }
      if ($name) {
        $priceCells = @()
        if ($cells.Count -ge 4) { $priceCells += 2 }
        foreach ($i in 2, 3, 1, 4) { if ($i -lt $cells.Count -and ($priceCells -notcontains $i)) { $priceCells += $i } }
        foreach ($i in $priceCells) {
          $c = $cells[$i]
          if ($c -match '^\s*$') { continue }
          if ($c -match '^\s*(元|美元|万|CNY|USD)') { continue }
          if ($c -match '^\s*[\d\.,]+\s*[-–~]?\s*[\d\.,]*\s*万?\s*$') {
            $v2 = Parse-PriceValue $c
            if ($v2 -and $v2 -gt 0) { $val = $v2; $quoteText = $c; if ($i + 1 -lt $cells.Count) { $unitCell = $cells[$i + 1] }; break }
          }
        }
      }
      # 表格没命中时，退化为正文文本匹配：关键字后 120 字内的“数字 + 元/吨”
      if (-not $val -and $blk.plain) {
        $idx = $blk.plain.IndexOf(($v.match -replace '^\^', '' -replace '\\\(.*$', ''))
        if ($idx -ge 0) {
          $seg = $blk.plain.Substring($idx, [Math]::Min(140, $blk.plain.Length - $idx))
          $mm = [regex]::Match($seg, '([\d\.,]+(?:\s*[-–~]\s*[\d\.,]+)?)\s*万?\s*(元/吨度|元/吨|元/千克|元/克)')
          if ($mm.Success) {
            $val = Parse-PriceValue ($mm.Groups[1].Value + $(if ($seg.Substring($mm.Groups[1].Index - [Math]::Max(0, $mm.Groups[1].Index)) -match '万') { '' } else { '' }))
            $quoteText = $mm.Groups[1].Value
            $name = $mm.Groups[0].Value
          }
        }
      }
      if (-not $val) { continue }
      $d = $blk.date
      # 行内自带日期优先（如 "9/30 现货"）
      $dm = [regex]::Match(($cells -join ' '), '(\d{1,2})/(\d{1,2})\s*(现货|报价|合约)')
      if ($dm.Success) {
        $y = ([datetime]::ParseExact($blk.date, 'yyyy-MM-dd', $null)).Year
        $d = ('{0:d4}-{1:d2}-{2:d2}' -f $y, [int]$dm.Groups[1].Value, [int]$dm.Groups[2].Value)
      }
      if ($points.ContainsKey($d)) { continue }
      $points[$d] = $val
      $lastRow = @{ quote = $quoteText; url = $blk.url; title = $blk.title; name = $name }
    }
    if ($points.Count -eq 0) { $missing += @{ variety = $v.name; reason = '科矿网未找到 ' + $v.match }; Log ("  [kekuang] 缺失 " + $v.name); continue }
    $pl = @()
    foreach ($k in ($points.Keys | Sort-Object)) { $pl += , @($k, [double]$points[$k]) }
    $sid = $v.id + '-kekuang'
    $seriesNew += @{
      id = $sid; varietyId = $v.id; sourceId = 'kekuang'; label = ($v.name + ' ' + $lastRow.name)
      spec = @{ grade = $lastRow.name; tax = '未知'; region = '全国'; delivery = '现货'; currency = 'CNY' }
      unit = $v.unit; freq = 'irregular'; demo = $false; updatedAt = $pl[$pl.Count - 1][0]
      historyStart = $pl[0][0]; points = $pl
    }
    $varietyOut += @{ id = $v.id; name = $v.name; category = $v.cat; unit = $v.unit; hasFutures = $false; defaultSeriesId = $sid; description = $v.desc; aliases = @($v.aliases) }
    Log ("  [kekuang] " + $v.name + " " + $pl.Count + " 点 " + $pl[0][0] + " ~ " + $pl[$pl.Count - 1][0])
  }
}

# 5) 生意社（100ppi）基准价：萤石 dlist-14--318、磷矿石 dlist-14--925
foreach ($v in $Varieties) {
  if ($v.mode -ne 'ppi') { continue }
  try {
    $ppi = Get-PpiList $v.ppiId $v.match
    $pl = @($ppi.points)
    $sid = $v.id + '-100ppi'
    $seriesNew += @{
      id = $sid; varietyId = $v.id; sourceId = '100ppi'; label = ($v.name + ' 生意社基准价')
      spec = @{ grade = $v.grade; tax = '含税'; region = $v.region; delivery = '出厂'; currency = 'CNY' }
      unit = $v.unit; freq = $v.freq; demo = $false; updatedAt = $pl[$pl.Count - 1][0]
      historyStart = $pl[0][0]; points = $pl
    }
    $varietyOut += @{ id = $v.id; name = $v.name; category = $v.cat; unit = $v.unit; hasFutures = $false; defaultSeriesId = $sid; description = $v.desc; aliases = @($v.aliases) }
    Log ("  [100ppi] " + $v.name + " " + $pl.Count + " 点 " + $pl[0][0] + " ~ " + $pl[$pl.Count - 1][0])
  } catch { Log ("  [100ppi] " + $v.name + " 失败 :: " + $_.Exception.Message); $missing += @{ variety = $v.name; reason = '生意社抓取失败：' + $_.Exception.Message } }
}

# 6) 手工补数：tools\manual_quotes.csv（seriesId,date,value），用于数据源更新滞后时补当日价
$ManualP = Join-Path $PSScriptRoot 'manual_quotes.csv'
if (Test-Path $ManualP) {
  $manual = @{}
  foreach ($ln in [System.IO.File]::ReadAllLines($ManualP, [System.Text.Encoding]::UTF8)) {
    $t = $ln.Trim()
    if (-not $t -or $t.StartsWith('#')) { continue }
    $p = @($t -split ',')
    if ($p.Count -lt 3) { continue }
    $sid = $p[0].Trim(); $dd = $p[1].Trim(); $vv = 0.0
    if ($dd -notmatch '^\d{4}-\d{2}-\d{2}$') { continue }
    if (-not [double]::TryParse($p[2].Trim(), [ref]$vv)) { continue }
    if (-not $manual.ContainsKey($sid)) { $manual[$sid] = @{} }
    $manual[$sid][$dd] = $vv
  }
  foreach ($s in $seriesNew) {
    if (-not $manual.ContainsKey($s.id)) { continue }
    $dict = @{}
    foreach ($pt in @($s.points)) { $dict[[string]$pt[0]] = [double]$pt[1] }
    foreach ($k in @($manual[$s.id].Keys)) { $dict[$k] = $manual[$s.id][$k] }
    $pl = @()
    foreach ($k in ($dict.Keys | Sort-Object)) { $pl += , @($k, [double]$dict[$k]) }
    $s.points = $pl
    $s.updatedAt = $pl[$pl.Count - 1][0]
    Log ("  [manual] " + $s.id + " 合并 " + $manual[$s.id].Count + " 点，最新 " + $s.updatedAt)
  }
}

# ---------------- 与上一次的 series.json 合并：每天抓到的点要累积，不能覆盖昨天 ----------------
if ($seriesOld -and @($seriesOld).Count -gt 0) {
  $oldMap = @{}
  foreach ($s0 in $seriesOld) { $oldMap[$s0.id] = $s0 }
  $merged = 0
  foreach ($s in $seriesNew) {
    $prev = $oldMap[$s.id]
    if ($prev -and $prev.points -and @($prev.points).Count -gt 0) {
      $dict = @{}
      foreach ($q in @($prev.points)) { $d0 = [string]$q[0]; if ($d0 -match '^\d{4}-\d{2}-\d{2}$') { $dict[$d0] = [double]$q[1] } }
      foreach ($q in @($s.points)) { $dict[[string]$q[0]] = [double]$q[1] }
      $pl = @()
      foreach ($k in ($dict.Keys | Sort-Object)) { $pl += , @($k, [double]$dict[$k]) }
      if ($pl.Count -gt @($s.points).Count) { $merged++ }
      $s.points = $pl
      if ($s -is [System.Collections.IDictionary]) { $s.historyStart = $pl[0][0] }
      elseif ($s.PSObject.Properties.Name -contains 'historyStart') { $s.historyStart = $pl[0][0] }
      else { $s | Add-Member -NotePropertyName historyStart -NotePropertyValue $pl[0][0] -Force }
      $s.updatedAt = $pl[$pl.Count - 1][0]
    }
  }
  Log ("  [merge] 与历史 series.json 合并，$merged 条序列补回旧点")
}

# ---------------- 计算 catalog ----------------
function Get-Freshness($freq, $asOf) {
  if (-not $asOf) { return 'stopped' }
  $a = [datetime]::ParseExact($asOf, 'yyyy-MM-dd', $null)
  $days = ((Get-Date).Date - $a.Date).Days
  if ($days -lt 0) { $days = 0 }
  # 交易日口径：daily 序列跳过周末，避免"周五数据在周一被判成 stale"
  $bizDays = 0
  for ($i = 1; $i -le $days; $i++) {
    $dd = $a.Date.AddDays($i).DayOfWeek
    if ($dd -ne 'Saturday' -and $dd -ne 'Sunday') { $bizDays++ }
  }
  switch ($freq) {
    'daily'     { if ($bizDays -le 1) { return 'normal' } elseif ($bizDays -le 5) { return 'stale' } else { return 'stopped' } }
    'weekly'    { if ($days -le 7) { return 'normal' } elseif ($days -le 21) { return 'stale' } else { return 'stopped' } }
    'irregular' { if ($days -le 21) { return 'normal' } elseif ($days -le 45) { return 'stale' } else { return 'stopped' } }
    'monthly'   { if ($days -le 31) { return 'normal' } elseif ($days -le 62) { return 'stale' } else { return 'stopped' } }
    default     { return 'stale' }
  }
}

function Get-PeriodChange($pts, [datetime]$lastDt, [double]$latest, [int]$daysBack, [int]$minSpanDays) {
  if ($pts.Count -lt 2) { return $null }
  $firstDt = [datetime]::ParseExact([string]$pts[0][0], 'yyyy-MM-dd', $null)
  if (($lastDt - $firstDt).Days -lt $minSpanDays) { return $null }
  $target = $lastDt.AddDays(-$daysBack).ToString('yyyy-MM-dd')
  $maxAllowed = $lastDt.AddDays(-$daysBack + 7).ToString('yyyy-MM-dd')
  $base = $null
  for ($i = $pts.Count - 2; $i -ge 0; $i--) {
    if ([string]$pts[$i][0] -le $target) { $base = [double]$pts[$i][1]; break }
  }
  if ($null -eq $base -and [string]$pts[0][0] -le $maxAllowed) { $base = [double]$pts[0][1] }
  if ($null -eq $base -or $base -eq 0) { return $null }
  return [math]::Round((($latest - $base) / $base) * 100, 4)
}

function Get-YtdChange($pts, [datetime]$lastDt, [double]$latest) {
  if ($pts.Count -lt 2) { return $null }
  $yr = $lastDt.Year
  $prevYearEnd = ($yr - 1).ToString() + '-12-31'
  $janLimit = $yr.ToString() + '-01-31'
  $base = $null
  for ($i = $pts.Count - 2; $i -ge 0; $i--) {
    if ([string]$pts[$i][0] -le $prevYearEnd) { $base = [double]$pts[$i][1]; break }
  }
  if ($null -eq $base) {
    $firstStr = [string]$pts[0][0]
    if ($firstStr -ge ($yr.ToString() + '-01-01') -and $firstStr -le $janLimit -and $firstStr -lt [string]$pts[$pts.Count - 1][0]) {
      $base = [double]$pts[0][1]
    }
  }
  if ($null -eq $base -or $base -eq 0) { return $null }
  return [math]::Round((($latest - $base) / $base) * 100, 4)
}

$catalog = @()
foreach ($s in $seriesNew) {
  $pts = @($s.points)
  if ($pts.Count -eq 0) { continue }
  $last = $pts[$pts.Count - 1]
  $prev = if ($pts.Count -ge 2) { $pts[$pts.Count - 2] } else { $null }
  $latest = [double]$last[1]
  $prevV = if ($prev) { [double]$prev[1] } else { $null }
  # 只有一个点时无法算涨跌：留空（前端显示"—"），不要写 0.00% 假装持平
  $chg = if ($null -ne $prevV) { $latest - $prevV } else { $null }
  $pct = if ($null -ne $prevV -and $prevV -ne 0) { $chg / $prevV * 100 } else { $null }
  # spark：近 30 个点均匀采最多 16 个点
  $sparkSrc = if ($pts.Count -gt 30) { @($pts[($pts.Count - 30)..($pts.Count - 1)]) } else { $pts }
  $spark = @()
  if ($sparkSrc.Count -le 16) {
    foreach ($sp in $sparkSrc) { $spark += [double]$sp[1] }
  } else {
    for ($k = 0; $k -lt 16; $k++) {
      $idx = [int][math]::Round($k * ($sparkSrc.Count - 1) / 15.0)
      $spark += [double]$sparkSrc[$idx][1]
    }
  }
  $lastDt = [datetime]::ParseExact([string]$last[0], 'yyyy-MM-dd', $null)
  $firstDt = [datetime]::ParseExact([string]$pts[0][0], 'yyyy-MM-dd', $null)
  $chg7d   = Get-PeriodChange $pts $lastDt $latest 7 5
  $chg30d  = Get-PeriodChange $pts $lastDt $latest 30 20
  $chg90d  = Get-PeriodChange $pts $lastDt $latest 90 60
  $chg365d = Get-PeriodChange $pts $lastDt $latest 365 240
  $chgYtd  = Get-YtdChange $pts $lastDt $latest
  $cut365 = $lastDt.AddDays(-365).ToString('yyyy-MM-dd')
  $pts365 = @($pts | Where-Object { [string]$_[0] -ge $cut365 })
  $hi365 = $null; $lo365 = $null; $spanDays = ($lastDt - $firstDt).Days
  if ($pts365.Count -ge 2) {
    $hi365 = [double]$pts365[0][1]; $lo365 = [double]$pts365[0][1]
    foreach ($p3 in $pts365) {
      $pv = [double]$p3[1]
      if ($pv -gt $hi365) { $hi365 = $pv }
      if ($pv -lt $lo365) { $lo365 = $pv }
    }
    $hi365 = [math]::Round($hi365, 4)
    $lo365 = [math]::Round($lo365, 4)
  }
  $v = $Varieties | Where-Object { $_.id -eq $s.varietyId } | Select-Object -First 1
  $catalog += @{
    seriesId = $s.id; varietyId = $s.varietyId
    varietyName = if ($v) { $v.name } else { $s.varietyId }
    category = if ($v) { $v.cat } else { 'other' }
    unit = $s.unit; latest = [math]::Round($latest, 4)
    prev = if ($null -ne $prevV) { [math]::Round($prevV, 4) } else { $null }
    change = if ($null -ne $chg) { [math]::Round($chg, 4) } else { $null }
    changePct = if ($null -ne $pct) { [math]::Round($pct, 4) } else { $null }
    chg7d = $chg7d; chg30d = $chg30d; chg90d = $chg90d; chg365d = $chg365d; chgYtd = $chgYtd
    hi365 = $hi365; lo365 = $lo365; spanDays = $spanDays
    asOf = [string]$last[0]; sourceId = $s.sourceId
    trust = (($Sources | Where-Object { $_.id -eq $s.sourceId } | Select-Object -First 1).trust)
    freshness = Get-Freshness $s.freq ([string]$last[0])
    demo = $false
    historyStart = [string]$pts[0][0]
    points = $pts.Count
    spark = $spark
  }
}

# 排序：按分类顺序 + 品种名
$catOrder = @{}
foreach ($c in $Categories) { $catOrder[$c.id] = $c.order }
$sortedVarieties = $varietyOut | Sort-Object -Property @{ Expression = { $catOrder[$_.category] } }, @{ Expression = { $_.id } }

$meta = @{
  siteName = '矿产品价格中枢'
  version = '2.1.0'
  generatedAt = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss')
  dataAsOf = (($catalog | Sort-Object -Property asOf | Select-Object -Last 1).asOf)
  demoData = $false
  disclaimer = '价格口径以各来源为准，本站仅做汇总展示，不构成任何交易或投资建议。'
  countVariety = $sortedVarieties.Count
  countSeries = $catalog.Count
}

Log ''
Log ("品种 " + $sortedVarieties.Count + " / 序列 " + $catalog.Count + " / 数据截至 " + $meta.dataAsOf)

if ($missing.Count -gt 0) {
  Log '以下品种未取到数据：'
  foreach ($m in $missing) { Log ("  - " + $m.variety + "：" + $m.reason) }
}

if (-not $DryRun) {
  Write-JsonFile (Join-Path $DataDir 'categories.json') $Categories
  Write-JsonFile (Join-Path $DataDir 'sources.json') $Sources
  Write-JsonFile (Join-Path $DataDir 'varieties.json') $sortedVarieties
  # 落盘前统一规范化：points 必须是 [[yyyy-MM-dd, number], ...]，丢弃任何形状异常的旧点
foreach ($s in $seriesNew) {
  $clean = @()
  foreach ($q in @($s.points)) {
    $d0 = [string]$q[0]
    if ($d0 -notmatch '^\d{4}-\d{2}-\d{2}$') { continue }
    $v0 = 0.0
    if (-not [double]::TryParse([string]$q[1], [ref]$v0)) { continue }
    $clean += , @($d0, $v0)
  }
  $s.points = $clean
  if ($clean.Count -gt 0) {
    if ($s -is [System.Collections.IDictionary]) { $s.historyStart = $clean[0][0] }
    elseif ($s.PSObject.Properties.Name -contains 'historyStart') { $s.historyStart = $clean[0][0] }
    else { $s | Add-Member -NotePropertyName historyStart -NotePropertyValue $clean[0][0] -Force }
    $s.updatedAt = $clean[$clean.Count - 1][0]
  }
  if ($s -is [System.Collections.IDictionary]) {
    $s.demo = $false
  } elseif (-not ($s.PSObject.Properties.Name -contains 'demo')) {
    $s | Add-Member -NotePropertyName demo -NotePropertyValue $false -Force
  }
}

Write-JsonFile (Join-Path $DataDir 'series.json') $seriesNew -Compress
  Write-JsonFile (Join-Path $DataDir 'catalog.json') $catalog -Compress
  Write-JsonFile (Join-Path $DataDir 'meta.json') $meta

  # bundle.js 兜底（全量压缩，并打包 stocks 与 intradayIndex 供 file:// 离线直开）
  $parts = @{
    meta = (ConvertTo-Json -InputObject $meta -Depth 12 -Compress)
    categories = (ConvertTo-Json -InputObject $Categories -Depth 12 -Compress)
    varieties = (ConvertTo-Json -InputObject $sortedVarieties -Depth 12 -Compress)
    sources = (ConvertTo-Json -InputObject $Sources -Depth 12 -Compress)
    series = (ConvertTo-Json -InputObject $seriesNew -Depth 12 -Compress)
    catalog = (ConvertTo-Json -InputObject $catalog -Depth 12 -Compress)
  }
  $keys = @('meta', 'categories', 'varieties', 'sources', 'series', 'catalog')
  $stocksPath = Join-Path $DataDir 'stocks.json'
  if (Test-Path $stocksPath) {
    $stocksObj = [System.IO.File]::ReadAllText($stocksPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    $parts['stocks'] = (ConvertTo-Json -InputObject $stocksObj -Depth 12 -Compress)
    $keys += 'stocks'
  }
  $ivIdxPath = Join-Path $DataDir 'intraday\index.json'
  if (Test-Path $ivIdxPath) {
    $ivObj = [System.IO.File]::ReadAllText($ivIdxPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    $parts['intradayIndex'] = (ConvertTo-Json -InputObject $ivObj -Depth 12 -Compress)
    $keys += 'intradayIndex'
  }
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.AppendLine('/* 自动生成：file:// 打开时的后备数据源。请勿手工编辑。 */')
  [void]$sb.AppendLine('window.__MINE_BUNDLE__ = {')
  for ($i = 0; $i -lt $keys.Count; $i++) {
    $k = $keys[$i]
    $comma = if ($i -lt $keys.Count - 1) { ',' } else { '' }
    [void]$sb.AppendLine(('  ' + $k + ': ' + $parts[$k] + $comma))
  }
  [void]$sb.AppendLine('};')
  $bundle = [regex]::Replace($sb.ToString(), '\\u([0-9a-fA-F]{4})', {
    param($m)
    return [string][char][Convert]::ToInt32($m.Groups[1].Value, 16)
  })
  Write-TextFile (Join-Path $DataDir 'bundle.js') $bundle

  $logPath = Join-Path $DataDir 'update-log.json'
  $logArr = @()
  if (Test-Path $logPath) {
    try {
      $rawLog = [System.IO.File]::ReadAllText($logPath, [System.Text.Encoding]::UTF8)
      if (-not [string]::IsNullOrWhiteSpace($rawLog)) {
        $parsedLog = $rawLog | ConvertFrom-Json
        if ($parsedLog -is [System.Array]) { foreach ($it in $parsedLog) { $logArr += $it } }
        elseif ($null -ne $parsedLog) { $logArr += $parsedLog }
      }
    } catch { $logArr = @() }
  }
  $logArr += @{ at = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss'); varieties = $sortedVarieties.Count; series = $catalog.Count; dataAsOf = $meta.dataAsOf; missing = $missing }
  if ($logArr.Count -gt 30) { $logArr = @($logArr[($logArr.Count - 30)..($logArr.Count - 1)]) }
  Write-JsonFile $logPath $logArr
  Log '已写入 6 个数据文件 + 压缩 bundle.js'
} else {
  Log '（DryRun：未写盘）'
}
