import { Application, extend, useApplication } from '@pixi/react'
import { Container, Graphics, Sprite, Text, TextureStyle } from 'pixi.js'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { STAGE_HEIGHT, STAGE_WIDTH, fitScale } from './stageSize'

extend({ Container, Graphics, Sprite, Text })

// Pixel art stays crisp when the stage is scaled.
TextureStyle.defaultOptions.scaleMode = 'nearest'

function useWindowFit() {
  const measure = () => fitScale(window.innerWidth, window.innerHeight)
  const [scale, setScale] = useState(measure)
  useEffect(() => {
    const onResize = () => setScale(measure())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return scale
}

/**
 * Pixi's resizeTo listens to the window's resize event, which fires before React has given the
 * frame its new size, so the canvas kept the old size. Resize again once the frame has changed.
 */
function FollowFrame({ width, height }: { width: number; height: number }) {
  const { app } = useApplication()
  useEffect(() => {
    if (app?.renderer) app.resize()
  }, [app, width, height])
  return null
}

interface StageProps {
  /** PixiJS content, laid out in stage units (1280 x 720). */
  scene: ReactNode
  /** React UI layered on top, also laid out in stage units. */
  overlay?: ReactNode
}

/**
 * A fixed 16:9 stage, scaled to fit the window and centered. The PixiJS canvas renders at the
 * real size for sharpness; its root container and the HTML overlay are scaled to stage units.
 */
export function Stage({ scene, overlay }: StageProps) {
  const scale = useWindowFit()
  const frameRef = useRef<HTMLDivElement>(null)
  const width = Math.round(STAGE_WIDTH * scale)
  const height = Math.round(STAGE_HEIGHT * scale)

  return (
    <div
      ref={frameRef}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width,
        height,
        transform: 'translate(-50%, -50%)',
        overflow: 'hidden',
      }}
    >
      <Application
        resizeTo={frameRef}
        // The page's dark, not a color of its own: Pixi clears the canvas before the scene mounts, and
        // a pale color there flashed on every reload that skipped the intro. Every scene and screen
        // paints its own background over it.
        background={0x10181d}
        antialias={false}
        // Snap every sprite to whole screen pixels: pixel art moving slowly across a stage scaled by a
        // fraction otherwise lands on uneven pixel steps and judders (the title screen's parade).
        roundPixels
        autoDensity
        resolution={window.devicePixelRatio || 1}
      >
        <FollowFrame width={width} height={height} />
        <pixiContainer scale={scale}>{scene}</pixiContainer>
      </Application>
      {overlay && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: STAGE_WIDTH,
            height: STAGE_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: '0 0',
            pointerEvents: 'none',
          }}
        >
          {overlay}
        </div>
      )}
    </div>
  )
}
