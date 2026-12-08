# UX flow

The experience is linear and guided, in the order shown below. AR and VR are stages of one mission. The learner has no mode selector. Within AR, learners can discover the three vocabulary items in any order through the markers themselves, without an additional choice screen.

| Stage | Main interaction |
| --- | --- |
| Welcome | Start the mission. Use Nadia within the [welcome composition](DESIGN.md#welcome-composition) when suitable character media is available. |
| Briefing | Read Ibu’s request and the Indonesian shopping list for Cabai, Tomat, and Pisang. Choose **Siapkan kamera** to continue. Introduce the Javanese equivalents during discovery. |
| Camera preparation | Prepare one learning card in good light and select **Aktifkan kamera**. The browser may ask for permission. |
| AR Vocabulary Learning | Present the three cards in any order. Read the word and its meaning, optionally play its pronunciation, and choose **Sudah paham** to complete the item. |
| Vocabulary challenge | After three unique confirmations, answer three short meaning questions. Retry incorrect answers, then choose **Lanjut ke pasar**. The camera is off throughout. |
| Market Transition | Acknowledge vocabulary completion and use **Masuk ke pasar** to enter or resume exploration. |
| VR Exploration | Drag or use the arrow keys to look around. Follow hotspots or location buttons between the entrance (`Pintu Masuk`), corridor (`Lorong Pasar`), vegetable stall (`Kios Sayur`), and fruit stall (`Kios Buah`). The first entry opens navigation help. Both stalls offer vocabulary review and seller conversation entry; completed seller transactions show an understandable completed state. |
| Shopping Mission | Complete two distinct seller transactions in basa krama in either order: Bu Sari at Kios Sayur (order cabai and tomat, ask the total, pay and thank) and Pak Budi at Kios Buah (order pisang, specify three bananas, request wrapping, pay and thank). Wrong responses can be retried. Completing both sellers unlocks learning results. |
| Learning Results | **Lihat hasil belajar** opens the vocabulary recap, completion counts, and recorded first-attempt outcomes. **Belajar lagi** asks for confirmation before clearing the session. |

## Interaction rules

- Design desktop browser first at 1440 × 900. The initial minimum target is 1280 × 720.
- Give each interactive stage one dominant primary action. Omit unnecessary menus and navigation. Use contextual instructions, progressive disclosure, and automatic progression where appropriate to reduce clicks and decisions.
- Keep feedback immediate. Decorative animation must never hold up progression.
- Accessibility is mandatory. Provide keyboard access, visible focus, accessible names, and perceivable status feedback for essential interactions. Respect `prefers-reduced-motion` and preserve functional feedback in that mode. Camera and panorama interactions need accessibility validation during their technical proofs of concept.

## Progress and recovery

Save valid learning progress locally and automatically resume from the last valid checkpoint. Preserve completed discoveries and other valid progress when camera access, tracking, or panorama loading fails. Keep retry guidance specific to the current stage. Reacquire camera permission or other technical prerequisites when needed. If a prerequisite cannot be restored, keep the learner's saved progress available for a later retry.

**Kembali ke misi** returns from camera preparation to the briefing. **Kembali ke awal** returns from the briefing to the welcome and restores focus to **Mulai belajar**. Explicit back actions save the destination as the new resume point. Forward transitions focus the destination heading.

Reloading the AR stage shows camera preparation again. Back or switching away releases the camera and requires explicit activation to resume. Losing a marker hides its model while its vocabulary remains readable. An open vocabulary panel stays active until the learner confirms or closes it. After a review, the current card can be reopened explicitly. Contextual recovery offers **Coba lagi** after a failed attempt.

The market restores the last successfully loaded scene. Failed loads offer a retry and a way back to the previous location. The market back control returns to the introduction and preserves vocabulary progress and market location.

Closing a seller panel returns to that seller’s stall (`Kios Sayur` for Bu Sari or `Kios Buah` for Pak Budi). Reopening the seller resumes the same turn and feedback, or shows the completed summary when that transaction is finished. Reload during dialogue restores the active seller’s scene and open panel once the panorama is ready. In R12.3, entering a conversation transitions to the bottom-centered panel and smoothly orients the panorama toward the verified seller coordinates without abrupt camera movements.

Reloading a completed session restores results. Back navigation preserves learning records. Confirming a new session clears the journey checkpoint and returns to welcome. Cancelling keeps the results and restores focus.
