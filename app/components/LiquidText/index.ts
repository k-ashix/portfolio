/**
 * Public surface of the liquid text feature. Everything else is internal.
 *
 * The 90% case, one line:
 *   <LiquidText variant="headline" text="Latest Work" />
 *
 * Any preset, resized or recoloured:
 *   <LiquidText variant="display" size="xl" tone="violet" text="Liquid text" />
 *
 * Your own element, reveal and accent:
 *   <LiquidText variant="lead" as="blockquote" reveal="line" color="#7c5cff" text={…} />
 *
 * No component at all, just the behaviour:
 *   useLiquidText(ref, { reveal: 'word', engine: 'auto', tintSpan: 0.2 })
 *
 * Three look axes, three name lists to build galleries, docs or CMS pickers
 * from: `LIQUID_VARIANTS` (with `LIQUID_VARIANT_NAMES`), `LIQUID_SIZES`,
 * `LIQUID_TONES`. The tuning tokens live in `LIQUID`.
 */

export { LiquidText } from "./LiquidText";
export type { LiquidTextProps } from "./LiquidText";

export {
  LIQUID_SIZES,
  LIQUID_TONES,
  LIQUID_VARIANTS,
  LIQUID_VARIANT_NAMES,
} from "./lib/variants";
export type {
  LiquidSize,
  LiquidTone,
  LiquidVariant,
  LiquidVariantSpec,
} from "./lib/variants";

export { useLiquidText } from "./useLiquidText";
export { useLiquidClickReveal } from "./useLiquidClickReveal";
export type {
  LiquidEngine,
  LiquidEngineOptions,
  LiquidReveal,
} from "./useLiquidText";

export { LIQUID } from "./lib/liquid-math";
export type { LiquidRange } from "./lib/liquid-math";
