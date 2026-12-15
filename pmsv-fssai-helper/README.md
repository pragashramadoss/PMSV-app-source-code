# PMSV FSSAI Product Helper
R344 · 15 December 2026

Download index.html and open it in a current browser supporting gzip DecompressionStream. To edit the self-contained source extract PMSV-FSSAI-Product-Helper-R344.html.gz. The previous R340 workbook covers 126–150 and predates this audit.

## Audit of the helper
The first 150 checkpoints cover 147 distinct IDs. Repeated checkpoints 113, 122 and 135 correspond to 18, 19 and 7. Product 27 is scheduled nutraceutical ingredients. The earlier display heading was wrong.

Checkpoints 1–5 have a completed catalogue audit. Scope covers plain natural mineral water, packaged drinking water, native arrowroot starch , whole fermented dried cocoa beans, plain cocoa mass and plain press cake. Added ingredients and claims require reassessment. This is a review of regulatory logic and nutrition applicability, not a certificate, lab report, or approval for an actual SKU or lot.

- PMSV-R344-Audit-1-150.csv records each status, nutrition route, source and next verification. Mention flags identify keywords in plan rows and panel text. They do not establish correctness.
- PMSV-R344-Limit-Checks.csv compares 257 limits and conditions, including repeated checkpoints. For natural mineral water the stricter horizontal arsenic limit applies. The packaged water ranges include the February 2026 changes.
- PMSV-R344-Trace.csv is a review queue. It samples existing rule text beginning with numbers or comparator symbols. An automatic candidate means at least one parameter word and all extracted numbers co-occur near a source line. Page hits do not verify food scope, inequality, units, dates or legal interpretation. A missing match can mean a different source edition, incomplete retrieval or extraction format. The separate comparison register controls over these hints.
- The new calculator was tested using synthetic values for all 150 routes. Blank values are not zero. Earlier calculators were tested separately where identified. No claim or exemption is automatically approved. Source evidence and open items take precedence over historical progress labels.

To run the calculator regressions from this folder, use Node.js with test344.cjs. No external modules required.

## Arrowroot • 15 December 2026

The product standard at 2.4.14(1) identifies separated, purified rhizome starch. Neither the adjacent sago table nor the raw crop specification is a finished arrowroot standard. The new 28 comparisons cover seven conditional IS 1006:1984 checks, six additive rows, eight contaminant checks, six raw crop checks and the regulatory dispatch quantity. The latter is not an analytical portion. The Arrowroot CSV lists the scope and remaining evidence for all 86 entries. Source references are specific to each row and should be rechecked at the date of use.

The tool now requires confirmation of both recipe and applicable exemption before allowing a conditional omission. A claim overrides the omission. For unknown data, keep blanks. The energy regression uses USDA comparison data to illustrate overlapping carbohydrate and fibre, not to establish nutritional values for an actual product.

## Cocoa Beans • 15 December 2026

PMSV-R343-Cocoa-Beans-Audit.csv covers all 98 catalogue rows. Five quality limits and eight horizontal contaminant references were compared. Six published study values were checked separately and excluded from the regulatory comparison count. No sample or SKU was tested. Confirm exact commodity scope and any intervening amendments before release.

Select 4 in the audit register. The quality screen takes moisture as a percent and four defect groups as integer counts. Enter the combined count for germinated or flat beans, counting overlap once. Check physical purity and live insects separately. Nutrition uses edible-portion values, not the wet or dry mass of a discarded shell. Verify the retail exemption or non-retail documentation as applicable.

PMSV-R344-Gaps.csv records the changes. Run node test344.cjs from this folder for the calculation and selection tests. These use synthetic inputs and DOM stubs, not an end-to-end browser test.

## Cocoa mass, chocolate liquor and press cake • 15 December 2026

PMSV-R344-Cocoa-Mass-Cake-Audit.csv contains 119 scope decisions. The 29 comparisons cover 13 form-specific composition limits, eight residual or general contaminant references and eight conditional category entries. The 5.1.1 numbers alone do not authorise use. Do not transfer the cocoa powder lead or copper provisions. INS 473 remains on hold due to the discrepancy between the Hindi and English Gazette units. Confirm the benzoate notation separately. XS141 excludes the listed INS 475, INS 476 and sorbitan ester entries for the standardised forms.

Choose checkpoint 5 and select a form before entering data. The nutrition calculator requires confirmation of the analytical basis. Switching forms clears the audit inputs. The 612 kcal example belongs to one supplier specification and does not populate product values. A press cake grade is not a full nutrition panel. Report data on the applicable analytical basis, particularly for shell, alkalinity, ash and crude fibre.

Run node test344.cjs with the compressed R344 source in this directory. Tests cover calculation modules and selection logic using synthetic data and DOM stubs. No production deployment or actual batch verification is implied.
