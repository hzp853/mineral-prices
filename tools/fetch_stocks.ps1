# fetch_stocks.ps1 —— 抓取上市矿业公司最新股价，写出 data/stocks.json
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\fetch_stocks.ps1 [-Quiet] [-DryRun]
param(
  [switch]$Quiet,
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
try { [System.Text.Encoding]::RegisterProvider([System.Text.CodePagesEncodingProvider]::Instance) } catch { }

$DataDir = Join-Path (Split-Path $PSScriptRoot -Parent) 'data'
function Log($m) { if (-not $Quiet) { Write-Host $m } }

# 公司表：code=sina 代码；v=对应品种（可多个）
$CO = @(
  @{ id='zijin';  code='sh601899'; name='紫金矿业';  v=@('cu','au','intl-copper','lme-cu','comex-cu','comex-au') },
  @{ id='jxty';   code='sh600362'; name='江西铜业';  v=@('cu','intl-copper','lme-cu','comex-cu','selenium') },
  @{ id='tlxy';   code='sz000630'; name='铜陵有色';  v=@('cu','lme-cu','selenium') },
  @{ id='ynxy';   code='sz000878'; name='云南铜业';  v=@('cu','lme-cu','selenium') },
  @{ id='lymy';   code='sh603993'; name='洛阳钼业';  v=@('cu','moly-conc','cobalt','lme-cu','comex-cu','rhenium') },
  @{ id='zgly';   code='sh601600'; name='中国铝业';  v=@('al','alumina','gallium','lme-al') },
  @{ id='ylgf';   code='sz000807'; name='云铝股份';  v=@('al','lme-al') },
  @{ id='tsly';   code='sz002532'; name='天山铝业';  v=@('al') },
  @{ id='shgf';   code='sz000933'; name='神火股份';  v=@('al') },
  @{ id='chxz';   code='sh600497'; name='驰宏锌锗';  v=@('pb','zn','cadmium','germanium','lme-pb','lme-zn') },
  @{ id='zjln';   code='sz000060'; name='中金岭南';  v=@('pb','zn','lme-pb','lme-zn') },
  @{ id='xkyy';   code='sh601168'; name='西部矿业';  v=@('pb','zn','lme-pb','lme-zn') },
  @{ id='xygf';   code='sz000960'; name='锡业股份';  v=@('sn','lme-sn') },
  @{ id='hxsy';   code='sh600301'; name='华锡有色';  v=@('sn','antimony') },
  @{ id='hygy';   code='sh603799'; name='华友钴业';  v=@('cobalt','ni','lme-ni') },
  @{ id='hrky';   code='sz300618'; name='寒锐钴业';  v=@('cobalt') },
  @{ id='tygy';   code='sz301219'; name='腾远钴业';  v=@('cobalt') },
  @{ id='sdhj';   code='sh600547'; name='山东黄金';  v=@('au','comex-au') },
  @{ id='zjhj';   code='sh600489'; name='中金黄金';  v=@('au','comex-au') },
  @{ id='cfg';    code='sh600988'; name='赤峰黄金';  v=@('au','comex-au') },
  @{ id='sdzy';   code='sz000603'; name='盛达资源';  v=@('ag','comex-ag') },
  @{ id='byys';   code='sh601212'; name='白银有色';  v=@('ag','comex-ag') },
  @{ id='hnhj';   code='sz002155'; name='湖南黄金';  v=@('antimony','au') },
  @{ id='tqly';   code='sz002466'; name='天齐锂业';  v=@('lithium-carbonate','lithium-hydroxide') },
  @{ id='gfly';   code='sz002460'; name='赣锋锂业';  v=@('lithium-carbonate','lithium-hydroxide') },
  @{ id='yhg';    code='sz000792'; name='盐湖股份';  v=@('lithium-carbonate','potash') },
  @{ id='zgky';   code='sz000408'; name='藏格矿业';  v=@('lithium-carbonate','potash') },
  @{ id='yxcl';   code='sz002756'; name='永兴材料';  v=@('lithium-carbonate') },
  @{ id='zkzy';   code='sz002738'; name='中矿资源';  v=@('lithium-carbonate') },
  @{ id='zyjt';   code='sh600961'; name='株冶集团';  v=@('bismuth','cadmium','indium','tellurium','selenium') },
  @{ id='yny';    code='sz002428'; name='云南锗业';  v=@('germanium','gallium','indium') },
  @{ id='btgf';   code='sh600456'; name='宝钛股份';  v=@('titanium-sponge') },
  @{ id='lbjt';   code='sz002601'; name='龙佰集团';  v=@('titanium-sponge') },
  @{ id='zgt';    code='sz002057'; name='中钢天源';  v=@('mn-si','electrolytic-mn') },
  @{ id='xtdh';   code='sz002125'; name='湘潭电化';  v=@('electrolytic-mn') },
  @{ id='hsgy';   code='sh603260'; name='合盛硅业';  v=@('industrial-silicon','silicon-metal','ferrosilicon') },
  @{ id='egds';   code='sh600295'; name='鄂尔多斯';  v=@('ferrosilicon','mn-si') },
  @{ id='zwgx';   code='sz000657'; name='中钨高新';  v=@('tungsten-conc','apt') },
  @{ id='xmwy';   code='sh600549'; name='厦门钨业';  v=@('tungsten-conc','apt') },
  @{ id='zyw';    code='sz002378'; name='章源钨业';  v=@('tungsten-conc') },
  @{ id='jm';     code='sh601958'; name='金钼股份';  v=@('moly-conc','rhenium') },
  @{ id='jszy';   code='sh603505'; name='金石资源';  v=@('fluorite') },
  @{ id='yhgf';   code='sh605020'; name='永和股份';  v=@('fluorite') },
  @{ id='yth';    code='sh600096'; name='云天化';    v=@('phosphate-rock') },
  @{ id='xfg';    code='sh600141'; name='兴发集团';  v=@('phosphate-rock') },
  @{ id='chgf';   code='sz002895'; name='川恒股份';  v=@('phosphate-rock') },
  @{ id='jcx';    code='sh603979'; name='金诚信';    v=@('cu','iron-ore','phosphate-rock') },
  @{ id='hczy';   code='sz000923'; name='河钢资源';  v=@('iron-ore','vanadium') },
  @{ id='hnky';   code='sh601969'; name='海南矿业';  v=@('iron-ore') },
  @{ id='dzky';   code='sz001203'; name='大中矿业';  v=@('iron-ore') },
  @{ id='jlky';   code='sz000655'; name='金岭矿业';  v=@('iron-ore') },
  @{ id='twgf';   code='sh600438'; name='通威股份';  v=@('polysilicon') },
  @{ id='dqny';   code='sh688303'; name='大全能源';  v=@('polysilicon') },
  @{ id='tbdg';   code='sh600089'; name='特变电工';  v=@('polysilicon') },
  @{ id='bwmy';   code='sz002182'; name='宝武镁业';  v=@('magnesium') },
  @{ id='zghq';   code='hk01378';  name='中国宏桥';  v=@('al','lme-al') },
  @{ id='wku';    code='hk01208';  name='五矿资源';  v=@('cu','lme-cu') },
  @{ id='zjhk';   code='hk02899';  name='紫金矿业H'; v=@('au','cu','comex-au','comex-cu') },
  @{ id='zjhkg';  code='hk01818';  name='招金矿业';  v=@('au','comex-au') },
  @{ id='bfxt';   code='sh600111'; name='北方稀土';  v=@('pr-nd-oxide','dy-oxide') },
  @{ id='zgxt';   code='sz000831'; name='中国稀土';  v=@('dy-oxide','pr-nd-oxide') },
  @{ id='shzy';   code='sh600392'; name='盛和资源';  v=@('pr-nd-oxide','dy-oxide','zirconium') },
  @{ id='pgft';   code='sz000629'; name='攀钢钒钛';  v=@('vanadium','titanium-sponge') },
  @{ id='gyby';   code='sh600459'; name='贵研铂业';  v=@('pt','pd','rh','ru','ir') },
  @{ id='dfgy';   code='sz002167'; name='东方锆业';  v=@('zirconium') },
  @{ id='dfty';   code='sz000962'; name='东方钽业';  v=@('niobium','beryllium') },
  @{ id='yjgj';   code='sz000893'; name='亚钾国际';  v=@('potash') },
  @{ id='yxyy';   code='sz000683'; name='远兴能源';  v=@('soda-ash') },
  @{ id='sxjm';   code='sz000983'; name='山西焦煤';  v=@('coking-coal') }
)

$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
$gbk = [System.Text.Encoding]::GetEncoding('GBK')

function Get-SinaQuotes([string[]]$codes) {
  $url = 'https://hq.sinajs.cn/list=' + ($codes -join ',')
  $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 25 -Headers @{
    'User-Agent' = $ua; 'Referer' = 'https://finance.sina.com.cn/'
  }
  $bytes = $resp.RawContentStream.ToArray()
  return $gbk.GetString($bytes)
}

$byCode = @{}
foreach ($c in $CO) { $byCode[$c.code] = $c }
$codes = @($CO | ForEach-Object { $_.code })

$out = @()
$batches = @()
for ($i = 0; $i -lt $codes.Count; $i += 20) {
  $end = [Math]::Min($i + 19, $codes.Count - 1)
  $batches += , @($codes[$i..$end])
}

foreach ($b in $batches) {
  try { $text = Get-SinaQuotes $b } catch { Log ("  [warn] 批次抓取失败: " + $_.Exception.Message); continue }
  foreach ($line in ($text -split "`n")) {
    if ($line -notmatch 'var hq_str_(\w+)="([^"]*)"') { continue }
    $code = $Matches[1]
    $body = $Matches[2]
    if (-not $body) { continue }
    $f = $body -split ','
    $meta = $byCode[$code]
    if (-not $meta) { continue }
    $isHk = $code.StartsWith('hk')
    if ($isHk) {
      if ($f.Length -lt 9) { continue }
      $open = [double]$f[2]; $prev = [double]$f[3]; $price = [double]$f[6]
      $chg = if ($f[7]) { [double]$f[7] } else { 0 }
      $pct = if ($f[8]) { [double]$f[8] } else { 0 }
      $asOf = ([string]$f[17]).Replace('/', '-')
      $currency = 'HKD'
      $mkt = 'HK'
    } else {
      if ($f.Length -lt 32) { continue }
      $open = [double]$f[1]; $prev = [double]$f[2]; $price = [double]$f[3]
      $chg = $price - $prev
      $pct = if ($prev -ne 0) { $chg / $prev * 100 } else { 0 }
      $asOf = [string]$f[30]
      $currency = 'CNY'
      $mkt = 'A'
    }
    if ($price -le 0) { continue }
    $out += [pscustomobject]@{
      id = $meta.id; name = $meta.name; code = $code; market = $mkt
      price = [Math]::Round($price, 2); prevClose = [Math]::Round($prev, 2)
      change = [Math]::Round($chg, 2); changePct = [Math]::Round($pct, 2)
      currency = $currency; asOf = $asOf
      varieties = @($meta.v)
    }
    Log ("  " + $meta.name + " " + $price + " (" + [Math]::Round($pct, 2) + "%)")
  }
}

if ($out.Count -eq 0) { Write-Host '  [error] 未抓到任何股价，保留原文件不覆盖'; exit 1 }

$payload = [pscustomobject]@{
  generatedAt = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss')
  source = '新浪财经实时行情（A股：hq.sinajs.cn；港股同源）'
  companies = $out
}

if (-not $DryRun) {
  $json = ConvertTo-Json -InputObject $payload -Depth 8
  $json = [regex]::Replace($json, '\\u([0-9a-fA-F]{4})', { param($m) [char][Convert]::ToInt32($m.Groups[1].Value, 16) })
  $target = Join-Path $DataDir 'stocks.json'
  [System.IO.File]::WriteAllText($target, $json, (New-Object System.Text.UTF8Encoding($false)))
  Log ("  写入 " + $target + "，" + $out.Count + " 家公司")
} else {
  Log ("  [DryRun] " + $out.Count + " 家公司")
}
