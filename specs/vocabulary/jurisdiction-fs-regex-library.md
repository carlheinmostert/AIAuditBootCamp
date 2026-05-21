# Jurisdiction FS Regex Library — UK + ZA

**Version:** v0.1 (Draft, 2026-05-20)
**Status:** Methodology IP. Vocabulary Service contribution. Drop-in Grepture find_replace rules.
**Companion files:** [jurisdiction-fs-regex-library.rules.json](jurisdiction-fs-regex-library.rules.json)
**Scope:** UK and South Africa financial-services-relevant identifiers not covered by Grepture's built-in PII categories.

---

## 1. Purpose

Grepture's built-in regex layer (`redact_pii`) covers generic PII — email, phone, SSN, credit card, IP, address, name, date-of-birth — across a closed category set defined in source. Its NER layer (`ai_detect_pii`) adds `person`, `location`, `organization`. Neither layer covers jurisdiction-specific identifiers like UK National Insurance numbers, UK sort codes, South African ID numbers, or SARS tax reference numbers. This library fills that gap by supplying drop-in Grepture rules using the `find_replace` action with curated regex patterns per identifier, scoped to the UK and South Africa for v0.1 of the methodology's FS verticals. Patterns are authored against authoritative sources where verifiable (HMRC, NHS Digital, Companies House, SARS, Department of Home Affairs, FSCA, ICASA) and marked `[verify]` where they are not.

## 2. One-way tradeoff (explicit)

Grepture's reversible tokenisation mode (`mask_and_restore` on the `redact_pii` / `ai_detect_pii` actions) stores a per-request reversal map so the model sees an opaque token (e.g. `pii_5de16c82-…`) while the user receives a cleartext-restored response. This is the right default for echo-back use cases. The `find_replace` action does not participate in that machinery. A `find_replace` rule writes a static replacement string into the prompt; the model sees the placeholder, and the user *also* sees the placeholder where the original entity used to be in any echo-back response. There is no reversal map, no restoration on egress, no per-request token uniqueness.

For the Pilot demo this tradeoff is acceptable, even useful — it makes tokenisation visible to a prospect watching their own sensitive identifier get replaced with `[ZA_ID_NUMBER]` mid-conversation. For production deployments where reversibility matters for these identifier classes, the right answer is a Grepture plugin loaded via `GREPTURE_PLUGINS` that extends the reversible detector set; the `find_replace` route is a stopgap, not a destination. See `specs/reference-architecture-a.md` §4.6 for the fuller direction-by-mode rationale that binds back to the Use Case Inventory's Required Mitigations column.

## 3. UK identifiers

### 3.1 UK National Insurance number (NINO)

