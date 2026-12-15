# PMSV FSSAI Product Helper
R341 · 15 December 2026

Download index.html and open it in a current browser supporting gzip DecompressionStream. To edit the self-contained source extract PMSV-FSSAI-Product-Helper-R341.html.gz. The previous R340 workbook covers 126–150 and predates this audit.

## Audit of the helper
The first 150 checkpoints cover 147 distinct IDs. Repeated checkpoints 113, 122 and 135 correspond to 18, 19 and 7. Product 27 is scheduled nutraceutical ingredients. The earlier display heading was wrong.

Only 1 and 2 have a completed catalogue audit. Scope covers plain natural mineral water and packaged drinking water. Added ingredients and claims require reassessment. This is a review of regulatory logic and nutrition applicability, not a certificate, lab report, or approval for an actual SKU or lot.

- PMSV-R341-Audit-1-150.csv records each status, nutrition route, source and next verification. Mention flags identify keywords in plan rows and panel text. They do not establish correctness.
- PMSV-R341-Limit-Checks.csv compares 187 limits and conditions, including repeated checkpoints. For natural mineral water the stricter horizontal arsenic limit applies. The packaged water ranges include the February 2026 changes.
- PMSV-R341-Trace.csv is a review queue. It samples existing rule text beginning with numbers or comparator symbols. An automatic candidate means at least one parameter word and all extracted numbers co-occur near a source line. Page hits do not verify food scope, inequality, units, dates or legal interpretation. A missing match can mean a different source edition, incomplete retrieval or extraction format. The separate comparison register controls over these hints.
- The new calculator was tested using synthetic values for all 150 routes. Blank values are not zero. Earlier calculators were tested separately where identified. No claim or exemption is automatically approved. Source evidence and open items take precedence over historical progress labels.

To run the calculator regressions from this folder, use Node.js with test341.cjs. No external modules required.
