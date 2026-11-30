import { useEscape } from './CharacterGallery'

/**
 * What the About screen says: that the game is fan-made and not affiliated, and credits for the
 * landmarks some of the cast are drawn from (docs/plan-qol.md, Q1 and Q13).
 */
export const ABOUT = {
  notAffiliated:
    'Mahjitos is a fan-made game, not affiliated with or endorsed by the National Mah Jongg League or The Mahjong Line.',
  alsoNot: 'Nor is it affiliated with Space Needle LLC, or endorsed by anyone it portrays.',
  troll: 'Inspired by the Fremont Troll (1990) by Steve Badanes, Will Martin, Donna Walter and Ross Whitehead.',
  trollNot: 'Not affiliated with or endorsed by the artists.',
  madeInCode:
    'All art and sound are made in code: the game draws every tile, portrait and venue itself, and synthesizes every tune and sound effect as you play.',
  fonts: 'Nunito and Pixelify Sans, under the SIL Open Font License.',
  built: 'React, PixiJS, TypeScript and Vite.',
}

/** About Mahjitos: what it is, the not-affiliated line, and the credits. From About on the main menu. */
export function AboutScreen({ onClose }: { onClose: () => void }) {
  useEscape(onClose)
  return (
    <div className="modal-backdrop live" style={{ zIndex: 20 }} onClick={onClose}>
      <div className="panel modal about" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 style={{ fontSize: 30 }}>About Mahjitos</h2>
          <button className="btn small" onClick={onClose}>
            Close <span className="key">Esc</span>
          </button>
        </div>
        <p className="about-lead">American Mah Jongg at a mojito bar, against a cast of twenty-one characters.</p>
        <p className="about-notice">
          {ABOUT.notAffiliated} {ABOUT.alsoNot}
        </p>
        <div className="gallery-section">Made in code</div>
        <p>{ABOUT.madeInCode}</p>
        <div className="gallery-section">Credits</div>
        <dl className="about-credits">
          <dt>The Troll</dt>
          <dd>
            {ABOUT.troll} {ABOUT.trollNot}
          </dd>
          <dt>Fonts</dt>
          <dd>{ABOUT.fonts}</dd>
          <dt>Built with</dt>
          <dd>{ABOUT.built}</dd>
        </dl>
      </div>
    </div>
  )
}
