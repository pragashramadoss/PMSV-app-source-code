# R519 — checkpoint 170 Dairy Whitener — 19 December 2026 IST

**OPEN / no SKU release.** Verified live baseline R518 e37f4594432fe950627f05952161d7593d2c5fad, parent 185844fe92906befc0987b86492d73446f0a2273, 14 current public files against local Git blob digests and sizes. 703 numbered checkpoints / 700 distinct keys; 169 numbered completed / 166 distinct keys audited; 534 open. Lowest open ID 170. No completed rows advanced.

## Fresh evidence and actual helper corrections

Fresh official [Chapter 2.1 v3, 7 May 2025, 2.1.11 and protein conversion footnote](https://www.fssai.gov.in/docs/food-law/regulations/compendium/food-products-standards/Chapter%202_1_Dairy_products_and_analogues.pdf#page=36) and [24 July 2023 revised Dairy Whitener order](https://www.fssai.gov.in/upload/uploadfiles/files/Revised%20Order_Dairy%20Whitener.pdf) were retrieved. The 34% minimum milk protein is defined on MSNF basis for all four measured-fat variants; the protein conversion factor is 6.38. The order provides a conditional calculation involving measured sucrose plus declared dextrose and maltodextrin; it does not establish a new ash calculation. Chapter 2.1 distinguishes the measured milk fat bands at 1.5%, 10% and 20%; titratable acidity as lactic acid is limited to 1.2% for high fat and 1.5% for the other three. These figures are reference arithmetic, not evidence that the product satisfies the standard.

The actual selected-checkpoint interface lacked an independent protein denominator calculation and measured-fat/acidity reference. It now:
- Separates nitrogen-derived as-sold protein from conditional MSNF protein, using explicit inputs for moisture, fat, measured sucrose, declared dextrose and maltodextrin. No assumed zeros or subtraction of intrinsic lactose. Exact integer comparison to 34% precedes display rounding.
- Shows the measured milk-fat band and corresponding acidity reference boundary, without declaring identity or label compliance; validates missing, invalid and nonphysical input.
- Flags impossible protein mass, protein-plus-ash mass conflict when ash is supplied, and reference moisture/sucrose exceedances. Ash remains a separate reference diagnostic, not an approved method. Both reference sections and input fields clear on selection/filter change. Ordinary unverified nutrition calculator remains hidden.
- All diagnostic outputs preserve OPEN/HOLD regardless of the arithmetic; not a laboratory certification or a product-release decision.

Synthetic boundary case: 4% moisture, 16% fat, 11.2% sucrose, 2% dextrose, 3% maltodextrin, 3.4% nitrogen give 63.8% conditional denominator and 21.692% estimated protein as sold, 34% conditional MSNF protein exactly. Nitrogen 3.399999 and 3.400001 distinguish the two sides. These examples are not an actual SKU.

## Outstanding authoritative and SKU evidence

The [current FSSAI methods index](https://stg-old.fssai.gov.in/cms/manuals-of-methods-of-analysis-for-various-food-products.php) lists the revised dairy manual dated 25 May 2026; direct revised PDF retrieval failed this run. Relevant previously retrieved pages remain documented in R514. The [2022 method 01.064](https://fssai.gov.in/upload/uploadfiles/files/Manual_Dairy_07_10_2022.pdf#page=181), conditional protein order, and product standard do not settle applicability of the independent ash method for formulations with additional carbohydrates. The prior documented additive review remains unresolved for intrinsic vs additive phosphorus, final-food matrix and mixed antioxidant group Note 196. No new additive permission, ingredient permission, claims clearance, contaminant or microbiological release determination. Lab formula, analytical evidence, ingredient/additive basis, microbiological/contaminant tests and artwork remain SKU evidence. Do not infer legal approval from diagnostic arithmetic. No full audit completed.

## Catalogue coverage

The [current FoSCoS standardized-products page](https://foscos.fssai.gov.in/standard-product) remains a JavaScript shell, not a retrievable complete authoritative product export. The [official draft index](https://fssai.gov.in/food-law/notifications?notification=draft-notification) was checked; no new final operative identity established in this run. Existing reconciliation and future/draft watchlist preserved; no new keys or denominator change. Full official-list reconciliation still open. Stable IDs and all completed history are preserved.

## Regression and publication scope

Main helper regression including 98 prior actual ash diagnostic tests and 133 new actual conditional protein/variant/acidity/hold-gate tests passed, and independent V9 candidate suite rerun passed 3,729 tests. These are synthetic inputs and DOM stubs, not end-to-end browser or actual SKU tests. Cumulative completed gap, limit-comparison and trace CSV files remain byte-identical; this run's partial corrections are recorded separately, not counted as completed audits. Only public regulatory and synthetic information in the helper folder; no private data. Next audit remains 170.
