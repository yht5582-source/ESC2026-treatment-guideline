# ESC 2026 治療指引工作台

2026 年 ESC Congress 發表的四份文件的互動式工作台。單一自足的 `index.html`，無需建置流程。

| 分頁 | 文件 | DOI |
|---|---|---|
| 心衰竭決策工具 | 2026 ESC Guidelines for the management of heart failure | `10.1093/eurheartj/ehag100` |
| 心肌梗塞分類器 | Fifth Universal Definition of Myocardial Infarction (2026) | `10.1093/eurheartj/ehag101` |
| 心臟復健 | 2026 ESC Guidelines on cardiac rehabilitation | `10.1093/eurheartj/ehag099` |
| 心血管與慢性腎臟病 | 2026 ESC Guidelines for the management of CVD and CKD | `10.1093/eurheartj/ehag098` |

## 功能

- **心衰竭決策引擎**：輸入 LVEF、NYHA、心律、心跳、QRS 與型態、病因、BMI、eGFR 與共病，即時判定 29 項治療為建議、條件未滿足、不適用或不建議。CRT、ICD 與腎功能相關藥物的等級會隨輸入改變。
- **LVEF 軸線互動圖**：指引 Figure 1 的可操作版本。
- **心肌梗塞分類器**：依第五版 Figure 2、4、6 判定原發性、次發性、處置相關，區分考慮、可能、確診與排除，並給 ICD-11 編碼。
- **KDIGO 風險熱圖**：輸入 eGFR 與 uACR（mg/mmol 或 mg/g）定位風險格，列出符合條件的治療。
- **教學**：6 個示範病例（可帶入工具）、20 題考題（基礎 10、高階 10）、心智圖。網址 `#cases`、`#quiz`、`#map`。
- 深淺色主題、行動裝置版面、可列印。

## 查證標記

- **官方投影片＋頁碼**：v2.0 對照 ESC Official Slide Set（2026-08-28 版）核對。
- **中央插圖**：取自 HF 投影片 Figure 1。
- **未取得原文確認**：投影片沒有載明，用藥前要核對原文。

「來源與查證狀態」分頁列出仍未核到的項目與 v2.0 修正紀錄。本站不以舊版指引的數字填補 2026 年版的空缺。

## 開發

`index.html` 內有兩個可測試的區塊：`/*ENGINE-START*/`（判定邏輯 `ESCE`）與 `/*TEACH-START*/`（病例、考題、心智圖）。

```bash
node tests.cjs
```

## 免責

供醫療專業人員參考，不取代臨床判斷、當地醫療常規與藥物仿單。示範病例為虛構。非 ESC 官方產品，亦不隸屬於 ESC。所有建議等級與條文的最終依據，以 European Heart Journal 原文為準。