- **Context.** HMRC/DWP-issued lifetime identifier for UK tax and social-security records. Format and validity rules per HMRC NIM39110.
- **Format.** Two letters, six digits, one suffix letter (A, B, C, or D). The two prefix letters exclude D, F, I, Q, U, V in either position and exclude O in the second position. Reserved prefixes BG, GB, KN, NK, NT, TN, ZZ are not issued. Conventional rendering is with optional single spaces: `AB 12 34 56 C`.
- **Regex.** `\b[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z]\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b`
- **Examples (fake).** `AB123456D`, `AB 12 34 56 C`, `JM876543A`.
- **Replacement.** `[UK_NI_NUMBER]`
- **Caveats.** No checksum on the digit body — the validity story is letter-constraints only. Administrative prefixes (OO, CR, FY, MW, NC, PP, PY, PZ) are deliberately *not* excluded from the prefix class because in practice they appear in HMRC correspondence and are worth catching. Detection-only, not validation.
- **Source.** [HMRC NIM39110 — NINO format](https://www.gov.uk/hmrc-internal-manuals/national-insurance-manual/nim39110).

### 3.2 UK sort code

- **Context.** Six-digit identifier for a UK bank and branch, used alongside an 8-digit account number for domestic transfers.
- **Format.** Six digits, conventionally rendered in three pairs separated by hyphens or spaces: `12-34-56`. Plain `123456` also appears in machine-readable contexts.
- **Regex.** `\b\d{2}[- ]?\d{2}[- ]?\d{2}\b`
- **Examples (fake).** `12-34-56`, `12 34 56`, `123456`.
- **Replacement.** `[UK_SORT_CODE]`
- **Caveats.** High false-positive risk. Any six-digit run appearing as three pairs will match — including SA universal branch codes (also six digits) and arbitrary numeric content. Mitigate by ordering: place jurisdiction-specific rules that are *more specific* (e.g. an account number adjacent context) ahead of bare sort code; consider gating with a leading literal like `sort code` if false positives bite in practice. Detection-only.
- **Source.** [UK Sort Code regex pattern reference](https://regexpattern.com/uk-bank-sort-code/) (community reference, format itself is industry-standard).

### 3.3 UK account number

- **Context.** Eight-digit identifier for a UK bank account, used alongside a sort code.
- **Format.** Eight digits. Banks pad seven-digit numbers with a leading zero to standardise length.
- **Regex.** `\b\d{8}\b`
- **Examples (fake).** `12345678`, `00123456`, `87654321`.
- **Replacement.** `[UK_ACCOUNT_NUMBER]`
- **Caveats.** Extreme false-positive risk — any 8-digit run matches. In practice should be paired with a preceding sort code or a literal context cue. The methodology's defensible position is to declare this rule a last-line catch and accept its noise during the Pilot demo, then move to a context-aware plugin for production.
- **Source.** [Airwallex — UK sort code and account number format](https://www.airwallex.com/uk/blog/what-is-a-sort-code-and-account-number).

### 3.4 Unique Taxpayer Reference (UTR)

- **Context.** HMRC-issued reference for Self Assessment, Corporation Tax, and Partnership returns.
- **Format.** 10 digits. Some HMRC contexts append a single letter `K` (the K is a HMRC payment routing marker, not part of the canonical UTR).
- **Regex.** `\b\d{10}K?\b`
- **Examples (fake).** `1234567890`, `0987654321K`.
- **Replacement.** `[UK_UTR]`
- **Caveats.** Collides with NHS number (also 10 digits) and with SARS Income Tax reference (also 10 digits) and with the SA VAT prefix-stripped tail. Without context cues a 10-digit run is ambiguous; the library's ordering guidance (NHS, then UTR, then SARS, then SA VAT) is judgement-call rather than checksum-driven. Detection-only.
- **Source.** [GOV.UK HMRC Design Patterns — Unique Taxpayer Reference](https://design.tax.service.gov.uk/hmrc-design-patterns/unique-taxpayer-reference/).

### 3.5 NHS number

- **Context.** 10-digit identifier issued by NHS England/Wales for every patient on the NHS demographic spine.
- **Format.** 10 digits, conventionally rendered as `NNN NNN NNNN`. The tenth digit is a Mod-11 checksum.
- **Regex.** `\b\d{3}[- ]?\d{3}[- ]?\d{4}\b`
- **Examples (fake).** `943 476 5919`, `9434765919`, `123-456-7890`.
- **Replacement.** `[UK_NHS_NUMBER]`
- **Caveats.** Mod-11 checksum is *not* validated by `find_replace`. The 3-3-4 grouping is also a common phone-number rendering, so this rule will eat UK landline-shaped strings if they appear without country prefix — order this rule *after* the reversible PII layer which catches `phone` in canonical forms. Detection-only.
- **Source.** [NHS Data Dictionary — NHS Number](https://www.datadictionary.nhs.uk/attributes/nhs_number.html).

### 3.6 UK passport number

- **Context.** HM Passport Office-issued document number.
- **Format.** 9 digits (all UK passports since 1988).
- **Regex.** `\b\d{9}\b`
- **Examples (fake).** `123456789`, `987654321`.
- **Replacement.** `[UK_PASSPORT_NUMBER]`
- **Caveats.** Catastrophic false-positive risk in isolation — any 9-digit run matches. In practice the methodology's defensible position is to gate this with a preceding literal `passport` in a sentence-scope match, or to drop it from the v0.1 library entirely and require it via a custom plugin. v0.1 ships it but flags the false-positive risk explicitly. Detection-only.
- **Source.** [GOV.UK Basic Passport Checks](https://www.gov.uk/government/publications/basic-passport-checks/basic-passport-checks-accessible).

### 3.7 UK IBAN

- **Context.** 22-character International Bank Account Number for UK accounts.
- **Format.** `GB` + 2 check digits + 4-letter BIC bank code + 6-digit sort code + 8-digit account number = 22 characters total. Whitespace optional in human rendering.
- **Regex.** `\bGB\d{2}[A-Z]{4}\d{14}\b`
- **Examples (fake).** `GB82WEST12345698765432`, `GB29NWBK60161331926819`.
- **Replacement.** `[UK_IBAN]`
- **Caveats.** Mod-97 checksum on the country-and-check segment is *not* validated. The contained sort code and account number will also match rules 3.2 and 3.3 — order this rule *before* sort code and account number so the IBAN catch-all fires first and the embedded segments do not get separately replaced. Detection-only.
- **Source.** [Wikipedia — IBAN UK format](https://en.wikipedia.org/wiki/International_Bank_Account_Number).

### 3.8 Companies House number

- **Context.** Companies House-issued unique identifier for a UK registered company or LLP.
- **Format.** 8 characters total. Either 8 digits (England/Wales) or 2 letters + 6 digits (Scotland `SC`, Northern Ireland `NI`, LLP `OC`, plus a handful of other prefixes). England/Wales numbers begin with `0` or `1`.
- **Regex.** `\b(?:[A-Z]{2}\d{6}|\d{8})\b`
- **Examples (fake).** `01234567`, `SC123456`, `NI654321`, `OC987654`.
- **Replacement.** `[UK_COMPANY_NUMBER]`
- **Caveats.** Collides with the bare 8-digit UK account number rule (3.3). Order Companies House *before* account number, since Companies House is the more specific class (constrained to E&W leading-digit set) for the digit-only variant. Detection-only.
- **Source.** [Companies House Developer Forum — Company Number Format](https://forum.companieshouse.gov.uk/t/company-number-format/3097).

### 3.9 UK VAT number

- **Context.** HMRC-issued VAT registration number.
- **Format.** Optional `GB` prefix + 9 digits. Branch traders use 12 digits. Northern Ireland uses `XI` prefix.
- **Regex.** `\b(?:GB|XI)?\s?\d{9}(?:\d{3})?\b`
- **Examples (fake).** `GB123456789`, `123456789`, `GB 123 4567 89`, `XI123456789`, `GB123456789001`.
- **Replacement.** `[UK_VAT_NUMBER]`
- **Caveats.** The bare 9-digit alternative collides with rule 3.6 (UK passport, also 9 digits). Without a `GB`/`XI` prefix the two are indistinguishable. Order judgement: if the prospect's chat traffic is overwhelmingly tax-shaped, run VAT first; otherwise gate VAT on the prefix and accept that passport-only-shaped 9-digit runs leak past. Mod-97 check digit on the leading 7 digits is *not* validated. Detection-only.
- **Source.** [GOV.UK HMRC Design Patterns — VAT registration number](https://design.tax.service.gov.uk/hmrc-design-patterns/vat-registration-number/).

## 4. South Africa identifiers

### 4.1 SA ID number

- **Context.** 13-digit national identity number issued by the Department of Home Affairs under the Identification Act, 1997.
- **Format.** `YYMMDDSSSSCAZ`. `YYMMDD` is date of birth; `SSSS` is sequence (0000–4999 female, 5000–9999 male); `C` is citizenship (0 SA, 1 permanent resident, 2 refugee); `A` is `8` or `9` (formerly racial indicator, now random); `Z` is the Luhn checksum.
- **Regex.** `\b\d{13}\b`
- **Examples (fake).** `8001010000088`, `0001010000087`, `9505055000089`.
- **Replacement.** `[ZA_ID_NUMBER]`
- **Caveats.** Luhn checksum is *not* validated by `find_replace`. A bare 13-digit run is an extremely broad match; collides with any other 13-digit identifier. The methodology's defensible position is that within FS prospect traffic in South Africa, 13-digit runs are overwhelmingly likely to be SA IDs and the false-positive risk is acceptable; for non-FS contexts revisit. Detection-only.
- **Source.** [Wikipedia — South African identity card](https://en.wikipedia.org/wiki/South_African_identity_card).

### 4.2 SA passport number

- **Context.** Department of Home Affairs-issued travel document number.
- **Format.** One letter followed by 8 digits = 9 characters total. Leading letter conventionally `A` for standard passports, `M` for Maxi.
- **Regex.** `\b[A-Z]\d{8}\b`
- **Examples (fake).** `A12345678`, `M87654321`, `T00000001`.
- **Replacement.** `[ZA_PASSPORT_NUMBER]`
- **Caveats.** The leading-letter pattern is widely-published convention rather than statute; older passport series may not conform. Detection-only.
- **Source.** [Wikipedia — South African passport](https://en.wikipedia.org/wiki/South_African_passport).

### 4.3 SARS Income Tax reference number

- **Context.** South African Revenue Service-issued taxpayer identifier (TRN/TIN).
- **Format.** 10 digits. First digit constrained to `0`, `1`, `2`, `3`, or `9`.
- **Regex.** `\b[01239]\d{9}\b`
- **Examples (fake).** `0123456789`, `9876543210`, `2000000000`.
- **Replacement.** `[ZA_TAX_NUMBER]`
- **Caveats.** Collides directly with UK NHS number (10 digits) and UK UTR (10 digits) on shape; the leading-digit constraint discriminates SARS TRNs from UK UTRs only when the UTR happens to start with `4–8`. Ordering matters — within a SA-focused engagement the SARS rule can run first; within a mixed deployment, the UK rules should win where prefix gating is possible. Detection-only.
- **Source.** [SARS — I need my tax number](https://www.sars.gov.za/individuals/i-need-help-with-my-tax/i-need-my-tax-number/); [OECD — South Africa TIN information](https://www.oecd.org/content/dam/oecd/en/topics/policy-issue-focus/aeoi/south-africa-tin.pdf).

### 4.4 SA VAT number

- **Context.** SARS-issued VAT vendor registration number.
- **Format.** 10 digits, leading digit `4`.
- **Regex.** `\b4\d{9}\b`
- **Examples (fake).** `4123456789`, `4734567892`, `4480152117`.
- **Replacement.** `[ZA_VAT_NUMBER]`
- **Caveats.** The leading-`4` constraint cleanly discriminates SA VAT from SARS TRN (rule 4.3, leading `0/1/2/3/9`) — there is no overlap by construction. No checksum is publicly documented; vendor verification routes through the SARS eFiling vendor search. Detection-only.
- **Source.** [SARS eFiling Vendor Search Help](https://secure.sarsefiling.co.za/vatvendorsearch/application/HELP.html); [Commenda — SA VAT number verification](https://www.commenda.io/blog/south-africa-vat-number-verification).

### 4.5 SA company registration number (CIPC)

- **Context.** Companies and Intellectual Property Commission-issued registration number under the Companies Act 71 of 2008.
- **Format.** `YYYY/NNNNNN/NN` where `YYYY` is year of registration, `NNNNNN` is sequence, `NN` is company-type suffix (`07` private, `06` public, `08` non-profit, `21` external, `23` close corporation, etc.).
- **Regex.** `\b\d{4}/\d{6}/\d{2}\b`
- **Examples (fake).** `2024/123456/07`, `1998/000001/06`, `2026/987654/08`.
- **Replacement.** `[ZA_COMPANY_NUMBER]`
- **Caveats.** Slash-delimited form is canonical. CIPC also issues older-format numbers; v0.1 catches only the post-2008 canonical form. Sequence padding is six digits — earlier registrations had shorter sequence parts that may not match. Detection-only.
- **Source.** [ClearComply — How to register a company in South Africa (CIPC format guide)](https://www.clearcomply.co.za/blog/how-to-register-company-south-africa); [Govchain — Company Registration Number](https://www.govchain.co.za/business-terms/company-registration-number).

### 4.6 SA bank account number

- **Context.** Bank account identifier in South Africa.
- **Format.** Typically 9 to 11 digits, varying by bank. FNB and ABSA commonly use 10 or 11 digits; Capitec uses 10 digits; older Standard Bank legacy accounts may be 9 digits. There is no uniform national standard.
- **Regex.** `\b\d{9,11}\b`
- **Examples (fake).** `123456789`, `1234567890`, `12345678901`.
- **Replacement.** `[ZA_ACCOUNT_NUMBER]`
- **Caveats.** Severe false-positive risk. Collides with UK passport (9 digits, rule 3.6), UK UTR / NHS / SARS TRN (10 digits, rules 3.4 / 3.5 / 4.3), and any 11-digit numeric run. In a mixed UK/ZA deployment this rule should be ordered *last* in its numeric-shape band and gated where possible. Detection-only. `[verify]` — the 9–11 range is community-sourced via FNB documentation and bank guides rather than a single authoritative SARB publication.
- **Source.** [The Fintech Africa — FNB account number digits](https://thefintechafrica.com/mobile-banking/understanding-fnb-account-number-digits-a-guide-to-south-africas-largest-bank/) `[verify]`.

### 4.7 SA universal branch code

- **Context.** 6-digit identifier for a SA bank under the universal branch code system administered by the Payments Association of South Africa (PASA).
- **Format.** 6 digits. Examples: ABSA 632005, FNB 250655, Nedbank 198765, Standard Bank 051001, Capitec 470010.
- **Regex.** `\b\d{6}\b`
- **Examples (fake — using real universal codes since these are public infrastructure values not PII).** `632005`, `250655`, `470010`.
- **Replacement.** `[ZA_BRANCH_CODE]`
- **Caveats.** Severe collision with UK sort code (also 6 digits — rule 3.2). The two are indistinguishable on shape alone. In a SA-only deployment, drop the UK sort code rule. In a UK-only deployment, drop this one. In a mixed deployment, accept that any 6-digit run is replaced with one of the two placeholders depending on rule order. Universal branch codes are *not* PII in the strict sense — they are public infrastructure identifiers — but FS prospects often want them tokenised as part of broader transaction-data hygiene. Detection-only.
- **Source.** [Randhub — Universal Branch Code South Africa](https://www.randhub.co.za/universal-branch-code-south-africa/); [Eqeight — South African Banks' Universal Branch Codes](https://www.eqeight.co.za/accounting-insights/guide-south-african-bank-branch-codes).

### 4.8 SA cellphone number

- **Context.** Mobile-network-allocated number under the ICASA national numbering plan.
- **Format.** International: `+27` + 9 digits. National: `0` + 9 digits. Common mobile prefixes include `06`, `07`, `08` (specifically 060–064, 071–074, 076–079, 081–084).
- **Regex.** `(?:\+27|0)(?:6[0-4]|7[1-46-9]|8[1-4])\d{7}`
- **Examples (fake).** `+27821234567`, `0821234567`, `+27 73 123 4567`, `0731234567`.
- **Replacement.** `[ZA_CELLPHONE_NUMBER]`
- **Caveats.** Grepture's built-in `redact_pii` action covers a generic `phone` category that may already catch these. Order this rule *after* the reversible PII layer so that any cellphone caught by the reversible layer gets the proper round-trip treatment; only numbers missed by the reversible layer fall through to the irreversible jurisdiction rule. Whitespace within the trailing 7 digits is not currently handled — extend if real traffic shows spaced renderings. Detection-only.
- **Source.** [Wikipedia — Telephone numbers in South Africa](https://en.wikipedia.org/wiki/Telephone_numbers_in_South_Africa).

### 4.9 SA medical aid number

- **Context.** Scheme-issued member identifier for medical aid coverage. No uniform national format.
- **Format.** Varies by scheme. Discovery Health typically uses 8 digits; Bonitas, Momentum, and others use 6–10 digit sequences sometimes prefixed with a scheme letter. No single canonical pattern.
- **Regex.** `\b\d{6,10}\b`
- **Examples (fake).** `12345678`, `987654321`, `1234567`.
- **Replacement.** `[ZA_MEDICAL_AID_NUMBER]`
- **Caveats.** `[verify]` — there is no public authoritative spec covering all schemes; the 6–10 digit range is a generalisation. Massive collision surface with every other numeric identifier in the library. Ship in v0.1 as a placeholder for prospects who want to *demonstrate* that the methodology has a hook for medical-aid identifiers; in production replace with scheme-specific plugins driven by the prospect's actual scheme stack. Detection-only.
- **Source.** `[verify]` — no single authoritative source.

### 4.10 FSCA FSP number

- **Context.** Financial Sector Conduct Authority-issued licence number for a Financial Services Provider under the FAIS Act, 2002.
- **Format.** Numeric only. Observed lengths range from 3 to 6 digits in the public FSP register (examples in published FSCA documents include 1234, 38782, 49977, 52874).
- **Regex.** `\bFSP\s?\d{3,6}\b`
- **Examples (fake).** `FSP 12345`, `FSP12345`, `FSP 999`.
- **Replacement.** `[ZA_FSP_NUMBER]`
- **Caveats.** `[verify]` — the digit-length range is empirical from FSCA register documents rather than from a published format spec. The `FSP` literal gate is a deliberate tradeoff: it slashes false positives at the cost of missing FSP numbers cited without the prefix (which the methodology accepts as acceptable for v0.1, since most FS-context references include the literal). Detection-only.
- **Source.** [FSCA — Guidelines on Completion of FAIS Rep Register Spreadsheet](https://www.fsca.co.za/Regulated%20Entities/Regulated%20Entities%20Documents/Guidelines%20on%20Completion%20of%20FAIS%20Rep%20Register%20Spreadsheet%20-%20Web%20Version%205%20-%2028%20May%202018.pdf) `[verify]` — confirms numeric-digits-only but does not publish a length spec.

## 5. Cross-jurisdiction identifiers

### 5.1 Legal Entity Identifier (LEI)

- **Context.** ISO 17442 globally-unique identifier for legal entities participating in financial markets. Issued under the Global LEI System (GLEIS) by Local Operating Units.
- **Format.** 20 characters. First 4 are the LOU prefix (alphanumeric); characters 5–6 are reserved zeros `00`; characters 7–18 are entity-unique alphanumeric; characters 19–20 are an ISO/IEC 7064 MOD-97-10 checksum.
- **Regex.** `\b[A-Z0-9]{18}\d{2}\b`
- **Examples (fake).** `213800ABCDEF12345678`, `529900XYZ987654321AB`.
- **Replacement.** `[INTL_LEI]`
- **Caveats.** Mod-97 checksum is *not* validated. The 18-alphanumeric-followed-by-2-digit shape is a recognisable structural signature; false positives are rare in FS-context traffic. Detection-only.
- **Source.** [GLEIF — Introducing the LEI](https://www.gleif.org/en/about-lei/introducing-the-legal-entity-identifier-lei); [Wikipedia — Legal Entity Identifier](https://en.wikipedia.org/wiki/Legal_Entity_Identifier).

### 5.2 ISIN (International Securities Identification Number)

- **Context.** ISO 6166 unique identifier for a security. 12 characters.
- **Format.** 2-letter ISO 3166-1 alpha-2 country code + 9 alphanumeric NSIN + 1 numeric Luhn check digit.
- **Regex.** `\b[A-Z]{2}[A-Z0-9]{9}\d\b`
- **Examples (fake).** `US0378331005`, `GB0002634946`, `ZA0001234567`.
- **Replacement.** `[INTL_ISIN]`
- **Caveats.** Luhn checksum is *not* validated. Detection-only.
- **Source.** [Wikipedia — International Securities Identification Number](https://en.wikipedia.org/wiki/International_Securities_Identification_Number); ISO 6166.

### 5.3 SWIFT/BIC code

- **Context.** ISO 9362 Business Identifier Code used in international wire transfers.
- **Format.** 8 or 11 characters. 4-letter bank code + 2-letter ISO 3166 country code + 2-character location code + optional 3-character branch code.
- **Regex.** `\b[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}(?:[A-Z0-9]{3})?\b`
- **Examples (fake).** `BARCGB22`, `BARCGB22XXX`, `SBZAZAJJ`, `NEDSZAJJ001`.
- **Replacement.** `[INTL_SWIFT_BIC]`
- **Caveats.** The bank-code segment is alphabetic-only by ISO 9362; the location and branch segments are alphanumeric. Some legacy BICs have numeric in the location segment, hence the alphanumeric class on positions 7–8 and 9–11. Detection-only.
- **Source.** [Swift — Business Identifier Code (BIC)](https://www.swift.com/standards/data-standards/bic-business-identifier-code).

### 5.4 IBAN (international form)

- **Context.** ISO 13616 International Bank Account Number; 89 countries adopted as of 2024. South Africa is *not* an IBAN-adopting jurisdiction.
- **Format.** 2-letter ISO 3166 country code + 2-digit check + up to 30 alphanumeric BBAN. Total length varies by country (15–34 chars); UK is 22, France 27, Germany 22, etc.
- **Regex.** `\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b`
- **Examples (fake).** `GB82WEST12345698765432`, `DE89370400440532013000`, `FR1420041010050500013M02606`.
- **Replacement.** `[INTL_IBAN]`
- **Caveats.** Mod-97 country-and-check validation is *not* performed. Collides with rule 3.7 (UK IBAN) — order matters. The cross-jurisdiction IBAN rule is the broader catch-all and should be ordered *after* the UK-specific IBAN rule so UK IBANs receive the UK-specific replacement. Detection-only.
- **Source.** [Wikipedia — International Bank Account Number](https://en.wikipedia.org/wiki/International_Bank_Account_Number).

## 6. Composition with built-in reversible rules

The runbook's baseline `rules.json` (per `docs/test-runbooks/pilot-mac-test.md` §4.3) declares two reversible rules:

1. `tokenize-regex-pii-input` — `redact_pii` action with `mask_and_restore` across email, phone, SSN, credit card, IP, address, name, DOB.
2. `tokenize-ai-pii-input` — `ai_detect_pii` action with `mask_and_restore` across person, location, organization.

Grepture applies rules in declaration order. The jurisdiction-specific `find_replace` rules in this library must be declared **after** the two reversible rules, never before. Rationale: a `find_replace` rule that fires first against a string the reversible layer would otherwise catch (e.g. a phone number, an organisation name) destroys the reversibility property for that entity. Ordering correctly means the reversible layer gets first refusal on every entity it can handle, and the jurisdiction rules pick up only what the reversible layer cannot — NI numbers, sort codes, SA IDs, etc., which fall outside the reversible layer's category set.

Within the jurisdiction rules block, ordering also matters because of the collision surface documented in §7. The recommended intra-block order is:

1. Most specific rule first (UK IBAN before UK sort code before UK account number; SA VAT before SARS TRN; SA cellphone before bare numeric).
2. Cross-jurisdiction IBAN last in its band (so UK IBAN wins for UK strings).
3. Bare numeric catch-alls (UK account number, SA ID, SA bank account, SA medical aid) at the very end of the block.

The rules JSON in `jurisdiction-fs-regex-library.rules.json` is authored in this recommended order. Operators who need a different ordering for prospect-specific reasons should re-order within their local `rules.json` and document the reasoning in their engagement notes.

## 7. Caveats and known limitations

**One-way irreversibility.** Already covered in §2. `find_replace` is destructive to the original entity from both the model's and the user's perspective. Acceptable for v0.1; for production, route through a plugin.

**Pattern collisions.** Several patterns share digit shapes. A 6-digit run could be a UK sort code, a SA universal branch code, or noise; a 9-digit run could be a UK passport, a UK VAT (no prefix), a SA bank account, or noise; a 10-digit run could be a UK UTR, NHS number, or SARS TRN; a 13-digit run is almost always a SA ID in a SA-context but is otherwise noise. The library accepts these collisions and resolves them by rule order. For a deployment where collisions matter, drop the rules for jurisdictions outside the prospect's scope.

**Checksum validation NOT performed.** `find_replace` matches structure, not validity. SA ID's Luhn checksum, NHS number's Mod-11, UK VAT's Mod-97, LEI's Mod-97-10, ISIN's Luhn, and IBAN's Mod-97 are all *not* validated. A pattern-matching detection is not a validation. Operators who need validation must move to a Grepture plugin.

**Locale awareness.** A UK phone-shaped regex may also match SA phones in some forms; a SA cellphone regex may swallow UK mobile numbers if `+27` is absent and the local prefix happens to look mobile-like. The library's defensible position is that Grepture's built-in `phone` category catches both in canonical forms, and the jurisdiction-specific rules are last-line for traffic the built-in misses. Operators in a UK-only or ZA-only deployment can drop the irrelevant jurisdiction block to eliminate the collision class entirely.

**Replacement-string visibility.** The placeholders (`[UK_NI_NUMBER]`, `[ZA_ID_NUMBER]`, etc.) are *deliberately* category-revealing. A prospect watching their NI number turn into `[UK_NI_NUMBER]` learns more about the gateway than they would from a generic `[REDACTED]`. This is a methodology-IP demo choice, not a security recommendation; in production the placeholder may want to be opaque (e.g. `pii_xxx`) to deny inference about *what kind of* identifier was redacted.

**Vocabulary Service drift.** This library is a snapshot. Authoritative source URLs may move; format rules may change (e.g. FSCA may publish a formal FSP-number spec, SARS may extend VAT-number length). The library's Maturity tag is `Candidate` per the methodology's Mitigation Maturity model — it is admitted to the Vocabulary catalog as Draft, usable but flagged. Promotion to `Ratified` requires re-verification of each `[verify]` marker against a primary source.

## 8. Cloud tier eliminates the find_replace limitation

The one-way irreversibility called out in §2 and re-stated in §7 is specifically a limitation of the **Grepture OSS Docker proxy's `find_replace` action**. The deep-research pass on grepture.com/docs completed on 2026-05-20 confirmed that the **Grepture Cloud Pro tier** ships reversible custom regex via the managed dashboard, with `mask_and_restore` semantics applied to operator-authored patterns — no plugin code required. Cloud Pro custom patterns participate in the reversal-map machinery exactly as the built-in `redact_pii` and `ai_detect_pii` rules do.

For operators using Cloud Pro the operational recommendation is to re-author the rules in this library as cloud "custom patterns" with `mask_and_restore` mode, eliminating the JSON-corruption risk encountered empirically on 2026-05-20 with the OSS `find_replace` path. The library's §2 tradeoff narrative remains accurate for OSS Docker deployments and for the Pilot demo as currently scripted; it is no longer load-bearing for Pilot-tier production deployments running on Cloud Business (which by Profile recommendation in `specs/reference-architecture-a.md` §5.2 is the default).

The library's regex specifications themselves transfer unchanged — only the action declaration and the rules ordering rationale shift when moving from OSS `find_replace` to Cloud `mask_and_restore`. The "Most specific rule first" intra-block ordering in §6 still applies; the "reversible-layer-before-jurisdiction-block" rule in §6 collapses because under Cloud Pro every jurisdiction rule is itself a reversible layer.

**Empirical confirmation 2026-05-20.** A live test against Grepture Cloud demonstrated that Find & Replace operates on extracted message content (`messages[].content.text` and similar conversation fields), not on the raw JSON request body. The OSS Docker proxy at `grepture/src/actions/find-replace.ts` runs `ctx.body.replace(pattern, action.replace)` on the whole JSON string, which is why bare-digit patterns (e.g. `\b\d{8}\b` for UK companies-house) corrupted `max_tokens:128000` and replaced JSON keys like `thinking`/`metadata`/`messages` when matched against `[A-Z]{6}[A-Z0-9]{2}` (SWIFT/BIC). In Cloud this scope contraction means the bare-pattern library entries are safe for production demo use.

The library's single-backslash, dashboard-ready form of every rule is published as the companion file [jurisdiction-fs-regex-library.cloud-dashboard.md](jurisdiction-fs-regex-library.cloud-dashboard.md), formatted for direct paste into the Grepture Cloud "Find Pattern" field. That companion file is the canonical reference for cloud-deployed operators; the `rules.json` in this directory remains the canonical reference for OSS Docker operators.
