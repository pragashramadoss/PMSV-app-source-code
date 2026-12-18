# PMSV FSSAI Helper — checkpoint 170 Dairy Whitener — additive-basis reconciliation v6
18 December 2026, India. **Open; SKU HOLD.** R509 baseline; coverage-only update R510 coverage-only build. No completed product audit or integrated regulatory decision from this candidate.

## Live register and source verification
The live branch was rechecked at R509, 6b5f6bc84ea5874509c8567d48254f74f338baa5. The register blob bde6d6a9ea989c9db3d4294677254767fbf3c267 matches local bytes; 538 numbered checkpoints for 535 distinct keys, 169 completed numbered / 166 distinct audited, 369 open. The full HTML ledger (535 entries, separate earlier 123-row snapshot) was read, and its compressed and plain bytes matched. R509 regression and v5 candidate tests passed.

## Additive matrix correction
The currently accessible FSSAI Chapter 3 consolidated text, regulation 3.1.1(6) (version 3, 7 May 2025, p2), establishes the final food as consumed as the default maximum-use matrix unless another basis is specified.
https://fssai.gov.in/upload/uploadfiles/files/Chapter%203_Substances_added_to_food.pdf#page=2

Appendix A v3 (1 Aug 2025), Table 1 pp90–91: parent 1.5.1 lists the BHA/BHT maxima with notes 15 and 196, the phosphate group at 3000 mg/kg with note 33, and propyl gallate at 200 mg/kg; child 1.5.1.1 has no additional directly listed additives. The product standard 2.1.11(3) limits use to the specific permitted Appendix A additions.
https://fssai.gov.in/upload/uploadfiles/files/Appendix%20A%283%29.pdf#page=90
https://fssai.gov.in/upload/uploadfiles/files/Appendix%20A%283%29.pdf#page=91
https://www.fssai.gov.in/upload/uploadfiles/files/Chapter%202_1_Dairy_products_and_analogues.pdf#page=37

Note 196 explicitly groups BHA, BHT and propyl gallate for combination use, with different listed individual bases; the retrievable note is v2 (4 Nov 2024) p340. Do not invent a combined numeric limit or apply one additive's limit to the others.
https://www.fssai.gov.in/upload/uploadfiles/files/Appendix%20A%282%29.pdf#page=340
Older Annexure-1 phosphate group identities (26 members) are reference-only; current applicability and exact component purity need verification.
https://www.fssai.gov.in/upload/uploadfiles/files/Compendium_Food_Additives_Regulations_20_12_2022.pdf#page=723
Another product-specific Appendix note expressly includes intrinsic and added phosphorus for named cured meat products; that special note cannot be transferred to dairy whitener.
https://www.fssai.gov.in/upload/uploadfiles/files/Appendix%20A.pdf#page=338

A public October 2026 enforcement dispute on low-fat dairy whitener illustrates why total-P vs added-P basis remains material. The manufacturer disputes assessment of total P against the additive limit. Neither a company statement nor secondary reporting is a definitive interpretation; no final regulatory clarification or appeal result was verified. Keep total/added and powder/prepared results separate; no automatic natural phosphorus subtraction or dilution-based release.
https://www.nestle.in/media/news/nestl%C3%A9-indias-statement-low-fat-dairy-whitener
https://timesofindia.indiatimes.com/india/nestle-dairy-whitener-found-unsafe-substandard-fssai-nestle-says-product-safe/articleshow/134672530.cms

## Candidate v6 corrections
- Model prepared/as-sold mass explicitly, require representative use, batch, legal matrix and evidence references; no arbitrary default dilution.
- Trace direct and carry-over phosphate input IDs, exact INS, measured as-supplied elemental-P mass fraction, quantity, COA/formula/permission refs. Reject salt mass, P2O5 or dry-basis assay substituted for elemental P; reject duplicate and physically impossible records. Calculate formulation added P separately from measured total P. Require a prepared-matrix lab report; calculated powder contribution is not measured total P.
- Normalize BHA/BHT from powder mg/kg to their fat basis where applicable; propyl gallate on explicitly selected comparison matrix. Show summed powder/fat/consumption values only as diagnostics; positive combination always requires authority review. Do not allow a boolean to override the unresolved group limit.
- Example only: 100 kg batch with 1 kg input at 20% elemental P and 1 kg at 10% yields 3000 mg/kg calculated added P in powder. A documented 20 g powder/100 g actual preparation yields 600 mg/kg powder-derived added P contribution, not total P. A laboratory total of 6000 mg/kg in powder and 1200 mg/kg in preparation is materially different. No chosen interpretation converts these example figures to compliance approval.
- 166 additional boundary/missing-input tests, 3600 total passing. Candidate screen and test v6 not integrated; status remains OPEN/HOLD even with externally supplied approvals.

## Current analytical method and effective dates
The current manuals index still lists the 25 May 2026 revised dairy manual. Direct PDF and page-specific retrieval failed again this run. The prior v5 revision-table retrieval showed only sodium chloride test 01.009 revision; exact current product method pages remain unverified. The July 24 2023 MSNF order is still retrievable and explicitly conditional pending a new dextrose/maltodextrin assay. No superseding assay was verified; the separate adjusted ash denominator remains a reference-only route.
https://fssai.gov.in/food-testing/manuals-methods-analysis
https://www.fssai.gov.in/upload/uploadfiles/files/Manual-Dairy-Revision1.pdf
https://www.fssai.gov.in/upload/uploadfiles/files/Revised%20Order_Dairy%20Whitener.pdf
A separate 14 Sep 2026 Gazette amendment on laboratory/sample analysis includes revised method rules and prescribed timelines but commences 1 April 2027; not operative 18 Dec 2026. The separate 18 Sep 2026 referral-lab order prioritizes appeal samples and timely reporting, distinct from ordinary SKU release.
https://www.fssai.gov.in/docs/food-law/notice-comment/Notification%20dated%2014.09.2026_amendment.pdf#page=2
https://www.fssai.gov.in/docs/food-law/advisory/Order%20dated%2018.09.2026%20to%20referral%20laboratory.pdf#page=1

## Coverage correction independent of checkpoint progression
Ten standalone standardized food-additive entries were found in the official training list and individually matched to the latest available Chapter 3 v4 product specifications. They were not represented as standalone products in either R509 full ledger or full audit register. R510 coverage-only build appends 539–548, all Open, preserving the 538 prior checkpoint IDs and all 535 prior unique keys. This is not skipping 170: no new audit completed, the lowest open remains 170. The exact production FoSCoS table is not visible, and complete catalogue reconciliation remains open. See PMSV-R510-Coverage-Reconciliation.csv for evidence, exact source names, normalized display spelling, INS and stable IDs. Current verified source listing: https://fcstraining.fssai.gov.in/standard-product

## Remaining gates
Read the operative dairy whitener pages and any superseding laboratory order; obtain competent source-based determination of phosphate comparison matrix and intrinsic P treatment, and combined antioxidant cap arithmetic. Verify outstanding product-specific evidence before integrating and completing this checkpoint. Do not advance to 171. No release decision is implied.
