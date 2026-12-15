# PMSV FSSAI Product Helper
R342 · 15 December 2026

Download index.html and open it in a current browser supporting gzip DecompressionStream. To edit the self-contained source extract PMSV-FSSAI-Product-Helper-R342.html.gz. The previous R340 workbook covers 126–150 and predates this audit.

## Audit of the helper
The first 150 checkpoints cover 147 distinct IDs. Repeated checkpoints 113, 122 and 135 correspond to 18, 19 and 7. Product 27 is scheduled nutraceutical ingredients. The earlier display heading was wrong.

Checkpoints 1, 2 and 3 have a completed catalogue audit. Scope covers plain natural mineral water, packaged drinking water and native arrowroot starch. Added ingredients and claims require reassessment. This is a review of regulatory logic and nutrition applicability, not a certificate, lab report, or approval for an actual SKU or lot.

- PMSV-R342-Audit-1-150.csv records each status, nutrition route, source and next verification. Mention flags identify keywords in plan rows and panel text. They do not establish correctness.
- PMSV-R342-Limit-Checks.csv compares 215 limits and conditions, including repeated checkpoints. For natural mineral water the stricter horizontal arsenic limit applies. The packaged water ranges include the February 2026 changes.
- PMSV-R342-Trace.csv is a review queue. It samples existing rule text beginning with numbers or comparator symbols. An automatic candidate means at least one parameter word and all extracted numbers co-occur near a source line. Page hits do not verify food scope, inequality, units, dates or legal interpretation. A missing match can mean a different source edition, incomplete retrieval or extraction format. The separate comparison register controls over these hints.
- The new calculator was tested using synthetic values for all 150 routes. Blank values are not zero. Earlier calculators were tested separately where identified. No claim or exemption is automatically approved. Source evidence and open items take precedence over historical progress labels.

To run the calculator regressions from this folder, use Node.js with test342.cjs. No external modules required.

## Arrowroot • 15 December 2026

The product standard at 2.4.14(1) identifies separated, purified rhizome starch. Neither the adjacent sago table nor the raw crop specification is a finished arrowroot standard. The new 28 comparisons cover seven conditional IS 1006:1984 checks, six additive rows, eight contaminant checks, six raw crop checks and the regulatory dispatch quantity. The latter is not an analytical portion. The Arrowroot CSV lists the scope and remaining evidence for all 86 entries. Source references are specific to each row and should be rechecked at the date of use.

The tool now requires confirmation of both recipe and applicable exemption before allowing a conditional omission. A claim overrides the omission. For unknown data, keep blanks. The energy regression uses USDA comparison data to illustrate overlapping carbohydrate and fibre, not to establish nutritional values for an actual product.
