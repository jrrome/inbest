import { ShaderFill } from '@figma/expressive-components'
import { manifest, render, setup } from './atmosphereShader'
import MarketPreview from './MarketPreview'
import styles from './WelcomeVisual.module.css'

/* Fuera del componente para que ShaderFill no reinicie WebGPU en cada render */
const ATMOSPHERE = {
  setup,
  render,
  manifest,
  params: {
    style: 0,
    phase: 0.25,
    baseColor: { r: 0.019607843831181526, g: 0.16862745583057404, b: 0.14901961386203766, a: 1 },
    grain: 0.02199999988079071,
    warp: 1.2000000476837158,
    highlightColor: { r: 0.7921568751335144, g: 0.9607843160629272, b: 0.5882353186607361, a: 1 },
    midColor: { r: 0.0313725508749485, g: 0.4627451002597809, b: 0.364705890417099, a: 1 },
    scale: 1,
  },
}

/* Panel con el mercado en directo sobre el fondo del shader. Sin WebGPU queda el color base del panel */
export default function WelcomeVisual() {
  return (
    <div className={styles.visual}>
      <ShaderFill shader={ATMOSPHERE} className={styles.shader} />
      <div className={styles.content}>
        <MarketPreview />
      </div>
    </div>
  )
}
