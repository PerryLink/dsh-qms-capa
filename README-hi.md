# dsh-qms-capa

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | हिन्दी

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Local `qms` storage domain only, no network calls, no model calls
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **5,901** (2026-10-31 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-qms-capa); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

![dsh-qms-capa tool result card screenshot](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## अवलोकन

`dsh-qms-capa` DeepSeek Harness के लिए एक स्थानीय गुणवत्ता घटना (NCR / CAPA / 8D) प्लगइन है। यह 5-फ़ील्ड डी-डुप्लिकेशन के साथ निश्चित 8-स्तंभ NCR CSV लॉग को इनजेस्ट करता है, MES लॉट उपनामों को कैनोनिकल बैच ID में हल करता है, रिकॉल संकेतों के साथ स्टॉक और इन-ट्रांज़िट प्रभाव स्नैपशॉट का मूल्यांकन करता है, और साक्ष्य गेट के साथ CAPA तथा 8D जीवनचक्र को ट्रैक करता है।

## त्वरित शुरुआत

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile web add dsh-qms-capa
```

2. न्यूनतम कॉन्फ़िगरेशन (`cordis.patch.yml`, होस्ट `tools` और `storageDomain` सेवाओं की आवश्यकता है):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. बंडल किए गए नमूने के साथ बिल्ड और सत्यापित करें:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

`dsh plugin --profile web remove dsh-qms-capa` से अनइंस्टॉल करें।

## मुख्य क्षमताएँ

- **NCR इनजेस्ट और डी-डुप्लिकेशन**: `qms_ncr` 8-स्तंभ हेडर को मान्य करता है और सामान्यीकृत `plant + material + lot + defect_code + found_date` पर डी-डुप्लिकेट करता है, तथा रिकॉर्ड ओवरराइट किए बिना मौजूदा `ncr_id` मान लौटाता है।
- **लॉट उपनाम और दोहरे-चैनल प्रभाव**: `qms_batch_alias` अस्थायी MES लॉट कोड को कैनोनिकल ID पर मैप करता है; `qms_impact` `affected`, `recall_hint` और `evidence_sha256` रिपोर्ट करने के लिए `stock` और `intransit` दोनों स्नैपशॉट स्कैन करता है (यदि कोई भी स्नैपशॉट अनुपस्थित हो तो `E_QMS_IMPACT_INCOMPLETE` उत्पन्न करता है)।
- **CAPA और 8D स्टेट मशीनें**: `qms_capa` 6 अवस्थाओं में ग्रेड-आधारित नियत तिथियाँ (A=7, B=14, C=30 दिन) निर्धारित करता है; `qms_8d` D1–D8 ट्रैक करता है और 10 वर्णों से कम साक्ष्य वाले संक्रमण को अस्वीकार करता है (`E_QMS_EVIDENCE_MISSING`)।
- **केवल-पठन तत्परता समीक्षाएँ**: `qms_8d_check` और `qms_capa_effectiveness` स्टोरेज बदले बिना अनुपस्थित अनुशासन, अतिदेय स्थिति, डुप्लिकेट और साक्ष्य पूर्णता का निरीक्षण करते हैं।

## यह कैसे काम करता है

![dsh-qms-capa workflow diagram](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` CSV पंक्तियों को स्थानीय `qms` स्टोरेज डोमेन में डी-डुप्लिकेट करता है, `qms_batch_alias` लॉट कोड सामान्यीकृत करता है, `qms_impact` स्टॉक और इन-ट्रांज़िट स्नैपशॉट का मूल्यांकन करता है, और `qms_capa` / `qms_8d` केवल-पठन तत्परता जाँच द्वारा समर्थित अवस्था प्रगति प्रबंधित करते हैं।

![dsh-qms-capa quickstart terminal output](docs/assets/quickstart.png)

## कमांड, टूल और UI

यह केवल होस्ट-स्तरीय टूल प्लगइन है जिसमें कोई स्लैश कमांड, वेब रूट या क्लाइंट UI स्लॉट नहीं है। यह 7 टूल पंजीकृत करता है:

| टूल | जोखिम स्तर | विवरण |
|---|---|---|
| `qms_ncr` | R1 स्थानीय लेखन | 5 सामान्यीकृत फ़ील्ड पर NCR CSV पंक्तियों को इनजेस्ट और डी-डुप्लिकेट करता है |
| `qms_batch_alias` | R1 स्थानीय लेखन | अस्थायी लॉट उपनामों को कैनोनिकल बैच ID में सेट या हल करता है |
| `qms_impact` | R0 केवल-पठन | स्टॉक और इन-ट्रांज़िट स्नैपशॉट में प्रभावित लॉट और रिकॉल संकेतों का मूल्यांकन करता है |
| `qms_capa` | R1 स्थानीय लेखन | ग्रेड-आधारित नियत तिथियों के साथ CAPA रिकॉर्ड खोलता, वर्गीकृत करता और आगे बढ़ाता है |
| `qms_8d` | R1 स्थानीय लेखन | साक्ष्य गेट के साथ D1–D8 रिकॉर्ड खोलता, अपडेट करता और आगे बढ़ाता है |
| `qms_8d_check` | R0 केवल-पठन | D1–D8 पूर्णता और `ready_to_close` स्थिति का ऑडिट करता है |
| `qms_capa_effectiveness` | R0 केवल-पठन | CAPA समापन तत्परता, अतिदेय फ़्लैग, डुप्लिकेट और साक्ष्य की जाँच करता है |

4-तालिका स्टोरेज स्कीमा और सभी 8 त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

किसी Schemastery कॉन्फ़िगरेशन कुंजी की आवश्यकता नहीं है। स्टोरेज `$DSH_HOME/storages/qms/` के अंतर्गत रहता है। स्कीमा, CSV स्तंभ नियमों और त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **केवल-स्थानीय और शून्य नेटवर्क**: कोई नेटवर्क, LLM या MES/ERP कनेक्शन नहीं। इनपुट CSV और स्नैपशॉट केवल-पठन रहते हैं; लेखन `$DSH_HOME/storages/qms/` के भीतर रहता है।
- **इनपुट सीमाएँ**: निश्चित 8-स्तंभ अंग्रेज़ी CSV हेडर (`YYYY-MM-DD` तिथियाँ, अनुशंसित ≤1 MB प्रति बैच) आवश्यक है। OCR नहीं करता; डुप्लिकेट आयात बिना upsert के मौजूदा ID लौटाते हैं।
- **समीक्षा दायरा**: सार्वजनिक/सिंथेटिक फ़िक्स्चर पर सत्यापित; तत्परता टूल गुणवत्ता इंजीनियरों की सहायता करते हैं और औपचारिक मूल-कारण स्वीकृति का स्थान नहीं लेते।

## संगतता

| आयाम | आवश्यकता |
|---|---|
| DeepSeek Harness | `>=0.4.0-alpha.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25` |
| होस्ट सेवाएँ | `tools`, `storageDomain` |
| रनटाइम निर्भरताएँ | `fflate 0.8.3`, `zod 4.6.6` |

## एक्सटेंशन और उन्नत उपयोग

- **गुणवत्ता जाँचकर्ता संयोजन**: CAPA/8D ट्रैकिंग के साथ अपस्ट्रीम गुणवत्ता दस्तावेज़ीकरण सत्यापित करने के लिए `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter`, और `dsh-sop-sync-check` के साथ जोड़ें।
- **पृथक परीक्षण रन**: अपने सक्रिय प्रोफ़ाइल को संशोधित किए बिना NCR बैच फिर से चलाने के लिए `DSH_HOME` को किसी अस्थायी निर्देशिका पर इंगित करें।

## अक्सर पूछे जाने वाले प्रश्न

**नई मात्रा के साथ डुप्लिकेट NCR को फिर से आयात करने पर रिकॉर्ड अपडेट क्यों नहीं हुआ?**  
डी-डुप्लिकेशन 5 सामान्यीकृत कुंजी फ़ील्ड पर मेल खाता है और इसे ओवरराइट किए बिना मौजूदा `ncr_id` लौटाता है। मौजूदा रिकॉर्ड अपडेट करें या नए `found_date` के तहत आयात करें।

**`qms_impact` `E_QMS_IMPACT_INCOMPLETE` क्यों लौटाता है?**  
`stock` और `intransit` दोनों स्नैपशॉट आवश्यक हैं ताकि इन-ट्रांज़िट जोखिम कभी चुपचाप न छूटे।

**`qms_8d` या `qms_capa` अगले चरण में बढ़ने से इनकार क्यों करते हैं?**  
आगे बढ़ने के लिए वर्तमान 8D अनुशासन या CAPA गेट (`root_cause`, `corrective`, `verified`) पर कम से कम 10 वर्णों का साक्ष्य आवश्यक है; अन्यथा `E_QMS_EVIDENCE_MISSING` लौटाया जाता है।

## इकोसिस्टम और अंतरसंचालनीयता

- `qms_*` टूल नेमस्पेस और पृथक `qms` (v1) स्टोरेज डोमेन का उपयोग करता है। [dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check), [dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check), [dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter), और [dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check) के साथ जुड़ता है।
- पूर्ण 99-प्लगइन PerryLink DSH कैटलॉग के लिए [docs/family.md](docs/family.md) देखें।

## विकास और लाइसेंस

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` `lint`, `typecheck`, `test`, और `gate:sku08` चलाता है। [Apache License 2.0](LICENSE) के तहत लाइसेंस प्राप्त (`NOTICE` और `THIRD-PARTY-NOTICES` भी देखें)। सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं।

<!-- automd:footer -->
<!-- /automd:footer -->
