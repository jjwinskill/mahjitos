import { useEffect } from 'react'
import { lesson } from '../tutorial/lessons'
import {
  answerFirstNight,
  cancelCall,
  lessonStep,
  declareMahjongg,
  getUi,
  goTo,
  moveFocus,
  nextGame,
  passSelected,
  respondToCall,
  setDrawerView,
  setOverlay,
  sortChoices,
  sortRackByHand,
  sortRackBySuit,
  toggleSortMenu,
  spaceKey,
  swapJoker,
  toggleBlankMenu,
  takeHint,
  toggleMute,
  undo,
} from './table'

/** True while the key goes into a text field (a name, a search), so letters aren't shortcuts. */
function typing(target: HTMLElement): boolean {
  if (target.tagName === 'TEXTAREA' || target.isContentEditable) return true
  if (target.tagName !== 'INPUT') return false
  return !['range', 'checkbox', 'radio', 'button'].includes((target as HTMLInputElement).type)
}

/** Keyboard controls (listed in the "?" overlay). */
export function useKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = getUi()
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement
      // V mutes everything, on every screen.
      if (e.key.toLowerCase() === 'v' && !typing(target)) {
        e.preventDefault()
        if (!e.repeat) toggleMute()
        return
      }
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      // A dead-hand notice or a call to confirm waits for its buttons (Enter presses the focused one).
      if (ui.screen === 'table' && (ui.deadNotice || ui.confirmCall)) {
        if (e.key === 'Escape' && ui.confirmCall) {
          e.preventDefault()
          cancelCall()
        }
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        // Dismissing the first-timer's question means "I know how to play": on to setup, with a reminder.
        if (ui.overlay === 'firstNight') answerFirstNight(false)
        else if (ui.overlay) setOverlay(null)
        else if (ui.screen === 'table') setOverlay('pause')
        else if (ui.screen === 'card') goTo('menu')
        return
      }
      if (ui.screen !== 'table') return
      if (e.key === 'Tab') {
        e.preventDefault()
        setOverlay(ui.overlay === 'card' ? null : 'card')
        return
      }
      // In the card drawer, C switches between the whole card and your closest hands.
      if (ui.overlay === 'card' && e.key.toLowerCase() === 'c') {
        setDrawerView(ui.drawerView === 'card' ? 'closest' : 'card')
        return
      }
      if (e.key === '?') {
        setOverlay(ui.overlay === 'help' ? null : 'help')
        return
      }
      if (e.key.toLowerCase() === 'r' && !ui.overlay) {
        setOverlay('rules')
        return
      }
      // The Sort menu: 1 sorts by suit, 2 to 4 pick a hand, S closes it.
      if (ui.overlay === 'sort') {
        const n = Number(e.key)
        if (e.key.toLowerCase() === 's') toggleSortMenu()
        else if (n === 1) sortRackBySuit()
        else if (n >= 2) {
          const hand = sortChoices()[n - 2]
          if (hand) sortRackByHand(hand.hand)
        }
        return
      }
      if (ui.overlay) return

      // In a lesson, Enter is Gary's Next whenever he's explaining rather than waiting on you.
      const t = ui.tutorial
      if (t && !t.complete && e.key === 'Enter' && !lesson(t.lessonId).steps[t.step]?.until) {
        e.preventDefault()
        return lessonStep(1)
      }
      if (ui.view?.phase === 'ended') {
        if (e.key === 'Enter' && !t) {
          e.preventDefault()
          nextGame()
        }
        return
      }
      const k = e.key.toLowerCase()
      if (ui.call) {
        if (k === 'p') return respondToCall(null)
        if (k === 'm') return declareMahjongg()
        const n = Number(e.key)
        if (n >= 1 && n <= ui.call.options.length) return respondToCall(ui.call.options[n - 1])
        if (k === 'c') return respondToCall(ui.call.options.find((o) => o.kind === 'expose') ?? null)
      }
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault()
          return moveFocus(-1)
        case 'ArrowRight':
          e.preventDefault()
          return moveFocus(1)
        case ' ':
          e.preventDefault()
          return spaceKey()
        case 'Enter':
          e.preventDefault()
          if (ui.view?.charleston) passSelected(0)
          return
      }
      if (k === 's') toggleSortMenu()
      else if (k === 'm') declareMahjongg()
      else if (k === 'z' || k === 'u') undo()
      else if (k === 'h') takeHint()
      else if (k === 'j') swapJoker()
      else if (k === 'b') toggleBlankMenu()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
