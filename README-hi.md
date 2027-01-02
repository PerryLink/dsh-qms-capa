# dsh-qms-capa

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड के अनुरूप) · Node `^24.22.3 || >=26.13.1` · केवल लोकल `qms` स्टोरेज डोमेन, कोई नेटवर्क या मॉडल कॉल नहीं
<!-- /automd:compat -->

![dsh-qms-capa टूल परिणाम कार्ड स्क्रीनशॉट](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## परिचय

`dsh-qms-capa` DeepSeek Harness के लिए एक लोकल गुणवत्ता घटना (NCR / CAPA / 8D) प्रबंधन प्लगइन है। यह निश्चित 8-कॉलम NCR CSV लॉग को 5-फ़ील्ड डिडुप्लिकेशन के साथ संग्रहीत करता है, अस्थायी MES लॉट उपनामों को मानक बैच ID में बदलता है, स्टॉक और इन-ट्रांज़िट स्नैपशॉट से प्रभावित बैच व रिकॉल संकेत का मूल्यांकन करता है और साक्ष्य गेट के साथ CAPA व 8D जीवनचक्र को आगे बढ़ाता है।

## त्वरित शुरुआत

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile web add dsh-qms-capa
```

### इंस्टॉल के बाद पहली जांच

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(साथ दिया गया सैंपल: `samples/quickstart/input/ncrs.csv`)*

2. न्यूनतम कॉन्फ़िगरेशन (`cordis.patch.yml`, होस्ट में `tools` और `storageDomain` सेवाएं आवश्यक हैं):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. बिल्ड करें और बंडल सैंपल सत्यापित करें:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

अनइंस्टॉल: `dsh plugin --profile web remove dsh-qms-capa`।

## मुख्य क्षमताएं

- **NCR इनजेस्ट और डिडुप्लिकेशन**: `qms_ncr` 8-कॉलम हेडर और 5 अनिवार्य फ़ील्ड सत्यापित करता है तथा `plant + material + lot + defect_code + found_date` पर डुप्लिकेट हटाता है।
- **लॉट उपनाम व दोहरा प्रभाव मूल्यांकन**: `qms_batch_alias` अस्थायी लॉट को मानक ID से जोड़ता है; `qms_impact` दोनों `stock` और `intransit` स्नैपशॉट जांचता है (किसी के अभाव में `E_QMS_IMPACT_INCOMPLETE`)।
- **CAPA व 8D स्टेट मशीन**: `qms_capa` ग्रेड A/B/C के अनुसार 7/14/30 दिन की देय तिथि तय करता है; `qms_8d` 10 अक्षरों से कम साक्ष्य पर `E_QMS_EVIDENCE_MISSING` के साथ आगे बढ़ने से रोकता है।
- **रीड-ओनली तैयारी जांच**: `qms_8d_check` और `qms_capa_effectiveness` स्टोरेज बदले बिना कमी, समयसीमा उल्लंघन, डुप्लिकेट और साक्ष्य पूर्णता की जांच करते हैं।

## यह कैसे काम करता है

![dsh-qms-capa वर्कफ़्लो आरेख](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` CSV पंक्तियों को लोकल `qms` स्टोरेज में सहेजता है, `qms_batch_alias` लॉट सामान्यीकृत करता है, `qms_impact` स्टॉक/इन-ट्रांज़िट प्रभाव निकालता है, और `qms_capa`/`qms_8d` रीड-ओनली जांच के साथ स्थिति प्रबंधित करते हैं।

![dsh-qms-capa quickstart टर्मिनल आउटपुट](docs/assets/quickstart.png)

## कमांड, टूल और UI

यह केवल होस्ट टूल प्लगइन है (कोई स्लैश कमांड या UI स्लॉट नहीं) और 7 टूल पंजीकृत करता है:

| टूल | जोखिम स्तर | विवरण |
|---|---|---|
| `qms_ncr` | R1 लोकल लेखन | 5 फ़ील्ड पर डिडुप्लिकेशन के साथ NCR CSV पंक्तियां संग्रहीत करता है |
| `qms_batch_alias` | R1 लोकल लेखन | अस्थायी लॉट उपनाम सेट या रिज़ॉल्व करता है |
| `qms_impact` | R0 रीड-ओनली | स्टॉक और इन-ट्रांज़िट स्नैपशॉट से प्रभावित बैच व रिकॉल संकेत जांचता है |
| `qms_capa` | R1 लोकल लेखन | ग्रेड-आधारित देय तिथि के साथ CAPA बनाता व आगे बढ़ाता है |
| `qms_8d` | R1 लोकल लेखन | साक्ष्य गेट के साथ D1–D8 रिकॉर्ड बनाता, अपडेट करता व आगे बढ़ाता है |
| `qms_8d_check` | R0 रीड-ओनली | D1–D8 पूर्णता और `ready_to_close` की जांच करता है |
| `qms_capa_effectiveness` | R0 रीड-ओनली | CAPA क्लोज़र तैयारी, अतिदेय, डुप्लिकेट और साक्ष्य की जांच करता है |

संपूर्ण स्कीमा और 8 त्रुटि कोड [docs/configuration.md](docs/configuration.md) में हैं।

## कॉन्फ़िगरेशन

कोई Schemastery कॉन्फ़िगरेशन कुंजी आवश्यक नहीं है। स्टोरेज पथ `DSH_HOME` द्वारा निर्धारित होता है (डिफ़ॉल्ट `$DSH_HOME/storages/qms/`)। विवरण [docs/configuration.md](docs/configuration.md) में देखें।

## सुरक्षा सीमाएं, अनुमतियां और ज्ञात सीमाएं

- **पूर्णतः लोकल और शून्य नेटवर्क**: कोई नेटवर्क, LLM या MES/ERP कनेक्शन नहीं; लेखन केवल `$DSH_HOME/storages/qms/` तक सीमित है।
- **इनपुट सीमाएं**: निश्चित 8-कॉलम अंग्रेज़ी UTF-8 CSV (`YYYY-MM-DD`, ≤1 MB अनुशंसित) आवश्यक है; OCR समर्थित नहीं है और डुप्लिकेट पंक्तियां ओवरराइट नहीं होतीं।
- **समीक्षा दायरा**: सार्वजनिक/सिंथेटिक सैंपल पर सत्यापित; तैयारी जांच औपचारिक गुणवत्ता अनुमोदन का विकल्प नहीं है।

## संगतता

| आयाम | आवश्यकता |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड के अनुरूप) |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| होस्ट सेवाएं | `tools`, `storageDomain` |
| रनटाइम निर्भरता | `fflate 0.8.3`, `zod 4.6.6` |

