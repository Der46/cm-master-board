<p align="center">
  <img src="icon.svg" width="128" height="128" alt="CM大佬群專用記分板 icon" />
</p>

<h1 align="center">CM大佬群專用記分板</h1>

<p align="center">
  大佬群成績 —— 自動從 Google Sheets 抓取每期分數，彙整成排行、統計與個人走勢圖。
</p>

<p align="center">
  🔗 <a href="https://der46.github.io/cm-master-board/">https://der46.github.io/cm-master-board/</a>
</p>

---

## 功能

- **總覽統計**：成員數、總累積分數、最高個人總分、資料時段數
- **成員管理**：關注名單、異動與缺額、新人追蹤，見[成員管理](#成員管理)
- **篩選**：依成員名稱 / 備註搜尋，並可依時段與隊伍篩選，一鍵清除篩選
- **個人走勢圖**：Chart.js 繪製單一成員各期分數，並以虛線疊上全體（或該隊）平均方便比較
- **成員明細表**：前三名獎牌標示，點欄位標題可排序，點任一列即切換走勢圖（手機版會自動捲回圖表）
- **只列出在隊成員**：排行與成員選單預設只顯示還在隊伍的人，用搜尋仍可找到已離隊的人（標示「已離隊」）；名次和側邊欄各隊人數只算在隊成員，總覽統計仍包含全部成員
- **可分享的網址**：篩選、排序與選取的成員都會寫進網址，「複製目前畫面連結」即可貼到群組
- **CSV 檔**：整理好的分數表放在 [`data/scores.csv`](data/scores.csv)，可直接用 Excel 開啟
- **可安裝成 App（PWA）**：點右上角「下載 App」即可裝到手機桌面，離線時也能看上次的成績
- **手機 App 版面**：底部「總覽 / 管理 / 排行 / 個人」分頁、固定篩選列與清單式排行

## 成員管理

跟著時段和隊伍篩選；選「全部時段」時看最新一期，最新一期還沒登完分時先看前一期。名單只依分數計算，看不出請假等特殊情況。

| 名單 | 條件 |
| --- | --- |
| 持續偏低 | 連續 3 期以上，分數不到同隊中位數的 50% |
| 突然退步 | 「分數 ÷ 同隊中位數」比自己前 3 期的平均低 40% 以上（這 4 期都要在同一隊） |
| 可考慮升隊 | 連續 2 期以上在隊內前 10%（主隊除外） |
| 新進 / 離開 / 換隊 | 和上一期的在隊名單比較；在隊人數 = 上一期 + 新進 − 離開 |
| 缺額 | 每隊以 50 人計算 |
| 新人 | 第一次出現後的前 3 期；換了新名字的小號、回歸帳號也會算進去 |

同隊中位數只算在隊的人。要調整標準，改 [`index.html`](index.html) 開頭「成員管理的判斷標準」那幾個數字即可。

## 安裝到手機桌面

| 裝置 | 做法 |
| --- | --- |
| Android（Chrome、Edge 等） | 點「下載 App」→「安裝」 |
| iPhone / iPad | 點「下載 App」看步驟：分享 → 加入主畫面 → 加入（iOS 不允許網頁直接安裝） |
| 從 LINE 點開 | 點「下載 App」→「用瀏覽器開啟」，再照上面的做法安裝 |

已經從桌面開啟時不會顯示「下載 App」。資料和網頁每次開啟都會先抓最新的，安裝後不需要手動更新。

## 運作方式

```
Google Sheets ──(每天 GitHub Actions + Python)──▶ commit 到 repo 的 data/ ──(GitHub Pages 內建部署)──▶ index.html
```

所有時段分頁都已下載並 commit 在 repo 的 [`data/`](data/) 裡，網頁只讀取這些檔案，瀏覽時不會連到 Google Sheets。

[`.github/workflows/sync-google-sheets.yml`](.github/workflows/sync-google-sheets.yml) 只負責更新資料，不負責部署：

| 觸發方式 | 做的事 |
| --- | --- |
| 每天 UTC 22:00（台灣時間 06:00） | 重新下載所有時段分頁 → **有變動才 commit** 到 `data/` |
| Actions 頁面手動「Run workflow」 | 同上，想立即更新時使用 |

部署交給 GitHub Pages 的「Deploy from a branch」：`main` 有新 commit（資料更新或一般 push）時，GitHub 會自動重新發布。資料沒變就不會 commit，也不會重新部署。repo 根目錄的 `.nojekyll` 讓 Pages 直接發布檔案，跳過 Jekyll 建置。

[`scripts/fetch_sheets.py`](scripts/fetch_sheets.py)（只用 Python 標準函式庫）一次抓取所有符合時段格式的分頁，在 Actions 裡完成欄位偵測與解析，輸出：

| 檔案 | 內容 |
| --- | --- |
| `data/sheets/*.csv` | 每個時段分頁的原始內容，一個分頁一個檔（檔名為起訖日期） |
| `data/sheets/index.json` | 分頁清單：gid、分頁名稱、檔名 |
| `data/scores.json` | 整理好的分數，網頁讀取用 |
| `data/scores.csv` | 同上，給人下載 / Excel 開啟 |

Google Sheets 上刪掉的分頁，下次更新時也會從 `data/sheets/` 移除；若 API 一個分頁都沒抓到，則保留現有資料不更新。

`data/scores.json` 格式：

```json
{
  "generatedAt": "2026-10-23T22:00:05+00:00",
  "periods": [
    { "key": "123456", "sheetName": "20261001-1007", "label": "2026/10/1-10/7", "start": "2026-10-01", "end": "2026-10-07" }
  ],
  "records": [
    { "period": "123456", "name": "阿明", "team": "主隊", "score": 12300, "note": "" }
  ]
}
```

API 金鑰只存在 GitHub Secrets，不會出現在前端。

## 試算表格式

**分頁名稱**需為時段格式，例如：

| 寫法 | 範例 |
| --- | --- |
| 完整日期區間 | `2026/10/1-10/7`、`2026-10-01~10-07` |
| 精簡寫法 | `20261001-1007` |
| 跨年 | `2026/12/28-1/3`（自動判斷結束日為隔年） |

**表頭**在前 30 列內自動偵測，上方可以有「計分方式」「主隊總分」等說明列：

- 成員欄：`成員`、`隊員`、`姓名`、`名稱`、`暱稱`、`玩家` 或 `Name`
- 分數欄：`總分`、`合計`、`總計`、`累計`、`總合`、`總和`、`得分`、`分數`、`Score` 或 `Total`
- 分數欄沒有標題時，會使用最後一個有標題欄位的**下一欄**當作總分；`小計` 是各段分數，不會當成總分，總分欄是空的時候才把各段小計加總
- 成員名稱前的名單編號會自動去掉（`35.明志` → `明志`），全形括號改成半形、括號旁的空白去掉（`芳芳（慶）`、`林慶 (芳芳)` → `芳芳(慶)`、`林慶(芳芳)`），讓同一人跨時段能合併計算
- 姓名欄是「回歸」或「回歸(健豪)」的列，會改用備註欄的名字當成員名稱（例如「秀齡(健豪)」），原本的「回歸(…)」移到備註；備註是空白或含日期的說明文字時維持原樣

**是否還在隊伍**由網頁依最新一期判斷：

- 最新一期有分數的人視為在隊；沒有分數（空白或 0）視為已離隊
- 有 `小計` 欄時，同隊最近兩段已登分的小計都沒有分數，視為期中離開（`scores.json` 裡標記 `"inactive": true`）
- 備註寫了 `退隊`、`離隊`、`離開`、`退遊`、`淘汰`、`剔除`、`移除`、`自退`、`12/7退` 等字樣視為已離隊，後面又寫了 `入` 或 `回歸` 則仍算在隊（例如「5/3退隊 5/11入隊」）
- 新的一期剛開始、有分數的人數不到前一期的 80% 時，連前一期一起判斷，避免還沒登分的人先從列表消失

標題中間的換行和空白會忽略（例如分成兩行的「隊 / 伍」）。隊伍以 `隊伍` 欄為準，沒有這一欄或該格空白時，才由分頁名稱 / 列內容中的 `主隊`、`二隊`、`三隊`、`四隊`、`五隊` 判斷。

總分格是公式錯誤（`#VALUE!`、`#REF!` 等）時，那一筆不會算進去，並在 Actions 的執行結果頁面顯示警告。姓名格空白時顯示為「未填姓名(進隊日期)」。

**改名合併**：同一人換了名字時，在 [`scripts/name_aliases.json`](scripts/name_aliases.json) 加一行，分數就會併到新名字：

```json
{"from": "舊名字", "to": "新名字", "until": "舊名字最後一期的結束日，例如 2026-04-06"}
```

`until` 之後才出現的同名成員視為另一個人。新舊名字出現在同一期時不會合併，並顯示警告。改完執行 `python scripts/fetch_sheets.py --offline` 重新產生資料。

**備註顯示**：提到成績、末位、淘汰、剔除、移除等內容的備註，網頁上不顯示也搜尋不到（`data/` 裡的原始檔仍有）。網頁也設定了不讓搜尋引擎收錄。

## 部署設定

1. 在 repo 的 **Settings → Pages** 將 Source 設為 **Deploy from a branch**，Branch 選 `main`、資料夾選 `/ (root)`。
2. 在 **Settings → Secrets and variables → Actions** 新增：

   | Secret | 說明 |
   | --- | --- |
   | `DEFAULT_SPREADSHEET_ID` | 試算表網址 `/d/` 與 `/edit` 之間的 ID |
   | `GOOGLE_SHEETS_API_KEY` | 已啟用 Google Sheets API 的金鑰（試算表需設為「知道連結的人可檢視」） |

3. 在 Actions 頁面手動執行「Sync Google Sheets Score Data」可立即更新資料；網頁本身 push 到 `main` 就會發布。

## 本機開發

需要 Python 3.9 以上，不用安裝任何套件。

repo 裡已經有下載好的資料，直接開本機伺服器就能看。若有 API 金鑰，也可以自己重新下載：

```bash
DEFAULT_SPREADSHEET_ID=你的試算表ID GOOGLE_SHEETS_API_KEY=你的金鑰 python scripts/fetch_sheets.py
```

調整解析規則後，不需連線就能用 `data/sheets/` 重新產生 `scores.json`：

```bash
python scripts/fetch_sheets.py --offline
```

```bash
python -m http.server 8000
```

接著開啟 <http://localhost:8000> 即可（直接用 `file://` 開啟會因瀏覽器限制而無法讀取 JSON）。

## 專案結構

```
.
├── index.html              # 儀表板（HTML / CSS / JS 單檔）
├── icon.svg                # App 圖示（向量原檔）
├── icon-180.png            # Apple touch icon
├── icon-192.png            # PWA 圖示
├── icon-512.png            # PWA 圖示
├── icon-maskable-512.png   # Android 自適應圖示（內容縮在安全區內）
├── manifest.webmanifest    # Web App Manifest
├── sw.js                   # Service Worker：離線快取
├── .nojekyll               # 讓 GitHub Pages 跳過 Jekyll 建置
├── data/
│   ├── sheets/             # 每個時段分頁的原始 CSV + index.json
│   ├── scores.json         # 網頁讀取的整理後資料
│   └── scores.csv          # 可下載的分數表
├── scripts/
│   ├── fetch_sheets.py     # 下載並解析 Google Sheets → data/scores.json、scores.csv
│   └── name_aliases.json   # 改名對照表
└── .github/workflows/
    └── sync-google-sheets.yml  # 每天下載 Google Sheets，有變動才 commit
```