## विस्तार और उन्नत उपयोग

- **गुणवत्ता जांच संयोजन**: `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` और `dsh-sop-sync-check` के साथ उपयोग करें।
- **पृथक परीक्षण**: सक्रिय प्रोफ़ाइल को प्रभावित किए बिना परीक्षण के लिए `DSH_HOME` को अस्थायी निर्देशिका पर सेट करें।

## FAQ

**नई `quantity` के साथ डुप्लिकेट NCR फिर से आयात करने पर रिकॉर्ड अपडेट क्यों नहीं हुआ?**
5-फ़ील्ड डिडुप्लिकेशन मौजूदा `ncr_id` लौटाता है और ओवरराइट नहीं करता। मौजूदा रिकॉर्ड अपडेट करें या नई `found_date` के साथ आयात करें।

**`qms_impact` `E_QMS_IMPACT_INCOMPLETE` क्यों लौटाता है?**
इन-ट्रांज़िट जोखिम न छूटे इसके लिए `stock` और `intransit` दोनों स्नैपशॉट अनिवार्य हैं।

**`qms_8d` या `qms_capa` अगले चरण में जाने से क्यों रोकता है?**
वर्तमान चरण (`root_cause` / `corrective` / `verified` आदि) में 10 अक्षरों से कम साक्ष्य होने पर `E_QMS_EVIDENCE_MISSING` लौटता है।

## इकोसिस्टम और अंतर-संचालनीयता

- `qms_*` नेमस्पेस और पृथक `qms` (v1) स्टोरेज का उपयोग करता है तथा `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` व `dsh-sop-sync-check` के साथ काम करता है।
- संपूर्ण प्लगइन सूची [docs/family.md](docs/family.md) में है।

## विकास और लाइसेंस

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` क्रमशः `lint`, `typecheck`, `test`, `check:readmes` और `gate:sku08` चलाता है। [Apache License 2.0](LICENSE) के अंतर्गत लाइसेंस प्राप्त (`NOTICE` व `THIRD-PARTY-NOTICES` देखें)। सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं।

<!-- automd:footer -->
<!-- /automd:footer -->
